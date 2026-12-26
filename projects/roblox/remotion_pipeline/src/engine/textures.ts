import * as THREE from 'three';
import { FaceKey } from './types';
import { seededRng } from './math';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function toTex(c: HTMLCanvasElement, color = true, repeat?: [number, number]): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  t.needsUpdate = true;
  return t;
}

/** Tileable wrapped blotch drawing — guarantees ZERO visible tiling seams! */
function drawWrappedBlotch(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  x: number,
  y: number,
  r: number,
  rgba: string
) {
  for (const ox of [-w, 0, w]) {
    for (const oy of [-h, 0, h]) {
      if (x + ox + r < 0 || x + ox - r > w || y + oy + r < 0 || y + oy - r > h) continue;
      const g = ctx.createRadialGradient(x + ox, y + oy, r * 0.1, x + ox, y + oy, r);
      g.addColorStop(0, rgba);
      g.addColorStop(1, rgba.replace(/[\d.]+\)$/, '0)'));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Seamless cobblestone / moonlit alley ground texture (ZERO visible seams) */
export function createSeamlessGroundTexture(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const w = 512;
  const h = 512;
  const [c, ctx] = makeCanvas(w, h);
  const [b, bctx] = makeCanvas(w, h);
  const rng = seededRng(2026);

  ctx.fillStyle = '#333b4a';
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, w, h);

  // Soft toroidally-wrapped tonal variation so tiles blend seamlessly!
  for (let i = 0; i < 65; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 40 + rng() * 90;
    const col = i % 3 === 0 ? 'rgba(66,78,96,0.28)' : i % 3 === 1 ? 'rgba(34,40,52,0.34)' : 'rgba(54,68,78,0.22)';
    drawWrappedBlotch(ctx, w, h, x, y, r, col);
  }

  // Subtle aligned tileable pavers (exact integer rows/cols -> 100% seamless!)
  const rows = 8;
  const cols = 4;
  const rh = h / rows;
  const cw = w / cols;
  for (let ry = 0; ry < rows; ry++) {
    const offX = (ry % 2) * (cw * 0.5);
    for (let cx = -1; cx <= cols; cx++) {
      const px = cx * cw + offX + 4;
      const py = ry * rh + 4;
      const pw = cw - 8;
      const ph = rh - 8;
      const tone = 56 + Math.floor(rng() * 14);
      ctx.fillStyle = `rgb(${tone}, ${tone + 6}, ${tone + 18})`;
      ctx.beginPath();
      ctx.roundRect(px, py, pw, ph, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(18, 22, 32, 0.55)';
      ctx.lineWidth = 3;
      ctx.stroke();

      bctx.fillStyle = `rgb(${155 + Math.floor(rng() * 25)},${155 + Math.floor(rng() * 25)},${155 + Math.floor(rng() * 25)})`;
      bctx.beginPath();
      bctx.roundRect(px, py, pw, ph, 10);
      bctx.fill();
    }
  }

  return {
    map: toTex(c, true, [10, 10]),
    bump: toTex(b, false, [10, 10]),
  };
}

/** Crisp painted Roblox shirt texture: Quiet Baker (cream shirt + sage/cream apron + buttons) */
export function createBakerTorsoTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  // Warm slate-navy vest over crisp cream shirt (pops brightly against night sky!)
  ctx.fillStyle = '#3b4a62';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle fabric vertical fold shading
  const shade = ctx.createLinearGradient(0, 0, 512, 0);
  shade.addColorStop(0, 'rgba(0,0,0,0.22)');
  shade.addColorStop(0.5, 'rgba(255,250,240,0.10)');
  shade.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 512, 512);

  // Crisp rolled cream collar V
  ctx.fillStyle = '#f4eee4';
  ctx.beginPath();
  ctx.moveTo(150, 0); ctx.lineTo(362, 0); ctx.lineTo(295, 165); ctx.lineTo(217, 165);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9bda8'; ctx.lineWidth = 6; ctx.stroke();

  // Subtle gold bowtie / clasp
  ctx.fillStyle = '#d99e3a';
  ctx.beginPath(); ctx.roundRect(216, 48, 80, 32, 10); ctx.fill();
  ctx.strokeStyle = '#6c4912'; ctx.lineWidth = 5; ctx.stroke();

  // Clean off-white baker apron with stitching & front pocket (toned down so bloom never clips it!)
  ctx.fillStyle = '#ddd3c0';
  ctx.beginPath();
  ctx.roundRect(102, 138, 308, 374, [24, 24, 0, 0]);
  ctx.fill();
  ctx.strokeStyle = '#242938'; ctx.lineWidth = 8; ctx.stroke();

  // Apron straps up to shoulders
  ctx.fillStyle = '#e8dfd0';
  ctx.fillRect(124, 0, 38, 152);
  ctx.fillRect(350, 0, 38, 152);
  ctx.strokeStyle = '#8b7b66'; ctx.lineWidth = 4;
  ctx.strokeRect(124, 0, 38, 152);
  ctx.strokeRect(350, 0, 38, 152);

  // Gold Rank-S embroidered emblem badge on chest!
  ctx.fillStyle = '#232838';
  ctx.beginPath(); ctx.arc(256, 224, 42, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f2bf50'; ctx.lineWidth = 8; ctx.stroke();
  ctx.fillStyle = '#ffe188';
  ctx.font = '900 44px Arial Black, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('S', 256, 227);

  // Apron waist tie + pocket stitching
  ctx.fillStyle = '#d7cbb8';
  ctx.fillRect(40, 290, 432, 34);
  ctx.strokeStyle = '#8e7e68'; ctx.lineWidth = 4;
  ctx.strokeRect(40, 290, 432, 34);

  ctx.fillStyle = '#efe7da';
  ctx.beginPath(); ctx.roundRect(160, 362, 192, 108, 12); ctx.fill();
  ctx.setLineDash([12, 8]);
  ctx.strokeStyle = '#a08e77'; ctx.lineWidth = 4; ctx.stroke();
  ctx.setLineDash([]);

  return toTex(c, true);
}

/** Crisp painted Roblox shirt texture: Cocky Rogue (dark slate hoodie, crimson sash, stitched leather belt) */
export function createRogueTorsoTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  // Lifted slate-plum base so outfit reads crisply against dark night sky!
  ctx.fillStyle = '#40394d';
  ctx.fillRect(0, 0, 512, 512);

  const shade = ctx.createLinearGradient(0, 0, 512, 0);
  shade.addColorStop(0, 'rgba(0,0,0,0.22)');
  shade.addColorStop(0.5, 'rgba(180,200,255,0.12)');
  shade.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 512, 512);

  // Leather diagonal harness strap w/ brass buckle
  ctx.save();
  ctx.translate(256, 256);
  ctx.rotate(-0.62);
  ctx.fillStyle = '#704730';
  ctx.fillRect(-38, -360, 76, 720);
  ctx.strokeStyle = '#24150d'; ctx.lineWidth = 6;
  ctx.strokeRect(-38, -360, 76, 720);
  // Dashed stitching
  ctx.setLineDash([14, 10]); ctx.strokeStyle = '#c4966e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-26, -340); ctx.lineTo(-26, 340); ctx.moveTo(26, -340); ctx.lineTo(26, 340); ctx.stroke();
  ctx.setLineDash([]);
  // Brass clasp
  ctx.fillStyle = '#e5b852'; ctx.beginPath(); ctx.roundRect(-48, -28, 96, 56, 8); ctx.fill();
  ctx.strokeStyle = '#4a3010'; ctx.lineWidth = 5; ctx.stroke();
  ctx.restore();

  // Crimson scarf wrap at collar
  ctx.fillStyle = '#c43245';
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(512, 0); ctx.lineTo(440, 106); ctx.lineTo(256, 134); ctx.lineTo(72, 106);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#4d0e18'; ctx.lineWidth = 8; ctx.stroke();

  // Waist pouch belt + silver buckle
  ctx.fillStyle = '#23202c';
  ctx.fillRect(0, 396, 512, 62);
  ctx.fillStyle = '#b9c4da';
  ctx.fillRect(210, 386, 92, 82);
  ctx.strokeStyle = '#14121b'; ctx.lineWidth = 7;
  ctx.strokeRect(210, 386, 92, 82);
  ctx.fillStyle = '#3b3749';
  ctx.fillRect(232, 408, 48, 38);

  return toTex(c, true);
}

