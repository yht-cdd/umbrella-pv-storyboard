# Umbrella 3D 动态歌词 PV · 音频实测与分镜方案

《Umbrella (Ember Island & Matte Remix)》的音频结构分析 + 3D 动态歌词 PV 交付方案。

方案不是凭感觉写的：所有时间码、BPM、镜头边界都由原始 320kbps 音频逐帧测量得出，并附可复现的分析脚本。

## 一句话结论

原方案把这首歌当成 **140 BPM / 4:51.43 / Drop 在 102.86s 和 236.57s**，实测是 **79 BPM / 4:45.68 / Drop 在 79.45s 和 200.65s**，而且**两个 drop 都是纯器乐段，完全没有歌词**。

## 实测数据

| 项目 | 原方案 | 实测 |
|---|---|---|
| 文件 | — | MP3 320kbps / 44.1kHz / 立体声 / 11.43 MB |
| 总时长 | 04:51.43 | **04:45.68（285.68s）** |
| 有效音乐 | — | 0–281.75s，之后 3.93s 静音尾 |
| BPM | 140.0 | **79.0（double-time 158）** |
| 1 小节 | 1.714s / 102.86f | **3.038s / 182.28f @60fps** |
| 总帧数 | 17,486 | **17,141**（音乐 16,905 + 静音 236） |
| Drop 1 | 102.86s | **79.45s**（27.74s，无歌词） |
| Drop 2 | 236.57s | **200.65s**（53.74s，无歌词） |
| 峰值 / 平均 RMS | — | -2.89 dBFS / -15.97 dB |

### 频段功率占比

```
20–85Hz    29.4%   ← 视觉主驱动
85–250Hz   13.7%
250–800Hz  40.4%   ← 人声主体
800–2.5k   11.8%
2.5–6k      2.8%
6–16k       2.0%   ← 原方案打算用它驱动闪白，实际几乎没信号
```

低频（20–250Hz）合计 43.1%，高频总量只有 4.8%。用 6–14kHz 做主要动效触发器在这首歌上必然失效。

### 结构

```
00:00.00  静音头
00:03.00  Intro
00:11.42  Verse 1
00:36.62  Chorus 1 + build
01:19.45  DROP 1      27.74s  纯器乐
01:47.19  Chorus 2
02:13.32  Verse 2
02:36.48  Chorus 3 + build
03:20.65  DROP 2      53.74s  纯器乐
04:14.39  Outro vocal
04:31.81  Outro ambient
04:41.75  静音尾
```

全曲是 **121.5 秒严格循环（40 小节）**：两段高潮（71.5–134.75s / 192.25–256.25s）的 RMS、低频、高频统计值几乎完全相同，可以直接做镜像对称的视觉设计。

## 目录

```
docs/    Umbrella_PV_方案_v2_实测校正版.md   完整交付方案（14 镜分镜表 / Remotion 规格）
         Prompt_v3_WebGL作品级动态规格.md    v3 提示词：WebGL 硬约束 + 逐镜头动态清单 + 量化验收
         动画设计_v4_贯穿物与镜头密度.md     v4 导演层：两个贯穿物 + 55 镜拆分 + 形状接力
         动画设计_v5_承接与庇护.md           v5 情绪修正：把「碎裂」改写成「承接」（配套背景调研）
reference/
         threejs-water-stage/                参考实现：真实反射水面 + 四层粒子 + 后处理链（可运行）
charts/  umbrella_final_map.png             终版能量与结构总图
         umbrella_structure_v3.png          段落边界 + 节拍网格
         umbrella_energy_v2.png             波形 + 6 频段 + RMS 三视图
         umbrella_bandshare.png             频段功率占比
data/    umbrella_structure_final.json      结构表（可直接喂代码）
         umbrella_envelope_60fps.json       17,141 帧 × 4 通道归一化包络
         umbrella_report_v3.json            BPM 拟合 / 段落边界 / 每段能量
         umbrella_report_v4.json            LRC 对齐逐行偏差
lyrics/  umbrella.lrc                       行级歌词（onset 验证通过，中位偏差 0.068s）
         umbrella_enhanced.lrc              逐字歌词（自动派生，需人工抽检）
scripts/ analyze_umbrella*.py               全部分析脚本
audio/   Ember Island&Matte - Umbrella.mp3  源音频（320kbps / 285.68s / 10.9 MB）
```

## 音频文件

源音频已随仓库提供，可直接下载复现全部分析：

[`audio/Ember Island&Matte - Umbrella.mp3`](audio/Ember%20Island%26Matte%20-%20Umbrella.mp3)

- MP3 320kbps / 44.1kHz / 立体声 / 10.9 MB
- 时长 285.68s（4:45.68）
- 校验：`ffprobe` 显示 `duration=285.727347`，音频流与本文所有时间码一一对应

