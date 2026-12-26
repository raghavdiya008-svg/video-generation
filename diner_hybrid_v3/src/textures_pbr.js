/**
 * Procedural Canvas PBR Texture Generators (albedo + Sobel normalMap + roughnessMap).
 * Zero black outlines on any 3D surface — warm stylized-painterly sunlit aesthetic!
 */
import * as THREE from 'three';

function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

function hash2(ix, iy, seed = 1337) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise2D(x, y, seed = 1337) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed), b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed), d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x, y, oct = 4, seed = 1337) {
  let v = 0, a = 0.5, f = 1, norm = 0;
  for (let i = 0; i < oct; i++) {
    v += noise2D(x * f, y * f, seed + i * 37) * a;
    norm += a; a *= 0.5; f *= 2.02;
  }
  return v / norm;
}

function toTex(c, isColor = true, repeat = [1, 1]) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

function heightToNormal(hC, strength = 1.6, repeat = [1, 1]) {
  const w = hC.width, h = hC.height;
  const src = hC.getContext('2d').getImageData(0, 0, w, h).data;
  const out = mkCanvas(w, h);
  const octx = out.getContext('2d');
  const oimg = octx.createImageData(w, h);
  const dst = oimg.data;
  const at = (x, y) => src[((((y % h) + h) % h) * w + (((x % w) + w) % w)) * 4] / 255;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y - 1) + 2 * at(x + 1, y) + at(x + 1, y + 1) - (at(x - 1, y - 1) + 2 * at(x - 1, y) + at(x - 1, y + 1))) * strength;
      const dy = (at(x - 1, y + 1) + 2 * at(x, y + 1) + at(x + 1, y + 1) - (at(x - 1, y - 1) + 2 * at(x, y - 1) + at(x + 1, y - 1))) * strength;
      const inv = 1 / Math.hypot(dx, dy, 1);
      const i = (y * w + x) * 4;
      dst[i] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  octx.putImageData(oimg, 0, 0);
  return toTex(out, false, repeat);
}

