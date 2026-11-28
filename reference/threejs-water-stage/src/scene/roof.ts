import * as THREE from "three";

export interface RoofOptions {
  n: number; // number of sides (6 = hexagon, 4 = rectangle)
  apothemEave: number;
  apothemTop: number;
  height: number;
  lift: number; // how much the corners curl upward
  flare: number; // how much corners extend outward
  curvePow?: number;
  segPerSide?: number;
  rows?: number;
  tileRepeat?: number;
  skirt?: number;
  tileMat: THREE.Material;
  trimMat: THREE.Material;
  skirtMat: THREE.Material;
  ridgeMat: THREE.Material;
  ornamentMat?: THREE.Material;
  /** optional rectangular footprint: [eaveHalfX, eaveHalfZ, topHalfX, topHalfZ] (use with n = 4) */
  rect?: [number, number, number, number];
}

function roofPoint(o: RoofOptions, theta: number, s: number, out: THREE.Vector3) {
  const half = Math.PI / o.n;
  const step = half * 2;
  const d = ((((theta + half) % step) + step) % step) - half;
  const c = Math.abs(d) / half; // 0 at edge mid, 1 at corner
  const A = o.rect ? 1 : THREE.MathUtils.lerp(o.apothemEave, o.apothemTop, s);
  const flare = 1 + o.flare * Math.pow(c, 2.6) * Math.pow(1 - s, 1.3);
  const R = (A / Math.cos(d)) * flare;
  const p = o.curvePow ?? 1.9;
  const y = o.height * Math.pow(s, p) + o.lift * Math.pow(c, 2.3) * Math.pow(1 - s, 2.0);
  let x = R * Math.sin(theta);
  let z = R * Math.cos(theta);
  if (o.rect) {
    x *= THREE.MathUtils.lerp(o.rect[0], o.rect[2], s);
    z *= THREE.MathUtils.lerp(o.rect[1], o.rect[3], s);
  }
  out.set(x, y, z);
  return out;
}

export function makeRoof(o: RoofOptions) {
  const group = new THREE.Group();
  const seg = o.segPerSide ?? 14;
  const rows = o.rows ?? 14;
  const total = o.n * seg;
  const tmp = new THREE.Vector3();

  // main tiled surface
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const s = j / rows;
    for (let i = 0; i <= total; i++) {
      const th = (i / total) * Math.PI * 2;
      roofPoint(o, th, s, tmp);
      pos.push(tmp.x, tmp.y, tmp.z);
      uv.push((i / total) * o.n * (o.tileRepeat ?? 5), s * 3.2);
    }
  }
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < total; i++) {
      const a = j * (total + 1) + i;
      const b = a + 1;
      const c = a + total + 1;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const surface = new THREE.Mesh(g, o.tileMat);
  surface.castShadow = true;
  surface.receiveShadow = true;
  group.add(surface);

  // ribbons that give the eave thickness (gold lip + crimson fascia)
  const ribbon = (yTop: number, yBot: number, inset: number, mat: THREE.Material) => {
    const p: number[] = [];
    const ix: number[] = [];
    for (let i = 0; i <= total; i++) {
      const th = (i / total) * Math.PI * 2;
      roofPoint(o, th, 0, tmp);
      p.push(tmp.x * inset, tmp.y + yTop, tmp.z * inset);
      p.push(tmp.x * inset, tmp.y + yBot, tmp.z * inset);
    }
    for (let i = 0; i < total; i++) {
      const a = i * 2;
      ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
    }
    const rg = new THREE.BufferGeometry();
    rg.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
    rg.setIndex(ix);
    rg.computeVertexNormals();
    const m = new THREE.Mesh(rg, mat);
    m.castShadow = true;
    return m;
  };
  const sk = o.skirt ?? 0.4;
  group.add(ribbon(0.05, -0.1, 1.0, o.trimMat));
  group.add(ribbon(-0.1, -sk, 0.985, o.skirtMat));

  // hip ridges and corner ornaments
  const half = Math.PI / o.n;
  for (let k = 0; k < o.n; k++) {
    const th = half + k * half * 2;
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j <= 20; j++) {
      const p = roofPoint(o, th, j / 20, new THREE.Vector3());
      p.y += 0.06;
      pts.push(p);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.1, 8, false), o.ridgeMat);
    tube.castShadow = true;
    group.add(tube);

    // curled tip (upswept ornament)
    const tip = pts[0].clone();
    const outward = new THREE.Vector3(tip.x, 0, tip.z).normalize();
    const tipPts = [
      tip.clone().addScaledVector(outward, -0.3),
      tip.clone(),
      tip.clone().addScaledVector(outward, 0.25).add(new THREE.Vector3(0, 0.16, 0)),
      tip.clone().addScaledVector(outward, 0.34).add(new THREE.Vector3(0, 0.5, 0)),
    ];
    const tc = new THREE.CatmullRomCurve3(tipPts);
    const tipMesh = new THREE.Mesh(new THREE.TubeGeometry(tc, 12, 0.085, 6, false), o.ornamentMat ?? o.ridgeMat);
    group.add(tipMesh);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), o.ornamentMat ?? o.ridgeMat);
    ball.position.copy(tipPts[3]);
    group.add(ball);
  }
  return group;
}
