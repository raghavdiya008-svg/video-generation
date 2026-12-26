import * as THREE from 'three';
import { seededRng } from '../engine/math';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')!];
}

function finalize(c: HTMLCanvasElement, srgb: boolean, repeat?: [number, number]): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  t.needsUpdate = true;
  return t;
}

/** Convert a grayscale heightfield canvas into a crisp tangent-space Normal Map via Sobel filter */
function heightToNormal(heightCanvas: HTMLCanvasElement, strength = 2.4, repeat?: [number, number]): THREE.CanvasTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const srcCtx = heightCanvas.getContext('2d')!;
  const src = srcCtx.getImageData(0, 0, w, h).data;

  const [outC, outCtx] = makeCanvas(w, h);
  const dst = outCtx.createImageData(w, h);
  const px = (x: number, y: number) => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (px(x + 1, y - 1) + 2 * px(x + 1, y) + px(x + 1, y + 1)) -
                 (px(x - 1, y - 1) + 2 * px(x - 1, y) + px(x - 1, y + 1));
      const dy = (px(x - 1, y + 1) + 2 * px(x, y + 1) + px(x + 1, y + 1)) -
                 (px(x - 1, y - 1) + 2 * px(x, y - 1) + px(x + 1, y - 1));
      let nx = -dx * strength;
      let ny = -dy * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len; ny /= len; nz /= len;
      const i = (y * w + x) * 4;
      dst.data[i] = Math.round((nx * 0.5 + 0.5) * 255);
      dst.data[i + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      dst.data[i + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      dst.data[i + 3] = 255;
    }
  }
  outCtx.putImageData(dst, 0, 0);
  return finalize(outC, false, repeat);
}

/** Seamless warm oak wood planks PBR (color + normal + satin roughness) */
export function createWoodPlankPbr(repeat: [number, number] = [4, 4]): PbrTextureSet {
  const s = 512;
  const [c, ctx] = makeCanvas(s, s);
  const [h, hctx] = makeCanvas(s, s);
  const [r, rctx] = makeCanvas(s, s);
  const rng = seededRng(101);

  const rows = 8;
  const rh = s / rows;
  hctx.fillStyle = '#a0a0a0'; hctx.fillRect(0, 0, s, s);
  rctx.fillStyle = '#929292'; rctx.fillRect(0, 0, s, s);

  for (let row = 0; row < rows; row++) {
    const y = row * rh;
    const baseHue = 26 + rng() * 10;
    const baseSat = 42 + rng() * 14;
    const baseLit = 34 + rng() * 12;
    ctx.fillStyle = `hsl(${baseHue}, ${baseSat}%, ${baseLit}%)`;
    ctx.fillRect(0, y, s, rh);

    // Subtle longitudinal wood grain lines
    for (let g = 0; g < 24; g++) {
      const gy = y + rng() * rh;
      const dark = rng() > 0.4;
      ctx.strokeStyle = dark ? 'rgba(42,22,8,0.18)' : 'rgba(235,190,140,0.12)';
      ctx.lineWidth = 1 + rng() * 2.5;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(s * 0.33, gy + (rng() - 0.5) * 8, s * 0.66, gy + (rng() - 0.5) * 8, s, gy);
      ctx.stroke();

      hctx.strokeStyle = dark ? 'rgba(110,110,110,0.45)' : 'rgba(185,185,185,0.45)';
      hctx.lineWidth = 1.5;
      hctx.beginPath(); hctx.moveTo(0, gy); hctx.lineTo(s, gy); hctx.stroke();
    }

    // Roughness variation per plank (0.42 - 0.68 satin lacquer)
    const rVal = Math.round(108 + rng() * 58);
    rctx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
    rctx.fillRect(0, y + 3, s, rh - 6);

    // Plank horizontal bevel groove
    ctx.fillStyle = 'rgba(24,12,5,0.68)'; ctx.fillRect(0, y, s, 3);
    hctx.fillStyle = '#202020'; hctx.fillRect(0, y, s, 4);
    rctx.fillStyle = '#e0e0e0'; rctx.fillRect(0, y, s, 4);

    // Staggered vertical plank joint
    const jx = Math.round(((row * 173 + 90) % s));
    ctx.fillStyle = 'rgba(24,12,5,0.58)'; ctx.fillRect(jx, y, 3, rh);
    hctx.fillStyle = '#262626'; hctx.fillRect(jx, y, 4, rh);
  }

  return {
    map: finalize(c, true, repeat),
    normalMap: heightToNormal(h, 2.2, repeat),
    roughnessMap: finalize(r, false, repeat),
  };
}

