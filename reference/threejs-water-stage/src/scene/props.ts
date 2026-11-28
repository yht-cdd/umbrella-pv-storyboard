import * as THREE from "three";
import type { Mats } from "./materials";
import { mulberry32 } from "./textures";

export function shadowed<T extends THREE.Object3D>(o: T, cast = true, receive = true): T {
  o.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
  return o;
}

export function box(w: number, h: number, d: number, mat: THREE.Material) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function glowSprite(tex: THREE.Texture, color: number, size: number, opacity = 0.6) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      color,
      transparent: true,
      opacity,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    })
  );
  s.scale.set(size, size, 1);
  return s;
}

/** Chinese palace lantern with halo */
export function makeLantern(M: Mats, radius = 0.4, height = 0.85, hang = 0.8, halo = 0xffb070, haloSize = 6, bodyMat?: THREE.Material) {
  const g = new THREE.Group();
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const r = radius * (0.35 + 0.65 * Math.pow(Math.sin(Math.PI * t), 0.55));
    pts.push(new THREE.Vector2(r, (t - 0.5) * height));
  }
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 24), bodyMat ?? M.lanternBody);
  g.add(body);
  const capH = height * 0.1;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.5, radius * 0.45, capH, 18), M.lanternRed);
  top.position.y = height / 2 + capH / 2 - 0.01;
  const bot = top.clone();
  bot.position.y = -height / 2 - capH / 2 + 0.01;
  g.add(top, bot);
  // ribs
  for (let i = 0; i < 3; i++) {
    const t = 0.3 + i * 0.2;
    const r = radius * (0.35 + 0.65 * Math.pow(Math.sin(Math.PI * t), 0.55)) + 0.004;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, radius * 0.025, 6, 28), M.lanternRed);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = (t - 0.5) * height;
    g.add(ring);
  }
  // tassel
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.18, height * 0.55, 8), M.lanternRed);
  tassel.rotation.x = Math.PI;
  tassel.position.y = -height / 2 - capH - height * 0.28;
  g.add(tassel);
  // rope
  if (hang > 0) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, hang, 5), M.woodDark);
    rope.position.y = height / 2 + capH + hang / 2;
    g.add(rope);
  }
  const sp = glowSprite(M.glowTex, halo, haloSize, 0.35);
  g.add(sp);
  return g;
}

/** Square stone/wood lamp with strong bloom, standing in the water */
export function makeLampPost(M: Mats) {
  const g = new THREE.Group();
  // planter base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.8, 6), M.stone);
  base.position.y = 0.05;
  g.add(base);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.14, 6), M.stoneLight);
  rim.position.y = 0.5;
  g.add(rim);
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.1, 6), new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 1 }));
  soil.position.y = 0.55;
  g.add(soil);
  const pedestal = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.35, 0.5), M.stoneLight);
  pedestal.position.y = 0.75;
  g.add(pedestal);
  const pole = box(0.16, 2.6, 0.16, M.woodDark);
  pole.position.y = 2.1;
  g.add(pole);
  // lantern box
  const lampY = 3.9;
  const core = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 1.0, 0.85),
    new THREE.MeshStandardMaterial({ color: 0xfff4e6, emissive: 0xffe0b8, emissiveIntensity: 1.9 })
  );
  core.position.y = lampY;
  g.add(core);
  const frameMat = M.woodDark;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1]) {
      const post = box(0.07, 1.1, 0.07, frameMat);
      post.position.set(sx * 0.44, lampY, sz * 0.44);
      g.add(post);
    }
  for (const y of [-0.5, 0.5, 0]) {
    const bar = box(0.95, 0.05, 0.95, frameMat);
    bar.position.y = lampY + y;
    bar.scale.set(1, y === 0 ? 0.6 : 1.4, 1);
    g.add(bar);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.5, 4), M.woodDark);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = lampY + 0.82;
  g.add(roof);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), M.gold);
  ball.position.y = lampY + 1.12;
  g.add(ball);
  const sp = glowSprite(M.glowTex, 0xffc890, 5, 0.3);
  sp.position.y = lampY;
  g.add(sp);
  const light = new THREE.PointLight(0xffb98a, 10, 24, 2);
  light.position.y = lampY;
  g.add(light);

  // water plants in the planter
  const rnd = mulberry32(11);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x3c4a2c, roughness: 0.9, emissive: 0x20100a, emissiveIntensity: 0.5 });
  for (let i = 0; i < 44; i++) {
    const a = rnd() * Math.PI * 2;
    const r = 0.3 + rnd() * 1.0;
    const h = 0.9 + rnd() * 1.1;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.035, h, 4), grassMat);
    blade.position.set(Math.cos(a) * r, 0.55 + h / 2, Math.sin(a) * r);
    blade.rotation.set((rnd() - 0.5) * 0.5, 0, (rnd() - 0.5) * 0.5);
    g.add(blade);
  }
  return shadowed(g, true, true);
}

