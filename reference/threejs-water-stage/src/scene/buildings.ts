import * as THREE from "three";
import type { Mats } from "./materials";
import { box, glowSprite, makeBridge, makeLampPost, makePlanter, makeTree } from "./props";
import { makeRoof } from "./roof";
import { makeGlowWallTexture, makeWindowTexture } from "./textures";

const CELL = 5.2;
const FLOOR_H = 2.6;

interface BuildingOpts {
  w: number;
  d: number;
  floors: number;
  x: number;
  z: number;
  rotY?: number;
  roofH?: number;
  shadows?: boolean;
  lanterns?: boolean;
}

export function createBuildingKit(M: Mats) {
  const winMats = [3, 8, 15, 27].map((seed, i) => {
    const tex = makeWindowTexture(seed, i === 1 ? 0.55 : 0.78);
    return new THREE.MeshStandardMaterial({
      map: tex,
      emissiveMap: tex,
      emissive: 0xffffff,
      emissiveIntensity: 0.8,
      roughness: 0.8,
    });
  });
  const wallDark = new THREE.MeshStandardMaterial({ color: 0x241216, roughness: 0.9, emissive: 0x100608, emissiveIntensity: 0.6 });
  const lanternGeo = new THREE.SphereGeometry(0.28, 12, 10);
  lanternGeo.scale(1, 1.25, 1);
  const lanternMat = new THREE.MeshStandardMaterial({ color: 0xffe0b8, emissive: 0xffb878, emissiveIntensity: 2.8 });
  const haloMat = new THREE.SpriteMaterial({
    map: M.glowTex,
    color: 0xffa868,
    transparent: true,
    opacity: 0.3,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const roofMats = {
    tileMat: M.tile,
    trimMat: M.gold,
    skirtMat: M.crimson,
    ridgeMat: M.tile,
    ornamentMat: M.gold,
  };

  function makeBuilding(o: BuildingOpts, seedIdx: number) {
    const g = new THREE.Group();
    const shadows = o.shadows ?? false;
    const wm = winMats[seedIdx % winMats.length];
    const plinthH = 1.4;
    const plinth = box(o.w + 1.2, plinthH + 0.6, o.d + 1.2, M.stone);
    plinth.position.y = plinthH / 2 - 0.3;
    plinth.castShadow = shadows;
    g.add(plinth);
    const plinthTrim = box(o.w + 1.4, 0.12, o.d + 1.4, M.gold);
    plinthTrim.position.y = plinthH;
    g.add(plinthTrim);

    let y = plinthH;
    let wl = o.w;
    let dl = o.d;
    const lanternPos: THREE.Vector3[] = [];
    for (let f = 0; f < o.floors; f++) {
      const geo = new THREE.BoxGeometry(wl, FLOOR_H, dl);
      const uv = geo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) {
        const face = Math.floor(i / 4);
        if (face === 0 || face === 1) uv.setX(i, uv.getX(i) * (dl / CELL));
        else if (face === 4 || face === 5) uv.setX(i, uv.getX(i) * (wl / CELL));
        else uv.setXY(i, 0.02, 0.02);
      }
      const wall = new THREE.Mesh(geo, [wm, wm, wallDark, wallDark, wm, wm]);
      wall.position.y = y + FLOOR_H / 2;
      wall.castShadow = shadows;
      g.add(wall);
      // corner posts
      for (const sx of [-1, 1])
        for (const sz of [-1, 1]) {
          const p = box(0.35, FLOOR_H, 0.35, M.column);
          p.position.set((sx * wl) / 2, y + FLOOR_H / 2, (sz * dl) / 2);
          g.add(p);
        }
      y += FLOOR_H;
      const last = f === o.floors - 1;
      if (!last) {
        const eave = makeRoof({
          n: 4,
          apothemEave: 1,
          apothemTop: 1,
          height: 0.7,
          lift: 0.55,
          flare: 0.08,
          skirt: 0.35,
          segPerSide: 8,
          rows: 4,
          tileRepeat: 8,
          rect: [wl / 2 + 1.4, dl / 2 + 1.4, wl / 2 - 0.2, dl / 2 - 0.2],
          ...roofMats,
        });
        eave.position.y = y;
        g.add(eave);
        for (let lx = -wl / 2 + 1.6; lx <= wl / 2 - 1.2; lx += 3.2) lanternPos.push(new THREE.Vector3(lx, y - 0.7, dl / 2 + 1.0));
        y += 0.7;
        wl -= 1.0;
        dl -= 1.0;
      } else {
        const rh = o.roofH ?? 2.8;
        const roof = makeRoof({
          n: 4,
          apothemEave: 1,
          apothemTop: 1,
          height: rh,
          lift: 1.1,
          flare: 0.12,
          skirt: 0.45,
          segPerSide: 10,
          rows: 8,
          tileRepeat: 10,
          curvePow: 1.8,
          rect: [wl / 2 + 1.8, dl / 2 + 1.8, wl * 0.3, Math.max(dl * 0.08, 0.3)],
          ...roofMats,
        });
        roof.position.y = y;
        g.add(roof);
        for (let lx = -wl / 2 + 1.6; lx <= wl / 2 - 1.2; lx += 3.2) lanternPos.push(new THREE.Vector3(lx, y - 0.8, dl / 2 + 1.2));
      }
    }

    if (o.lanterns !== false && lanternPos.length) {
      const inst = new THREE.InstancedMesh(lanternGeo, lanternMat, lanternPos.length);
      const dm = new THREE.Object3D();
      lanternPos.forEach((p, i) => {
        dm.position.copy(p);
        dm.updateMatrix();
        inst.setMatrixAt(i, dm.matrix);
        const sp = new THREE.Sprite(haloMat);
        sp.scale.set(3.4, 3.4, 1);
        sp.position.copy(p);
        g.add(sp);
      });
      g.add(inst);
    }

    g.position.set(o.x, 0, o.z);
    g.rotation.y = o.rotY ?? 0;
    return g;
  }

  return { makeBuilding };
}

/** Low pale-pink glowing hall seen through the pavilion */
function makeHall(M: Mats) {
  const g = new THREE.Group();
  const tex = makeGlowWallTexture();
  tex.repeat.set(2, 1);
  const wall = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.5, roughness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2a1418, roughness: 0.9 });
  const w = 26;
  const d = 6;
  const h = 3.4;
  const base = box(w + 1, 1.2, d + 1, M.stone);
  base.position.y = 0.2;
  g.add(base);
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [dark, dark, dark, dark, wall, wall]);
  body.position.y = 0.8 + h / 2;
  g.add(body);
  const roof = makeRoof({
    n: 4,
    apothemEave: 1,
    apothemTop: 1,
    height: 2.4,
    lift: 1.0,
    flare: 0.1,
    skirt: 0.4,
    segPerSide: 10,
    rows: 8,
    tileRepeat: 10,
    rect: [w / 2 + 1.8, d / 2 + 1.8, w * 0.32, 0.5],
    tileMat: M.tile,
    trimMat: M.gold,
    skirtMat: M.crimson,
    ridgeMat: M.tile,
    ornamentMat: M.gold,
  });
  roof.position.y = 0.8 + h;
  g.add(roof);
  const halo = glowSprite(M.glowTex, 0xffb0a8, 30, 0.2);
  halo.position.set(0, 3.2, d / 2 + 2);
  g.add(halo);
  return g;
}