/** Seamless reflective veined marble tile PBR (low roughness 0.14-0.30 for crisp reflections!) */
export function createMarbleTilePbr(repeat: [number, number] = [5, 5]): PbrTextureSet {
  const s = 512;
  const [c, ctx] = makeCanvas(s, s);
  const [h, hctx] = makeCanvas(s, s);
  const [r, rctx] = makeCanvas(s, s);
  const rng = seededRng(202);

  ctx.fillStyle = '#e8ecf2'; ctx.fillRect(0, 0, s, s);
  hctx.fillStyle = '#d0d0d0'; hctx.fillRect(0, 0, s, s);
  rctx.fillStyle = '#363636'; rctx.fillRect(0, 0, s, s); // glossy!

  const grid = 2;
  const sz = s / grid;
  for (let gx = 0; gx < grid; gx++) {
    for (let gy = 0; gy < grid; gy++) {
      const px = gx * sz;
      const py = gy * sz;
      const alt = (gx + gy) % 2 === 0;
      ctx.fillStyle = alt ? '#eef1f6' : '#dce3ed';
      ctx.fillRect(px, py, sz, sz);

      // Soft diagonal marble veins
      ctx.save();
      ctx.beginPath(); ctx.rect(px, py, sz, sz); ctx.clip();
      for (let v = 0; v < 7; v++) {
        ctx.strokeStyle = v % 2 === 0 ? 'rgba(130,145,168,0.22)' : 'rgba(180,192,210,0.28)';
        ctx.lineWidth = 1.5 + rng() * 5;
        const sx = px + rng() * sz;
        ctx.beginPath();
        ctx.moveTo(sx, py);
        ctx.bezierCurveTo(sx + (rng() - 0.5) * 90, py + sz * 0.35, sx + (rng() - 0.5) * 90, py + sz * 0.7, sx + (rng() - 0.5) * 70, py + sz);
        ctx.stroke();
      }
      ctx.restore();

      const rv = alt ? 38 : 54; // ~0.15 - 0.21 roughness!
      rctx.fillStyle = `rgb(${rv},${rv},${rv})`;
      rctx.fillRect(px + 3, py + 3, sz - 6, sz - 6);
    }
  }

  // Crisp bevel grout lines
  for (let i = 0; i <= grid; i++) {
    const p = i * sz;
    ctx.fillStyle = '#aeb7c4'; ctx.fillRect(p - 2, 0, 4, s); ctx.fillRect(0, p - 2, s, 4);
    hctx.fillStyle = '#383838'; hctx.fillRect(p - 3, 0, 6, s); hctx.fillRect(0, p - 3, s, 6);
    rctx.fillStyle = '#dcdcdc'; rctx.fillRect(p - 3, 0, 6, s); rctx.fillRect(0, p - 3, s, 6);
  }

  return {
    map: finalize(c, true, repeat),
    normalMap: heightToNormal(h, 2.5, repeat),
    roughnessMap: finalize(r, false, repeat),
  };
}

/** Seamless mossy forest dirt PBR (matte roughness + natural soil pebbles & moss) */
export function createMossyDirtPbr(repeat: [number, number] = [6, 6]): PbrTextureSet {
  const s = 512;
  const [c, ctx] = makeCanvas(s, s);
  const [h, hctx] = makeCanvas(s, s);
  const [r, rctx] = makeCanvas(s, s);
  const rng = seededRng(303);

  ctx.fillStyle = '#3a342e'; ctx.fillRect(0, 0, s, s);
  hctx.fillStyle = '#808080'; hctx.fillRect(0, 0, s, s);
  rctx.fillStyle = '#dcdcdc'; rctx.fillRect(0, 0, s, s);

  const blotch = (x: number, y: number, rad: number, rgba: string, tctx: CanvasRenderingContext2D) => {
    for (const ox of [-s, 0, s]) {
      for (const oy of [-s, 0, s]) {
        if (x + ox + rad < 0 || x + ox - rad > s || y + oy + rad < 0 || y + oy - rad > s) continue;
        const gr = tctx.createRadialGradient(x + ox, y + oy, rad * 0.08, x + ox, y + oy, rad);
        gr.addColorStop(0, rgba);
        gr.addColorStop(1, rgba.replace(/[\d.]+\)$/, '0)'));
        tctx.fillStyle = gr;
        tctx.beginPath(); tctx.arc(x + ox, y + oy, rad, 0, Math.PI * 2); tctx.fill();
      }
    }
  };

  for (let i = 0; i < 120; i++) {
    const x = rng() * s;
    const y = rng() * s;
    const rad = 22 + rng() * 68;
    const pick = rng();
    const col = pick < 0.42 ? 'rgba(68,54,42,0.45)' : pick < 0.72 ? 'rgba(38,62,40,0.42)' : 'rgba(28,24,22,0.45)';
    blotch(x, y, rad, col, ctx);
    blotch(x, y, rad * 0.7, pick > 0.5 ? 'rgba(215,215,215,0.28)' : 'rgba(45,45,45,0.28)', hctx);
  }
  for (let i = 0; i < 420; i++) {
    const x = rng() * s;
    const y = rng() * s;
    const rr = 1.5 + rng() * 3.8;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(92,80,68,0.55)' : 'rgba(34,28,24,0.55)';
    ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
    hctx.fillStyle = '#cfcfcf';
    hctx.beginPath(); hctx.arc(x, y, rr, 0, Math.PI * 2); hctx.fill();
  }

  return {
    map: finalize(c, true, repeat),
    normalMap: heightToNormal(h, 2.8, repeat),
    roughnessMap: finalize(r, false, repeat),
  };
}

