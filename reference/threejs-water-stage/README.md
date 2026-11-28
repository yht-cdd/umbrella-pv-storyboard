# 参考实现：Three.js 精致场景（水面 + 粒子 + 后处理）

这是一个可运行的 Three.js 场景（Vite + React），原提示词只有一句：

> 使用 3D.js 建模此场景，还原光影与气氛，非常精致，不要将就

它之所以能作为「作品级」基准，是因为把三件最容易做假的事做对了：

1. **水面用真实平面反射**（`three/examples/jsm/objects/Water.js`），不是贴图
2. **粒子分四层**（花瓣 520 / 水面闪光 2200 / 余烬 160 / 体积雾 8），且闪烁用 GPU 着色器
3. **后处理是一条完整链**（Bloom + 自定义 Grade：色散、分离色调、暗角、胶片颗粒）

## 怎么跑

```bash
npm install
npm run dev
```

浏览器打开后可以用鼠标拖拽；URL 加 `?still` 只渲染 3 帧（方便截图对比）。

## 技术点索引

| 文件 | 内容 |
|---|---|
| `src/scene/index.ts` | Water 配置、EffectComposer 链、GradeShader 全文、相机自动漂移、状态机 |
| `src/scene/textures.ts` | `makeWaterNormals`（5 阶周期值噪声 → 法线贴图）、光晕/星芒/花瓣/天空/舞台程序化纹理、`mulberry32` |
| `src/scene/effects.ts` | 四层粒子系统的完整实现（含 `pow(max(sin(...),0),6)` 闪烁着色器） |
| `src/scene/props.ts` | `glowSprite` 加色 Sprite、灯笼/桥/树等道具的程序化建模 |
| `src/scene/stage.ts` | 圆形舞台 + 阶梯 + 水面泛光贴片 |
| `src/scene/materials.ts` | 材质参数组织 |
| `src/App.tsx` | 自动运镜开关、重置视角、UI |

## 关键参数速查

```ts
// 水面
textureWidth/Height: 1024     // 反射 RT 分辨率
distortionScale: 2.6          // 法线扰动强度
uniforms.size.value = 3.2     // 法线平铺密度
uniforms.time += dt * 0.32    // 每帧推进

// 法线贴图
octaves: 8/16/32/64/128, 权重 1.0/0.6/0.38/0.2/0.11
strength: 7.0                 // 梯度放大
RepeatWrapping + mipmap + anisotropy 8

// 渲染
ACESFilmicToneMapping, exposure 0.8
pixelRatio <= 1.75, antialias: false（交给 MSAA renderTarget）
WebGLRenderTarget: HalfFloatType, samples: 4
UnrealBloomPass(0.5, 0.7, 1.0)
```

## 与本仓库方案的关系

`docs/Prompt_v3_WebGL作品级动态规格.md` 把这套做法拆成了硬约束与验收标准：

- §2 水面 → `index.ts` + `textures.ts`
- §3 雨（本项目没有雨，但视差与 GPU 驱动方式一致）→ `effects.ts` 的闪烁粒子
- §5 后处理 → `index.ts` 的 composer 链 + GradeShader
- §6 粒子 → `effects.ts` 四个 `make*` 函数

## 注意

- 这是**参考实现**，不是 Umbrella PV 的成品代码。Umbrella 的镜头时间码、BPM、能驱动参数以 `data/` 和 `docs/` 里的实测数据为准。
- 代码里的场景是中式庭院（兰音 Reine 琵琶行 3D LIVE），与 Umbrella 的雨夜美学不同，**复用的是技术手段，不是美术风格**。
