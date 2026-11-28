import * as THREE from "three";

/** Small deterministic PRNG so the scene looks identical each load */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d")! };
}

function toTexture(c: HTMLCanvasElement, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/* ------------------------------------------------------------------ */
/* Stage floor: red lacquer with golden cloud-scroll projection        */
/* ------------------------------------------------------------------ */
function drawCloudCurl(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(s, s);
  ctx.beginPath();
  // a 祥云 style curl: spiral head with trailing tail
  ctx.moveTo(-60, 14);
  ctx.bezierCurveTo(-40, 14, -34, -8, -14, -8);
  ctx.bezierCurveTo(6, -8, 12, 18, -4, 18);
  ctx.bezierCurveTo(-16, 18, -16, 4, -6, 4);
  ctx.moveTo(-14, -8);
  ctx.bezierCurveTo(0, -30, 30, -26, 34, -6);
  ctx.bezierCurveTo(38, 12, 24, 20, 14, 14);
  ctx.bezierCurveTo(8, 10, 12, 2, 18, 4);
  ctx.moveTo(34, -6);
  ctx.bezierCurveTo(50, -10, 66, 0, 78, 12);
  ctx.stroke();
  ctx.restore();
}

export function makeStageTextures() {
  const S = 2048;
  const { c, ctx } = makeCanvas(S, S);
  const cx = S / 2;
  const R = S / 2;

  // base lacquer gradient
  const g = ctx.createRadialGradient(cx, cx, 0, cx, cx, R);
  g.addColorStop(0, "#ff8a50");
  g.addColorStop(0.5, "#f2603a");
  g.addColorStop(0.62, "#ff7a48");
  g.addColorStop(0.66, "#e04a2c");
  g.addColorStop(0.9, "#d03a24");
  g.addColorStop(1, "#7a1612");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);

  // soft mottled lacquer variation
  const rnd = mulberry32(7);
  for (let i = 0; i < 160; i++) {
    const x = rnd() * S;
    const y = rnd() * S;
    const r = 60 + rnd() * 220;
    const gg = ctx.createRadialGradient(x, y, 0, x, y, r);
    const light = rnd() > 0.5;
    gg.addColorStop(0, light ? "rgba(255,150,90,0.07)" : "rgba(90,10,10,0.08)");
    gg.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = gg;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // golden rings
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  const ring = (r: number, w: number, a: number) => {
    ctx.strokeStyle = `rgba(255,214,130,${a})`;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(cx, cx, r, 0, Math.PI * 2);
    ctx.stroke();
  };
  ring(R * 0.63, 14, 0.95);
  ring(R * 0.6, 4, 0.7);
  ring(R * 0.67, 4, 0.7);
  ring(R * 0.94, 10, 0.85);
  ring(R * 0.9, 3, 0.55);
  ring(R * 0.3, 5, 0.55);

  // clouds around the mid ring (between 0.67 and 0.9)
  ctx.strokeStyle = "rgba(255,224,150,0.85)";
  ctx.lineWidth = 7;
  const N = 16;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const rr = R * 0.785;
    drawCloudCurl(ctx, cx + Math.cos(a) * rr, cx + Math.sin(a) * rr, 1.55, a + Math.PI / 2);
  }
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(255,210,140,0.6)";
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * Math.PI * 2;
    const rr = R * 0.84;
    drawCloudCurl(ctx, cx + Math.cos(a) * rr, cx + Math.sin(a) * rr, 0.9, a + Math.PI / 2 + Math.PI);
  }

  // inner petal / lotus pattern
  ctx.strokeStyle = "rgba(255,225,160,0.7)";
  ctx.lineWidth = 5;
  for (let layer = 0; layer < 3; layer++) {
    const petals = 12 + layer * 4;
    const rad = R * (0.2 + layer * 0.12);
    for (let i = 0; i < petals; i++) {
      const a = (i / petals) * Math.PI * 2 + layer * 0.2;
      const x1 = cx + Math.cos(a) * rad * 0.4;
      const y1 = cx + Math.sin(a) * rad * 0.4;
      const x2 = cx + Math.cos(a) * rad;
      const y2 = cx + Math.sin(a) * rad;
      const px = -Math.sin(a) * rad * 0.22;
      const py = Math.cos(a) * rad * 0.22;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.quadraticCurveTo((x1 + x2) / 2 + px, (y1 + y2) / 2 + py, x2, y2);
      ctx.quadraticCurveTo((x1 + x2) / 2 - px, (y1 + y2) / 2 - py, x1, y1);
      ctx.stroke();
    }
  }

  // scattered small cloud flourishes in the centre field
  ctx.lineWidth = 4;
  ctx.strokeStyle = "rgba(255,220,150,0.5)";
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + 0.3;
    drawCloudCurl(ctx, cx + Math.cos(a) * R * 0.46, cx + Math.sin(a) * R * 0.46, 1.1, a);
  }

  // outer vignette burn so the rim reads deep crimson
  const vg = ctx.createRadialGradient(cx, cx, R * 0.85, cx, cx, R);
  vg.addColorStop(0, "rgba(60,0,0,0)");
  vg.addColorStop(1, "rgba(60,0,0,0.5)");
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, S, S);

  const map = toTexture(c);

  // emissive: same image but dimmed with golden lines pronounced
  const e = makeCanvas(1024, 1024);
  e.ctx.drawImage(c, 0, 0, 1024, 1024);
  e.ctx.globalCompositeOperation = "multiply";
  const eg = e.ctx.createRadialGradient(512, 512, 0, 512, 512, 512);
  eg.addColorStop(0, "#ffffff");
  eg.addColorStop(0.65, "#d8b0a0");
  eg.addColorStop(1, "#60302a");
  e.ctx.fillStyle = eg;
  e.ctx.fillRect(0, 0, 1024, 1024);
  const emissive = toTexture(e.c);
  return { map, emissive };
}

