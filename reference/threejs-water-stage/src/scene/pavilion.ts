import * as THREE from "three";
import type { Mats } from "./materials";
import { box, glowSprite, makeLantern } from "./props";
import { makeRoof } from "./roof";

/**
 * Hexagonal double-eaved pavilion (六角重檐亭). Local origin = centre of the
 * pavilion on the stage surface. A flat face (the open front) points to +Z.
 */
export function makePavilion(M: Mats) {
  const g = new THREE.Group();
  const R = 3.9; // column circle radius (hex edge length == R)
  const apothem = R * Math.cos(Math.PI / 6);
  const hexRot = Math.PI / 6;

  const goldStrong = new THREE.MeshStandardMaterial({
    color: 0xe8b050,
    emissive: 0xc07820,
    emissiveIntensity: 0.9,
    metalness: 0.6,
    roughness: 0.35,
  });

  // ---- platform ------------------------------------------------------
  const plat = new THREE.Mesh(new THREE.CylinderGeometry(4.9, 5.05, 1.0, 6), M.stone);
  plat.rotation.y = hexRot;
  plat.position.y = 0.5;
  plat.castShadow = plat.receiveShadow = true;
  g.add(plat);
  const platTop = new THREE.Mesh(new THREE.CylinderGeometry(5.05, 5.05, 0.12, 6), goldStrong);
  platTop.rotation.y = hexRot;
  platTop.position.y = 0.97;
  g.add(platTop);
  const platBase = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.25, 0.2, 6), M.stoneLight);
  platBase.rotation.y = hexRot;
  platBase.position.y = 0.1;
  g.add(platBase);
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(4.85, 4.85, 0.06, 6),
    new THREE.MeshStandardMaterial({ color: 0x8a4a36, roughness: 0.35, metalness: 0.2, emissive: 0x5a2410, emissiveIntensity: 0.6 })
  );
  floor.rotation.y = hexRot;
  floor.position.y = 1.03;
  floor.receiveShadow = true;
  g.add(floor);

  // ---- front steps ----------------------------------------------------
  const frontZ = 5.05 * Math.cos(Math.PI / 6) - 0.1;
  const stepW = 4.4;
  for (let i = 0; i < 3; i++) {
    const top = 0.75 - i * 0.25;
    const depth = 0.6;
    const s = box(stepW, top, depth, M.stoneLight);
    s.position.set(0, top / 2, frontZ + depth * (i + 0.5));
    g.add(s);
    const nose = box(stepW, 0.05, 0.08, M.goldGlow);
    nose.position.set(0, top + 0.01, frontZ + depth * (i + 1) - 0.03);
    g.add(nose);
  }
  // Gold flanking ramps (垂带)
  const flankShape = new THREE.Shape();
  const L = 1.8 + 0.2;
  flankShape.moveTo(0, 0);
  flankShape.lineTo(L, 0);
  flankShape.lineTo(0, 1.0);
  flankShape.lineTo(0, 0);
  const flankGeo = new THREE.ExtrudeGeometry(flankShape, { depth: 0.55, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 });
  for (const sx of [-1, 1]) {
    const f = new THREE.Mesh(flankGeo, goldStrong);
    f.rotation.y = -Math.PI / 2;
    // local z extrudes toward -x after rotation
    f.position.set(sx > 0 ? stepW / 2 + 0.55 : -stepW / 2, 0, frontZ);
    f.castShadow = true;
    g.add(f);
  }

  // ---- columns, beams, fascia ----------------------------------------
  const colBase = 1.06;
  const colTop = 5.6;
  const verts: THREE.Vector3[] = [];
  for (let k = 0; k < 6; k++) {
    const th = Math.PI / 6 + (k * Math.PI) / 3;
    verts.push(new THREE.Vector3(R * Math.sin(th), 0, R * Math.cos(th)));
  }
  verts.forEach((v) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, colTop - colBase, 20), M.column);
    col.position.set(v.x, (colTop + colBase) / 2, v.z);
    col.castShadow = col.receiveShadow = true;
    g.add(col);
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.28, 16), M.stoneLight);
    plinth.position.set(v.x, colBase + 0.14, v.z);
    g.add(plinth);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.1, 16), M.gold);
    ring.position.set(v.x, colTop - 0.1, v.z);
    g.add(ring);
    // bracket set (斗拱)
    for (let i = 0; i < 3; i++) {
      const b = box(0.5 + i * 0.35, 0.16, 0.5 + i * 0.35, i === 1 ? M.gold : M.crimson);
      b.position.set(v.x, colTop + 0.1 + i * 0.17, v.z);
      b.rotation.y = Math.atan2(v.x, v.z);
      g.add(b);
    }
  });

  for (let k = 0; k < 6; k++) {
    const th = (k * Math.PI) / 3; // edge mid angle, k = 0 is front
    const mx = apothem * Math.sin(th);
    const mz = apothem * Math.cos(th);
    const e = new THREE.Group();
    e.position.set(mx, 0, mz);
    e.rotation.y = th;
    g.add(e);
    // main beams
    const beam = box(R + 0.3, 0.42, 0.34, M.crimson);
    beam.position.y = colTop + 0.2;
    e.add(beam);
    const beamGold = box(R + 0.32, 0.06, 0.38, M.gold);
    beamGold.position.y = colTop + 0.43;
    e.add(beamGold);
    const beam2 = box(R + 0.3, 0.2, 0.3, M.woodDark);
    beam2.position.y = colTop - 0.12;
    e.add(beam2);
    // hanging fascia lattice
    const fas = new THREE.Mesh(new THREE.PlaneGeometry(R - 0.45, (R - 0.45) / 4), M.lattice);
    fas.position.set(0, colTop - 0.6, 0.02);
    e.add(fas);
    const fasBack = new THREE.Mesh(new THREE.PlaneGeometry(R - 0.45, (R - 0.45) / 4), M.lattice);
    fasBack.position.set(0, colTop - 0.6, -0.02);
    fasBack.rotation.y = Math.PI;
    e.add(fasBack);

    // railings on every side except the open front
    if (k !== 0) {
      const kick = box(R - 0.3, 0.42, 0.14, M.crimson);
      kick.position.set(0, colBase + 0.24, 0);
      e.add(kick);
      const kickTrim = box(R - 0.3, 0.05, 0.18, M.gold);
      kickTrim.position.set(0, colBase + 0.47, 0);
      e.add(kickTrim);
      const lat = new THREE.Mesh(new THREE.PlaneGeometry(R - 0.5, (R - 0.5) / 4.6), M.lattice);
      lat.position.set(0, colBase + 0.95, 0);
      e.add(lat);
      const top = box(R, 0.12, 0.22, M.column);
      top.position.set(0, colBase + 1.4, 0);
      e.add(top);
      const topTrim = box(R, 0.03, 0.24, M.gold);
      topTrim.position.set(0, colBase + 1.47, 0);
      e.add(topTrim);
      // bench seat
      const seat = box(R - 0.3, 0.07, 0.4, M.woodDark);
      seat.position.set(0, colBase + 0.6, -0.26);
      e.add(seat);
    }
  }

  // ---- ceiling glow -----------------------------------------------------
  const ceil = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.2, 0.1, 6),
    new THREE.MeshStandardMaterial({ color: 0x401818, emissive: 0xff8f70, emissiveIntensity: 1.3 })
  );
  ceil.rotation.y = hexRot;
  ceil.position.y = colTop + 0.1;
  g.add(ceil);

  // ---- lower roof ------------------------------------------------------
  const roofCommon = {
    tileMat: M.tile,
    trimMat: M.gold,
    skirtMat: M.crimson,
    ridgeMat: M.tile,
    ornamentMat: M.gold,
  };
  const lower = makeRoof({
    n: 6,
    apothemEave: 5.6,
    apothemTop: 2.9,
    height: 1.9,
    lift: 1.05,
    flare: 0.1,
    skirt: 0.5,
    ...roofCommon,
  });
  lower.position.y = 6.5;
  g.add(lower);

  // ---- clerestory (lit lattice band) ----------------------------------
  const clereY = 8.35;
  const clere = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.3, 1.2, 6), M.crimson);
  clere.rotation.y = hexRot;
  clere.position.y = clereY + 0.6;
  clere.castShadow = true;
  g.add(clere);
  const paperMat = new THREE.MeshStandardMaterial({ color: 0x401808, emissive: 0xffa868, emissiveIntensity: 1.6, side: THREE.DoubleSide });
  const clereApothem = 3.3 * Math.cos(Math.PI / 6);
  for (let k = 0; k < 6; k++) {
    const th = (k * Math.PI) / 3;
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.82), paperMat);
    paper.position.set((clereApothem + 0.01) * Math.sin(th), clereY + 0.6, (clereApothem + 0.01) * Math.cos(th));
    paper.rotation.y = th;
    g.add(paper);
    const lat = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 0.82), M.lattice);
    lat.position.set((clereApothem + 0.03) * Math.sin(th), clereY + 0.6, (clereApothem + 0.03) * Math.cos(th));
    lat.rotation.y = th;
    g.add(lat);
  }

  // ---- upper roof -------------------------------------------------------
  const upper = makeRoof({
    n: 6,
    apothemEave: 4.5,
    apothemTop: 0.12,
    height: 2.8,
    lift: 1.0,
    flare: 0.12,
    skirt: 0.5,
    curvePow: 2.2,
    ...roofCommon,
  });
  upper.position.y = 9.55;
  g.add(upper);

  // ---- finial (宝顶) ----------------------------------------------------
  const fin = new THREE.Group();
  const gourd = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 12), goldStrong);
  gourd.position.y = 0.2;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.3, 10), goldStrong);
  neck.position.y = 0.5;
  const top = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), goldStrong);
  top.position.y = 0.78;
  const spike = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.7, 8), goldStrong);
  spike.position.y = 1.2;
  fin.add(gourd, neck, top, spike);
  fin.position.y = 9.55 + 2.8;
  g.add(fin);

  // ---- lanterns -----------------------------------------------------------
  // two big white lanterns on the front columns
  for (const sx of [-1, 1]) {
    const v = verts[sx < 0 ? 5 : 0];
    const lan = makeLantern(M, 0.52, 1.0, 0.35, 0xffc79a, 8);
    lan.position.set(v.x * 1.04, colTop - 1.55, v.z * 1.04);
    lan.userData.sway = true;
    g.add(lan);
  }
  // smaller ones on the other corners
  for (const k of [1, 2, 3, 4]) {
    const v = verts[k];
    const lan = makeLantern(M, 0.3, 0.6, 0.35, 0xffa070, 4);
    lan.position.set(v.x * 1.03, colTop - 1.3, v.z * 1.03);
    g.add(lan);
  }
  // central chandelier
  const chand = makeLantern(M, 0.6, 1.1, 0.5, 0xff9a70, 10);
  chand.position.set(0, colTop - 1.4, 0);
  g.add(chand);

  // glow billboard inside the pavilion
  const inner = glowSprite(M.glowTex, 0xff8a70, 12, 0.12);
  inner.position.set(0, 3.5, 0);
  g.add(inner);

  const interior = new THREE.PointLight(0xff8f78, 22, 20, 2);
  interior.position.set(0, 4.3, 0);
  g.add(interior);
  const warm = new THREE.PointLight(0xffc088, 3, 14, 2);
  warm.position.set(0, 2.0, 5.5);
  g.add(warm);

  return g;
}
