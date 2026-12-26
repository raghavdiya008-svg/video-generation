/**
 * Rich, Cluttered, Color-Graded Rick's Clips Suburban House Sets
 * Kitchen Table (Pizza + Tearable Crust), Bedroom Desk (Chrome Toaster-Cloner + Laptop),
 * and Kitchen Counter (Steaming Dishwasher + Sliding Small-Lids Drawer).
 */
import { mulberry32, clamp01, lerp } from './keyframes.js';

export const W = 1080;
export const H = 1920;
const INK = '#1c1614';

// Deterministic dust motes & grain
const _rng = mulberry32(8080);
export const DUST = Array.from({ length: 65 }, () => ({
  x: _rng() * W, y: _rng() * H, r: 1.5 + _rng() * 3.0, spd: 12 + _rng() * 24, ph: _rng() * 6.28,
}));

let _grain = null;
export function drawFilmGrain(ctx, t) {
  if (!_grain) {
    _grain = document.createElement('canvas');
    _grain.width = 256; _grain.height = 256;
    const g = _grain.getContext('2d');
    const r = mulberry32(1337);
    const img = g.createImageData(256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = r() > 0.5 ? 255 : 0;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = Math.floor(r() * 17);
    }
    g.putImageData(img, 0, 0);
  }
  ctx.save();
  ctx.globalAlpha = 0.25;
  const pat = ctx.createPattern(_grain, 'repeat');
  const ox = Math.floor((t * 41) % 256), oy = Math.floor((t * 67) % 256);
  ctx.translate(-ox, -oy);
  ctx.fillStyle = pat;
  ctx.fillRect(ox, oy, W, H);
  ctx.restore();
}

