import * as THREE from "three";
import { glowSprite } from "./props";
import { makePetalTexture, makeStarTexture, mulberry32 } from "./textures";

/** Falling petals drifting through the scene */
export function makePetals(count = 520) {
  const rnd = mulberry32(5);
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count * 2);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (rnd() - 0.5) * 70;
    pos[i * 3 + 1] = rnd() * 16;
    pos[i * 3 + 2] = -24 + rnd() * 52;
    seed[i * 2] = rnd() * 10;
    seed[i * 2 + 1] = 0.4 + rnd() * 0.8;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    map: makePetalTexture(),
    color: 0xff9eb0,
    size: 0.26,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    alphaTest: 0.05,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  const update = (t: number, dt: number) => {
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      const s = seed[i * 2];
      const sp = seed[i * 2 + 1];
      let y = p.getY(i) - dt * (0.5 + sp * 0.5);
      let x = p.getX(i) + Math.sin(t * 0.6 + s) * dt * 0.7 + dt * 0.25;
      const z = p.getZ(i) + Math.cos(t * 0.5 + s * 1.3) * dt * 0.5;
      if (y < 0.3) {
        y = 14 + rnd() * 4;
        x = (rnd() - 0.5) * 70;
      }
      p.setXYZ(i, x, y, z);
    }
    p.needsUpdate = true;
  };
  return { object: pts, update };
}

/** Twinkling golden glints scattered on the water surface */
export function makeGlitter(count = 2200) {
  const rnd = mulberry32(77);
  const pos = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  const size = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    // denser near the stage and the front steps, thinning outward
    const r = Math.pow(rnd(), 0.75) * 46;
    const a = rnd() * Math.PI * 2;
    let x = Math.cos(a) * r * 1.2;
    let z = Math.sin(a) * r + 10;
    // keep glints off the stage disc itself
    const dx = x;
    const dz = z;
    if (Math.hypot(dx, dz) < 10.6 && dz < 10) {
      x *= 1.6;
      z = 10.8 + rnd() * 20;
    }
    pos[i * 3] = x;
    pos[i * 3 + 1] = 0.05;
    pos[i * 3 + 2] = z;
    phase[i] = rnd() * 100;
    size[i] = 0.4 + rnd() * 1.0;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  geo.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uTex: { value: makeStarTexture() }, uScale: { value: 600 } },
    vertexShader: /* glsl */ `
      attribute float aPhase;
      attribute float aSize;
      uniform float uTime;
      uniform float uScale;
      varying float vFlash;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float s = sin(uTime * (1.2 + fract(aPhase) * 2.2) + aPhase * 6.2831);
        float f = pow(max(s, 0.0), 6.0);
        vFlash = f;
        gl_PointSize = aSize * (0.35 + f * 1.4) * uScale / -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uTex;
      varying float vFlash;
      void main() {
        vec4 c = texture2D(uTex, gl_PointCoord);
        gl_FragColor = vec4(vec3(1.0, 0.78, 0.5) * c.rgb * (0.15 + vFlash * 3.2), c.a * (0.15 + vFlash));
      }
    `,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return { object: pts, material: mat };
}

/** Rising golden embers */
export function makeEmbers(count = 160) {
  const rnd = mulberry32(31);
  const pos = new Float32Array(count * 3);
  const spd = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * 11;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = rnd() * 9;
    pos[i * 3 + 2] = Math.sin(a) * r;
    spd[i] = 0.3 + rnd() * 0.6;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    map: makeStarTexture(),
    color: 0xffc080,
    size: 0.35,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  const update = (t: number, dt: number) => {
    const p = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      let y = p.getY(i) + dt * spd[i];
      let x = p.getX(i) + Math.sin(t * 0.8 + i) * dt * 0.3;
      const z = p.getZ(i);
      if (y > 10) {
        y = 0.8;
        x = (rnd() - 0.5) * 20;
      }
      p.setXYZ(i, x, y, z);
    }
    p.needsUpdate = true;
  };
  return { object: pts, update };
}

/** Big soft haze sprites to add depth and atmosphere */
export function makeHaze(glowTex: THREE.Texture) {
  const g = new THREE.Group();
  const spots: [number, number, number, number, number, number][] = [
    // x, y, z, size, color, opacity
    [-20, 6, -14, 40, 0xc0507a, 0.08],
    [22, 7, -15, 40, 0xc0507a, 0.08],
    [0, 4, -28, 60, 0xd8788a, 0.1],
    [0, 9, -50, 90, 0xb05a88, 0.1],
    [-40, 8, -20, 50, 0x8a4a9a, 0.08],
    [40, 8, -20, 50, 0x8a4a9a, 0.08],
    [0, 1.5, 6, 46, 0xd8607a, 0.04],
    [0, 8, -8, 28, 0xff9a90, 0.05],
  ];
  spots.forEach(([x, y, z, size, color, op]) => {
    const s = glowSprite(glowTex, color, size, op);
    s.position.set(x, y, z);
    g.add(s);
  });
  return g;
}