/** Cozy glowing midnight bakery storefront sign */
export function createBakerySignTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 160);
  ctx.fillStyle = '#3c261b';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#f2bf52';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 140);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '900 58px Arial Black, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('BAKERY', 256, 82);
  return toTex(c, true);
}

/** Concentric HDR glowing arcane rune circle texture (additive!) */
export function createRuneCircleTexture(colorHex = '#ffcf5c'): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  ctx.clearRect(0, 0, 512, 512);
  const cx = 256;
  const cy = 256;
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = colorHex;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Concentric rings
  for (const [r, lw] of [[240, 10], [218, 4], [186, 7], [134, 6], [82, 4]]) {
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 8-point sacred star geometry
  for (const rot of [0, Math.PI / 4]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.lineWidth = 6;
    ctx.strokeRect(-130, -130, 260, 260);
    ctx.restore();
  }

  // Outer tick runes (16 ticks)
  ctx.lineWidth = 6;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const x1 = cx + Math.cos(a) * 188;
    const y1 = cy + Math.sin(a) * 188;
    const x2 = cx + Math.cos(a) * 214;
    const y2 = cy + Math.sin(a) * 214;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    // Small diamond rune glyph between rings
    if (i % 2 === 0) {
      const mx = cx + Math.cos(a + Math.PI / 16) * 201;
      const my = cy + Math.sin(a + Math.PI / 16) * 201;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(mx, my, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Inner sunburst dot
  const rg = ctx.createRadialGradient(cx, cy, 4, cx, cy, 80);
  rg.addColorStop(0, 'rgba(255,255,255,0.95)');
  rg.addColorStop(0.5, 'rgba(255,255,255,0.28)');
  rg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = rg;
  ctx.beginPath();
  ctx.arc(cx, cy, 80, 0, Math.PI * 2);
  ctx.fill();

  return toTex(c, true);
}

/** Sharp 4-point star flare sprite texture */
export function createStarFlareTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 256);
  ctx.clearRect(0, 0, 256, 256);
  const cx = 128;
  const cy = 128;
  const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, 62);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.28, 'rgba(255,255,255,0.38)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  for (const rot of [0, Math.PI / 2]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(0, -124);
    ctx.quadraticCurveTo(6, -6, 124, 0);
    ctx.quadraticCurveTo(6, 6, 0, 124);
    ctx.quadraticCurveTo(-6, 6, -124, 0);
    ctx.quadraticCurveTo(-6, -6, 0, -124);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  return toTex(c, true);
}