/** Warm weathered wooden boardwalk planks (visible grain, plank seams, golden specular sheen!) */
export function createBoardwalkPBR(repeat = [2.2, 2.8], planks = 6) {
  const s = 512;
  const c = mkCanvas(s, s), hC = mkCanvas(s, s), rC = mkCanvas(s, s);
  const ctx = c.getContext('2d'), hCtx = hC.getContext('2d'), rCtx = rC.getContext('2d');
  const img = ctx.createImageData(s, s), hImg = hCtx.createImageData(s, s), rImg = rCtx.createImageData(s, s);

  for (let y = 0; y < s; y++) {
    const pIdx = Math.floor((y / s) * planks);
    const localY = ((y / s) * planks) % 1;
    const edgeDist = Math.min(localY, 1 - localY);
    const seam = Math.min(1, edgeDist * 22);
    const tone = 0.88 + hash2(pIdx, 19, 307) * 0.24;
    const warmShift = (hash2(pIdx, 5, 199) - 0.5) * 18;
    const jointX = (0.25 + hash2(pIdx, 11, 89) * 0.52) * s;

    for (let x = 0; x < s; x++) {
      const warp = fbm((x + pIdx * 91) / 88, y / 20, 3, 409) * 2.2;
      const grain = 0.5 + 0.5 * Math.sin(y * 0.22 + warp * 5.0);
      const streak = fbm((x + pIdx * 57) / 110, y / 4.2, 2, 431);
      const knot = Math.max(0, 1 - Math.hypot((x - (pIdx * 113 + 90) % s) / 28, (localY - 0.5) / 0.28));
      const wood = (grain * 0.52 + streak * 0.48) * (1 - knot * 0.35);
      const jDist = Math.abs(x - jointX);
      const jGroove = jDist < 4 ? jDist / 4 : 1;
      const shade = (0.76 + wood * 0.34) * tone * (0.42 + 0.58 * seam) * (0.55 + 0.45 * jGroove);

      const i = (y * s + x) * 4;
      img.data[i] = Math.min(255, Math.max(0, Math.round((204 + warmShift) * shade)));
      img.data[i + 1] = Math.min(255, Math.max(0, Math.round((142 + warmShift * 0.5) * shade)));
      img.data[i + 2] = Math.min(255, Math.max(0, Math.round(78 * shade)));
      img.data[i + 3] = 255;

      const hv = Math.round((wood * 0.65 + 0.35) * seam * jGroove * 255);
      hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = hv; hImg.data[i + 3] = 255;

      // Golden satin sheen on raised wood fibers (110..185), matte in seams (230)
      const rv = Math.round(108 + (1 - wood) * 62 + (1 - seam) * 58);
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = Math.min(255, rv); rImg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0); hCtx.putImageData(hImg, 0, 0); rCtx.putImageData(rImg, 0, 0);
  return { map: toTex(c, true, repeat), normalMap: heightToNormal(hC, 2.0, repeat), roughnessMap: toTex(rC, false, repeat) };
}

/** Smooth sunlit fine-grain street asphalt PBR (zero coarse gravel/stucco look!) */
export function createAsphaltPBR(repeat = [5, 4]) {
  const s = 512;
  const c = mkCanvas(s, s), hC = mkCanvas(s, s), rC = mkCanvas(s, s);
  const ctx = c.getContext('2d'), hCtx = hC.getContext('2d'), rCtx = rC.getContext('2d');
  const img = ctx.createImageData(s, s), hImg = hCtx.createImageData(s, s), rImg = rCtx.createImageData(s, s);
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const macro = fbm(x / 72, y / 72, 3, 511);
      const peb = hash2(x, y, 719);
      const fine = fbm(x / 8.5, y / 8.5, 2, 727);
      const v = 0.86 + (macro - 0.5) * 0.14 + (fine - 0.5) * 0.08 + (peb - 0.5) * 0.07;
      const i = (y * s + x) * 4;
      img.data[i] = Math.min(255, Math.max(0, Math.round(142 * v)));
      img.data[i + 1] = Math.min(255, Math.max(0, Math.round(134 * v)));
      img.data[i + 2] = Math.min(255, Math.max(0, Math.round(122 * v)));
      img.data[i + 3] = 255;
      const hv = Math.round(Math.min(1, Math.max(0, 0.45 + (fine - 0.5) * 0.28 + (peb - 0.5) * 0.18)) * 255);
      hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = hv; hImg.data[i + 3] = 255;
      const rv = Math.round(176 + (1 - macro) * 34 + (1 - peb) * 14);
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rv; rImg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0); hCtx.putImageData(hImg, 0, 0); rCtx.putImageData(rImg, 0, 0);
  return { map: toTex(c, true, repeat), normalMap: heightToNormal(hC, 0.35, repeat), roughnessMap: toTex(rC, false, repeat) };
}

