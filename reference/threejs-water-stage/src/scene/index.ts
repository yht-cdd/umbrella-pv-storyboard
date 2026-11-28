import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { Water } from "three/examples/jsm/objects/Water.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { makeEnvironment } from "./buildings";
import { makeBunny, makeIdol } from "./characters";
import { makeEmbers, makeGlitter, makeHaze, makePetals } from "./effects";
import { createMaterials } from "./materials";
import { makePavilion } from "./pavilion";
import { makeStage } from "./stage";
import { makeSkyTexture, makeWaterNormals } from "./textures";

export interface SceneAPI {
  dispose: () => void;
  setAuto: (v: boolean) => void;
  setBloom: (v: boolean) => void;
  setPetals: (v: boolean) => void;
  resetCamera: () => void;
}

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec2 uRes;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec2 c = vUv - 0.5;
      float d = dot(c, c);
      vec2 off = c * d * 0.005;
      vec3 col;
      col.r = texture2D(tDiffuse, vUv + off).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - off).b;
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      // gentle split-tone: plum shadows, warm rose highlights
      col = mix(col, col * vec3(1.05, 0.97, 1.05), 0.7);
      col += vec3(0.010, 0.002, 0.016) * (1.0 - smoothstep(0.0, 0.6, l));
      col += vec3(0.020, 0.006, 0.0) * smoothstep(0.6, 2.0, l);
      // vignette
      float v = smoothstep(0.95, 0.2, length(c) * 1.15);
      col *= mix(0.55, 1.0, v);
      // film grain
      col += (hash(vUv * uRes + fract(uTime) * 91.7) - 0.5) * 0.018;
      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export function createScene(container: HTMLElement, onReady?: () => void): SceneAPI {
  const width = () => container.clientWidth || window.innerWidth;
  const height = () => container.clientHeight || window.innerHeight;

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(width(), height());
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.8;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = "block";
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x6a3a52, 0.0125);

  const camera = new THREE.PerspectiveCamera(38, width() / height(), 0.1, 1200);
  const HOME_POS = new THREE.Vector3(0, 4.8, 25.5);
  const HOME_TARGET = new THREE.Vector3(0, 3.9, -3);
  camera.position.copy(HOME_POS);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(HOME_TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 9;
  controls.maxDistance = 44;
  controls.minPolarAngle = Math.PI * 0.32;
  controls.maxPolarAngle = Math.PI * 0.51;
  controls.minAzimuthAngle = -1.0;
  controls.maxAzimuthAngle = 1.0;
  controls.update();

  const M = createMaterials();

  // ---- sky ------------------------------------------------------------
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(600, 32, 24),
    new THREE.MeshBasicMaterial({ map: makeSkyTexture(), side: THREE.BackSide, fog: false, depthWrite: false })
  );
  sky.renderOrder = -10;
  scene.add(sky);

  // ---- lights -----------------------------------------------------------
  scene.add(new THREE.HemisphereLight(0xb48ac8, 0x4a2430, 0.55));
  const key = new THREE.DirectionalLight(0xffb48c, 0.9);
  key.position.set(-14, 24, 22);
  key.target.position.set(0, 0, -2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -24;
  key.shadow.camera.right = 24;
  key.shadow.camera.top = 24;
  key.shadow.camera.bottom = -24;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 80;
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.05;
  scene.add(key, key.target);

  const rimL = new THREE.PointLight(0xff5a8c, 10, 40, 2);
  rimL.position.set(-16, 7, -6);
  const rimR = new THREE.PointLight(0xff6a7a, 10, 40, 2);
  rimR.position.set(16, 7, -6);
  scene.add(rimL, rimR);

  // ---- water ---------------------------------------------------------------
  const water = new Water(new THREE.PlaneGeometry(1200, 1200), {
    textureWidth: 1024,
    textureHeight: 1024,
    waterNormals: makeWaterNormals(512),
    sunDirection: new THREE.Vector3(0.1, 0.35, -1).normalize(),
    sunColor: 0xffa878,
    waterColor: 0x34162a,
    distortionScale: 2.6,
    fog: true,
    alpha: 1,
  });
  water.material.uniforms["size"].value = 3.2;
  water.rotation.x = -Math.PI / 2;
  scene.add(water);

  // ---- world --------------------------------------------------------------------
  const stage = makeStage(M);
  scene.add(stage);

  const pavilion = makePavilion(M);
  pavilion.position.set(0, 0.8, -4);
  scene.add(pavilion);
  const swayers: THREE.Object3D[] = [];
  pavilion.traverse((o: THREE.Object3D) => {
    if (o.userData.sway) swayers.push(o);
  });

  scene.add(makeEnvironment(M));
  scene.add(makeHaze(M.glowTex));

  const idol = makeIdol();
  idol.group.position.set(0, 0.8, 0.8);
  idol.group.scale.setScalar(1.3);
  scene.add(idol.group);

  const bunny = makeBunny();
  bunny.group.position.set(3.4, 0.8, 2.2);
  bunny.group.rotation.y = -0.45;
  bunny.group.scale.setScalar(1.5);
  scene.add(bunny.group);

  // spotlight on the performer
  const spot = new THREE.SpotLight(0xfff0e4, 12, 40, 0.24, 0.85, 2);
  spot.position.set(0, 15, 9);
  spot.target = idol.group;
  spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024);
  spot.shadow.bias = -0.0004;
  scene.add(spot);

  // ---- fx -----------------------------------------------------------------------------
  const petals = makePetals();
  scene.add(petals.object);
  const glitter = makeGlitter();
  scene.add(glitter.object);
  const embers = makeEmbers();
  scene.add(embers.object);

  // ---- post ------------------------------------------------------------------------------
  const rt = new THREE.WebGLRenderTarget(width(), height(), { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, rt);
  composer.setPixelRatio(renderer.getPixelRatio());
  composer.setSize(width(), height());
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(width(), height()), 0.5, 0.7, 1.0);
  composer.addPass(bloom);
  const grade = new ShaderPass(GradeShader);
  composer.addPass(grade);
  composer.addPass(new OutputPass());

  const applySize = () => {
    const w = width();
    const h = height();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    camera.aspect = w / h;
    // keep the pavilion framed on narrow screens
    camera.fov = w / h < 1.2 ? 52 : 38;
    camera.updateProjectionMatrix();
    const pr = renderer.getPixelRatio();
    grade.uniforms.uRes.value.set(w * pr, h * pr);
    glitter.material.uniforms.uScale.value = h * pr * 0.35;
  };
  applySize();
  const ro = new ResizeObserver(applySize);
  ro.observe(container);

  // ---- state ----------------------------------------------------------------------------------
  let auto = true;
  let dragging = false;
  let autoOffset = 0;
  const still = typeof location !== "undefined" && location.search.includes("still");
  let raf = 0;
  let frames = 0;
  const clock = new THREE.Clock();
  const down = () => (dragging = true);
  const up = () => (dragging = false);
  renderer.domElement.addEventListener("pointerdown", down);
  window.addEventListener("pointerup", up);

  const loop = () => {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;

    // gentle camera drift (truck + slight boom) when idle
    if (auto && !dragging) {
      const next = Math.sin(t * 0.17) * 2.4;
      const dx = next - autoOffset;
      autoOffset = next;
      camera.position.x += dx;
      controls.target.x += dx;
    } else {
      // keep the drift state consistent
    }
    controls.update();

    water.material.uniforms["time"].value += dt * 0.32;
    glitter.material.uniforms.uTime.value = t;
    grade.uniforms.uTime.value = t;
    sky.position.copy(camera.position);

    idol.update(t);
    bunny.update(t);
    swayers.forEach((s, i) => {
      s.rotation.z = Math.sin(t * 1.1 + i * 1.7) * 0.05;
      s.rotation.x = Math.cos(t * 0.9 + i) * 0.03;
    });
    if (petals.object.visible) petals.update(t, dt);
    embers.update(t, dt);
    rimL.intensity = 10 + Math.sin(t * 1.3) * 1.5;
    rimR.intensity = 10 + Math.sin(t * 1.1 + 2) * 1.5;

    composer.render();
    frames++;
    if (frames === 3) onReady?.();
    if (still && frames >= 3) {
      cancelAnimationFrame(raf);
      (window as unknown as { __still?: boolean }).__still = true;
    }
  };
  loop();

  return {
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      controls.dispose();
      composer.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) container.removeChild(renderer.domElement);
    },
    setAuto(v) {
      auto = v;
    },
    setBloom(v) {
      bloom.enabled = v;
    },
    setPetals(v) {
      petals.object.visible = v;
    },
    resetCamera() {
      camera.position.copy(HOME_POS);
      controls.target.copy(HOME_TARGET);
      autoOffset = 0;
      controls.update();
    },
  };
}