/** Wooden bridge along +X, centred on its start edge (x=0) */
export function makeBridge(M: Mats, length = 24, width = 2.6) {
  const g = new THREE.Group();
  M.plankTex.repeat.set(length / 3, 1);
  const deck = box(length, 0.22, width, M.deck);
  deck.position.set(length / 2, 0.69, 0);
  g.add(deck);
  // under beams
  for (let x = 1; x < length; x += 2) {
    const beam = box(0.3, 0.3, width + 0.2, M.woodDark);
    beam.position.set(x, 0.38, 0);
    g.add(beam);
  }
  // piers
  for (let x = 3; x < length; x += 6) {
    for (const z of [-1, 1]) {
      const pier = box(0.35, 2.0, 0.35, M.woodDark);
      pier.position.set(x, -0.3, z * (width / 2 - 0.2));
      g.add(pier);
    }
  }
  // railings
  const latticeClone = M.lattice;
  for (const z of [-1, 1]) {
    const zz = z * (width / 2 - 0.05);
    const top = box(length, 0.1, 0.16, M.woodDark);
    top.position.set(length / 2, 1.75, zz);
    g.add(top);
    const mid = box(length, 0.07, 0.1, M.woodDark);
    mid.position.set(length / 2, 1.2, zz);
    g.add(mid);
    const low = box(length, 0.09, 0.12, M.woodDark);
    low.position.set(length / 2, 0.78, zz);
    g.add(low);
    const panelGeo = new THREE.PlaneGeometry(1.3, 0.42);
    for (let x = 0.8; x < length - 0.5; x += 1.6) {
      const p = new THREE.Mesh(panelGeo, latticeClone);
      p.position.set(x, 1.0, zz);
      g.add(p);
    }
    for (let x = 0.1; x <= length + 0.01; x += 1.6) {
      const post = box(0.2, 1.3, 0.2, M.column);
      post.position.set(x, 1.3, zz);
      g.add(post);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), M.gold);
      cap.position.set(x, 2.0, zz);
      cap.castShadow = true;
      g.add(cap);
    }
  }
  return g;
}

/** Red-leafed ornamental tree */
export function makeTree(M: Mats, seed = 1, scale = 1) {
  const rnd = mulberry32(seed);
  const g = new THREE.Group();
  const barkMat = new THREE.MeshStandardMaterial({ color: 0x2a1512, roughness: 1, emissive: 0x100608 });
  const tips: THREE.Vector3[] = [];
  const up = new THREE.Vector3(0, 1, 0);

  const branch = (from: THREE.Vector3, dir: THREE.Vector3, len: number, rad: number, depth: number) => {
    const to = from.clone().addScaledVector(dir, len);
    const geo = new THREE.CylinderGeometry(rad * 0.7, rad, len, 6);
    const m = new THREE.Mesh(geo, barkMat);
    m.position.copy(from).add(to).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(up, dir.clone().normalize());
    m.castShadow = true;
    g.add(m);
    if (depth === 0) {
      tips.push(to.clone());
      return;
    }
    const kids = depth === 3 ? 3 : 2 + (rnd() > 0.5 ? 1 : 0);
    for (let i = 0; i < kids; i++) {
      const nd = dir
        .clone()
        .add(new THREE.Vector3((rnd() - 0.5) * 1.3, 0.15 + rnd() * 0.3, (rnd() - 0.5) * 1.3))
        .normalize();
      branch(to, nd, len * (0.68 + rnd() * 0.12), rad * 0.62, depth - 1);
    }
  };
  branch(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.05, 1, 0.02).normalize(), 2.4, 0.2, 3);

  const count = 340;
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const leaves = new THREE.InstancedMesh(geo, M.leafMat, count);
  const palette = [0x8c1a2c, 0xa8232f, 0xc2323c, 0x7a1630, 0xd2545a, 0x9a2a4a].map((c) => new THREE.Color(c));
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const t = tips[Math.floor(rnd() * tips.length)];
    dummy.position.set(t.x + (rnd() - 0.5) * 2.4, t.y + (rnd() - 0.4) * 1.8, t.z + (rnd() - 0.5) * 2.4);
    const s = 0.28 + rnd() * 0.55;
    dummy.scale.set(s * (1 + rnd() * 0.5), s * 0.8, s * (1 + rnd() * 0.5));
    dummy.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    dummy.updateMatrix();
    leaves.setMatrixAt(i, dummy.matrix);
    leaves.setColorAt(i, palette[Math.floor(rnd() * palette.length)]);
  }
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  g.add(leaves);
  g.scale.setScalar(scale);
  return g;
}

/** Small rocky planter islet with reeds sitting in the water */
export function makePlanter(M: Mats, seed = 3) {
  const rnd = mulberry32(seed);
  const g = new THREE.Group();
  const rock = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.7, 0.9, 7), M.stone);
  rock.position.y = 0.1;
  g.add(rock);
  const grassMat = new THREE.MeshStandardMaterial({ color: 0x4a5632, roughness: 0.9, emissive: 0x20100a, emissiveIntensity: 0.5 });
  for (let i = 0; i < 40; i++) {
    const a = rnd() * Math.PI * 2;
    const r = rnd() * 1.1;
    const h = 0.8 + rnd() * 1.4;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.03, h, 4), grassMat);
    blade.position.set(Math.cos(a) * r, 0.55 + h / 2, Math.sin(a) * r);
    blade.rotation.set((rnd() - 0.5) * 0.6, 0, (rnd() - 0.5) * 0.6);
    g.add(blade);
  }
  return shadowed(g, true, true);
}
