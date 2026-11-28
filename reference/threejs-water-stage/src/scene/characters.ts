import * as THREE from "three";

function m(color: number, em = 0.04, rough = 0.55) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, emissive: color, emissiveIntensity: em });
}

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, mat);
  o.position.set(x, y, z);
  o.castShadow = true;
  o.receiveShadow = true;
  return o;
}

export interface Performer {
  group: THREE.Group;
  update: (t: number) => void;
}

/** The stylised idol: lavender hair, bunny ears, blue-white dress with red sash */
export function makeIdol(): Performer {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const skin = m(0xffe2d6, 0.25, 0.5);
  const hairMat = m(0xe9e2f6, 0.28, 0.45);
  const hairShade = m(0xc9bde6, 0.2, 0.5);
  const white = m(0xf3f6ff, 0.22);
  const paleBlue = m(0xcfe8f8, 0.3);
  const red = m(0xc8263c, 0.35);
  const purple = m(0x7a4ad2, 0.35);
  const gold = new THREE.MeshStandardMaterial({ color: 0xf0c060, emissive: 0xc08020, emissiveIntensity: 0.8, metalness: 0.7, roughness: 0.3 });
  const pink = m(0xffa6c0, 0.4);

  // ---- legs --------------------------------------------------------------
  const legs: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.095, 1.05, 0);
    leg.add(mesh(new THREE.CylinderGeometry(0.058, 0.045, 0.7, 12), skin, 0, -0.35, 0));
    const boot = mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.3, 12), purple, 0, -0.85, 0);
    leg.add(boot);
    const foot = mesh(new THREE.SphereGeometry(0.07, 12, 10), purple, 0, -0.99, 0.045);
    foot.scale.set(1, 0.7, 1.7);
    leg.add(foot);
    const cuff = mesh(new THREE.TorusGeometry(0.058, 0.014, 6, 16), gold, 0, -0.71, 0);
    cuff.rotation.x = Math.PI / 2;
    leg.add(cuff);
    body.add(leg);
    legs.push(leg);
  }

  // ---- skirt -------------------------------------------------------------
  const skirt = new THREE.Group();
  skirt.position.y = 1.1;
  const lower = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.16, 0.05),
      new THREE.Vector2(0.28, -0.06),
      new THREE.Vector2(0.42, -0.2),
      new THREE.Vector2(0.47, -0.3),
    ],
    32
  );
  skirt.add(mesh(lower, new THREE.MeshStandardMaterial({ color: 0xa9d4f0, emissive: 0xa9d4f0, emissiveIntensity: 0.3, roughness: 0.5, side: THREE.DoubleSide })));
  const upper = new THREE.LatheGeometry(
    [new THREE.Vector2(0.15, 0.06), new THREE.Vector2(0.24, 0.0), new THREE.Vector2(0.33, -0.12), new THREE.Vector2(0.36, -0.18)],
    32
  );
  skirt.add(mesh(upper, new THREE.MeshStandardMaterial({ color: 0xf6f4ff, emissive: 0xf6f4ff, emissiveIntensity: 0.3, roughness: 0.5, side: THREE.DoubleSide })));
  const trim = mesh(new THREE.TorusGeometry(0.47, 0.014, 6, 40), purple, 0, -0.3, 0);
  trim.rotation.x = Math.PI / 2;
  skirt.add(trim);
  // purple hip drapes
  for (const sx of [-1, 1]) {
    const drape = mesh(new THREE.ConeGeometry(0.1, 0.62, 8), purple, sx * 0.34, -0.3, -0.03);
    drape.rotation.z = sx * 0.28;
    drape.scale.set(1, 1, 0.45);
    drape.rotation.x = Math.PI;
    skirt.add(drape);
  }
  body.add(skirt);

  // ---- torso ---------------------------------------------------------------
  const torso = new THREE.Group();
  torso.position.y = 1.15;
  const chest = mesh(new THREE.CapsuleGeometry(0.115, 0.26, 6, 14), white, 0, 0.22, 0);
  chest.scale.set(1.15, 1, 0.85);
  torso.add(chest);
  const sash = mesh(new THREE.TorusGeometry(0.115, 0.03, 8, 20), red, 0, 0.05, 0);
  sash.rotation.x = Math.PI / 2;
  sash.scale.set(1.15, 0.85, 1);
  torso.add(sash);
  // bow on chest
  for (const sx of [-1, 1]) {
    const w = mesh(new THREE.ConeGeometry(0.07, 0.15, 3), red, sx * 0.075, 0.33, 0.115);
    w.rotation.z = sx * -Math.PI / 2;
    torso.add(w);
  }
  torso.add(mesh(new THREE.SphereGeometry(0.03, 10, 8), gold, 0, 0.33, 0.125));
  // red/gold ribbons down the front
  for (const sx of [-1, 1]) {
    const rib = mesh(new THREE.BoxGeometry(0.035, 0.28, 0.01), red, sx * 0.04, 0.12, 0.12);
    rib.rotation.z = sx * 0.1;
    torso.add(rib);
  }
  // collar & neck
  torso.add(mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.1, 10), skin, 0, 0.5, 0));
  const collar = mesh(new THREE.TorusGeometry(0.065, 0.016, 6, 16), pink, 0, 0.46, 0);
  collar.rotation.x = Math.PI / 2;
  torso.add(collar);
  body.add(torso);

  // ---- arms -----------------------------------------------------------------
  const arms: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(sx * 0.17, 1.58, 0);
    const upperArm = mesh(new THREE.CapsuleGeometry(0.035, 0.22, 4, 8), skin, 0, -0.14, 0);
    arm.add(upperArm);
    const sleeve = mesh(new THREE.ConeGeometry(0.1, 0.24, 14, 1, true), paleBlue, 0, -0.2, 0);
    sleeve.rotation.x = Math.PI;
    (sleeve.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
    arm.add(sleeve);
    const fore = new THREE.Group();
    fore.position.y = -0.3;
    fore.add(mesh(new THREE.CapsuleGeometry(0.03, 0.2, 4, 8), skin, 0, -0.12, 0));
    fore.add(mesh(new THREE.SphereGeometry(0.04, 10, 8), skin, 0, -0.27, 0));
    arm.add(fore);
    arm.userData.fore = fore;
    body.add(arm);
    arms.push(arm);
  }

  // ---- head -----------------------------------------------------------------
  const head = new THREE.Group();
  head.position.y = 1.78;
  const face = mesh(new THREE.SphereGeometry(0.17, 28, 22), skin);
  face.scale.set(1, 1.0, 0.95);
  head.add(face);
  // eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x5b3fa8, emissive: 0x3a2090, emissiveIntensity: 0.7, roughness: 0.2 });
  for (const sx of [-1, 1]) {
    const eye = mesh(new THREE.SphereGeometry(0.034, 14, 12), eyeMat, sx * 0.068, -0.012, 0.15);
    eye.scale.set(0.9, 1.35, 0.35);
    head.add(eye);
    const hl = mesh(new THREE.SphereGeometry(0.01, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), sx * 0.062, 0.012, 0.162);
    head.add(hl);
    const blush = mesh(new THREE.CircleGeometry(0.03, 14), new THREE.MeshBasicMaterial({ color: 0xff9aa8, transparent: true, opacity: 0.45 }), sx * 0.1, -0.06, 0.14);
    blush.rotation.y = sx * 0.55;
    head.add(blush);
    const brow = mesh(new THREE.BoxGeometry(0.04, 0.006, 0.006), hairShade, sx * 0.07, 0.045, 0.158);
    brow.rotation.z = sx * -0.12;
    head.add(brow);
  }
  const mouth = mesh(new THREE.SphereGeometry(0.014, 8, 8), m(0xe0606e, 0.3), 0, -0.07, 0.16);
  mouth.scale.set(1.5, 0.7, 0.5);
  head.add(mouth);

  // hair
  const back = mesh(new THREE.SphereGeometry(0.205, 28, 22), hairMat, 0, 0.02, -0.035);
  back.scale.set(1.05, 1.08, 1.0);
  head.add(back);
  // bangs
  for (let i = -3; i <= 3; i++) {
    const b = mesh(new THREE.SphereGeometry(0.06, 12, 10), hairMat, i * 0.05, 0.1 - Math.abs(i) * 0.008, 0.125 - Math.abs(i) * 0.012);
    b.scale.set(0.75, 1.55, 0.6);
    b.rotation.z = -i * 0.12;
    head.add(b);
  }
  // side locks
  const locks: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    const lock = mesh(new THREE.CapsuleGeometry(0.035, 0.34, 4, 8), hairMat, sx * 0.18, -0.12, 0.06);
    lock.rotation.z = sx * 0.08;
    head.add(lock);
    locks.push(lock);
  }
  // twin tails with purple tips
  const tails: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const tail = new THREE.Group();
    tail.position.set(sx * 0.19, 0.02, -0.07);
    const tl = mesh(new THREE.CapsuleGeometry(0.06, 0.6, 5, 10), hairMat, 0, -0.35, 0);
    tl.scale.set(1, 1, 0.8);
    tail.add(tl);
    const tip = mesh(new THREE.SphereGeometry(0.06, 10, 8), m(0xb08ae6, 0.35), 0, -0.72, 0);
    tip.scale.set(0.9, 1.4, 0.8);
    tail.add(tip);
    head.add(tail);
    tails.push(tail);
    const bow = mesh(new THREE.OctahedronGeometry(0.05), pink, sx * 0.19, 0.05, -0.07);
    bow.scale.set(1.4, 0.8, 0.8);
    head.add(bow);
  }
  // bunny ears
  const ears: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(sx * 0.075, 0.17, -0.01);
    ear.rotation.z = sx * -0.14;
    ear.rotation.x = -0.1;
    const outer = mesh(new THREE.CapsuleGeometry(0.052, 0.3, 5, 12), hairMat, 0, 0.19, 0);
    outer.scale.set(1, 1, 0.55);
    ear.add(outer);
    const inner = mesh(new THREE.CapsuleGeometry(0.03, 0.24, 4, 10), m(0xffb6cc, 0.5), 0, 0.19, 0.016);
    inner.scale.set(1, 1, 0.4);
    ear.add(inner);
    head.add(ear);
    ears.push(ear);
  }
  // golden hairpin
  const pin = mesh(new THREE.OctahedronGeometry(0.03), gold, 0.11, 0.12, 0.13);
  head.add(pin);
  body.add(head);

  // little glowing orb held in front (the golden ornament in the screenshot)
  const orb = mesh(new THREE.SphereGeometry(0.05, 12, 12), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: 0xffd080, emissiveIntensity: 1.4 }), 0, 1.35, 0.22);
  body.add(orb);

  root.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) o.castShadow = true;
  });

  const update = (t: number) => {
    const beat = t * 3.1;
    const bob = Math.abs(Math.sin(beat)) * 0.045;
    body.position.y = bob;
    body.rotation.z = Math.sin(beat) * 0.04;
    body.rotation.y = Math.sin(t * 0.9) * 0.28;
    head.rotation.z = Math.sin(beat + 0.7) * 0.07;
    head.rotation.x = Math.sin(beat * 0.5) * 0.04;
    skirt.rotation.z = Math.sin(beat + 1.2) * 0.05;
    skirt.scale.set(1 + Math.sin(beat * 2) * 0.02, 1, 1 + Math.sin(beat * 2) * 0.02);
    arms[0].rotation.z = 0.35 + Math.sin(beat) * 0.18;
    arms[0].rotation.x = Math.sin(beat * 0.5) * 0.2;
    arms[1].rotation.z = -(0.35 + Math.sin(beat + Math.PI) * 0.18);
    arms[1].rotation.x = Math.sin(beat * 0.5 + 1) * 0.2;
    (arms[0].userData.fore as THREE.Group).rotation.x = -0.5 + Math.sin(beat) * 0.2;
    (arms[1].userData.fore as THREE.Group).rotation.x = -0.4 + Math.sin(beat + 1) * 0.2;
    legs[0].rotation.x = Math.sin(beat * 0.5) * 0.07;
    legs[1].rotation.x = -Math.sin(beat * 0.5) * 0.07;
    tails.forEach((tl, i) => {
      tl.rotation.z = (i === 0 ? -1 : 1) * (0.1 + Math.sin(beat + i) * 0.1);
      tl.rotation.x = Math.sin(beat * 0.7 + i * 1.3) * 0.12;
    });
    locks.forEach((l, i) => {
      l.rotation.x = Math.sin(beat + i) * 0.05;
    });
    ears.forEach((e, i) => {
      e.rotation.x = -0.1 + Math.sin(beat * 1.3 + i * 0.8) * 0.12;
    });
    orb.position.y = 1.35 + Math.sin(t * 2) * 0.02;
  };
  return { group: root, update };
}