/* ------------------------------------------------------------------ */
/* Roof tiles                                                          */
/* ------------------------------------------------------------------ */
export function makeRoofTexture() {
  const { c, ctx } = makeCanvas(128, 256);
  ctx.fillStyle = "#1c2630";
  ctx.fillRect(0, 0, 128, 256);
  // semi-cylindrical tile columns
  for (let i = 0; i < 2; i++) {
    const x0 = i * 64;
    const g = ctx.createLinearGradient(x0, 0, x0 + 64, 0);
    g.addColorStop(0, "#0e151c");
    g.addColorStop(0.18, "#2e3c48");
    g.addColorStop(0.5, "#46596a");
    g.addColorStop(0.82, "#2a3743");
    g.addColorStop(1, "#0c1218");
    ctx.fillStyle = g;
    ctx.fillRect(x0, 0, 64, 256);
  }
  // tile overlaps
  for (let y = 0; y < 256; y += 32) {
    const g = ctx.createLinearGradient(0, y, 0, y + 32);
    g.addColorStop(0, "rgba(0,0,0,0.55)");
    g.addColorStop(0.2, "rgba(0,0,0,0)");
    g.addColorStop(0.9, "rgba(255,255,255,0.05)");
    g.addColorStop(1, "rgba(0,0,0,0.5)");
    ctx.fillStyle = g;
    ctx.fillRect(0, y, 128, 32);
  }
  const rnd = mulberry32(3);
  for (let i = 0; i < 300; i++) {
    ctx.fillStyle = `rgba(${rnd() > 0.5 ? "255,255,255" : "0,0,0"},${rnd() * 0.06})`;
    ctx.fillRect(rnd() * 128, rnd() * 256, 2 + rnd() * 6, 2 + rnd() * 6);
  }
  const t = toTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* ------------------------------------------------------------------ */
/* Chinese lattice (回纹) panel with transparent gaps                   */
/* ------------------------------------------------------------------ */
export function makeLatticeTexture(color = "#e9a860") {
  const { c, ctx } = makeCanvas(512, 128);
  ctx.clearRect(0, 0, 512, 128);
  ctx.strokeStyle = color;
  ctx.lineWidth = 6;
  ctx.lineCap = "square";
  // outer frame
  ctx.strokeRect(3, 3, 506, 122);
  ctx.lineWidth = 3;
  ctx.strokeRect(14, 14, 484, 100);
  // repeating 回 motifs
  const cell = 64;
  ctx.lineWidth = 5;
  for (let i = 0; i < 8; i++) {
    const x = i * cell + 12;
    const y = 24;
    const s = cell - 24;
    ctx.beginPath();
    ctx.moveTo(x, y + s);
    ctx.lineTo(x, y);
    ctx.lineTo(x + s, y);
    ctx.lineTo(x + s, y + s * 0.8);
    ctx.lineTo(x + s * 0.25, y + s * 0.8);
    ctx.lineTo(x + s * 0.25, y + s * 0.3);
    ctx.lineTo(x + s * 0.7, y + s * 0.3);
    ctx.stroke();
  }
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(14, 100);
  ctx.lineTo(498, 100);
  ctx.stroke();
  const t = toTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Window-grid facade (colour + emissive in one) */
export function makeWindowTexture(seed: number, litProb = 0.75, palette: string[] = ["#ffd89a", "#ffc680", "#ffe7c4", "#ffb98a"]) {
  const W = 512;
  const H = 256;
  const { c, ctx } = makeCanvas(W, H);
  const rnd = mulberry32(seed);
  // wall
  const wg = ctx.createLinearGradient(0, 0, 0, H);
  wg.addColorStop(0, "#2a1518");
  wg.addColorStop(1, "#1d0e12");
  ctx.fillStyle = wg;
  ctx.fillRect(0, 0, W, H);
  // timber posts + beams
  ctx.fillStyle = "#3a1c18";
  ctx.fillRect(0, 0, W, 10);
  ctx.fillRect(0, H - 14, W, 14);
  const cols = 4;
  const cw = W / cols;
  for (let i = 0; i < cols; i++) {
    const x = i * cw;
    ctx.fillStyle = "#43211b";
    ctx.fillRect(x, 0, 12, H);
    // window pane
    const lit = rnd() < litProb;
    const col = palette[Math.floor(rnd() * palette.length)];
    const px = x + 22;
    const py = 38;
    const pw = cw - 44;
    const ph = H - 84;
    if (lit) {
      const g = ctx.createLinearGradient(0, py, 0, py + ph);
      g.addColorStop(0, col);
      g.addColorStop(1, "#ff9c6a");
      ctx.fillStyle = g;
    } else {
      ctx.fillStyle = "#2b1a20";
    }
    ctx.fillRect(px, py, pw, ph);
    // lattice bars
    ctx.strokeStyle = lit ? "rgba(70,25,15,0.85)" : "rgba(10,5,8,0.9)";
    ctx.lineWidth = 3;
    const nx = 4;
    const ny = 5;
    for (let k = 1; k < nx; k++) {
      ctx.beginPath();
      ctx.moveTo(px + (pw * k) / nx, py);
      ctx.lineTo(px + (pw * k) / nx, py + ph);
      ctx.stroke();
    }
    for (let k = 1; k < ny; k++) {
      ctx.beginPath();
      ctx.moveTo(px, py + (ph * k) / ny);
      ctx.lineTo(px + pw, py + (ph * k) / ny);
      ctx.stroke();
    }
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#5a2a1e";
    ctx.strokeRect(px, py, pw, ph);
  }
  const t = toTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Big pale-pink glowing wall (the distant hall) */
export function makeGlowWallTexture() {
  const { c, ctx } = makeCanvas(512, 128);
  ctx.fillStyle = "#3a1d26";
  ctx.fillRect(0, 0, 512, 128);
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, "#fff0ec");
  g.addColorStop(1, "#ffc8c0");
  ctx.fillStyle = g;
  ctx.fillRect(8, 14, 496, 100);
  ctx.strokeStyle = "rgba(90,40,40,0.8)";
  ctx.lineWidth = 4;
  for (let i = 0; i <= 16; i++) {
    ctx.beginPath();
    ctx.moveTo(8 + i * 31, 14);
    ctx.lineTo(8 + i * 31, 114);
    ctx.stroke();
  }
  const t = toTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Wooden planks for bridge decks */
export function makePlankTexture() {
  const { c, ctx } = makeCanvas(256, 256);
  const rnd = mulberry32(21);
  for (let i = 0; i < 8; i++) {
    const v = 40 + rnd() * 25;
    ctx.fillStyle = `rgb(${v + 38},${v * 0.55 + 16},${v * 0.4 + 12})`;
    ctx.fillRect(0, i * 32, 256, 30);
    ctx.fillStyle = "rgba(0,0,0,0.6)";
    ctx.fillRect(0, i * 32 + 30, 256, 2);
    for (let k = 0; k < 14; k++) {
      ctx.fillStyle = `rgba(0,0,0,${rnd() * 0.15})`;
      ctx.fillRect(rnd() * 256, i * 32 + rnd() * 28, 30 + rnd() * 90, 1);
    }
  }
  const t = toTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/* ------------------------------------------------------------------ */
/* Soft sprites                                                        */
/* ------------------------------------------------------------------ */
export function makeGlowTexture() {
  const { c, ctx } = makeCanvas(256, 256);
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.12, "rgba(255,255,255,0.75)");
  g.addColorStop(0.35, "rgba(255,255,255,0.22)");
  g.addColorStop(0.65, "rgba(255,255,255,0.05)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return toTexture(c);
}

export function makePetalTexture() {
  const { c, ctx } = makeCanvas(64, 64);
  ctx.translate(32, 32);
  const g = ctx.createRadialGradient(0, -4, 2, 0, 0, 24);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(1, "#ffd0d8");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.bezierCurveTo(20, -18, 22, 10, 0, 24);
  ctx.bezierCurveTo(-22, 10, -20, -18, 0, -24);
  ctx.fill();
  return toTexture(c);
}

export function makeStarTexture() {
  const { c, ctx } = makeCanvas(128, 128);
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.1, "rgba(255,240,210,0.9)");
  g.addColorStop(0.3, "rgba(255,200,140,0.2)");
  g.addColorStop(1, "rgba(255,160,100,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  // cross flare
  ctx.globalCompositeOperation = "lighter";
  const h = ctx.createLinearGradient(0, 64, 128, 64);
  h.addColorStop(0, "rgba(255,230,190,0)");
  h.addColorStop(0.5, "rgba(255,240,210,0.9)");
  h.addColorStop(1, "rgba(255,230,190,0)");
  ctx.fillStyle = h;
  ctx.fillRect(0, 62, 128, 4);
  const v = ctx.createLinearGradient(64, 0, 64, 128);
  v.addColorStop(0, "rgba(255,230,190,0)");
  v.addColorStop(0.5, "rgba(255,240,210,0.9)");
  v.addColorStop(1, "rgba(255,230,190,0)");
  ctx.fillStyle = v;
  ctx.fillRect(62, 0, 4, 128);
  return toTexture(c);
}

/** Tileable water normal map from periodic value noise */
export function makeWaterNormals(size = 512) {
  const rnd = mulberry32(99);
  const octaves = [
    { f: 8, a: 1.0 },
    { f: 16, a: 0.6 },
    { f: 32, a: 0.38 },
    { f: 64, a: 0.2 },
    { f: 128, a: 0.11 },
  ];
  const lattices = octaves.map((o) => {
    const arr = new Float32Array(o.f * o.f);
    for (let i = 0; i < arr.length; i++) arr[i] = rnd();
    return arr;
  });
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const height = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let h = 0;
      octaves.forEach((o, k) => {
        const fx = (x / size) * o.f;
        const fy = (y / size) * o.f;
        const x0 = Math.floor(fx);
        const y0 = Math.floor(fy);
        const tx = smooth(fx - x0);
        const ty = smooth(fy - y0);
        const L = lattices[k];
        const xa = x0 % o.f;
        const xb = (x0 + 1) % o.f;
        const ya = y0 % o.f;
        const yb = (y0 + 1) % o.f;
        const v00 = L[ya * o.f + xa];
        const v10 = L[ya * o.f + xb];
        const v01 = L[yb * o.f + xa];
        const v11 = L[yb * o.f + xb];
        const v = (v00 * (1 - tx) + v10 * tx) * (1 - ty) + (v01 * (1 - tx) + v11 * tx) * ty;
        h += (v - 0.5) * o.a;
      });
      height[y * size + x] = h;
    }
  }
  const data = new Uint8Array(size * size * 4);
  const strength = 7.0;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const xl = height[y * size + ((x - 1 + size) % size)];
      const xr = height[y * size + ((x + 1) % size)];
      const yu = height[((y - 1 + size) % size) * size + x];
      const yd = height[((y + 1) % size) * size + x];
      let nx = (xl - xr) * strength;
      let ny = (yu - yd) * strength;
      let nz = 1;
      const l = Math.hypot(nx, ny, nz);
      nx /= l;
      ny /= l;
      nz /= l;
      const i = (y * size + x) * 4;
      data[i] = (nx * 0.5 + 0.5) * 255;
      data[i + 1] = (ny * 0.5 + 0.5) * 255;
      data[i + 2] = (nz * 0.5 + 0.5) * 255;
      data[i + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/** Gradient sky dome texture (canvas top = zenith, middle = horizon) */
export function makeSkyTexture() {
  const { c, ctx } = makeCanvas(16, 512);
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, "#100716");
  g.addColorStop(0.2, "#201030");
  g.addColorStop(0.34, "#3e2040");
  g.addColorStop(0.43, "#74405a");
  g.addColorStop(0.48, "#a8667a");
  g.addColorStop(0.5, "#c0808a");
  g.addColorStop(0.56, "#7a4a60");
  g.addColorStop(1, "#3a2030");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 512);
  return toTexture(c);
}