直链（raw）：

```
https://github.com/yht-cdd/umbrella-pv-storyboard/raw/main/audio/Ember%20Island%26Matte%20-%20Umbrella.mp3
```

## 为什么需要 v3 提示词

v2 方案里的提示词只描述了「画面长什么样」，结果生成出来是**一个静帧 + 切字幕**：水面像贴图、雨像贴图、相机不动。

v3 把问题拆成 5 条根因并给出硬约束：

| 问题 | 根因 | v3 的解法 |
|---|---|---|
| 画面不动 | 只写静态构图 | 每个镜头强制规定相机轨迹，禁止 >2s 静止 |
| 水面假 | 自写 ShaderMaterial 平面，没有真实反射 | 必须用 `Water`/`Reflector` 真实平面反射 + 5 阶程序化法线 |
| 雨假 | 单层同速 InstancedMesh | 三层视差 + 风场 + 落水涟漪反馈，GPU 顶点驱动 |
| 画面平淡 | 没有后处理 | EffectComposer + Bloom + 自定义 Grade（色散/色调/暗角/颗粒） |
| 只有字幕在动 | 分镜表只写文字动效 | 每镜头必须填满「相机/粒子/材质光照/后处理」四格 |

配套的 `reference/threejs-water-stage/` 是一份可运行的 Three.js 场景，把上面三件最难的事（反射水面、四层粒子、后处理链）做成了可复用代码。

## 三份文档怎么用

```
v2  Umbrella_PV_方案_v2_实测校正版.md      → 时间轴（BPM / Drop / 帧号 / 频段）
v3  Prompt_v3_WebGL作品级动态规格.md       → 质感（水面反射 / 雨视差 / 后处理 / 验收阈值）
v4  动画设计_v4_贯穿物与镜头密度.md        → 编排（贯穿物 / 55 镜 / 形状接力 / 文字规则）
v5  动画设计_v5_承接与庇护.md              → 情绪（背景调研 → 把「碎裂」改成「承接」）
```

- 只用 v2：数据对，但 14 个镜头平均 20 秒，出来是「静帧 + 切字幕」
- 只用 v3：技术对，但镜头规划还是老样子，动感有上限
- 只用 v4：镜头密度够，但 DROP 段的「碎裂/霓虹/超新星」与歌曲情绪相反
- **v2 + v3 + v4 + v5**：时间轴精确、质感逼真、镜头密度足够、情绪不跑偏

v5 的依据是一次完整背景调研：Ember Island 是瑞典三人组（2017 翻唱），Matte 是洛杉矶制作人拿公开 acapella 做的 bootleg；原曲是 Rihanna 2007 年的「庇护与承诺」，Rihanna 原话「雨代表脆弱」。听众高频词是 sad / soft / pretty，最高赞评论是「如果你难过，就来站到 Ember Island 的伞下」「这首歌在**你没有朋友**的时候最扎心」。

所以判据只有一条：**让人想躲进去，就对；让人想逃开，就错。**

## 复现

```bash
# 1. 转单声道 32kHz wav
ffmpeg -i "Umbrella.mp3" -ac 1 -ar 32000 -c:a pcm_s16le umbrella_32k_mono.wav

# 2. 跑分析（需要 numpy + matplotlib）
python scripts/analyze_umbrella_v3.py   # BPM 拟合 + 段落边界
python scripts/analyze_umbrella_v4.py   # LRC 对齐验证
python scripts/analyze_umbrella_v5.py   # 终版图 + 逐字 LRC 派生
```

`scripts/` 里的路径基于脚本自身位置推导（`BASE = 仓库根目录`），把转好的 `umbrella_32k_mono.wav` 放在仓库根目录即可直接运行，输出写入 `data/`。

## 已知限制

- `umbrella_enhanced.lrc` 的逐字时间是按音节权重 + onset snap 自动推导的，衬词段（`Ella, ella, eh, eh, eh`）误差可能到 ±0.2s，进 Remotion 前建议抽检 10 行
- S12（DROP 2，53.74s）的三幕划分是建议值，实际剪辑时可能需要按 4-Bar 乐句边界微调
- BPM 79.0 由 121.5s 循环 / 40 小节反推，与 LRC 行网格拟合（81.0）和 onset 自相关（78.9）存在 ±2% 分歧，属正常范围；视觉动画建议以 LRC 行时间为准，节拍网格只用于 3D 相位

## 免责

仓库内含音频文件，仅用于结构分析验证与学习研究，歌曲版权归原作者 Ember Island、Matte 及原始词曲版权方（Rihanna / Umbrella）所有。请勿用于商业用途或二次分发。
