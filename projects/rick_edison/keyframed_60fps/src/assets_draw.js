/**
 * Tactile Rick's Clips-style Illustrated 2.5D Environment & Prop Painters
 * 100% pure code Canvas2D — zero images, zero video gen, crisp at 1080x1920.
 */
import { mulberry32, clamp01, lerp } from './keyframes.js';

export const W = 1080;
export const H = 1920;

const INK = '#1d1714';

// Precompute subtle deterministic film grain pattern once
let _grainCanvas = null;
export function getGrainCanvas() {
  if (_grainCanvas) return _grainCanvas;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const rng = mulberry32(909);
  const img = g.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = rng() > 0.5 ? 255 : 0;
    img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v;
    img.data[i + 3] = Math.floor(rng() * 18);
  }
  g.putImageData(img, 0, 0);
  _grainCanvas = c;
  return c;
}

// Precompute dust motes & underwater bubbles deterministically
const _rng = mulberry32(4242);
export const DUST_MOTES = Array.from({ length: 65 }, () => ({
  x: _rng() * W,
  y: _rng() * H,
  r: 1.5 + _rng() * 3.4,
  spd: 12 + _rng() * 28,
  ph: _rng() * Math.PI * 2,
}));
export const BUBBLES = Array.from({ length: 38 }, () => ({
  x: 70 + _rng() * (W - 140),
  y: _rng() * H,
  r: 4 + _rng() * 14,
  spd: 55 + _rng() * 90,
  ph: _rng() * Math.PI * 2,
}));