/** Shared warm hanging pendant lamp + soft Fresnel volumetric beam + floating dust */
export function drawPendantLight(ctx, t, cx = 540, bulbY = 300, alpha = 0.26, color = '255,214,132') {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const fl = 0.93 + 0.07 * Math.sin(t * 7.2) * Math.cos(t * 11.4);
  const cone = ctx.createLinearGradient(cx, bulbY, cx, 1600);
  cone.addColorStop(0.0, `rgba(${color},${(alpha * fl).toFixed(3)})`);
  cone.addColorStop(0.5, `rgba(${color},${(alpha * 0.36 * fl).toFixed(3)})`);
  cone.addColorStop(1.0, `rgba(${color},0)`);
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(cx - 110, bulbY + 26); ctx.lineTo(cx + 110, bulbY + 26);
  ctx.lineTo(cx + 660, 1680); ctx.lineTo(cx - 660, 1680);
  ctx.closePath(); ctx.fill();

  const halo = ctx.createRadialGradient(cx, bulbY + 18, 10, cx, bulbY + 18, 250);
  halo.addColorStop(0.0, `rgba(255,244,205,${(0.75 * fl).toFixed(3)})`);
  halo.addColorStop(0.4, `rgba(${color},${(0.28 * fl).toFixed(3)})`);
  halo.addColorStop(1.0, `rgba(${color},0)`);
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(cx, bulbY + 18, 250, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Cord + vintage enameled dome shade
  ctx.strokeStyle = '#14110f'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(cx, -40); ctx.lineTo(cx, bulbY - 56); ctx.stroke();
  ctx.fillStyle = '#2e413b'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx - 32, bulbY - 52); ctx.lineTo(cx + 32, bulbY - 52);
  ctx.quadraticCurveTo(cx + 128, bulbY - 22, cx + 128, bulbY + 24);
  ctx.lineTo(cx - 128, bulbY + 24);
  ctx.quadraticCurveTo(cx - 128, bulbY - 22, cx - 32, bulbY - 52);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff5cc';
  ctx.beginPath(); ctx.ellipse(cx, bulbY + 24, 42, 16, 0, 0, Math.PI); ctx.fill();

  // Floating amber dust motes
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const d of DUST) {
    const x = (d.x + Math.sin(t * 0.7 + d.ph) * 26 + W) % W;
    const y = (d.y - t * d.spd + H * 20) % H;
    const a = 0.16 + 0.30 * (0.5 + 0.5 * Math.sin(t * 2.2 + d.ph));
    ctx.fillStyle = `rgba(255,234,180,${a.toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, d.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

/** Cozy Kitchen Backdrop — tiled backsplash, olive-walnut walls, fridge w/ magnets, cabinets & doorway! */
export function drawKitchenBackdrop(ctx, px = 0) {
  const bg = ctx.createLinearGradient(0, 0, 0, 1400);
  bg.addColorStop(0, '#1e2c26'); bg.addColorStop(0.55, '#2b3a33'); bg.addColorStop(1, '#1a241f');
  ctx.fillStyle = bg; ctx.fillRect(-420, -240, W + 840, 1900);

  // Warm hallway doorway glow on far left (where Mom shouts off-camera!)
  ctx.save();
  const doorG = ctx.createLinearGradient(-40 + px * 0.2, 420, 210 + px * 0.2, 420);
  doorG.addColorStop(0, '#724d2c'); doorG.addColorStop(1, '#332012');
  ctx.fillStyle = doorG; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.fillRect(-60 + px * 0.2, 340, 240, 960); ctx.strokeRect(-60 + px * 0.2, 340, 240, 960);
  ctx.restore();

  // Stainless fridge on right with colorful magnets & kid drawings!
  ctx.save();
  ctx.translate(825 + px * 0.25, 360);
  const fg = ctx.createLinearGradient(0, 0, 290, 0);
  fg.addColorStop(0, '#626f78'); fg.addColorStop(0.35, '#8a98a2'); fg.addColorStop(1, '#48545c');
  ctx.fillStyle = fg; ctx.strokeStyle = INK; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(0, 0, 290, 930, 16); ctx.fill(); ctx.stroke();
  // Freezer split line & handles
  ctx.beginPath(); ctx.moveTo(0, 285); ctx.lineTo(290, 285); ctx.stroke();
  ctx.fillStyle = '#bcc6ce';
  ctx.beginPath(); ctx.roundRect(22, 110, 18, 128, 6); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.roundRect(22, 345, 18, 225, 6); ctx.fill(); ctx.stroke();
  // Cute magnets & taped notes!
  ctx.fillStyle = '#f2e6b8'; ctx.fillRect(92, 60, 88, 108);
  ctx.fillStyle = '#e0483e'; ctx.beginPath(); ctx.arc(136, 68, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd15c'; ctx.fillRect(88, 360, 74, 74);
  ctx.fillStyle = '#5eb0e5'; ctx.fillRect(184, 410, 68, 86);
  ctx.fillStyle = '#d14c5a'; ctx.beginPath(); ctx.arc(110, 368, 10, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#52c482'; ctx.beginPath(); ctx.arc(216, 416, 10, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Subway tile backsplash across center counter
  ctx.save();
  ctx.fillStyle = '#384640';
  ctx.fillRect(170 + px * 0.2, 640, 660, 340);
  ctx.strokeStyle = 'rgba(20,28,24,0.45)'; ctx.lineWidth = 3;
  for (let y = 640; y < 980; y += 38) {
    ctx.beginPath(); ctx.moveTo(170 + px * 0.2, y); ctx.lineTo(830 + px * 0.2, y); ctx.stroke();
    const off = ((y / 38) % 2) * 34;
    for (let x = 170 + off; x < 830; x += 68) {
      ctx.beginPath(); ctx.moveTo(x + px * 0.2, y); ctx.lineTo(x + px * 0.2, y + 38); ctx.stroke();
    }
  }
  ctx.restore();

  // Wall cabinets above backsplash
  ctx.fillStyle = '#4e3524'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.fillRect(205 + px * 0.2, 230, 560, 290); ctx.strokeRect(205 + px * 0.2, 230, 560, 290);
  ctx.beginPath(); ctx.moveTo(485 + px * 0.2, 230); ctx.lineTo(485 + px * 0.2, 520); ctx.stroke();
  ctx.fillStyle = '#cfa356';
  ctx.beginPath(); ctx.arc(460 + px * 0.2, 465, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(510 + px * 0.2, 465, 9, 0, Math.PI * 2); ctx.fill();

  // Framed clock on left wall
  ctx.save();
  ctx.translate(645 + px * 0.2, 575);
  ctx.fillStyle = '#ece2cf'; ctx.strokeStyle = '#4e3422'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-14, -18); ctx.moveTo(0, 0); ctx.lineTo(22, -6); ctx.stroke();
  ctx.restore();

  // Floor base
  ctx.fillStyle = '#20150e';
  ctx.fillRect(-420, 1290, W + 840, H - 1050);
}

/** Detailed foreground oak kitchen table + napkin holder + soda cup clutter */
export function drawKitchenTable(ctx, yTop = 1175) {
  // Subtle wood table apron & legs
  ctx.fillStyle = '#3c2516'; ctx.fillRect(-420, yTop + 42, W + 840, H - yTop + 260);
  // Warm oak tabletop surface
  const tg = ctx.createLinearGradient(0, yTop - 40, 0, yTop + 190);
  tg.addColorStop(0, '#9c6e46'); tg.addColorStop(0.55, '#7c5332'); tg.addColorStop(1, '#54351e');
  ctx.fillStyle = tg; ctx.strokeStyle = INK; ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-420, yTop + 18); ctx.lineTo(W + 420, yTop + 18);
  ctx.lineTo(W + 420, yTop + 260); ctx.lineTo(-420, yTop + 260);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // Woodgrain sheen lines
  ctx.strokeStyle = 'rgba(42,24,10,0.22)'; ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(-20, yTop + 48 + i * 32);
    ctx.quadraticCurveTo(540, yTop + 42 + i * 32 + (i % 2 ? 8 : -8), W + 20, yTop + 52 + i * 32);
    ctx.stroke();
  }
  // Red plastic soda cup far left + napkin holder far right (real table clutter!)
  ctx.save(); ctx.translate(108, yTop + 22);
  ctx.fillStyle = '#cc3e34'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-36, -110); ctx.lineTo(36, -110); ctx.lineTo(26, 20); ctx.lineTo(-26, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#eceef0'; ctx.fillRect(-38, -120, 76, 16); ctx.strokeRect(-38, -120, 76, 16);
  ctx.strokeStyle = '#ffdf70'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(4, -120); ctx.lineTo(22, -168); ctx.stroke();
  ctx.restore();

  ctx.save(); ctx.translate(972, yTop + 34);
  ctx.fillStyle = '#efe7d6'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.fillRect(-38, -68, 76, 72); ctx.strokeRect(-38, -68, 76, 72);
  ctx.fillStyle = '#9aa6af';
  ctx.beginPath(); ctx.roundRect(-48, -30, 96, 42, 8); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/** Iconic Pepperoni Pizza Slice on Ceramic Plate (supports torn crust state!) */
export function drawPizzaPlate(ctx, cx, cy, crustOnly = false, scale = 1.0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(0, 20, 148, 36, 0, 0, Math.PI * 2); ctx.fill();
  // Glossy white ceramic plate
  ctx.fillStyle = '#d3dbe2'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(0, 6, 142, 38, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f2f5f7';
  ctx.beginPath(); ctx.ellipse(0, -4, 128, 28, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(80,95,108,0.28)'; ctx.lineWidth = 3; ctx.stroke();

  if (!crustOnly) {
    // Golden cheesy triangle pizza slice!
    ctx.fillStyle = '#d49442'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-88, -14); ctx.lineTo(88, -22); ctx.lineTo(4, -92); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Melted mozzarella cheese
    ctx.fillStyle = '#ffda6b';
    ctx.beginPath(); ctx.moveTo(-70, -16); ctx.lineTo(70, -24); ctx.lineTo(4, -84); ctx.closePath(); ctx.fill();
    // Crispy golden crust edge
    ctx.strokeStyle = '#b9742c'; ctx.lineWidth = 22; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-84, -10); ctx.quadraticCurveTo(0, 2, 84, -18); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-94, -10); ctx.quadraticCurveTo(0, 10, 94, -18); ctx.stroke();
    // Glossy pepperoni discs
    for (const [px, py, r] of [[-26, -32, 13], [24, -36, 13], [0, -56, 11]]) {
      ctx.fillStyle = '#b82e24'; ctx.strokeStyle = '#6e1611'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(px, py, r, r * 0.65, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  }
  ctx.restore();
}

/** Standalone torn crust piece (placed gently in YOU's hand at 1:05!) */
export function drawCrustPiece(ctx, cx, cy, rot = 0.25) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.strokeStyle = INK; ctx.lineWidth = 26; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-48, 0); ctx.quadraticCurveTo(0, -12, 48, 0); ctx.stroke();
  ctx.strokeStyle = '#c88032'; ctx.lineWidth = 18;
  ctx.beginPath(); ctx.moveTo(-48, 0); ctx.quadraticCurveTo(0, -12, 48, 0); ctx.stroke();
  ctx.strokeStyle = '#ecc06b'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-36, -4); ctx.quadraticCurveTo(0, -14, 36, -4); ctx.stroke();
  ctx.restore();
}

/** Foreground oak bedroom desk surface (drawn AFTER characters so legs sit cleanly behind!) */
export function drawBedroomDeskFront(ctx, yTop = 1165) {
  const dg = ctx.createLinearGradient(0, yTop - 25, 0, H);
  dg.addColorStop(0, '#855838'); dg.addColorStop(0.28, '#5f3d23'); dg.addColorStop(1, '#22150c');
  ctx.fillStyle = dg; ctx.strokeStyle = INK; ctx.lineWidth = 8;
  ctx.fillRect(-420, yTop, W + 840, H - yTop + 260);
  ctx.beginPath(); ctx.moveTo(-420, yTop); ctx.lineTo(W + 420, yTop); ctx.stroke();
  // Subtle woodgrain streaks
  ctx.strokeStyle = 'rgba(35,18,8,0.22)'; ctx.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(-20, yTop + 34 + i * 36);
    ctx.quadraticCurveTo(540, yTop + 28 + i * 36 + (i % 2 ? 8 : -8), W + 20, yTop + 38 + i * 36);
    ctx.stroke();
  }
}

/** Cozy Twilight Bedroom Backdrop w/ Venetian Blinds Window, Posters & Bookshelf! */
export function drawBedroomBackdrop(ctx, px = 0) {
  const wg = ctx.createLinearGradient(0, 0, 0, 1380);
  wg.addColorStop(0, '#182230'); wg.addColorStop(0.55, '#253344'); wg.addColorStop(1, '#18202c');
  ctx.fillStyle = wg; ctx.fillRect(-420, -240, W + 840, 1900);

  // Twilight window w/ Venetian blinds & moonlit bokeh glow on left!
  ctx.save();
  ctx.translate(70 + px * 0.22, 260);
  const sky = ctx.createLinearGradient(0, 0, 0, 560);
  sky.addColorStop(0, '#14264a'); sky.addColorStop(0.7, '#2d4e78'); sky.addColorStop(1, '#587ca3');
  ctx.fillStyle = sky; ctx.strokeStyle = '#382a20'; ctx.lineWidth = 16;
  ctx.fillRect(0, 0, 320, 560); ctx.strokeRect(0, 0, 320, 560);
  // Soft glowing moon inside window
  ctx.fillStyle = '#f5f2da'; ctx.beginPath(); ctx.arc(230, 120, 34, 0, Math.PI * 2); ctx.fill();
  // Venetian blind slats
  ctx.fillStyle = 'rgba(205,214,225,0.28)';
  for (let y = 18; y < 340; y += 34) ctx.fillRect(10, y, 300, 10);
  // Window sill
  ctx.fillStyle = '#4f3a2a'; ctx.fillRect(-18, 558, 356, 26);
  ctx.restore();

  // Bookshelf / posters on right wall
  ctx.save();
  ctx.translate(650 + px * 0.26, 240);
  // Framed sci-fi poster
  ctx.fillStyle = '#2e3e58'; ctx.strokeStyle = '#1b1614'; ctx.lineWidth = 8;
  ctx.fillRect(40, 20, 240, 320); ctx.strokeRect(40, 20, 240, 320);
  ctx.fillStyle = '#ff9a4a'; ctx.beginPath(); ctx.arc(160, 140, 56, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#182436'; ctx.fillRect(44, 210, 232, 126);
  // Floating shelf w/ books
  ctx.fillStyle = '#5a3a24'; ctx.fillRect(0, 440, 360, 26); ctx.strokeRect(0, 440, 360, 26);
  const bcols = ['#b84336', '#3c7a62', '#3d5a8a', '#d1a24a', '#704e7a'];
  for (let i = 0; i < 6; i++) {
    const bh = 86 + (i % 3) * 22;
    ctx.fillStyle = bcols[i % 5]; ctx.fillRect(28 + i * 48, 440 - bh, 42, bh); ctx.strokeRect(28 + i * 48, 440 - bh, 42, bh);
  }
  ctx.restore();

  // Bedroom wall base continues below horizon (desk drawn cleanly in front of legs!)
  ctx.fillStyle = '#151c26';
  ctx.fillRect(-40, 1140, W + 80, H - 1140);
}

/** ICONIC RETRO-CHROME SCI-FI TOASTER-CLONER MACHINE! */
export function drawToasterCloner(ctx, t, cx, cy, scale = 1.0, activeGlow = 1.0, toastPop = 0.0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Subtle cord snaking onto desk
  ctx.strokeStyle = '#191a1d'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(-110, 40); ctx.bezierCurveTo(-190, 58, -160, 110, -240, 120); ctx.stroke();

  // Popping golden toast slices if triggered!
  if (toastPop > 0.02) {
    for (const tx of [-38, 38]) {
      ctx.fillStyle = '#cf8c3c'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.roundRect(tx - 28, -145 - toastPop * 62, 56, 72, 12); ctx.fill(); ctx.stroke();
    }
  }

  // Cyan / orange sci-fi slot glow
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const gCol = toastPop > 0.2 ? '255,160,60' : '80,230,255';
  const sg = ctx.createRadialGradient(0, -100, 10, 0, -100, 130);
  sg.addColorStop(0, `rgba(${gCol},${(0.85 * activeGlow).toFixed(2)})`);
  sg.addColorStop(1, `rgba(${gCol},0)`);
  ctx.fillStyle = sg;
  ctx.beginPath(); ctx.arc(0, -100, 130, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Curved brushed-chrome toaster body
  const bg = ctx.createLinearGradient(-120, -110, 120, 40);
  bg.addColorStop(0.0, '#c8d2db'); bg.addColorStop(0.28, '#f0f5f8');
  bg.addColorStop(0.62, '#78848e'); bg.addColorStop(1.0, '#363d44');
  ctx.fillStyle = bg; ctx.strokeStyle = INK; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(-120, -110, 240, 175, 42); ctx.fill(); ctx.stroke();

  // Two glowing dark slots on top
  ctx.fillStyle = toastPop > 0.2 ? '#ff8b38' : '#26c8ff';
  ctx.fillRect(-76, -106, 56, 14); ctx.fillRect(20, -106, 56, 14);

  // Sci-fi dial: CLONE (cyan) vs TOAST (orange!)
  ctx.fillStyle = '#1f2326'; ctx.strokeStyle = '#9aa6af'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(-44, -14, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#4ad8ff'; ctx.beginPath(); ctx.arc(-64, -36, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff8b38'; ctx.beginPath(); ctx.arc(-24, -36, 7, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-44, -14); ctx.lineTo(toastPop > 0.1 ? -28 : -58, -28); ctx.stroke();

  // Tiny label badge!
  ctx.fillStyle = '#1a1d20'; ctx.fillRect(14, -42, 82, 54);
  ctx.fillStyle = '#5ee8ff'; ctx.font = '800 17px "Montserrat", sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('CLONE', 55, -20);
  ctx.fillStyle = '#ff9848';
  ctx.fillText('TOAST', 55, 2);

  // Side chrome lever
  ctx.fillStyle = '#222'; ctx.fillRect(120, -48, 22, 16);
  ctx.fillStyle = '#e0483e'; ctx.beginPath(); ctx.roundRect(130, -56, 22, 32, 6); ctx.fill(); ctx.stroke();

  // Blinking status LED
  const ledOn = Math.sin(t * 7.5) > 0;
  ctx.fillStyle = ledOn ? '#6dff92' : '#1e4228';
  ctx.beginPath(); ctx.arc(0, 32, 9, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** Open Glowing Laptop displaying LIVE Fractions Worksheet / 50% Grade! */
export function drawLaptop(ctx, cx, cy, scale = 1.0, showGrade = false) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  // Screen lid glow
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const sg = ctx.createRadialGradient(0, -105, 10, 0, -105, 190);
  sg.addColorStop(0, showGrade ? 'rgba(255,95,95,0.42)' : 'rgba(135,215,255,0.34)');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(0, -105, 190, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Lid chassis
  ctx.fillStyle = '#2e343a'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(-142, -196, 284, 188, 14); ctx.fill(); ctx.stroke();
  // Display screen
  ctx.fillStyle = showGrade ? '#fff4f2' : '#eef6fc';
  ctx.fillRect(-126, -180, 252, 156);

  if (showGrade) {
    ctx.fillStyle = '#d12e26'; ctx.font = '900 84px "Montserrat", "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('50%', 0, -90);
    ctx.fillStyle = '#333b42'; ctx.font = '800 22px "Montserrat", sans-serif';
    ctx.fillText('Q1 ERROR CARRIED', 0, -48);
  } else {
    ctx.fillStyle = '#3a4652'; ctx.font = '800 22px "Montserrat", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('PAGE 6: FRACTIONS', -112, -148);
    ctx.fillStyle = '#8b99a8';
    ctx.fillRect(-112, -128, 180, 12);
    ctx.fillRect(-112, -102, 220, 12);
    ctx.fillRect(-112, -76, 150, 12);
    ctx.fillStyle = '#e0483e';
    ctx.fillRect(-112, -52, 92, 12);
  }

  // Keyboard deck base
  ctx.fillStyle = '#485058'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-142, -8); ctx.lineTo(142, -8); ctx.lineTo(176, 30); ctx.lineTo(-176, 30);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/** Dishwasher + Sliding Wooden SMALL-LIDS DRAWER closeup scene! */
export function drawLidsDrawerCounter(ctx, drawerOpen = 0.0, t = 0) {
  // Warm kitchen counter background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#222e29'); bg.addColorStop(0.6, '#36261b'); bg.addColorStop(1, '#1a110b');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  // Stainless dishwasher on far left (glowing steam wisps rising!)
  ctx.save();
  ctx.translate(45, 760);
  ctx.fillStyle = '#738088'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
  ctx.fillRect(0, 0, 320, 560); ctx.strokeRect(0, 0, 320, 560);
  ctx.fillStyle = '#242c30'; ctx.fillRect(18, 22, 284, 62);
  ctx.fillStyle = '#6dff98'; ctx.beginPath(); ctx.arc(260, 53, 8, 0, Math.PI * 2); ctx.fill();
  // Clean steam wisps
  ctx.strokeStyle = 'rgba(235,248,255,0.28)'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const wy = 40 - ((t * 48 + i * 70) % 210);
    ctx.beginPath(); ctx.moveTo(85 + i * 70, wy + 70);
    ctx.quadraticCurveTo(60 + i * 70, wy + 30, 95 + i * 70, wy);
    ctx.stroke();
  }
  ctx.restore();

  // Warm walnut drawer cabinet on right
  ctx.fillStyle = '#5c3c24'; ctx.strokeStyle = INK; ctx.lineWidth = 8;
  ctx.fillRect(420, 740, 620, 620); ctx.strokeRect(420, 740, 620, 620);
  // Countertop lip
  ctx.fillStyle = '#cfd4d8'; ctx.fillRect(0, 700, W, 48); ctx.strokeRect(0, 700, W, 48);

  // Closed lower drawers
  ctx.fillStyle = '#4e311d';
  ctx.fillRect(450, 1020, 560, 290); ctx.strokeRect(450, 1020, 560, 290);
  ctx.fillStyle = '#cfa052'; ctx.beginPath(); ctx.roundRect(680, 1140, 100, 22, 8); ctx.fill();

  // Upper sliding SMALL-LIDS DRAWER (pulls smoothly out with stacked colorful lids!)
  const dy = lerp(0, 145, clamp01(drawerOpen));
  ctx.save();
  ctx.translate(450, 775 + dy);
  // Dark drawer interior box revealed as it opens!
  if (drawerOpen > 0.05) {
    ctx.fillStyle = '#2d1c10'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.fillRect(10, -dy, 540, dy + 40); ctx.strokeRect(10, -dy, 540, dy + 40);
    // Neatly stacked colorful small Tupperware lids!
    const lcols = ['#e84e42', '#3da5d9', '#f2c14e', '#47b881', '#e86f3a', '#8e6bd6'];
    for (let i = 0; i < 6; i++) {
      ctx.fillStyle = lcols[i]; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(90 + i * 74, -dy * 0.45 + 10, 44, 24, -0.15, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
    }
  }
  // Drawer front wood face
  ctx.fillStyle = '#754d30'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
  ctx.fillRect(0, 0, 560, 200); ctx.strokeRect(0, 0, 560, 200);
  ctx.fillStyle = '#d9ad5b'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.roundRect(230, 84, 100, 24, 8); ctx.fill(); ctx.stroke();
  ctx.restore();
}