export function makeEnvironment(M: Mats) {
  const env = new THREE.Group();
  const kit = createBuildingKit(M);

  // ----- distant hall -----
  const hall = makeHall(M);
  hall.position.set(0, 0, -23);
  env.add(hall);

  // ----- mid-ground buildings -----
  const mid: [number, number, number, number, number, number][] = [
    // w, d, floors, x, z, rotY
    [20, 11, 3, -36, -28, 0.12],
    [16, 10, 3, -13, -36, 0],
    [16, 10, 4, 14, -37, 0],
    [20, 11, 3, 37, -29, -0.12],
    [24, 11, 3, -52, -6, Math.PI / 2],
    [24, 11, 3, 52, -8, -Math.PI / 2],
    [11, 8, 2, -33, 5, 0.9],
    [11, 8, 2, 33, 4, -0.9],
  ];
  mid.forEach(([w, d, floors, x, z, rotY], i) => {
    env.add(kit.makeBuilding({ w, d, floors, x, z, rotY, roofH: 2.9, shadows: false }, i));
  });

  // ----- tall rear wall -----
  const rear: [number, number, number, number, number][] = [
    [30, 12, 5, -26, -58],
    [30, 12, 6, 14, -64],
    [26, 12, 5, 46, -56],
    [26, 12, 5, -58, -50],
  ];
  rear.forEach(([w, d, floors, x, z], i) => {
    env.add(kit.makeBuilding({ w, d, floors, x, z, roofH: 3.4, shadows: false }, i + 1));
  });

  // ----- red trees -----
  const trees: [number, number, number, number][] = [
    [-15.5, -10, 1.5, 4],
    [16, -11, 1.6, 9],
    [-25, -17, 1.8, 14],
    [26, -18, 1.7, 19],
    [-6.5, -18, 1.25, 22],
    [8, -19, 1.2, 31],
    [-34, -3, 1.5, 41],
    [35, -4, 1.45, 52],
  ];
  trees.forEach(([x, z, s, seed]) => {
    const pl = makePlanter(M, seed);
    pl.scale.set(s * 1.3, 1, s * 1.3);
    pl.position.set(x, 0, z);
    // remove reeds' scale distortion visually small; trunk grows from islet top
    env.add(pl);
    const t = makeTree(M, seed, s);
    t.position.set(x, 0.55, z);
    env.add(t);
  });

  // ----- lamp posts -----
  for (const sx of [-1, 1]) {
    const lamp = makeLampPost(M);
    lamp.position.set(sx * 12.8, 0, 6.5);
    env.add(lamp);
  }

  // ----- bridges -----
  const left = makeBridge(M, 30, 2.8);
  left.position.set(-9.2, 0, 2.5);
  left.rotation.y = Math.PI;
  env.add(left);
  const right = makeBridge(M, 30, 2.8);
  right.position.set(9.2, 0, 2.5);
  env.add(right);

  // ----- scattered reed islets in the water -----
  const islets: [number, number][] = [
    [-20, 14],
    [21, 12],
    [-9, -13],
    [11, -14],
    [-30, 10],
    [32, 8],
  ];
  islets.forEach(([x, z], i) => {
    const p = makePlanter(M, 100 + i);
    p.position.set(x, 0, z);
    env.add(p);
  });

  return env;
}
