import * as THREE from 'three';

function mkCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTex(canvas, isColor = true, repeat = null) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  t.needsUpdate = true;
  return t;
}

// Deterministic seeded value noise + 2D FBM so textures look hand-painted & organic (zero random pixel snow!)
function hash2(ix, iy, seed = 1337) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise2D(x, y, seed = 1337) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy, seed);
  const b = hash2(ix + 1, iy, seed);
  const c = hash2(ix, iy + 1, seed);
  const d = hash2(ix + 1, iy + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm2D(x, y, octaves = 4, seed = 1337) {
  let val = 0, amp = 0.5, freq = 1.0, norm = 0;
  for (let i = 0; i < octaves; i++) {
    val += noise2D(x * freq, y * freq, seed + i * 31) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.02;
  }
  return val / norm;
}

/** Generate a tangent-space normal map CanvasTexture from a grayscale height canvas (Sobel 3x3). */
function heightToNormalTex(heightCanvas, strength = 2.0, repeat = null) {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
  const outC = mkCanvas(w, h);
  const outCtx = outC.getContext('2d');
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;
  const at = (x, y) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = at(x - 1, y - 1), t = at(x, y - 1), tr = at(x + 1, y - 1);
      const l = at(x - 1, y), r = at(x + 1, y);
      const bl = at(x - 1, y + 1), b = at(x, y + 1), br = at(x + 1, y + 1);
      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1.0 / Math.hypot(dx, dy, dz);
      const i = (y * w + x) * 4;
      dst[i] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      dst[i + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      dst[i + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      dst[i + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);
  return toTex(outC, false, repeat);
}

/** Soft radial contact-shadow AO decal texture so furniture & plates sit grounded! */
export function createContactShadowTex() {
  const s = 256;
  const c = mkCanvas(s, s);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, s * 0.04, s / 2, s / 2, s * 0.48);
  g.addColorStop(0.0, 'rgba(6, 5, 4, 0.72)');
  g.addColorStop(0.45, 'rgba(8, 6, 4, 0.36)');
  g.addColorStop(0.78, 'rgba(8, 6, 4, 0.09)');
  g.addColorStop(1.0, 'rgba(8, 6, 4, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return toTex(c, true);
}

/** Subtle matte painterly bump map for character clay head & shirt */
export function createClayBumpTex() {
  const s = 256;
  const c = mkCanvas(s, s);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(s, s);
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const n = fbm2D(x / 18, y / 18, 3, 701) * 0.65 + fbm2D(x / 5, y / 14, 2, 733) * 0.35;
      const v = Math.round(n * 255);
      const i = (y * s + x) * 4;
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return heightToNormalTex(c, 0.55, [1, 1]);
}

function addGrain(ctx, w, h, count = 2400, alpha = 0.06) {
  for (let i = 0; i < count; i++) {
    const x = hash2(i, 1, 91) * w;
    const y = hash2(i, 2, 91) * h;
    const s = 1 + hash2(i, 3, 91) * 2.4;
    const v = hash2(i, 4, 91) > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${alpha * hash2(i, 5, 91)})`;
    ctx.fillRect(x, y, s, s);
  }
}

/** Concentric woven brown & cream rug PBR set (map + normalMap + roughnessMap) */
export function createRugPBR() {
  const s = 512;
  const c = mkCanvas(s, s);
  const hC = mkCanvas(s, s);
  const rC = mkCanvas(s, s);
  const ctx = c.getContext('2d');
  const hCtx = hC.getContext('2d');
  const rCtx = rC.getContext('2d');
  const img = ctx.createImageData(s, s);
  const hImg = hCtx.createImageData(s, s);
  const rImg = rCtx.createImageData(s, s);

  const bands = [
    [0.50, [44, 28, 18]],
    [0.46, [197, 162, 115]],
    [0.40, [58, 36, 21]],
    [0.34, [202, 168, 123]],
    [0.28, [63, 39, 24]],
    [0.22, [207, 169, 123]],
    [0.16, [64, 41, 24]],
    [0.11, [202, 165, 116]],
    [0.06, [75, 49, 31]],
  ];
  for (let y = 0; y < s; y++) {
    for (let x = 0; x < s; x++) {
      const dx = (x - s / 2) / s;
      const dy = (y - s / 2) / s;
      const rad = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      let rgb = [54, 35, 22];
      for (const [br, col] of bands) {
        if (rad <= br) rgb = col;
      }
      // Woven concentric braid + radial stitch height
      const braid = 0.5 + 0.5 * Math.sin(rad * 260 + Math.sin(ang * 48) * 0.45);
      const weave = 0.5 + 0.5 * Math.sin(ang * 140 + rad * 18);
      const wool = fbm2D(x / 16, y / 16, 3, 211);
      const edgeWear = Math.max(0.76, 1.0 - Math.max(0, rad - 0.34) * 1.4);
      const shade = (0.86 + braid * 0.14 + (wool - 0.5) * 0.16) * edgeWear;
      const i = (y * s + x) * 4;
      img.data[i] = Math.min(255, Math.max(0, Math.round(rgb[0] * shade)));
      img.data[i + 1] = Math.min(255, Math.max(0, Math.round(rgb[1] * shade)));
      img.data[i + 2] = Math.min(255, Math.max(0, Math.round(rgb[2] * shade)));
      img.data[i + 3] = 255;

      const hv = Math.round((braid * 0.55 + weave * 0.25 + wool * 0.20) * 255);
      hImg.data[i] = hv; hImg.data[i + 1] = hv; hImg.data[i + 2] = hv; hImg.data[i + 3] = 255;

      // Wool rug roughness: very matte (225-252)
      const rv = Math.round(224 + (1.0 - braid) * 18 + wool * 12);
      rImg.data[i] = rv; rImg.data[i + 1] = rv; rImg.data[i + 2] = rv; rImg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  hCtx.putImageData(hImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return {
    map: toTex(c, true),
    normalMap: heightToNormalTex(hC, 1.8),
    roughnessMap: toTex(rC, false),
  };
}

export function createRugTexture() {
  return createRugPBR().map;
}

function parseHexRGB(hex) {
  const h = hex.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

/** Painterly FBM wood planks PBR set (map + normalMap + roughnessMap) */
export function createWoodPBR(base = '#6b4a2f', dark = '#4c321e', repeat = [1, 1], planks = 0) {
  const w = 512, h = 512;
  const c = mkCanvas(w, h);
  const hC = mkCanvas(w, h);
  const rC = mkCanvas(w, h);
  const ctx = c.getContext('2d');
  const hCtx = hC.getContext('2d');
  const rCtx = rC.getContext('2d');
  const img = ctx.createImageData(w, h);
  const hImg = hCtx.createImageData(w, h);
  const rImg = rCtx.createImageData(w, h);
  const bRGB = parseHexRGB(base);
  const dRGB = parseHexRGB(dark);

  for (let y = 0; y < h; y++) {
    const plankIdx = planks > 0 ? Math.floor((y / h) * planks) : 0;
    const plankLocalY = planks > 0 ? ((y / h) * planks) % 1 : 0.5;
    const seam = planks > 0 ? Math.min(plankLocalY, 1 - plankLocalY) : 1.0;
    const seamGroove = planks > 0 ? Math.min(1, seam * 26) : 1.0;
    const plankTone = planks > 0 ? 0.88 + hash2(plankIdx, 7, 303) * 0.24 : 1.0;
    const pOffX = plankIdx * 37.5;

    for (let x = 0; x < w; x++) {
      const warp = fbm2D((x + pOffX) / 96, y / 28, 3, 401) * 2.4;
      const rings = 0.5 + 0.5 * Math.sin((y * 0.14 + warp * 5.2));
      const fine = fbm2D((x + pOffX) / 64, y / 4.5, 2, 419);
      const grain = rings * 0.58 + fine * 0.42;
      const mix = grain * plankTone * (0.45 + 0.55 * seamGroove);
      const i = (y * w + x) * 4;
      img.data[i] = Math.min(255, Math.round((dRGB[0] + (bRGB[0] - dRGB[0]) * mix)));
      img.data[i + 1] = Math.min(255, Math.round((dRGB[1] + (bRGB[1] - dRGB[1]) * mix)));
      img.data[i + 2] = Math.min(255, Math.round((dRGB[2] + (bRGB[2] - dRGB[2]) * mix)));
      img.data[i + 3] = 255;

      const hv = Math.round((grain * 0.65 + 0.35) * seamGroove * 255);
      hImg.data[i] = hv; hImg.data[i + 1] = hv; hImg.data[i + 2] = hv; hImg.data[i + 3] = 255;

      // Varnished wood: smooth ridges (~115-155), rougher grooves (~185-215)
      const rv = Math.round(125 + (1 - grain) * 62 + (1 - seamGroove) * 45);
      rImg.data[i] = rv; rImg.data[i + 1] = rv; rImg.data[i + 2] = rv; rImg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  hCtx.putImageData(hImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return {
    map: toTex(c, true, repeat),
    normalMap: heightToNormalTex(hC, planks > 0 ? 2.4 : 1.5, repeat),
    roughnessMap: toTex(rC, false, repeat),
  };
}

export function createWoodTexture(base = '#6b4a2f', dark = '#4c321e', repeat = [1, 1]) {
  return createWoodPBR(base, dark, repeat).map;
}

/** Painted plaster study wall + vertical wainscoting panels PBR set */
export function createWallPBR(base = '#243129', accent = '#1a241e') {
  const w = 512, h = 512;
  const c = mkCanvas(w, h);
  const hC = mkCanvas(w, h);
  const rC = mkCanvas(w, h);
  const ctx = c.getContext('2d');
  const hCtx = hC.getContext('2d');
  const rCtx = rC.getContext('2d');
  const img = ctx.createImageData(w, h);
  const hImg = hCtx.createImageData(w, h);
  const rImg = rCtx.createImageData(w, h);
  const bRGB = parseHexRGB(base);
  const aRGB = parseHexRGB(accent);

  for (let y = 0; y < h; y++) {
    const ny = y / h;
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const plaster = fbm2D(x / 32, y / 32, 4, 509);
      const brush = fbm2D(x / 8, y / 44, 2, 541);
      const isWain = ny > 0.68;
      // Subtle vertical paneling in wainscoting lower band
      let panelBump = 0.5;
      if (isWain) {
        const px = (nx * 6) % 1;
        const py = (ny - 0.68) / 0.32;
        const bevel = Math.min(Math.min(px, 1 - px) * 14, Math.min(py, 1 - py) * 10);
        panelBump = bevel > 0.25 && bevel < 0.72 ? 0.78 : bevel < 0.25 ? 0.35 : 0.55;
      }
      const rail = Math.abs(ny - 0.68) < 0.014 ? 1.0 : 0.0;
      const vig = 1.0 - Math.hypot(nx - 0.5, ny - 0.36) * 0.48;
      const rgb = isWain ? aRGB : bRGB;
      const shade = (0.86 + (plaster - 0.5) * 0.26 + (brush - 0.5) * 0.08 + (rail ? 0.24 : 0)) * vig;
      const i = (y * w + x) * 4;
      img.data[i] = Math.min(255, Math.max(0, Math.round(rgb[0] * shade + (rail ? 28 : 0))));
      img.data[i + 1] = Math.min(255, Math.max(0, Math.round(rgb[1] * shade + (rail ? 24 : 0))));
      img.data[i + 2] = Math.min(255, Math.max(0, Math.round(rgb[2] * shade + (rail ? 16 : 0))));
      img.data[i + 3] = 255;

      const hv = Math.round((isWain ? panelBump * 0.8 + brush * 0.2 : plaster * 0.72 + brush * 0.28 + rail * 0.45) * 255);
      hImg.data[i] = Math.min(255, hv); hImg.data[i + 1] = Math.min(255, hv); hImg.data[i + 2] = Math.min(255, hv); hImg.data[i + 3] = 255;

      const rv = Math.round(isWain ? 168 + (1 - panelBump) * 42 : 212 + plaster * 34);
      rImg.data[i] = rv; rImg.data[i + 1] = rv; rImg.data[i + 2] = rv; rImg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  hCtx.putImageData(hImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return {
    map: toTex(c, true),
    normalMap: heightToNormalTex(hC, 1.4),
    roughnessMap: toTex(rC, false),
  };
}

export function createWallTexture(base = '#243129', accent = '#1a241e') {
  return createWallPBR(base, accent).map;
}

/** Framed dark silhouette portrait texture */
export function createPortraitTexture() {
  const c = mkCanvas(256, 320);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#534538';
  ctx.fillRect(0, 0, 256, 320);
  const g = ctx.createRadialGradient(128, 130, 12, 128, 160, 180);
  g.addColorStop(0, '#85705a');
  g.addColorStop(1, '#31271f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 320);
  // Silhouette head + shoulders
  ctx.fillStyle = '#1b1715';
  ctx.beginPath(); ctx.arc(128, 128, 48, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(128, 280, 96, 108, 0, Math.PI, 0, false); ctx.fill();
  // Oval vignette matte
  ctx.strokeStyle = '#9c7e58';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.ellipse(128, 160, 106, 138, 0, 0, Math.PI * 2); ctx.stroke();
  return toTex(c, true);
}

/** Hair texture with delicate brush strokes & center part line */
export function createHairTexture(base = '#5a3d28', dark = '#362316', light = '#7c573a') {
  const c = mkCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);
  // Soft directional brush streaks
  for (let i = 0; i < 120; i++) {
    const x = Math.random() * 512;
    ctx.strokeStyle = i % 3 === 0 ? light : dark;
    ctx.globalAlpha = 0.25 + Math.random() * 0.25;
    ctx.lineWidth = 3 + Math.random() * 6;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x - 24, 170, x + 24, 340, x - 12, 512);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Crisp hand-drawn part crease
  ctx.strokeStyle = dark;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(220, 0);
  ctx.quadraticCurveTo(230, 180, 212, 512);
  ctx.stroke();
  return toTex(c, true);
}

/** 10 ultra-crisp Rick's Clips cartoon stickman face decals (transparent PNG CanvasTextures) */
export function createStickmanFaces() {
  const make = (fn) => {
    const c = mkCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 512);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    fn(ctx);
    return toTex(c, true);
  };
  const ink = '#1e1916';

  return {
    // 1. Drowsy closed eyes (— —)
    sleep_closed: make((ctx) => {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 14;
      // Soft brows
      ctx.beginPath();
      ctx.moveTo(138, 198); ctx.quadraticCurveTo(176, 184, 214, 196);
      ctx.moveTo(298, 196); ctx.quadraticCurveTo(336, 184, 374, 198);
      ctx.stroke();
      // Gently drooping closed lids
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.moveTo(142, 248); ctx.quadraticCurveTo(178, 260, 212, 248);
      ctx.moveTo(300, 248); ctx.quadraticCurveTo(334, 260, 370, 248);
      ctx.stroke();
      // Small relaxed mouth
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(226, 338); ctx.quadraticCurveTo(256, 344, 286, 336); ctx.stroke();
    }),

    // 2. Jolted surprised round eyes + wavy mustache mouth (0:02 frame!)
    wavy_shock: make((ctx) => {
      for (const ex of [186, 326]) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 11;
        ctx.beginPath(); ctx.arc(ex, 236, 40, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(ex, 236, 10, 0, Math.PI * 2); ctx.fill();
      }
      // Subtle wavy stunned mouth
      ctx.strokeStyle = ink;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(208, 332);
      ctx.quadraticCurveTo(228, 358, 246, 334);
      ctx.quadraticCurveTo(256, 316, 266, 334);
      ctx.quadraticCurveTo(284, 358, 304, 332);
      ctx.stroke();
    }),

    // 3. Smug half-lid confident grin ("a genius")
    smug: make((ctx) => {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.moveTo(134, 184); ctx.lineTo(212, 198);
      ctx.moveTo(302, 198); ctx.lineTo(378, 178);
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.ellipse(180, 244, 20, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(332, 244, 20, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(148, 228); ctx.lineTo(214, 232);
      ctx.moveTo(298, 232); ctx.lineTo(364, 228);
      ctx.stroke();
      ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(222, 326); ctx.quadraticCurveTo(266, 350, 300, 312); ctx.stroke();
    }),

    // 4. Skeptical / focused ("you put two metal plates")
    focused: make((ctx) => {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(136, 192); ctx.lineTo(212, 206);
      ctx.moveTo(300, 206); ctx.lineTo(376, 192);
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.ellipse(180, 246, 16, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(332, 246, 16, 14, 0, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(234, 328); ctx.quadraticCurveTo(256, 320, 282, 330); ctx.stroke();
    }),

    // 5. Happy curved arch eyes + smile ("in each hand")
    happy_arch: make((ctx) => {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 14;
      // Arched eyebrows
      ctx.beginPath();
      ctx.moveTo(144, 178); ctx.quadraticCurveTo(182, 160, 214, 176);
      ctx.moveTo(298, 176); ctx.quadraticCurveTo(330, 160, 368, 178);
      ctx.stroke();
      // Happy crescent eyes
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.moveTo(146, 250); ctx.quadraticCurveTo(180, 206, 214, 250);
      ctx.moveTo(298, 250); ctx.quadraticCurveTo(332, 206, 366, 250);
      ctx.stroke();
      // Warm gentle smile
      ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(216, 318); ctx.quadraticCurveTo(256, 356, 296, 318); ctx.stroke();
    }),

    // 6. Grumpy furrowed brow ("Sounds like the worst nap ever")
    grumpy: make((ctx) => {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(136, 186); ctx.lineTo(218, 208);
      ctx.moveTo(376, 186); ctx.lineTo(294, 208);
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.ellipse(180, 248, 17, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(332, 248, 17, 15, 0, 0, Math.PI * 2); ctx.fill();
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(228, 336); ctx.quadraticCurveTo(256, 318, 286, 338); ctx.stroke();
    }),

    // 7. Thomas Edison cheeky wink!
    edison_wink: make((ctx) => {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(136, 186); ctx.quadraticCurveTo(176, 174, 214, 192);
      ctx.moveTo(298, 194); ctx.quadraticCurveTo(334, 174, 376, 180);
      ctx.stroke();
      // Left open eye
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.ellipse(182, 244, 16, 18, 0, 0, Math.PI * 2); ctx.fill();
      // Right cheeky wink
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.moveTo(298, 248); ctx.quadraticCurveTo(332, 216, 366, 246);
      ctx.stroke();
      ctx.lineWidth = 13;
      ctx.beginPath(); ctx.moveTo(214, 318); ctx.quadraticCurveTo(260, 358, 304, 312); ctx.stroke();
    }),

    // 8. Hypnagogia glowing blue wide eyes!
    hypna_glow: make((ctx) => {
      for (const ex of [186, 326]) {
        const glow = ctx.createRadialGradient(ex, 248, 12, ex, 248, 76);
        glow.addColorStop(0, 'rgba(130,235,255,0.95)');
        glow.addColorStop(1, 'rgba(130,235,255,0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(ex, 248, 76, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#0d2238';
        ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(ex, 248, 44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Electric blue iris
        ctx.fillStyle = '#2596ff';
        ctx.beginPath(); ctx.arc(ex, 248, 28, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#091426';
        ctx.beginPath(); ctx.arc(ex, 248, 13, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(ex - 9, 236, 8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.strokeStyle = '#0d2238';
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(228, 344); ctx.quadraticCurveTo(256, 328, 284, 344); ctx.stroke();
    }),

    // 9. Startled sweat drop ("yanks you out")
    yanked_shock: make((ctx) => {
      for (const ex of [184, 328]) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = ink;
        ctx.lineWidth = 11;
        ctx.beginPath(); ctx.arc(ex, 242, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.arc(ex, 242, 11, 0, Math.PI * 2); ctx.fill();
      }
      // Subtle eye bags/shock lines
      ctx.strokeStyle = ink;
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(198, 342); ctx.quadraticCurveTo(256, 314, 314, 342); ctx.stroke();
      // Blue sweat drop
      ctx.fillStyle = '#7cdfff';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(116, 178); ctx.quadraticCurveTo(140, 218, 116, 236); ctx.quadraticCurveTo(92, 218, 116, 178);
      ctx.fill(); ctx.stroke();
    }),

    // 10. Giant excited toothy grin ("holding the idea!")
    big_grin: make((ctx) => {
      ctx.strokeStyle = ink;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(140, 170); ctx.quadraticCurveTo(176, 144, 214, 168);
      ctx.moveTo(298, 168); ctx.quadraticCurveTo(336, 144, 372, 170);
      ctx.stroke();
      ctx.fillStyle = ink;
      ctx.beginPath(); ctx.ellipse(180, 238, 19, 24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(332, 238, 19, 24, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(174, 229, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(326, 229, 6, 0, Math.PI * 2); ctx.fill();
      // Big radiant grin!
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = ink;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(168, 304);
      ctx.quadraticCurveTo(256, 326, 344, 304);
      ctx.quadraticCurveTo(336, 404, 256, 404);
      ctx.quadraticCurveTo(176, 404, 168, 304);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }),
  };
}

/** Draw crisp vintage-style corkboard clue card! */
export function createIdeaCardTexture(label, drawIconFn, highlight = false) {
  const w = 360, h = 420;
  const c = mkCanvas(w, h);
  const ctx = c.getContext('2d');
  // Warm cream index card paper
  ctx.fillStyle = highlight ? '#f4ebd4' : '#e6d7ba';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = highlight ? '#c43e2d' : '#b7a078';
  ctx.lineWidth = highlight ? 10 : 5;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  // Subtle horizontal notebook rule lines
  ctx.strokeStyle = 'rgba(130,110,80,0.16)';
  ctx.lineWidth = 2;
  for (let y = 70; y < h - 90; y += 36) {
    ctx.beginPath(); ctx.moveTo(22, y); ctx.lineTo(w - 22, y); ctx.stroke();
  }
  ctx.save();
  drawIconFn(ctx, w, h);
  ctx.restore();

  // Bold label caption at bottom
  ctx.fillStyle = highlight ? '#a82a1e' : '#3a2b1e';
  ctx.font = 'bold 34px "Montserrat", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, w / 2, h - 42);

  if (highlight) {
    // Double red "!!" stamp top-right corner!
    ctx.fillStyle = '#cf2e22';
    ctx.font = '900 58px "Arial Black", sans-serif';
    ctx.fillText('!!', w - 52, 74);
  }
  return toTex(c, true);
}

/** Draw the iconic MAGNET CAR sketch (used on BOTH corkboard AND final sketchbook!) */
export function drawMagnetCar(ctx, w, h) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Road baseline
  ctx.strokeStyle = '#332920';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(42, 272); ctx.lineTo(w - 42, 272); ctx.stroke();
  // Cute vintage green car body
  ctx.fillStyle = '#4ea382';
  ctx.strokeStyle = '#22211e';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(62, 198, 152, 54, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7ec4a8';
  ctx.beginPath(); ctx.roundRect(82, 156, 86, 46, 10); ctx.fill(); ctx.stroke();
  // Windows
  ctx.fillStyle = '#c8ebe2';
  ctx.fillRect(96, 166, 30, 26); ctx.strokeRect(96, 166, 30, 26);
  ctx.fillRect(132, 166, 26, 26); ctx.strokeRect(132, 166, 26, 26);
  // Wheels
  for (const wx of [96, 184]) {
    ctx.fillStyle = '#22211e';
    ctx.beginPath(); ctx.arc(wx, 256, 24, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#cfc3ad';
    ctx.beginPath(); ctx.arc(wx, 256, 10, 0, Math.PI * 2); ctx.fill();
  }
  // Crane boom arm arcing right over the front hood!
  ctx.strokeStyle = '#22211e';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(154, 160); ctx.lineTo(154, 102); ctx.lineTo(278, 102); ctx.lineTo(278, 164);
  ctx.stroke();
  ctx.strokeStyle = '#8b9995';
  ctx.lineWidth = 4;
  ctx.stroke();
  // Bright red horseshoe magnet dangling at tip!
  ctx.strokeStyle = '#d4362a';
  ctx.lineWidth = 18;
  ctx.beginPath(); ctx.arc(278, 192, 22, Math.PI, 0, false); ctx.stroke();
  ctx.fillStyle = '#d4362a';
  ctx.fillRect(247, 192, 18, 22);
  ctx.fillRect(291, 192, 18, 22);
  ctx.fillStyle = '#dadde2';
  ctx.fillRect(247, 210, 18, 10);
  ctx.fillRect(291, 210, 18, 10);
  // Little playful pull arcs
  ctx.strokeStyle = '#d4362a';
  ctx.lineWidth = 4;
  for (const r of [14, 24]) {
    ctx.beginPath(); ctx.arc(240, 212, r, Math.PI * 0.75, Math.PI * 1.25); ctx.stroke();
  }
  // Tiny front smile on bumper
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(206, 222, 10, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#22211e'; ctx.lineWidth = 4; ctx.stroke();
}

export function createCorkPBR() {
  const w = 512, h = 512;
  const c = mkCanvas(w, h);
  const hC = mkCanvas(w, h);
  const rC = mkCanvas(w, h);
  const ctx = c.getContext('2d');
  const hCtx = hC.getContext('2d');
  const rCtx = rC.getContext('2d');
  const img = ctx.createImageData(w, h);
  const hImg = hCtx.createImageData(w, h);
  const rImg = rCtx.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const coarse = fbm2D(x / 20, y / 20, 3, 601);
      const pore = fbm2D(x / 5.5, y / 5.5, 2, 643);
      const pit = pore < 0.26 ? 0.68 + pore * 0.6 : 0.82 + coarse * 0.18;
      const i = (y * w + x) * 4;
      img.data[i] = Math.round(92 + pit * 94);
      img.data[i + 1] = Math.round(54 + pit * 66);
      img.data[i + 2] = Math.round(28 + pit * 40);
      img.data[i + 3] = 255;
      const hv = Math.round(pit * 255);
      hImg.data[i] = hv; hImg.data[i + 1] = hv; hImg.data[i + 2] = hv; hImg.data[i + 3] = 255;
      const rv = Math.round(218 + (1 - pit) * 32);
      rImg.data[i] = rv; rImg.data[i + 1] = rv; rImg.data[i + 2] = rv; rImg.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  hCtx.putImageData(hImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return {
    map: toTex(c, true, [2.5, 2.5]),
    normalMap: heightToNormalTex(hC, 2.2, [2.5, 2.5]),
    roughnessMap: toTex(rC, false, [2.5, 2.5]),
  };
}

export function createCorkTexture() {
  return createCorkPBR().map;
}

/** Semicircle sleep gauge dial texture (Elevator scene!) */
export function createDialTexture() {
  const c = mkCanvas(512, 280);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 280);
  ctx.fillStyle = '#e8dcc2';
  ctx.strokeStyle = '#3b2b1f';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(256, 254, 220, Math.PI, 0, false);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Colored wedges (Awake cream -> Light Sleep teal -> Hypnagogia gold -> Deep Sleep indigo)
  const wedges = [
    [Math.PI, Math.PI * 1.25, '#8da8a0'],
    [Math.PI * 1.25, Math.PI * 1.50, '#5a94ab'],
    [Math.PI * 1.50, Math.PI * 1.75, '#e8ae48'],
    [Math.PI * 1.75, Math.PI * 2.00, '#2a3868'],
  ];
  for (const [a0, a1, col] of wedges) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(256, 254);
    ctx.arc(256, 254, 198, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  // Inner hub
  ctx.fillStyle = '#e8dcc2';
  ctx.beginPath(); ctx.arc(256, 254, 125, Math.PI, 0, false); ctx.fill();
  ctx.fillStyle = '#261e18';
  ctx.font = 'bold 34px "Montserrat", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('A', 98, 225);
  ctx.fillText('L', 175, 118);
  ctx.fillText('H', 256, 92);
  ctx.fillText('D', 392, 225);
  return toTex(c, true);
}

/** Dramatic glowing Edison lab shelf backdrop painted as high-res warm amber texture */
export function createLabShelfTexture() {
  const w = 1024, h = 512;
  const c = mkCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#24170e';
  ctx.fillRect(0, 0, w, h);
  // Warm shelf bay ambient glow
  const bay = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, w * 0.58);
  bay.addColorStop(0, 'rgba(255,190,98,0.22)');
  bay.addColorStop(1, 'rgba(10,6,4,0.35)');
  ctx.fillStyle = bay;
  ctx.fillRect(0, 0, w, h);
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    const sy = 96 + r * 116;
    // Soft underside AO shadow below shelf
    const ao = ctx.createLinearGradient(0, sy + 18, 0, sy + 46);
    ao.addColorStop(0, 'rgba(0,0,0,0.62)');
    ao.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = ao;
    ctx.fillRect(0, sy + 18, w, 28);
    ctx.fillStyle = '#4e311a';
    ctx.fillRect(0, sy, w, 18);
    ctx.fillStyle = '#8b5c30';
    ctx.fillRect(0, sy, w, 4);
    // Warm amber & teal apothecary bottles & leather books
    let x = 22;
    let seed = r * 77 + 1;
    while (x < w - 30) {
      const r1 = hash2(seed, 1, 881);
      const r2 = hash2(seed, 2, 881);
      const r3 = hash2(seed, 3, 881);
      const bw = 20 + r1 * 28;
      const bh = 46 + r2 * 44;
      if (r3 < 0.46) {
        // Bottle with neck + subtle glass rim glint
        ctx.fillStyle = r3 < 0.25 ? '#c67a2c' : r3 < 0.36 ? '#4e8a7d' : '#a84f32';
        ctx.beginPath(); ctx.roundRect(x, sy - bh, bw, bh, 4); ctx.fill();
        ctx.fillStyle = '#e8b66c';
        ctx.fillRect(x + bw * 0.28, sy - bh - 12, bw * 0.44, 14);
        ctx.fillStyle = 'rgba(255,244,210,0.52)';
        ctx.fillRect(x + 4, sy - bh + 8, 4, bh - 16);
      } else {
        // Book with gold foil spine bands
        const bCols = ['#6e3528', '#3c4d3e', '#59422f', '#384666'];
        ctx.fillStyle = bCols[Math.floor(hash2(seed, 4, 881) * 4)];
        ctx.fillRect(x, sy - bh - 6, bw, bh + 6);
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.fillRect(x + bw - 4, sy - bh - 6, 4, bh + 6);
        ctx.fillStyle = '#d4a94e';
        ctx.fillRect(x + 2, sy - bh + 10, bw - 6, 4);
        ctx.fillRect(x + 2, sy - 20, bw - 6, 3);
      }
      x += bw + 6 + hash2(seed, 5, 881) * 14;
      seed++;
    }
  }
  return toTex(c, true);
}

/** Water caustic ripple overlay texture for the hypnagogia face close-up */
export function createCausticTexture() {
  const s = 512;
  const c = mkCanvas(s, s);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, s, s);
  ctx.strokeStyle = 'rgba(175,242,255,0.58)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 36; i++) {
    const cx = Math.random() * s;
    const cy = Math.random() * s;
    const rx = 28 + Math.random() * 68;
    const ry = 18 + Math.random() * 48;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.stroke();
  }
  return toTex(c, true, [2, 2]);
}

/** Simple soft radial glow sprite */
export function createGlowSpriteTex(hexCenter = '255,230,150') {
  const s = 256;
  const c = mkCanvas(s, s);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
  g.addColorStop(0, `rgba(${hexCenter}, 1)`);
  g.addColorStop(0.28, `rgba(${hexCenter}, 0.55)`);
  g.addColorStop(0.7, `rgba(${hexCenter}, 0.12)`);
  g.addColorStop(1, `rgba(${hexCenter}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  return toTex(c, true);
}

/** Create a subtle procedural studio/room PMREM environment for ultra-glossy chrome steel balls! */
export function createRoomEnvMap(renderer) {
  const c = mkCanvas(512, 256);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#504233');
  g.addColorStop(0.42, '#2d3a32');
  g.addColorStop(0.55, '#1d1814');
  g.addColorStop(1, '#583d25');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  // Warm bright overhead Edison bulb specular dot!
  const b = ctx.createRadialGradient(256, 36, 2, 256, 36, 46);
  b.addColorStop(0, '#fff7dc');
  b.addColorStop(0.35, '#ffcb6b');
  b.addColorStop(1, 'rgba(255,200,100,0)');
  ctx.fillStyle = b;
  ctx.fillRect(0, 0, 512, 120);
  // Subtle warm side window bounce
  ctx.fillStyle = 'rgba(255,220,165,0.42)';
  ctx.fillRect(88, 72, 46, 86);
  ctx.fillStyle = 'rgba(175,215,245,0.28)';
  ctx.fillRect(390, 82, 34, 72);
  const t = new THREE.CanvasTexture(c);
  t.mapping = THREE.EquirectangularReflectionMapping;
  t.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(t).texture;
  t.dispose();
  pmrem.dispose();
  return env;
}