/** Warm stylized terracotta brick PBR with optional mild distance blur for crisp foreground separation! */
export function createTerracottaBrickPBR(repeat = [2.2, 3.0], baseRGB = [196, 114, 72], blurPx = 0) {
  const s = 512;
  const c = mkCanvas(s, s), hC = mkCanvas(s, s), rC = mkCanvas(s, s);
  const ctx = c.getContext('2d'), hCtx = hC.getContext('2d'), rCtx = rC.getContext('2d');
  const img = ctx.createImageData(s, s), hImg = hCtx.createImageData(s, s), rImg = rCtx.createImageData(s, s);
  const rows = 14, cols = 6;
  const bh = s / rows, bw = s / cols;

  for (let y = 0; y < s; y++) {
    const r = Math.floor(y / bh);
    const ry = (y % bh) / bh;
    const off = (r % 2) * 0.5;
    for (let x = 0; x < s; x++) {
      const fx = ((x / bw) + off) % cols;
      const col = Math.floor(fx);
      const rx = fx % 1;
      const isMortar = ry < 0.12 || ry > 0.94 || rx < 0.05 || rx > 0.97;
      const brickTint = 0.80 + hash2(col + r * 13, r, 919) * 0.36;
      const grain = fbm(x / 16, y / 12, 3, 941);
      const i = (y * s + x) * 4;
      if (isMortar) {
        const mv = 0.82 + grain * 0.18;
        img.data[i] = Math.round(182 * mv);
        img.data[i + 1] = Math.round(162 * mv);
        img.data[i + 2] = Math.round(138 * mv);
        hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = 42;
        rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = 248;
      } else {
        const sh = brickTint * (0.82 + grain * 0.32);
        img.data[i] = Math.min(255, Math.round(baseRGB[0] * sh));
        img.data[i + 1] = Math.min(255, Math.round(baseRGB[1] * sh));
        img.data[i + 2] = Math.min(255, Math.round(baseRGB[2] * sh));
        const hv = Math.round((0.76 + grain * 0.24) * 255);
        hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = hv;
        rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = Math.round(186 + (1 - grain) * 44);
      }
      img.data[i + 3] = hImg.data[i + 3] = rImg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0); hCtx.putImageData(hImg, 0, 0); rCtx.putImageData(rImg, 0, 0);
  let outC = c;
  if (blurPx > 0) {
    outC = mkCanvas(s, s);
    const bCtx = outC.getContext('2d');
    bCtx.filter = `blur(${blurPx}px)`;
    bCtx.drawImage(c, 0, 0);
  }
  return { map: toTex(outC, true, repeat), normalMap: heightToNormal(hC, blurPx > 0 ? 1.2 : 2.5, repeat), roughnessMap: toTex(rC, false, repeat) };
}

/** Subtle concrete sidewalk PBR */
export function createConcretePBR(repeat = [4, 2]) {
  const s = 512;
  const c = mkCanvas(s, s), hC = mkCanvas(s, s), rC = mkCanvas(s, s);
  const ctx = c.getContext('2d'), hCtx = hC.getContext('2d'), rCtx = rC.getContext('2d');
  const img = ctx.createImageData(s, s), hImg = hCtx.createImageData(s, s), rImg = rCtx.createImageData(s, s);
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const n = fbm(x / 36, y / 36, 4, 613);
      const fine = hash2(x, y, 617);
      const seam = (x % 256 < 3) ? 0.72 : 1.0;
      const v = (0.86 + n * 0.18 + (fine - 0.5) * 0.08) * seam;
      const i = (y * s + x) * 4;
      img.data[i] = Math.round(202 * v);
      img.data[i + 1] = Math.round(192 * v);
      img.data[i + 2] = Math.round(176 * v);
      img.data[i + 3] = 255;
      const hv = Math.round((n * 0.7 + fine * 0.3) * seam * 255);
      hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = hv; hImg.data[i + 3] = 255;
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = 216; rImg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0); hCtx.putImageData(hImg, 0, 0); rCtx.putImageData(rImg, 0, 0);
  return { map: toTex(c, true, repeat), normalMap: heightToNormal(hC, 0.9, repeat), roughnessMap: toTex(rC, false, repeat) };
}