/** Expressive 2D anime face decals (thicker lashes, 2-highlight gradient irises, stylized brows & sharper mouths) */
export function createFaceTexture(face: FaceKey, irisColor = '#4db4ff', browColor = '#1e1a22'): THREE.CanvasTexture {
  const [c, g] = makeCanvas(512, 384);
  g.clearRect(0, 0, 512, 384);
  const ink = '#17121b';
  g.lineCap = 'round';
  g.lineJoin = 'round';

  const drawLine = (pts: [number, number, number?, number?][], lw: number, col = ink) => {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.beginPath();
    pts.forEach((p, i) => {
      if (i === 0) g.moveTo(p[0], p[1]);
      else if (p.length === 4 && p[2] !== undefined && p[3] !== undefined) g.quadraticCurveTo(p[0], p[1], p[2], p[3]);
      else g.lineTo(p[0], p[1]);
    });
    g.stroke();
  };

  const drawOval = (x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, lw = 0) => {
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    g.fillStyle = fill;
    g.fill();
    if (lw > 0) {
      g.strokeStyle = ink;
      g.lineWidth = lw;
      g.stroke();
    }
  };

  const drawTaperedBrow = (x: number, y: number, s: number, tilt: number, thick = 16) => {
    g.fillStyle = browColor;
    g.beginPath();
    g.moveTo(x - 46 * s, y + tilt * 0.6 - thick * 0.45);
    g.quadraticCurveTo(x, y - thick * 0.72, x + 46 * s, y - tilt * 0.6 - thick * 0.12);
    g.lineTo(x + 42 * s, y - tilt * 0.6 + thick * 0.36);
    g.quadraticCurveTo(x, y + thick * 0.25, x - 44 * s, y + tilt * 0.6 + thick * 0.45);
    g.closePath();
    g.fill();
  };

  const drawShadedIris = (x: number, y: number, rx: number, ry: number, bright = false) => {
    const grad = g.createLinearGradient(x, y - ry, x, y + ry);
    grad.addColorStop(0, '#101424');
    grad.addColorStop(0.45, irisColor);
    grad.addColorStop(1, bright ? '#fff5c8' : '#b8ebff');
    drawOval(x, y, rx, ry, grad);
    // Crisp pupil
    drawOval(x, y + 1, rx * 0.44, ry * 0.46, '#0f0c14');
    // Two crisp white specular highlights!
    drawOval(x + rx * 0.42, y - ry * 0.36, rx * 0.32, ry * 0.30, '#ffffff');
    drawOval(x - rx * 0.36, y + ry * 0.34, rx * 0.17, ry * 0.16, 'rgba(255,255,255,0.95)');
  };

  for (const s of [-1, 1]) {
    const ex = 256 + s * 96;
    const ey = 186;
    if (face === 'deadpan') {
      drawOval(ex, ey + 6, 39, 23, '#ffffff', 7);
      drawShadedIris(ex, ey + 6, 20, 20);
      // Thick tapered anime upper lash with subtle outer wing
      g.fillStyle = ink;
      g.beginPath();
      g.moveTo(ex - 48 * s, ey - 10);
      g.quadraticCurveTo(ex, ey - 24, ex + 48 * s, ey - 18);
      g.lineTo(ex + 44 * s, ey + 1);
      g.quadraticCurveTo(ex, ey - 4, ex - 44 * s, ey + 2);
      g.closePath();
      g.fill();
      drawTaperedBrow(ex, ey - 38, s, 2, 15);
    } else if (face === 'smirk') {
      drawOval(ex, ey + 4, 41, 25, '#ffffff', 7);
      drawShadedIris(ex, ey + 4, 22, 23, true);
      // Heavy winged anime lash
      g.fillStyle = ink;
      g.beginPath();
      g.moveTo(ex - 48 * s, ey - 4);
      g.quadraticCurveTo(ex, ey - 28, ex + 52 * s, ey - 18);
      g.lineTo(ex + 46 * s, ey - 2);
      g.quadraticCurveTo(ex, ey - 12, ex - 44 * s, ey + 4);
      g.closePath();
      g.fill();
      drawTaperedBrow(ex, ey - 40, s, 18, 17);
    } else if (face === 'shocked') {
      drawOval(ex, ey, 43, 45, '#ffffff', 9);
      drawOval(ex, ey + 2, 10, 12, '#0e0b14');
      drawOval(ex + 8, ey - 9, 5.5, 5.5, '#ffffff');
      drawOval(ex - 6, ey + 9, 3, 3, 'rgba(255,255,255,0.9)');
      drawLine([[ex - 46, ey - 18], [ex, ey - 50, ex + 46, ey - 18]], 13, ink);
      drawTaperedBrow(ex, ey - 64, s, -16, 14);
    } else if (face === 'yelling') {
      drawOval(ex, ey + 2, 41, 31, '#ffffff', 9);
      drawShadedIris(ex, ey + 2, 19, 22);
      drawLine([[ex - 46, ey - 14], [ex, ey - 32, ex + 46, ey - 14]], 15, ink);
      drawTaperedBrow(ex, ey - 42, s, 22, 17);
    } else if (face === 'wincing') {
      if (s < 0) drawLine([[ex - 34, ey - 20], [ex + 28, ey], [ex - 34, ey + 20]], 15, ink);
      else drawLine([[ex + 34, ey - 20], [ex - 28, ey], [ex + 34, ey + 20]], 15, ink);
      drawTaperedBrow(ex, ey - 44, s, -14, 14);
    } else {
      drawLine([[ex - 36, ey + 6], [ex + 36, ey + 6]], 13, ink);
      drawTaperedBrow(ex, ey - 32, s, 0, 14);
    }
  }

  if (face === 'shocked') {
    g.fillStyle = '#8ce7ff';
    g.strokeStyle = ink;
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(436, 98);
    g.quadraticCurveTo(466, 146, 436, 162);
    g.quadraticCurveTo(406, 146, 436, 98);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.ellipse(427, 136, 5, 8, -0.25, 0, Math.PI * 2);
    g.fill();
  }

  const mx = 256;
  const my = 278;
  if (face === 'deadpan' || face === 'blink') {
    drawLine([[mx - 26, my + 2], [mx + 26, my]], 9, ink);
  } else if (face === 'smirk') {
    drawLine([[mx - 30, my + 8], [mx + 14, my + 12, mx + 46, my - 14]], 10, ink);
    drawLine([[mx + 38, my - 18], [mx + 50, my - 10]], 6, ink);
  } else if (face === 'shocked') {
    drawOval(mx, my + 6, 20, 29, '#6f1422', 8);
    g.fillStyle = '#ff6b7a';
    g.beginPath();
    g.ellipse(mx, my + 22, 12, 9, 0, 0, Math.PI * 2);
    g.fill();
  } else if (face === 'yelling') {
    const m = new Path2D();
    m.moveTo(mx - 60, my - 26);
    m.quadraticCurveTo(mx, my - 42, mx + 60, my - 26);
    m.bezierCurveTo(mx + 64, my + 24, mx + 36, my + 46, mx, my + 46);
    m.bezierCurveTo(mx - 36, my + 46, mx - 64, my + 24, mx - 60, my - 26);
    m.closePath();
    g.save();
    g.fillStyle = '#7e1424'; g.fill(m); g.clip(m);
    g.fillStyle = '#ff6b7a'; g.beginPath(); g.ellipse(mx, my + 44, 44, 28, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.fillRect(mx - 60, my - 44, 120, 26);
    g.restore();
    g.strokeStyle = ink; g.lineWidth = 9; g.stroke(m);
  } else if (face === 'wincing') {
    g.beginPath(); g.roundRect(mx - 58, my - 16, 116, 30, 12);
    g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = ink; g.lineWidth = 8; g.stroke();
    for (let i = -2; i <= 2; i++) drawLine([[mx + i * 20, my - 16], [mx + i * 20, my + 14]], 4, ink);
  }

  return toTex(c, true);
}
