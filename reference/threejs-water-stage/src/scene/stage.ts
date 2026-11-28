import * as THREE from "three";
import type { Mats } from "./materials";
import { box } from "./props";
import { makeStageTextures } from "./textures";

/** Circular red-lacquer stage with golden rim and a grand front staircase. */
export function makeStage(M: Mats) {
  const g = new THREE.Group();
  const { map, emissive } = makeStageTextures();
  const rot = Math.PI / 12; // flat edge toward +Z
  const STAGE_R = 10;
  const TOP = 0.8;

  const topMat = new THREE.MeshStandardMaterial({
    map,
    emissiveMap: emissive,
    emissive: 0xffffff,
    emissiveIntensity: 0.55,
    roughness: 0.6,
    metalness: 0.15,
  });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x6a1812, roughness: 0.5, emissive: 0x2a0806, emissiveIntensity: 1 });
  const bottomMat = new THREE.MeshStandardMaterial({ color: 0x200808 });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(STAGE_R, STAGE_R, 1.4, 12), [sideMat, topMat, bottomMat]);
  disc.rotation.y = rot;
  disc.position.y = TOP - 0.7;
  disc.receiveShadow = true;
  disc.castShadow = true;
  g.add(disc);

  // golden rim
  const goldRim = new THREE.MeshStandardMaterial({
    color: 0xf0bc58,
    emissive: 0xd88a28,
    emissiveIntensity: 0.8,
    metalness: 0.7,
    roughness: 0.3,
    side: THREE.DoubleSide,
  });
  const rimProfile = [new THREE.Vector2(9.88, TOP), new THREE.Vector2(9.88, TOP + 0.07), new THREE.Vector2(10.12, TOP + 0.07), new THREE.Vector2(10.12, 0.62)];
  const rim = new THREE.Mesh(new THREE.LatheGeometry(rimProfile, 12), goldRim);
  rim.rotation.y = rot;
  rim.castShadow = true;
  g.add(rim);
  const bandProfile = [new THREE.Vector2(10.15, 0.34), new THREE.Vector2(10.15, 0.4)];
  const band = new THREE.Mesh(new THREE.LatheGeometry(bandProfile, 12), M.goldGlow);
  band.rotation.y = rot;
  g.add(band);
  const band2 = new THREE.Mesh(new THREE.LatheGeometry([new THREE.Vector2(10.12, 0.02), new THREE.Vector2(10.12, 0.1)], 12), M.goldGlow);
  band2.rotation.y = rot;
  g.add(band2);

  // ---- grand front staircase ------------------------------------------
  const apothem = STAGE_R * Math.cos(Math.PI / 12);
  const goldStair = new THREE.MeshStandardMaterial({
    color: 0xc89040,
    emissive: 0xc07a28,
    emissiveIntensity: 0.5,
    metalness: 0.6,
    roughness: 0.35,
  });
  const stepMat = new THREE.MeshStandardMaterial({
    color: 0x8a3a22,
    roughness: 0.4,
    emissive: 0xc04a22,
    emissiveIntensity: 0.35,
  });
  const steps = 5;
  const rise = TOP / steps;
  const run = 0.62;
  for (let i = 0; i < steps; i++) {
    const top = TOP - rise * (i + 1) + 0.0;
    const h = Math.max(top + 0.8, 0.1);
    const w = 6.8;
    const s = box(w, h, run, stepMat);
    s.position.set(0, top - h / 2, apothem - 0.1 + run * (i + 0.5));
    g.add(s);
    const nose = box(w, 0.06, 0.1, goldStair);
    nose.position.set(0, top + 0.015, apothem - 0.1 + run * (i + 1) - 0.04);
    g.add(nose);
    // brighter golden strip along the riser
    const riser = box(w, rise * 0.55, 0.04, goldStair);
    riser.position.set(0, top - rise * 0.35, apothem - 0.1 + run * (i + 1) + 0.005);
    g.add(riser);
  }
  // top landing strip
  const landing = box(6.8, 0.05, 0.12, goldStair);
  landing.position.set(0, TOP + 0.02, apothem - 0.12);
  g.add(landing);

  // flanking golden walls (sloped)
  const flankLen = run * steps + 0.4;
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(flankLen, 0);
  shape.lineTo(0, TOP + 0.25);
  shape.lineTo(0, 0);
  const fg = new THREE.ExtrudeGeometry(shape, { depth: 0.4, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 });
  for (const sx of [-1, 1]) {
    const f = new THREE.Mesh(fg, goldStair);
    f.rotation.y = -Math.PI / 2;
    // extrusion runs toward -x: right flank spans 3.45..4.0, left -4.0..-3.45
    f.position.set(sx > 0 ? 3.85 : -3.45, -0.05, apothem - 0.2);
    f.castShadow = true;
    g.add(f);
  }

  // ---- glows on the water ---------------------------------------------------
  const underPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshBasicMaterial({
      map: M.glowTex,
      color: 0xff5a28,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  underPlane.rotation.x = -Math.PI / 2;
  underPlane.position.set(0, 0.08, 1);
  g.add(underPlane);
  const frontPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 12),
    new THREE.MeshBasicMaterial({
      map: M.glowTex,
      color: 0xff7a30,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  frontPlane.rotation.x = -Math.PI / 2;
  frontPlane.position.set(0, 0.1, 15.5);
  g.add(frontPlane);

  const frontLight = new THREE.PointLight(0xff8040, 18, 24, 2);
  frontLight.position.set(0, 2.2, 12.5);
  g.add(frontLight);
  const stageLight = new THREE.PointLight(0xff6a50, 5, 26, 2);
  stageLight.position.set(0, 3.2, 2);
  g.add(stageLight);

  return g;
}