/** Soft, fuller layered volumetric sunlit cloud sprite (crisp golden tops, cool pale-blue undersides!) */
export function createVolumetricCloudTex() {
  const w = 1024, h = 512;
  const c = mkCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const puffs = [
    [165, 355, 108], [295, 285, 148], [450, 200, 185], [585, 232, 168],
    [725, 288, 142], [855, 352, 105], [475, 345, 162], [320, 360, 132], [655, 355, 138],
  ];
  // Cool pale-blue soft shadowed underside puffs
  for (const [px, py, r] of puffs) {
    const g = ctx.createRadialGradient(px, py + r * 0.28, r * 0.14, px, py + 28, r * 1.15);
    g.addColorStop(0.0, 'rgba(154, 186, 206, 0.88)');
    g.addColorStop(0.65, 'rgba(182, 204, 214, 0.56)');
    g.addColorStop(1.0, 'rgba(182, 204, 214, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(px, py + 28, r * 1.15, 0, Math.PI * 2); ctx.fill();
  }
  // Crisp golden sunlit cloud tops & rims!
  for (const [px, py, r] of puffs) {
    const g = ctx.createRadialGradient(px + r * 0.22, py - r * 0.36, r * 0.08, px, py - 10, r * 0.98);
    g.addColorStop(0.0, 'rgba(255, 253, 238, 1.0)');
    g.addColorStop(0.50, 'rgba(255, 240, 204, 0.92)');
    g.addColorStop(0.84, 'rgba(235, 224, 206, 0.32)');
    g.addColorStop(1.0, 'rgba(235, 224, 206, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(px, py - 10, r * 0.98, 0, Math.PI * 2); ctx.fill();
  }
  let outCloud = c;
  outCloud = mkCanvas(w, h);
  const bCtx = outCloud.getContext('2d');
  bCtx.filter = 'blur(1.5px)';
  bCtx.drawImage(c, 0, 0);
  return toTex(outCloud, true, [1, 1]);
}

/** Wooden A-frame chalkboard menu sign texture */
export function createChalkboardTex() {
  const w = 256, h = 384;
  const c = mkCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#36443d'; ctx.fillRect(0, 0, w, h);
  // Subtle chalk smudge
  const g = ctx.createRadialGradient(128, 180, 12, 128, 180, 180);
  g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(242,232,208,0.68)'; ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  // Stylized chalk menu scribbles & tiny coffee doodle (no readable text!)
  ctx.strokeStyle = '#f4ead2'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.roundRect(96, 66, 64, 54, 10); ctx.stroke();
  ctx.beginPath(); ctx.arc(166, 92, 14, -Math.PI * 0.45, Math.PI * 0.45); ctx.stroke();
  for (const [y, len] of [[168, 120], [208, 150], [248, 105], [288, 138], [322, 92]]) {
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(46, y); ctx.lineTo(46 + len, y); ctx.stroke();
  }
  return toTex(c, true, [1, 1]);
}

/** Striped cream & warm-amber café umbrella canvas texture */
export function createStripedUmbrellaTex() {
  const c = mkCanvas(512, 128);
  const ctx = c.getContext('2d');
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#f6ecd6' : '#c98842';
    ctx.fillRect(i * 32, 0, 32, 128);
  }
  return toTex(c, true, [1, 1]);
}

/** Soft radial glow texture */
export function createGlowTex(rgb = '255,232,168') {
  const s = 256, c = mkCanvas(s, s);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
  g.addColorStop(0.0, `rgba(${rgb},1)`);
  g.addColorStop(0.30, `rgba(${rgb},0.48)`);
  g.addColorStop(0.72, `rgba(${rgb},0.10)`);
  g.addColorStop(1.0, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  return toTex(c, true, [1, 1]);
}

/** Stylized brushed chrome/metal PBR (horizontal satin brush lines + normal/roughness) */
export function createBrushedChromePBR(repeat = [2, 1], baseRGB = [232, 224, 210]) {
  const s = 256;
  const c = mkCanvas(s, s), hC = mkCanvas(s, s), rC = mkCanvas(s, s);
  const ctx = c.getContext('2d'), hCtx = hC.getContext('2d'), rCtx = rC.getContext('2d');
  const img = ctx.createImageData(s, s), hImg = hCtx.createImageData(s, s), rImg = rCtx.createImageData(s, s);
  for (let y = 0; y < s; y++) {
    const streak = fbm(0, y / 1.9, 3, 211);
    for (let x = 0; x < s; x++) {
      const micro = fbm(x / 48, y / 2.2, 2, 223);
      const v = 0.90 + (streak - 0.5) * 0.14 + (micro - 0.5) * 0.08;
      const i = (y * s + x) * 4;
      img.data[i] = Math.min(255, Math.round(baseRGB[0] * v));
      img.data[i + 1] = Math.min(255, Math.round(baseRGB[1] * v));
      img.data[i + 2] = Math.min(255, Math.round(baseRGB[2] * v));
      img.data[i + 3] = 255;
      const hv = Math.round((0.5 + (streak - 0.5) * 0.35 + (micro - 0.5) * 0.2) * 255);
      hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = hv; hImg.data[i + 3] = 255;
      const rv = Math.round(48 + (1 - streak) * 34 + (1 - micro) * 18);
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rv; rImg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0); hCtx.putImageData(hImg, 0, 0); rCtx.putImageData(rImg, 0, 0);
  return { map: toTex(c, true, repeat), normalMap: heightToNormal(hC, 0.55, repeat), roughnessMap: toTex(rC, false, repeat) };
}

/** Warm painted stucco / limestone trim PBR (soft roller micro-bump) */
export function createStuccoPBR(repeat = [2, 2], baseRGB = [226, 212, 188], roughnessBase = 168) {
  const s = 256;
  const c = mkCanvas(s, s), hC = mkCanvas(s, s), rC = mkCanvas(s, s);
  const ctx = c.getContext('2d'), hCtx = hC.getContext('2d'), rCtx = rC.getContext('2d');
  const img = ctx.createImageData(s, s), hImg = hCtx.createImageData(s, s), rImg = rCtx.createImageData(s, s);
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const m = fbm(x / 32, y / 32, 3, 311);
      const fine = fbm(x / 6.5, y / 6.5, 2, 317);
      const v = 0.90 + (m - 0.5) * 0.14 + (fine - 0.5) * 0.08;
      const i = (y * s + x) * 4;
      img.data[i] = Math.min(255, Math.round(baseRGB[0] * v));
      img.data[i + 1] = Math.min(255, Math.round(baseRGB[1] * v));
      img.data[i + 2] = Math.min(255, Math.round(baseRGB[2] * v));
      img.data[i + 3] = 255;
      const hv = Math.round((0.5 + (m - 0.5) * 0.35 + (fine - 0.5) * 0.35) * 255);
      hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = hv; hImg.data[i + 3] = 255;
      const rv = Math.min(255, Math.max(80, Math.round(roughnessBase + (1 - fine) * 32)));
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rv; rImg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0); hCtx.putImageData(hImg, 0, 0); rCtx.putImageData(rImg, 0, 0);
  return { map: toTex(c, true, repeat), normalMap: heightToNormal(hC, 0.72, repeat), roughnessMap: toTex(rC, false, repeat) };
}

/** Woven striped cream & amber café umbrella canvas PBR */
export function createWovenUmbrellaPBR() {
  const w = 512, h = 256;
  const c = mkCanvas(w, h), hC = mkCanvas(w, h), rC = mkCanvas(w, h);
  const ctx = c.getContext('2d'), hCtx = hC.getContext('2d'), rCtx = rC.getContext('2d');
  const img = ctx.createImageData(w, h), hImg = hCtx.createImageData(w, h), rImg = rCtx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const stripe = Math.floor(x / 32) % 2 === 0;
      const br = stripe ? [246, 236, 214] : [201, 136, 66];
      const weave = 0.5 + 0.25 * Math.sin(x * 1.15) + 0.25 * Math.sin(y * 1.15);
      const seamDist = Math.min(x % 32, 32 - (x % 32));
      const seam = seamDist < 1.8 ? 0.80 : 1.0;
      const v = (0.90 + weave * 0.14) * seam;
      const i = (y * w + x) * 4;
      img.data[i] = Math.min(255, Math.round(br[0] * v));
      img.data[i + 1] = Math.min(255, Math.round(br[1] * v));
      img.data[i + 2] = Math.min(255, Math.round(br[2] * v));
      img.data[i + 3] = 255;
      const hv = Math.round(weave * seam * 255);
      hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = hv; hImg.data[i + 3] = 255;
      const rv = Math.round(188 + (1 - weave) * 42);
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = rv; rImg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0); hCtx.putImageData(hImg, 0, 0); rCtx.putImageData(rImg, 0, 0);
  return { map: toTex(c, true, [1, 1]), normalMap: heightToNormal(hC, 0.85, [1, 1]), roughnessMap: toTex(rC, false, [1, 1]) };
}

/** Wheel-thrown warm terracotta clay PBR for potted plants */
export function createTerracottaClayPBR(baseRGB = [188, 108, 68]) {
  const s = 256;
  const c = mkCanvas(s, s), hC = mkCanvas(s, s), rC = mkCanvas(s, s);
  const ctx = c.getContext('2d'), hCtx = hC.getContext('2d'), rCtx = rC.getContext('2d');
  const img = ctx.createImageData(s, s), hImg = hCtx.createImageData(s, s), rImg = rCtx.createImageData(s, s);
  for (let y = 0; y < s; y++) {
    const ring = 0.5 + 0.5 * Math.sin(y * 0.42);
    for (let x = 0; x < s; x++) {
      const clay = fbm(x / 18, y / 18, 3, 811);
      const v = 0.84 + clay * 0.22 + (ring - 0.5) * 0.08;
      const i = (y * s + x) * 4;
      img.data[i] = Math.min(255, Math.round(baseRGB[0] * v));
      img.data[i + 1] = Math.min(255, Math.round(baseRGB[1] * v));
      img.data[i + 2] = Math.min(255, Math.round(baseRGB[2] * v));
      img.data[i + 3] = 255;
      const hv = Math.round((clay * 0.65 + ring * 0.35) * 255);
      hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = hv; hImg.data[i + 3] = 255;
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = Math.round(176 + (1 - clay) * 48); rImg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0); hCtx.putImageData(hImg, 0, 0); rCtx.putImageData(rImg, 0, 0);
  return { map: toTex(c, true, [1, 1]), normalMap: heightToNormal(hC, 1.15, [1, 1]), roughnessMap: toTex(rC, false, [1, 1]) };
}

/** Satin painted wood grain PBR for chairs, A-frame, deck lip & table edges */
export function createPaintedWoodPBR(baseRGB = [156, 100, 56], repeat = [1, 1]) {
  const s = 256;
  const c = mkCanvas(s, s), hC = mkCanvas(s, s), rC = mkCanvas(s, s);
  const ctx = c.getContext('2d'), hCtx = hC.getContext('2d'), rCtx = rC.getContext('2d');
  const img = ctx.createImageData(s, s), hImg = hCtx.createImageData(s, s), rImg = rCtx.createImageData(s, s);
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const warp = fbm(x / 40, y / 10, 2, 907) * 2.0;
      const g = 0.5 + 0.5 * Math.sin(y * 0.30 + warp * 4.0);
      const v = 0.84 + g * 0.28;
      const i = (y * s + x) * 4;
      img.data[i] = Math.min(255, Math.round(baseRGB[0] * v));
      img.data[i + 1] = Math.min(255, Math.round(baseRGB[1] * v));
      img.data[i + 2] = Math.min(255, Math.round(baseRGB[2] * v));
      img.data[i + 3] = 255;
      const hv = Math.round(g * 255);
      hImg.data[i] = hImg.data[i + 1] = hImg.data[i + 2] = hv; hImg.data[i + 3] = 255;
      rImg.data[i] = rImg.data[i + 1] = rImg.data[i + 2] = Math.round(126 + (1 - g) * 58); rImg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0); hCtx.putImageData(hImg, 0, 0); rCtx.putImageData(rImg, 0, 0);
  return { map: toTex(c, true, repeat), normalMap: heightToNormal(hC, 0.9, repeat), roughnessMap: toTex(rC, false, repeat) };
}

/** Soft radial ambient occlusion contact disc texture for grounding props */
export function createContactAOTex() {
  const s = 128, c = mkCanvas(s, s);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 6, s / 2, s / 2, s / 2);
  g.addColorStop(0.0, 'rgba(18,14,10,0.52)');
  g.addColorStop(0.55, 'rgba(18,14,10,0.24)');
  g.addColorStop(1.0, 'rgba(18,14,10,0.0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  return toTex(c, true, [1, 1]);
}