/** Soft warm wood-plank floor + circular concentric braided rug */
export function drawFloorAndRug(ctx, rugY = 1495, rugRx = 470, rugRy = 135, tint = 'olive') {
  // Plank floor
  const fg = ctx.createLinearGradient(0, 1290, 0, H);
  fg.addColorStop(0, tint === 'lab' ? '#2c1b0f' : '#2a1c13');
  fg.addColorStop(1, '#120b07');
  ctx.fillStyle = fg;
  ctx.fillRect(0, 1290, W, H - 1290);

  // Subtle floor plank lines converging gently
  ctx.strokeStyle = 'rgba(0,0,0,0.32)';
  ctx.lineWidth = 3;
  for (let i = -5; i <= 5; i++) {
    ctx.beginPath();
    ctx.moveTo(W / 2 + i * 95, 1290);
    ctx.lineTo(W / 2 + i * 190, H);
    ctx.stroke();
  }

  // Soft rug drop shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(W / 2, rugY + 14, rugRx + 16, rugRy + 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Concentric brown & cream braided stripes
  const rings = [
    [1.00, '#2e1d12'],
    [0.91, '#c8a373'],
    [0.80, '#3b2416'],
    [0.68, '#cda878'],
    [0.56, '#422919'],
    [0.44, '#d1ad7e'],
    [0.32, '#472c1a'],
    [0.20, '#caa474'],
    [0.10, '#4f321e'],
  ];
  for (const [k, col] of rings) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(W / 2, rugY, rugRx * k, rugRy * k, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle braided stitching lines
  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 2;
  for (let k = 0.25; k < 0.99; k += 0.11) {
    ctx.beginPath();
    ctx.ellipse(W / 2, rugY, rugRx * k, rugRy * k, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Moody forest-olive study room walls + wainscoting + oval silhouette portrait */
export function drawStudyBackground(ctx, parallaxX = 0) {
  const wg = ctx.createLinearGradient(0, 0, 0, 1300);
  wg.addColorStop(0, '#18241d');
  wg.addColorStop(0.55, '#25352c');
  wg.addColorStop(1, '#1a251f');
  ctx.fillStyle = wg;
  ctx.fillRect(-120, -60, W + 240, 1380);

  // Subtle ceiling beam
  ctx.fillStyle = '#15120e';
  ctx.fillRect(-120, -60, W + 240, 135);
  ctx.fillStyle = '#3b291a';
  ctx.fillRect(-120, 72, W + 240, 22);

  // Wooden wainscoting panels along lower wall
  const wy = 985;
  ctx.fillStyle = '#3c291b';
  ctx.fillRect(-120, wy, W + 240, 325);
  ctx.fillStyle = '#5a3e29';
  ctx.fillRect(-120, wy - 10, W + 240, 24);
  ctx.fillStyle = '#24180f';
  ctx.fillRect(-120, wy + 12, W + 240, 6);
  for (let x = -40; x < W + 80; x += 220) {
    const px = x + parallaxX * 0.25;
    ctx.fillStyle = '#302015';
    ctx.strokeStyle = '#523825';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(px + 22, wy + 40, 176, 245, 6);
    ctx.fill();
    ctx.stroke();
  }

  // Framed oval dark silhouette portrait on right wall!
  ctx.save();
  ctx.translate(875 + parallaxX * 0.35, 585);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(10, 14, 114, 152, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4e3521';
  ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(0, 0, 114, 150, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#8b6a48';
  ctx.beginPath(); ctx.ellipse(0, 0, 98, 134, 0, 0, Math.PI * 2); ctx.fill();
  const pg = ctx.createRadialGradient(0, -24, 10, 0, 0, 130);
  pg.addColorStop(0, '#9c8369');
  pg.addColorStop(1, '#31261d');
  ctx.fillStyle = pg;
  ctx.beginPath(); ctx.ellipse(0, 0, 88, 124, 0, 0, Math.PI * 2); ctx.fill();
  // Head & shoulders silhouette
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, 88, 124, 0, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = '#1b1613';
  ctx.beginPath(); ctx.arc(-4, -22, 34, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-2, 88, 66, 78, 0, Math.PI, 0); ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** Round wooden side stools + navy notebook prop */
export function drawStools(ctx, parallaxX = 0, showNotebook = true, showGramophone = false) {
  const drawOne = (cx, topY, dir) => {
    ctx.save();
    ctx.translate(cx + parallaxX * 0.55, topY);
    // Floor shadow
    ctx.fillStyle = 'rgba(0,0,0,0.38)';
    ctx.beginPath(); ctx.ellipse(0, 290, 95, 22, 0, 0, Math.PI * 2); ctx.fill();
    // 3 legs
    ctx.strokeStyle = INK; ctx.lineWidth = 22; ctx.lineCap = 'round';
    for (const dx of [-58, 0, 58]) {
      ctx.beginPath(); ctx.moveTo(dx * 0.72, 16); ctx.lineTo(dx * 1.15, 285); ctx.stroke();
    }
    ctx.strokeStyle = '#5a3b24'; ctx.lineWidth = 14;
    for (const dx of [-58, 0, 58]) {
      ctx.beginPath(); ctx.moveTo(dx * 0.72, 16); ctx.lineTo(dx * 1.15, 285); ctx.stroke();
    }
    // Crossbars
    ctx.strokeStyle = '#472d1a'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(-64, 200); ctx.lineTo(64, 200); ctx.stroke();
    // Stool top disc
    ctx.fillStyle = '#734f32'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(0, 8, 92, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#8b6342';
    ctx.beginPath(); ctx.ellipse(0, 2, 90, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  drawOne(128, 1140, -1);
  drawOne(952, 1140, 1);

  if (showNotebook) {
    ctx.save();
    ctx.translate(126 + parallaxX * 0.55, 1126);
    ctx.rotate(-0.08);
    ctx.fillStyle = '#253c5e'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(-52, -18, 104, 28, 4); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#efe6d2';
    ctx.fillRect(-44, 0, 88, 9);
    ctx.restore();
  }

  if (showGramophone) {
    ctx.save();
    ctx.translate(132 + parallaxX * 0.55, 1132);
    // Wooden box base
    ctx.fillStyle = '#5c361e'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.roundRect(-58, -50, 116, 54, 6); ctx.fill(); ctx.stroke();
    // Record disc
    ctx.fillStyle = '#1d1b1b';
    ctx.beginPath(); ctx.ellipse(0, -52, 48, 10, 0, 0, Math.PI * 2); ctx.fill();
    // Brass swan neck & horn
    ctx.strokeStyle = '#d1a24a'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(14, -52); ctx.bezierCurveTo(18, -118, -10, -145, -28, -155); ctx.stroke();
    const hg = ctx.createLinearGradient(-70, -250, 60, -135);
    hg.addColorStop(0, '#f7dc8e'); hg.addColorStop(0.5, '#c48d32'); hg.addColorStop(1, '#6f4b14');
    ctx.fillStyle = hg; ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-26, -155);
    ctx.quadraticCurveTo(-78, -210, -32, -268);
    ctx.lineTo(74, -220);
    ctx.quadraticCurveTo(44, -140, -12, -148);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}

/** Vintage wooden dining chair (draw behind seated character!) */
export function drawWoodChair(ctx, cx = W / 2, seatY = 1225) {
  ctx.save();
  ctx.translate(cx, seatY);

  // Legs
  ctx.lineCap = 'round';
  const legs = [[-145, 0, -162, 270], [145, 0, 162, 270], [-115, 0, -125, 225], [115, 0, 125, 225]];
  for (const [x0, y0, x1, y1] of legs) {
    ctx.strokeStyle = INK; ctx.lineWidth = 28;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 18;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
  // Crossbars
  ctx.strokeStyle = '#472d1b'; ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(-148, 170); ctx.lineTo(148, 170);
  ctx.stroke();

  // Backrest posts & curved spindles
  for (const sx of [-138, 138]) {
    ctx.strokeStyle = INK; ctx.lineWidth = 30;
    ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx * 1.12, -310); ctx.stroke();
    ctx.strokeStyle = '#6c482c'; ctx.lineWidth = 20;
    ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx * 1.12, -310); ctx.stroke();
  }
  for (const dx of [-82, -28, 28, 82]) {
    ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(dx, 0); ctx.lineTo(dx * 1.05, -285); ctx.stroke();
  }
  // Top curved crest rail
  ctx.fillStyle = '#734e30'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-172, -342, 344, 58, 18);
  ctx.fill(); ctx.stroke();

  // Seat plank
  ctx.fillStyle = '#7d5536'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.roundRect(-174, -22, 348, 42, 10);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

/** Glossy white enamel pie plate + soft shadow */
export function drawPlate(ctx, cx, cy, scale = 1.0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.44)';
  ctx.beginPath(); ctx.ellipse(0, 18, 128, 34, 0, 0, Math.PI * 2); ctx.fill();
  // Outer rim wall
  ctx.fillStyle = '#cfd6de'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(0, 6, 122, 36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Bright inner enamel face
  const ig = ctx.createLinearGradient(-90, -24, 90, 20);
  ig.addColorStop(0, '#eef2f6'); ig.addColorStop(0.55, '#dce2e8'); ig.addColorStop(1, '#bcc5cf');
  ctx.fillStyle = ig;
  ctx.beginPath(); ctx.ellipse(0, -4, 114, 29, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#333b42'; ctx.lineWidth = 4;
  ctx.stroke();
  // Inner concave basin rim
  ctx.fillStyle = '#e7ecf0';
  ctx.strokeStyle = 'rgba(60,72,82,0.28)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -2, 86, 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/** Ultra-glossy mirror chrome steel ball with realistic studio/bulb reflection */
export function drawSteelBall(ctx, cx, cy, r = 56, glintPhase = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  // Dark metallic spherical gradient
  const g = ctx.createRadialGradient(-r * 0.34, -r * 0.36, r * 0.08, 0, 0, r * 1.05);
  g.addColorStop(0.0, '#ffffff');
  g.addColorStop(0.18, '#dbe3ec');
  g.addColorStop(0.42, '#7d8a98');
  g.addColorStop(0.68, '#2d333b');
  g.addColorStop(0.88, '#5a5042');
  g.addColorStop(1.0, '#1e2126');
  ctx.fillStyle = g;
  ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Reflected glowing Edison bulb window highlight!
  ctx.fillStyle = 'rgba(255,244,205,0.92)';
  ctx.beginPath(); ctx.ellipse(-r * 0.28, -r * 0.34, r * 0.24, r * 0.14, -0.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,215,140,0.45)';
  ctx.beginPath(); ctx.arc(r * 0.26, r * 0.38, r * 0.14, 0, Math.PI * 2); ctx.fill();

  // Animated 4-point specular glint
  const gs = r * (0.28 + 0.14 * Math.sin(glintPhase));
  ctx.save();
  ctx.translate(-r * 0.30, -r * 0.34);
  ctx.rotate(glintPhase * 0.18);
  ctx.fillStyle = 'rgba(255,252,235,0.85)';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? gs : gs * 0.18;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

/** Expanding golden acoustic CLANG sound-wave ripples! */
export function drawSoundRipples(ctx, tLocal, cx, cy, count = 4) {
  if (tLocal < 0 || tLocal > 1.8) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < count; i++) {
    const p = (tLocal - i * 0.13) / 0.95;
    if (p <= 0 || p >= 1) continue;
    const e = 1 - Math.pow(1 - p, 3);
    const rx = lerp(70, 480, e);
    const ry = rx * 0.28;
    ctx.strokeStyle = `rgba(255, 240, 178, ${((1 - p) * 0.92).toFixed(3)})`;
    ctx.lineWidth = lerp(12, 3, p);
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}

/** Hanging vintage Edison bulb + animated volumetric golden cone + dust motes */
export function drawEdisonBulbAndCone(ctx, t, bx = W / 2, by = 290, swayAngle = 0, coneAlpha = 0.26) {
  ctx.save();
  // Gently swaying bulb cord from ceiling pivot
  ctx.translate(bx, 0);
  ctx.rotate(swayAngle);

  // Volumetric golden spotlight cone!
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const flicker = 0.92 + 0.08 * Math.sin(t * 7.8) * Math.cos(t * 13.1);
  const cg = ctx.createLinearGradient(0, by, 0, 1620);
  cg.addColorStop(0.0, `rgba(255, 224, 145, ${(coneAlpha * flicker).toFixed(3)})`);
  cg.addColorStop(0.45, `rgba(255, 200, 108, ${(coneAlpha * 0.42 * flicker).toFixed(3)})`);
  cg.addColorStop(1.0, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.moveTo(-28, by + 20);
  ctx.lineTo(28, by + 20);
  ctx.lineTo(620, 1650);
  ctx.lineTo(-620, 1650);
  ctx.closePath();
  ctx.fill();

  // Warm bulb radial halo
  const hg = ctx.createRadialGradient(0, by, 10, 0, by, 260);
  hg.addColorStop(0.0, `rgba(255, 245, 200, ${(0.88 * flicker).toFixed(3)})`);
  hg.addColorStop(0.32, `rgba(255, 202, 102, ${(0.34 * flicker).toFixed(3)})`);
  hg.addColorStop(1.0, 'rgba(255, 190, 80, 0)');
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(0, by, 260, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Cord & brass socket
  ctx.strokeStyle = '#15120f'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(0, by - 58); ctx.stroke();
  ctx.fillStyle = '#4e3c26'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(-22, by - 64, 44, 38, 6); ctx.fill(); ctx.stroke();

  // Glowing glass tear bulb
  ctx.fillStyle = 'rgba(255,244,195,0.92)';
  ctx.beginPath(); ctx.ellipse(0, by, 34, 46, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#fff5cf'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-10, by - 22); ctx.lineTo(-8, by + 18); ctx.lineTo(0, by - 14); ctx.lineTo(8, by + 18); ctx.lineTo(10, by - 22); ctx.stroke();
  ctx.restore();

  // Floating golden dust motes
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const d of DUST_MOTES) {
    const x = (d.x + Math.sin(t * 0.65 + d.ph) * 28 + W) % W;
    const y = (d.y - t * d.spd + H * 20) % H;
    const a = (0.18 + 0.34 * (0.5 + 0.5 * Math.sin(t * 2.1 + d.ph)));
    ctx.fillStyle = `rgba(255,232,175,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, d.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/** Warm 1890s Menlo Park Apothecary Lab shelf backdrop */
export function drawMenloLabBackground(ctx, parallaxX = 0) {
  const wg = ctx.createLinearGradient(0, 0, 0, 1300);
  wg.addColorStop(0, '#1e120a'); wg.addColorStop(0.55, '#3b2414'); wg.addColorStop(1, '#24150c');
  ctx.fillStyle = wg;
  ctx.fillRect(-120, -60, W + 240, 1380);

  const rng = mulberry32(77);
  for (let row = 0; row < 4; row++) {
    const sy = 250 + row * 255;
    // Shelf plank
    ctx.fillStyle = '#5a361d'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.fillRect(-100, sy, W + 200, 30);
    ctx.strokeRect(-100, sy, W + 200, 30);
    ctx.fillStyle = '#7e4e2a';
    ctx.fillRect(-100, sy, W + 200, 8);

    // Bottles & antique leather books
    let x = -20;
    while (x < W + 40) {
      const bw = 38 + rng() * 44;
      const bh = 86 + rng() * 88;
      const px = x + parallaxX * 0.28;
      if (rng() < 0.56) {
        const col = rng() < 0.45 ? '#c87c2c' : rng() < 0.72 ? '#448477' : '#a8472e';
        ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.roundRect(px, sy - bh, bw, bh, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#dfae64';
        ctx.fillRect(px + bw * 0.26, sy - bh - 24, bw * 0.48, 24);
        ctx.fillStyle = 'rgba(255,240,200,0.42)';
        ctx.fillRect(px + 8, sy - bh + 16, 8, bh - 32);
      } else {
        ctx.fillStyle = ['#6e3528', '#3c4d3e', '#59422f', '#384666'][Math.floor(rng() * 4)];
        ctx.strokeStyle = INK; ctx.lineWidth = 4;
        ctx.fillRect(px, sy - bh - 12, bw, bh + 12);
        ctx.strokeRect(px, sy - bh - 12, bw, bh + 12);
        ctx.fillStyle = '#d4a94e';
        ctx.fillRect(px + 4, sy - bh + 18, bw - 8, 6);
      }
      x += bw + 12 + rng() * 18;
    }
  }
  // Vintage label top-right
  ctx.save();
  ctx.fillStyle = 'rgba(245, 212, 146, 0.90)';
  ctx.font = '700 28px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 10;
  ctx.fillText('MENLO PARK · LABORATORY', W - 54, 242);
  ctx.restore();
}

/** Tactile MAGNET CAR drawing (shared by corkboard AND final sketchbook!) */
export function drawMagnetCarArt(ctx, cx, cy, scale = 1.0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // Road line
  ctx.strokeStyle = '#362c22'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-125, 62); ctx.lineTo(125, 62); ctx.stroke();
  // Retro green car body
  ctx.fillStyle = '#4ea382'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(-105, -10, 148, 52, 12); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#7ec4a8';
  ctx.beginPath(); ctx.roundRect(-84, -52, 84, 46, 10); ctx.fill(); ctx.stroke();
  // Windows
  ctx.fillStyle = '#d2efe6'; ctx.lineWidth = 4;
  ctx.fillRect(-72, -42, 28, 25); ctx.strokeRect(-72, -42, 28, 25);
  ctx.fillRect(-36, -42, 24, 25); ctx.strokeRect(-36, -42, 24, 25);
  // Wheels
  for (const wx of [-72, 12]) {
    ctx.fillStyle = '#22201d';
    ctx.beginPath(); ctx.arc(wx, 48, 23, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#d8ccb4';
    ctx.beginPath(); ctx.arc(wx, 48, 9, 0, Math.PI * 2); ctx.fill();
  }
  // Crane boom arm arcing over hood
  ctx.strokeStyle = INK; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(-14, -48); ctx.lineTo(-14, -108); ctx.lineTo(96, -108); ctx.lineTo(96, -48); ctx.stroke();
  ctx.strokeStyle = '#8fa09a'; ctx.lineWidth = 4; ctx.stroke();
  // Red horseshoe magnet dangling at tip!
  ctx.strokeStyle = '#d4362a'; ctx.lineWidth = 18;
  ctx.beginPath(); ctx.arc(96, -20, 22, Math.PI, 0); ctx.stroke();
  ctx.fillStyle = '#d4362a';
  ctx.fillRect(65, -20, 18, 20); ctx.fillRect(109, -20, 18, 20);
  ctx.fillStyle = '#e0e3e8';
  ctx.fillRect(65, -2, 18, 10); ctx.fillRect(109, -2, 18, 10);
  // Playful magnetic pull waves
  ctx.strokeStyle = '#d4362a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(54, 4, 14, Math.PI * 0.72, Math.PI * 1.28); ctx.stroke();
  ctx.beginPath(); ctx.arc(54, 4, 24, Math.PI * 0.72, Math.PI * 1.28); ctx.stroke();
  ctx.restore();
}

/** Corkboard detective wall with animated yarn draw-on! */
export function drawCorkboardScene(ctx, t, yarnProgress, heroPop) {
  // Textured cork wall
  ctx.fillStyle = '#9c663b';
  ctx.fillRect(0, 0, W, H);
  const rng = mulberry32(314);
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = rng() < 0.45 ? 'rgba(92,54,28,0.38)' : 'rgba(205,152,96,0.30)';
    ctx.fillRect(rng() * W, rng() * H, 4 + rng() * 9, 4 + rng() * 9);
  }

  const cards = [
    { key: 'KEY',      x: 245, y: 390, rz: -0.07 },
    { key: 'BOOT',     x: 845, y: 410, rz:  0.07 },
    { key: 'GEAR',     x: 155, y: 950, rz:  0.06 },
    { key: 'DUCK',     x: 925, y: 940, rz: -0.06 },
    { key: 'TRUCK',    x: 255, y: 1470, rz: -0.05 },
    { key: 'UMBRELLA', x: 830, y: 1465, rz:  0.06 },
  ];

  const drawMiniIcon = (key) => {
    ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (key === 'KEY') {
      ctx.beginPath(); ctx.arc(-44, -8, 28, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-16, -8); ctx.lineTo(74, -8); ctx.lineTo(74, 24); ctx.moveTo(42, -8); ctx.lineTo(42, 18); ctx.stroke();
    } else if (key === 'BOOT') {
      ctx.beginPath(); ctx.moveTo(-36, -54); ctx.lineTo(18, -54); ctx.lineTo(18, 12); ctx.lineTo(66, 26); ctx.lineTo(66, 56); ctx.lineTo(-42, 56); ctx.closePath(); ctx.stroke();
    } else if (key === 'GEAR') {
      ctx.beginPath(); ctx.arc(0, -4, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -4, 18, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(Math.cos(a) * 42, -4 + Math.sin(a) * 42); ctx.lineTo(Math.cos(a) * 58, -4 + Math.sin(a) * 58); ctx.stroke();
      }
    } else if (key === 'DUCK') {
      ctx.beginPath(); ctx.ellipse(-6, 14, 52, 34, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(24, -30, 26, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(48, -32); ctx.lineTo(76, -24); ctx.lineTo(48, -16); ctx.stroke();
    } else if (key === 'TRUCK') {
      ctx.fillStyle = '#4ea382';
      ctx.fillRect(-62, -26, 86, 52); ctx.strokeRect(-62, -26, 86, 52);
      ctx.fillRect(24, -6, 42, 32); ctx.strokeRect(24, -6, 42, 32);
      ctx.beginPath(); ctx.arc(-34, 34, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(42, 34, 16, 0, Math.PI * 2); ctx.stroke();
    } else if (key === 'UMBRELLA') {
      ctx.beginPath(); ctx.arc(0, -2, 62, Math.PI, 0); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -2); ctx.lineTo(0, 56); ctx.arc(-14, 56, 14, 0, Math.PI); ctx.stroke();
    }
  };

  // Draw outer index cards
  for (const c of cards) {
    ctx.save();
    ctx.translate(c.x, c.y); ctx.rotate(c.rz);
    ctx.fillStyle = 'rgba(0,0,0,0.34)';
    ctx.fillRect(-124 + 8, -148 + 12, 248, 296);
    ctx.fillStyle = '#eadcc0'; ctx.strokeStyle = '#a89068'; ctx.lineWidth = 4;
    ctx.fillRect(-124, -148, 248, 296); ctx.strokeRect(-124, -148, 248, 296);
    drawMiniIcon(c.key);
    ctx.fillStyle = '#36271a'; ctx.font = '800 32px "Montserrat", sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(c.key, 0, 114);
    // Red pushpin
    ctx.fillStyle = '#d13328'; ctx.strokeStyle = INK; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, -124, 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // Animated RED YARN threads growing smoothly from outer cards to hero card edges (NEVER crossing car art!)
  ctx.save();
  ctx.strokeStyle = '#d13328'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 6;
  cards.forEach((c, idx) => {
    const p = clamp01((yarnProgress - idx * 0.08) / 0.42);
    if (p <= 0) return;
    const tx = idx < 2 ? 540 : idx === 2 ? 320 : idx === 3 ? 760 : idx === 4 ? 375 : 705;
    const ty = idx < 2 ? 692 : idx < 4 ? 950 : 1205;
    const sx = c.x, sy = c.y - 118;
    const ex = lerp(sx, tx, p), ey = lerp(sy, ty, p);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo((sx + ex) / 2, (sy + ey) / 2 + 26 * p, ex, ey);
    ctx.stroke();
  });
  ctx.restore();

  // Hero CENTER CARD: MAGNET CAR!! with spring pop & wobble!
  ctx.save();
  ctx.translate(540, 950);
  ctx.scale(heroPop, heroPop);
  ctx.rotate(Math.sin(t * 2.5) * 0.012);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.fillRect(-236 + 14, -278 + 18, 472, 556);
  ctx.fillStyle = '#f5ecd8'; ctx.strokeStyle = '#c43e2d'; ctx.lineWidth = 10;
  ctx.fillRect(-236, -278, 472, 556); ctx.strokeRect(-236, -278, 472, 556);
  drawMagnetCarArt(ctx, 0, 12, 1.55);
  ctx.fillStyle = '#a82a1e'; ctx.font = '900 54px "Montserrat", "Arial Black", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('MAGNET CAR', 0, 224);
  // Animated popping red "!!" stamp!
  const exScale = 1.0 + 0.08 * Math.sin(t * 9);
  ctx.save(); ctx.translate(174, -188); ctx.scale(exScale, exScale);
  ctx.fillStyle = '#cf2e22'; ctx.font = '900 88px "Arial Black", sans-serif';
  ctx.fillText('!!', 0, 22);
  ctx.restore();
  // Big red center pushpin
  ctx.fillStyle = '#d13328'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, -252, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();

  // Warm lamp vignette
  const lg = ctx.createRadialGradient(540, 860, 140, 540, 960, 1100);
  lg.addColorStop(0, 'rgba(255,220,145,0.12)');
  lg.addColorStop(1, 'rgba(18,10,5,0.58)');
  ctx.fillStyle = lg;
  ctx.fillRect(0, 0, W, H);
}

/** Moody vintage mahogany elevator lobby with sliding brass scissor gate & animated sleep dial! */
export function drawElevatorBackground(ctx, needleAngle, gateClose, shaftGlowAlpha, t) {
  // Mahogany paneled back wall
  const wg = ctx.createLinearGradient(0, 0, 0, 1340);
  wg.addColorStop(0, '#2a120c'); wg.addColorStop(1, '#4c2319');
  ctx.fillStyle = wg;
  ctx.fillRect(0, 0, W, 1340);

  // Dark red floor & crimson velvet runner
  ctx.fillStyle = '#241310';
  ctx.fillRect(0, 1340, W, H - 1340);
  ctx.fillStyle = '#8b2321';
  ctx.beginPath();
  ctx.moveTo(310, 1340); ctx.lineTo(770, 1340);
  ctx.lineTo(980, H); ctx.lineTo(100, H);
  ctx.closePath();
  ctx.fill();

  // Starry cosmic shaft opening behind chair
  ctx.fillStyle = '#090e20';
  ctx.fillRect(235, 455, 610, 885);
  const rng = mulberry32(55);
  for (let i = 0; i < 42; i++) {
    const sx = 250 + rng() * 580;
    const sy = 475 + rng() * 830;
    const tw = 0.45 + 0.55 * Math.sin(t * 4 + i * 1.9);
    ctx.fillStyle = `rgba(215,235,255,${tw.toFixed(2)})`;
    ctx.beginPath(); ctx.arc(sx, sy, 1.5 + rng() * 2.5, 0, Math.PI * 2); ctx.fill();
  }
  if (shaftGlowAlpha > 0.01) {
    const sg = ctx.createRadialGradient(540, 890, 20, 540, 890, 420);
    sg.addColorStop(0, `rgba(255,216,130,${shaftGlowAlpha.toFixed(3)})`);
    sg.addColorStop(1, 'rgba(255,190,90,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(235, 455, 610, 885);
  }

  // Sliding antique brass accordion scissor gate!
  const gateW = lerp(120, 610, clamp01(gateClose));
  ctx.save();
  ctx.beginPath(); ctx.rect(235, 455, 610, 885); ctx.clip();
  ctx.strokeStyle = '#d4a348'; ctx.lineWidth = 10;
  const cols = 7;
  for (let i = 0; i < cols; i++) {
    const x = 235 + (i / (cols - 1)) * gateW;
    ctx.beginPath(); ctx.moveTo(x, 455); ctx.lineTo(x, 1340); ctx.stroke();
    if (i < cols - 1) {
      const nx = 235 + ((i + 1) / (cols - 1)) * gateW;
      ctx.lineWidth = 5;
      for (let y = 470; y < 1260; y += 160) {
        ctx.beginPath();
        ctx.moveTo(x, y); ctx.lineTo(nx, y + 140);
        ctx.moveTo(nx, y); ctx.lineTo(x, y + 140);
        ctx.stroke();
      }
      ctx.lineWidth = 10;
    }
  }
  ctx.restore();

  // Ornate mahogany frame border
  ctx.strokeStyle = '#6c3824'; ctx.lineWidth = 34;
  ctx.strokeRect(220, 440, 640, 916);
  ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.strokeRect(203, 423, 674, 950);

  // Semicircular vintage sleep dial gauge above doorway!
  ctx.save();
  ctx.translate(540, 345);
  ctx.fillStyle = '#eadcc2'; ctx.strokeStyle = '#c89b46'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.arc(0, 0, 178, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  const wedges = [
    [Math.PI, Math.PI * 1.25, '#8aa59d'],
    [Math.PI * 1.25, Math.PI * 1.50, '#5a94ab'],
    [Math.PI * 1.50, Math.PI * 1.75, '#e8ae48'],
    [Math.PI * 1.75, Math.PI * 2.00, '#2a3868'],
  ];
  for (const [a0, a1, col] of wedges) {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 152, a0, a1); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#eadcc2';
  ctx.beginPath(); ctx.arc(0, 0, 96, Math.PI, 0); ctx.fill();
  ctx.fillStyle = INK; ctx.font = '800 26px "Montserrat", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('A', -118, -22); ctx.fillText('L', -66, -104); ctx.fillText('H', 0, -126); ctx.fillText('D', 118, -22);
  // Sweeping red needle!
  ctx.save();
  ctx.rotate(needleAngle);
  ctx.fillStyle = '#c92c22'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(0, -142); ctx.lineTo(10, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#3b2b1e';
  ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** Underwater dream-depth ocean background + volumetric god-rays + live EEG + floating clue icons */
export function drawUnderwaterScene(ctx, t, showHud = true) {
  const og = ctx.createLinearGradient(0, 0, 0, H);
  og.addColorStop(0.00, '#2d8a96');
  og.addColorStop(0.22, '#165a6e');
  og.addColorStop(0.50, '#2d2658');
  og.addColorStop(0.76, '#0d1d38');
  og.addColorStop(1.00, '#050914');
  ctx.fillStyle = og;
  ctx.fillRect(0, 0, W, H);

  // Volumetric sunlit god-rays swaying gently from surface
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 6; i++) {
    const bx = 90 + i * 185 + Math.sin(t * 0.7 + i) * 38;
    const rg = ctx.createLinearGradient(bx, 0, bx + 90, 1180);
    rg.addColorStop(0, 'rgba(175,246,255,0.22)');
    rg.addColorStop(1, 'rgba(120,210,255,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(bx - 42, 0); ctx.lineTo(bx + 42, 0);
    ctx.lineTo(bx + 210, 1180); ctx.lineTo(bx - 120, 1180);
    ctx.closePath();
    ctx.fill();
  }
  // Rising glass bubbles
  for (const b of BUBBLES) {
    const x = b.x + Math.sin(t * 1.4 + b.ph) * 24;
    const y = (b.y - t * b.spd + H * 20) % H;
    ctx.strokeStyle = 'rgba(185,245,255,0.45)';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, y, b.r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.arc(x - b.r * 0.3, y - b.r * 0.3, b.r * 0.22, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();

  // Shimmering water surface waves
  ctx.save();
  ctx.fillStyle = 'rgba(190,250,255,0.26)';
  ctx.beginPath(); ctx.moveTo(0, 0);
  for (let x = 0; x <= W; x += 40) {
    ctx.lineTo(x, 125 + Math.sin(x * 0.015 + t * 2.4) * 18);
  }
  ctx.lineTo(W, 0); ctx.closePath(); ctx.fill();
  ctx.restore();

  // Floating miniature dream objects drifting inside ??? band!
  const dreamItems = [
    { x: 185, y: 950, sym: 'KEY', col: '#e8c26c' },
    { x: 865, y: 810, sym: 'DUCK', col: '#ffd95e' },
    { x: 905, y: 1020, sym: 'MAG', col: '#e0483e' },
    { x: 255, y: 1120, sym: 'GEAR', col: '#9cb0c4' },
  ];
  dreamItems.forEach((it, idx) => {
    ctx.save();
    ctx.translate(it.x + Math.sin(t * 1.1 + idx) * 16, it.y + Math.cos(t * 0.9 + idx * 1.4) * 20);
    ctx.rotate(Math.sin(t * 0.8 + idx) * 0.22);
    ctx.fillStyle = it.col; ctx.strokeStyle = '#122030'; ctx.lineWidth = 5;
    if (it.sym === 'MAG') {
      ctx.strokeStyle = '#e0483e'; ctx.lineWidth = 18;
      ctx.beginPath(); ctx.arc(0, 0, 24, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#e2e6ec'; ctx.fillRect(-33, 0, 18, 18); ctx.fillRect(15, 0, 18, 18);
    } else if (it.sym === 'KEY') {
      ctx.strokeStyle = it.col; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(-20, 0, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(36, 0); ctx.lineTo(36, 16); ctx.moveTo(20, 0); ctx.lineTo(20, 12); ctx.stroke();
    } else if (it.sym === 'DUCK') {
      ctx.beginPath(); ctx.ellipse(0, 8, 28, 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(14, -14, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#172540'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  });

  // Left vertical depth ruler + labels (optional — hidden on tight Hypnagogia face close-up!)
  if (showHud) {
    ctx.save();
    ctx.strokeStyle = 'rgba(236, 224, 190, 0.78)';
    ctx.fillStyle = 'rgba(236, 224, 190, 0.94)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(86, 210); ctx.lineTo(86, 1340); ctx.stroke();
    for (let i = 0; i < 20; i++) {
      const y = 210 + i * 58;
      ctx.beginPath(); ctx.moveTo(86, y); ctx.lineTo(86 + (i % 4 === 0 ? 34 : 16), y); ctx.stroke();
    }
    ctx.font = '800 32px "Montserrat", sans-serif';
    ctx.fillText('AWAKE', 132, 260);
    ctx.fillText('LIGHT SLEEP', 132, 540);
    ctx.fillStyle = '#9eeeff';
    ctx.fillText('? ? ?', 132, 875);
    ctx.fillStyle = '#b9ccf0';
    ctx.fillText('DEEP SLEEP', 132, 1285);

    // Live animated EEG brain-wave oscilloscope on right!
    ctx.strokeStyle = '#7cf0ff'; ctx.lineWidth = 5;
    ctx.shadowColor = '#4de2ff'; ctx.shadowBlur = 16;
    ctx.beginPath();
    for (let i = 0; i < 110; i++) {
      const y = 210 + i * 10;
      const amp = 14 + 46 * Math.exp(-Math.pow((y - 865) / 165, 2));
      const x = 948 + Math.sin(y * 0.048 + t * 9.5) * amp;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();
  }
}

/** Final soft vignette + delicate grain overlay */
export function drawFilmFinish(ctx, t, flashAlpha = 0) {
  const vig = ctx.createRadialGradient(W / 2, H * 0.44, W * 0.25, W / 2, H * 0.48, H * 0.66);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(5,7,8,0.52)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  // Animated fine film grain
  ctx.save();
  ctx.globalAlpha = 0.28;
  const g = getGrainCanvas();
  const ox = Math.floor((t * 37) % 256);
  const oy = Math.floor((t * 53) % 256);
  const pat = ctx.createPattern(g, 'repeat');
  ctx.translate(-ox, -oy);
  ctx.fillStyle = pat;
  ctx.fillRect(ox, oy, W, H);
  ctx.restore();

  if (flashAlpha > 0.005) {
    ctx.fillStyle = `rgba(255,248,225,${flashAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
}