/**
 * Procedural PBR outfit textures (fabric weave, cloth folds, stitching, metallic clasps)
 * so clothes react realistically to key/rim lights instead of looking flat!
 */
export function createOutfitFabricPbr(variant: 'baker' | 'rogue'): PbrTextureSet {
  const s = 512;
  const [c, ctx] = makeCanvas(s, s);
  const [h, hctx] = makeCanvas(s, s);
  const [r, rctx] = makeCanvas(s, s);
  const rng = seededRng(variant === 'baker' ? 404 : 505);

  // Subtle woven fabric height + roughness base
  hctx.fillStyle = '#808080'; hctx.fillRect(0, 0, s, s);
  rctx.fillStyle = '#c8c8c8'; rctx.fillRect(0, 0, s, s);

  if (variant === 'baker') {
    ctx.fillStyle = '#384861'; ctx.fillRect(0, 0, s, s);
    // Soft cloth drape folds
    const drape = ctx.createLinearGradient(0, 0, s, 0);
    drape.addColorStop(0, 'rgba(0,0,0,0.22)');
    drape.addColorStop(0.28, 'rgba(255,250,240,0.08)');
    drape.addColorStop(0.55, 'rgba(0,0,0,0.06)');
    drape.addColorStop(0.8, 'rgba(255,250,240,0.09)');
    drape.addColorStop(1, 'rgba(0,0,0,0.22)');
    ctx.fillStyle = drape; ctx.fillRect(0, 0, s, s);

    // Cream collar & gold clasp
    ctx.fillStyle = '#e8dfd1';
    ctx.beginPath(); ctx.moveTo(148, 0); ctx.lineTo(364, 0); ctx.lineTo(298, 166); ctx.lineTo(214, 166); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#baa990'; ctx.lineWidth = 6; ctx.stroke();

    ctx.fillStyle = '#d89d38'; ctx.beginPath(); ctx.roundRect(216, 48, 80, 32, 10); ctx.fill();
    ctx.strokeStyle = '#684610'; ctx.lineWidth = 5; ctx.stroke();
    rctx.fillStyle = '#363636'; rctx.fillRect(216, 48, 80, 32); // glossy gold clasp!
    hctx.fillStyle = '#e4e4e4'; hctx.fillRect(216, 48, 80, 32);

    // Off-white stitched baker apron
    ctx.fillStyle = '#dfd5c3';
    ctx.beginPath(); ctx.roundRect(102, 138, 308, 374, [24, 24, 0, 0]); ctx.fill();
    ctx.strokeStyle = '#242938'; ctx.lineWidth = 8; ctx.stroke();
    hctx.fillStyle = '#c8c8c8'; hctx.beginPath(); hctx.roundRect(102, 138, 308, 374, [24, 24, 0, 0]); hctx.fill();

    // Straps
    ctx.fillStyle = '#d2c7b2';
    ctx.fillRect(124, 0, 38, 152); ctx.fillRect(350, 0, 38, 152);
    hctx.fillStyle = '#d6d6d6'; hctx.fillRect(124, 0, 38, 152); hctx.fillRect(350, 0, 38, 152);

    // Rank-S badge
    ctx.fillStyle = '#232838'; ctx.beginPath(); ctx.arc(256, 224, 42, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f2bf50'; ctx.lineWidth = 8; ctx.stroke();
    ctx.fillStyle = '#ffe188'; ctx.font = '900 44px Arial Black, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('S', 256, 227);
    rctx.fillStyle = '#404040'; rctx.beginPath(); rctx.arc(256, 224, 44, 0, Math.PI * 2); rctx.fill();

    // Waist tie & stitched pocket
    ctx.fillStyle = '#cfc3ad'; ctx.fillRect(36, 290, 440, 34);
    ctx.strokeStyle = '#8b7b63'; ctx.lineWidth = 4; ctx.strokeRect(36, 290, 440, 34);
    hctx.fillStyle = '#dcdcdc'; hctx.fillRect(36, 290, 440, 34);

    ctx.fillStyle = '#dad0bc'; ctx.beginPath(); ctx.roundRect(160, 362, 192, 108, 12); ctx.fill();
    ctx.setLineDash([12, 8]); ctx.strokeStyle = '#998770'; ctx.lineWidth = 4; ctx.stroke(); ctx.setLineDash([]);
    hctx.fillStyle = '#dadada'; hctx.beginPath(); hctx.roundRect(160, 362, 192, 108, 12); hctx.fill();
  } else {
    // Rogue dark slate hoodie + stitched leather harness + crimson scarf + metallic buckles
    ctx.fillStyle = '#3d364a'; ctx.fillRect(0, 0, s, s);
    const fold = ctx.createLinearGradient(0, 0, s, 0);
    fold.addColorStop(0, 'rgba(0,0,0,0.28)');
    fold.addColorStop(0.5, 'rgba(180,200,255,0.12)');
    fold.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = fold; ctx.fillRect(0, 0, s, s);

    // Subtle diagonal leather harness
    ctx.save(); ctx.translate(256, 256); ctx.rotate(-0.62);
    ctx.fillStyle = '#6c452d'; ctx.fillRect(-38, -360, 76, 720);
    ctx.strokeStyle = '#24140b'; ctx.lineWidth = 6; ctx.strokeRect(-38, -360, 76, 720);
    ctx.setLineDash([14, 10]); ctx.strokeStyle = '#c4966e'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-26, -340); ctx.lineTo(-26, 340); ctx.moveTo(26, -340); ctx.lineTo(26, 340); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#e5b852'; ctx.beginPath(); ctx.roundRect(-48, -28, 96, 56, 8); ctx.fill();
    ctx.strokeStyle = '#4a3010'; ctx.lineWidth = 5; ctx.stroke();
    ctx.restore();

    hctx.save(); hctx.translate(256, 256); hctx.rotate(-0.62);
    hctx.fillStyle = '#dcdcdc'; hctx.fillRect(-38, -360, 76, 720);
    hctx.fillStyle = '#f2f2f2'; hctx.fillRect(-48, -28, 96, 56);
    hctx.restore();
    rctx.save(); rctx.translate(256, 256); rctx.rotate(-0.62);
    rctx.fillStyle = '#6a6a6a'; rctx.fillRect(-38, -360, 76, 720); // leather sheen
    rctx.fillStyle = '#2d2d2d'; rctx.fillRect(-48, -28, 96, 56); // metallic buckle!
    rctx.restore();

    // Crimson scarf collar
    ctx.fillStyle = '#be2f43';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(512, 0); ctx.lineTo(440, 108); ctx.lineTo(256, 136); ctx.lineTo(72, 108); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#4a0d16'; ctx.lineWidth = 8; ctx.stroke();
    hctx.fillStyle = '#ebebeb';
    hctx.beginPath(); hctx.moveTo(0, 0); hctx.lineTo(512, 0); hctx.lineTo(440, 108); hctx.lineTo(256, 136); hctx.lineTo(72, 108); hctx.closePath(); hctx.fill();

    // Waist belt + silver buckle
    ctx.fillStyle = '#211d29'; ctx.fillRect(0, 396, 512, 62);
    ctx.fillStyle = '#b9c4da'; ctx.fillRect(210, 386, 92, 82);
    ctx.strokeStyle = '#14121b'; ctx.lineWidth = 7; ctx.strokeRect(210, 386, 92, 82);
    ctx.fillStyle = '#3b3749'; ctx.fillRect(232, 408, 48, 38);
    rctx.fillStyle = '#323232'; rctx.fillRect(210, 386, 92, 82);
  }

  // Subtle silky cloth weave (avoid heavy pixelated grid on close-ups)
  for (let i = 0; i < s; i += 8) {
    hctx.fillStyle = i % 16 === 0 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.025)';
    hctx.fillRect(0, i, s, 3);
    hctx.fillRect(i, 0, 3, s);
  }
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(rng() * s, rng() * s, 2, 2);
  }

  return {
    map: finalize(c, true),
    normalMap: heightToNormal(h, 2.0),
    roughnessMap: finalize(r, false),
  };
}