/** The little white bunny mascot with a dark cape */
export function makeBunny(): Performer {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const white = m(0xf6f4ff, 0.3, 0.6);
  const dark = m(0x1a1420, 0.1, 0.7);
  const pink = m(0xffa6bd, 0.5);

  const torso = mesh(new THREE.SphereGeometry(0.2, 18, 16), white, 0, 0.3, 0);
  torso.scale.set(1, 1.2, 0.9);
  body.add(torso);
  const head = new THREE.Group();
  head.position.y = 0.66;
  const skull = mesh(new THREE.SphereGeometry(0.2, 20, 16), white);
  skull.scale.set(1.12, 0.95, 1);
  head.add(skull);
  for (const sx of [-1, 1]) {
    head.add(mesh(new THREE.SphereGeometry(0.022, 8, 8), dark, sx * 0.075, 0.0, 0.18));
    const cheek = mesh(new THREE.CircleGeometry(0.03, 12), new THREE.MeshBasicMaterial({ color: 0xffa0b4, transparent: true, opacity: 0.55 }), sx * 0.12, -0.04, 0.16);
    cheek.rotation.y = sx * 0.6;
    head.add(cheek);
    const ear = new THREE.Group();
    ear.position.set(sx * 0.09, 0.15, 0);
    ear.rotation.z = sx * -0.22;
    const o = mesh(new THREE.CapsuleGeometry(0.045, 0.28, 4, 10), white, 0, 0.18, 0);
    o.scale.set(1, 1, 0.6);
    ear.add(o);
    const inn = mesh(new THREE.CapsuleGeometry(0.025, 0.2, 4, 8), pink, 0, 0.18, 0.012);
    inn.scale.set(1, 1, 0.4);
    ear.add(inn);
    ear.userData.side = sx;
    head.add(ear);
  }
  head.add(mesh(new THREE.SphereGeometry(0.018, 8, 8), pink, 0, -0.03, 0.2));
  body.add(head);
  for (const sx of [-1, 1]) {
    const arm = mesh(new THREE.CapsuleGeometry(0.04, 0.1, 4, 8), white, sx * 0.2, 0.34, 0.02);
    arm.rotation.z = sx * 0.6;
    arm.name = sx < 0 ? "armL" : "armR";
    body.add(arm);
    body.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), white, sx * 0.09, 0.07, 0.04));
  }
  // dark cape
  const cape = mesh(
    new THREE.ConeGeometry(0.28, 0.5, 14, 1, true, Math.PI * 0.55, Math.PI * 0.9),
    new THREE.MeshStandardMaterial({ color: 0x15101c, roughness: 0.8, side: THREE.DoubleSide }),
    0,
    0.36,
    -0.12
  );
  body.add(cape);
  const tail = mesh(new THREE.SphereGeometry(0.06, 8, 8), white, 0, 0.14, -0.2);
  body.add(tail);

  const update = (t: number) => {
    const b = t * 3.1 + 1.5;
    body.position.y = Math.abs(Math.sin(b)) * 0.07;
    body.rotation.z = Math.sin(b) * 0.06;
    head.rotation.z = Math.sin(b + 1) * 0.1;
    head.children.forEach((c) => {
      if (c.userData.side) c.rotation.x = Math.sin(b * 1.4 + c.userData.side) * 0.15;
    });
    const aL = body.getObjectByName("armL");
    const aR = body.getObjectByName("armR");
    if (aL) aL.rotation.z = -0.6 - Math.sin(b) * 0.4;
    if (aR) aR.rotation.z = 0.6 + Math.sin(b + 2) * 0.4;
  };
  return { group: root, update };
}
