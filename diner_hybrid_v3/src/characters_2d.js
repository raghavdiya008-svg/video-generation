/**
 * Polished V2 Flat 2D Thick-Ink Cutout Character & VFX Renderers
 * - ALL ink outlines warm dark espresso brown #2B1F1A (zero #000000!)
 * - Subtle warm backlit golden rim tint along top-right edges (keeps flat 2D matte white feel!)
 * - Barista: NO stray forehead wrinkle, NO vertical steam over face, smoothly draped apron straps,
 *   clean tapered ceramic mug, smooth elliptical coffee top, slender legs + flat shoes.
 * - Blue-Cap Runner: genuine mid-air PANIC expression (steep worried brows, gaping screaming frown mouth),
 *   lifted cap with forehead clearance, asymmetric recoil pose, crisp white-filled teardrop sweat drops
 *   arcing OUTSIDE face edges, fluffy outlined steam puff popping off left edge of cap!
 */
export const ESPRESSO = '#2B1F1A';
const WHITE = '#FDFBF7';
const SOFT_SHADE = '#E9E2D7';
const WARM_RIM = 'rgba(255, 230, 168, 0.78)';

function roundLimb(ctx, x0, y0, cx, cy, x1, y1, w = 22) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ESPRESSO;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
}

function drawFlatShoe(ctx, x, y, dir = 1, rot = 0, rx = 44, ry = 15) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = ESPRESSO;
  ctx.beginPath();
  ctx.ellipse(dir * rx * 0.42, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOpenComicHand(ctx, x, y, angle = 0, scale = 1, spread = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = ESPRESSO;
  ctx.strokeStyle = ESPRESSO;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 10;
  for (const [a, len] of [[-0.95 * spread, 27], [-0.34 * spread, 34], [0.24 * spread, 32], [0.86 * spread, 25]]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBaristaCutout(opts = {}) {
  const { blink = 0, mouth = 'flat', eyeOffset = 0 } = opts;
  const c = document.createElement('canvas');
  c.width = 1280; c.height = 1780;
  const ctx = c.getContext('2d');
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const ox = 640;

  // 1. SLENDER STICK LEGS — subtle 3/4 staggered perspective stance planted solidly on angled boardwalk!
  roundLimb(ctx, ox - 50, 1295, ox - 74, 1492, ox - 102, 1686, 22);
  roundLimb(ctx, ox + 50, 1295, ox + 74, 1492, ox + 92, 1668, 22);
  drawFlatShoe(ctx, ox - 100, 1696, -1, 0.08, 60, 20);
  drawFlatShoe(ctx, ox + 94, 1678, 1, -0.07, 56, 19);

  // 2. RELAXED LEFT ARM tucked behind apron side
  roundLimb(ctx, ox - 102, 956, ox - 170, 1130, ox - 134, 1280, 21);
  ctx.fillStyle = ESPRESSO;
  ctx.beginPath(); ctx.ellipse(ox - 132, 1294, 19, 23, 0.14, 0, Math.PI * 2); ctx.fill();

  // 3. COMPACT ROUNDED PILL-SHAPED WHITE TORSO
  const torsoPath = () => {
    ctx.beginPath();
    ctx.moveTo(ox - 86, 822);
    ctx.bezierCurveTo(ox - 142, 945, ox - 146, 1195, ox - 102, 1326);
    ctx.quadraticCurveTo(ox + 2, 1368, ox + 108, 1324);
    ctx.bezierCurveTo(ox + 148, 1190, ox + 144, 945, ox + 86, 822);
    ctx.closePath();
  };
  torsoPath();
  ctx.fillStyle = WHITE; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = SOFT_SHADE; ctx.fillRect(ox - 160, 800, 48, 580);
  ctx.restore();
  torsoPath();
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 17; ctx.stroke();

  // 4. MUSTARD-YELLOW APRON — smoothly tapered rounded U-collar hugging pill torso (zero boxy corners!)
  const apronPath = () => {
    ctx.beginPath();
    ctx.moveTo(ox - 74, 838);
    ctx.bezierCurveTo(ox - 84, 886, ox - 92, 928, ox - 102, 1020);
    ctx.quadraticCurveTo(ox - 122, 1185, ox - 134, 1342);
    ctx.quadraticCurveTo(ox - 2, 1384, ox + 128, 1342);
    ctx.quadraticCurveTo(ox + 120, 1185, ox + 100, 1020);
    ctx.bezierCurveTo(ox + 90, 928, ox + 82, 886, ox + 72, 838);
    ctx.bezierCurveTo(ox + 60, 832, ox + 48, 834, ox + 46, 848);
    ctx.bezierCurveTo(ox + 42, 912, ox + 22, 946, ox - 1, 946);
    ctx.bezierCurveTo(ox - 24, 946, ox - 44, 912, ox - 48, 848);
    ctx.bezierCurveTo(ox - 50, 834, ox - 62, 832, ox - 74, 838);
    ctx.closePath();
  };
  apronPath();
  ctx.fillStyle = '#D99C3B';
  ctx.fill();
  ctx.save(); ctx.clip();
  const apG = ctx.createLinearGradient(ox - 140, 860, ox + 130, 1360);
  apG.addColorStop(0.0, 'rgba(110,62,12,0.28)');
  apG.addColorStop(0.45, 'rgba(255,224,150,0.02)');
  apG.addColorStop(1.0, 'rgba(255,238,180,0.34)');
  ctx.fillStyle = apG;
  ctx.fillRect(ox - 150, 840, 300, 560);
  ctx.restore();
  apronPath();
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 16; ctx.stroke();

  // Subtle stitched pocket silhouette + small waist tie curve right side
  ctx.strokeStyle = 'rgba(43, 31, 26, 0.25)'; ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.roundRect(ox - 54, 1152, 102, 86, 14); ctx.stroke();
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(ox + 108, 1102); ctx.quadraticCurveTo(ox + 148, 1094, ox + 162, 1082); ctx.stroke();

  // 5. FRONT RIGHT ARM gripping mug handle cleanly
  roundLimb(ctx, ox + 108, 954, ox + 224, 1142, ox + 58, 1164, 22);

  // 6. CLEAN TAPERED CERAMIC MUG (rich cream-tan cylinder shading, glossy espresso top!)
  const mx = ox - 108, my = 1134;
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 36;
  ctx.beginPath(); ctx.arc(mx + 82, my - 2, 46, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
  ctx.strokeStyle = '#F2E7D3'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.arc(mx + 82, my - 2, 46, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();

  const mugPath = () => {
    ctx.beginPath();
    ctx.moveTo(mx - 82, my - 98);
    ctx.lineTo(mx - 68, my + 78);
    ctx.quadraticCurveTo(mx, my + 124, mx + 68, my + 78);
    ctx.lineTo(mx + 82, my - 98);
    ctx.closePath();
  };
  mugPath();
  const mgG = ctx.createLinearGradient(mx - 86, my, mx + 86, my);
  mgG.addColorStop(0.0, '#B9A17D');
  mgG.addColorStop(0.32, '#E9DAC0');
  mgG.addColorStop(0.80, '#FCF6EC');
  mgG.addColorStop(1.0, '#E2D0B2');
  ctx.fillStyle = mgG; ctx.fill();
  mugPath();
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 15.5; ctx.stroke();

  // Smooth elliptical rim + rich glossy dark espresso meniscus
  ctx.fillStyle = '#F9F1E4';
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.ellipse(mx, my - 98, 83, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3E2212';
  ctx.beginPath(); ctx.ellipse(mx, my - 98, 67, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255, 228, 178, 0.42)'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.arc(mx - 4, my - 100, 38, Math.PI * 0.14, Math.PI * 0.46); ctx.stroke();

  // Smooth dark-brown curved hand gripping handle cleanly
  ctx.fillStyle = ESPRESSO;
  ctx.beginPath(); ctx.ellipse(mx + 122, my - 2, 33, 27, -0.14, 0, Math.PI * 2); ctx.fill();

  // 7. LARGE SMOOTH MATTE PURE-WHITE HEAD + SUBTLE WARM BACKLIT RIM ON RIGHT/TOP EDGE
  const hx = ox, hy = 516, hr = 348;
  ctx.fillStyle = WHITE;
  ctx.beginPath(); ctx.ellipse(hx, hy, hr * 1.03, hr * 0.97, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.clip();
  // Tiniest warm edge softness bottom-left
  const hShade = ctx.createRadialGradient(hx + 70, hy - 70, hr * 0.56, hx - 20, hy + 20, hr * 1.15);
  hShade.addColorStop(0.0, 'rgba(253, 251, 247, 0.0)');
  hShade.addColorStop(0.80, 'rgba(235, 225, 212, 0.0)');
  hShade.addColorStop(1.0, 'rgba(220, 208, 194, 0.34)');
  ctx.fillStyle = hShade;
  ctx.fillRect(hx - hr * 1.1, hy - hr * 1.1, hr * 2.2, hr * 2.2);
  // Faint warm sunlight rim tint along the right backlit edge of head (keeps flat 2D matte white!)
  ctx.strokeStyle = 'rgba(255, 228, 158, 0.88)'; ctx.lineWidth = 28;
  ctx.beginPath(); ctx.ellipse(hx - 2, hy, hr * 1.005, hr * 0.945, 0, -Math.PI * 0.48, Math.PI * 0.22); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 21;
  ctx.beginPath(); ctx.ellipse(hx, hy, hr * 1.03, hr * 0.97, 0, 0, Math.PI * 2); ctx.stroke();

  // 8. CLEAN DEADPAN FACE (NO vertical stray brow line!)
  ctx.fillStyle = ESPRESSO;
  const drawBrow = (bx, by, w, h, ang) => {
    ctx.save(); ctx.translate(bx, by); ctx.rotate(ang);
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 10); ctx.fill();
    ctx.restore();
  };
  drawBrow(hx - 122, hy - 32, 124, 36, -0.045);
  drawBrow(hx + 114, hy - 32, 124, 36, 0.045);

  if (blink > 0.5) {
    ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 16;
    ctx.beginPath(); ctx.moveTo(hx - 148 + eyeOffset, hy + 56); ctx.lineTo(hx - 94 + eyeOffset, hy + 56); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + 86 + eyeOffset, hy + 56); ctx.lineTo(hx + 140 + eyeOffset, hy + 56); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.ellipse(hx - 118 + eyeOffset, hy + 56, 23, 25, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx + 112 + eyeOffset, hy + 56, 23, 25, 0, 0, Math.PI * 2); ctx.fill();
  }

  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 17;
  if (mouth === 'flat') {
    ctx.beginPath();
    ctx.moveTo(hx - 70, hy + 186);
    ctx.quadraticCurveTo(hx - 4, hy + 178, hx + 58, hy + 185);
    ctx.stroke();
  }

  return c;
}

/** Soft, gently curving translucent white steam wisps drifting LEFT off the mug rim — zero lines over chin/face! */
export function drawCoffeeSteamVFX() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.lineCap = 'round';
  const wisp = (x0, xCtrl1, xCtrl2, x1, w, alpha) => {
    const g = ctx.createLinearGradient(x0, 440, x1, 60);
    g.addColorStop(0.0, `rgba(255, 252, 244, ${alpha})`);
    g.addColorStop(0.55, `rgba(255, 250, 238, ${alpha * 0.55})`);
    g.addColorStop(1.0, 'rgba(255, 250, 238, 0.0)');
    ctx.strokeStyle = g;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x0, 440);
    ctx.bezierCurveTo(xCtrl1, 320, xCtrl2, 195, x1, 65);
    ctx.stroke();
  };
  // Drifting softly left/up away from the barista's chin!
  wisp(330, 210, 120, 72, 34, 0.58);
  wisp(370, 285, 190, 148, 22, 0.42);
  return c;
}

/**
 * CHARACTER 2 — LEFT MIDGROUND PANICKING BLUE-CAP (OPEN ASPHALT LANE!)
 * Genuine mid-air PANIC expression (NOT happy laughing!), lifted cap forehead clearance,
 * crisp white-filled teardrop sweat drops OUTSIDE head edges, fluffy steam puff off left cap!
 */
export function drawRunnerCutout() {
  const c = document.createElement('canvas');
  c.width = 1280; c.height = 1320;
  const ctx = c.getContext('2d');
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const ox = 640, oy = 180;

  // 1. ASYMMETRIC MID-AIR RECOIL LEGS (leaning back, one knee tucked high, trailing leg kicking back!)
  roundLimb(ctx, ox - 44, oy + 725, ox - 168, oy + 754, ox - 208, oy + 868, 24);
  roundLimb(ctx, ox - 208, oy + 868, ox - 238, oy + 952, ox - 282, oy + 964, 21);
  drawFlatShoe(ctx, ox - 286, oy + 968, -1, -1.22, 38, 13);

  roundLimb(ctx, ox + 36, oy + 712, ox + 206, oy + 616, ox + 278, oy + 700, 24);
  roundLimb(ctx, ox + 278, oy + 700, ox + 324, oy + 758, ox + 354, oy + 820, 21);
  drawFlatShoe(ctx, ox + 358, oy + 826, 1, -0.52, 38, 13);

  // 2. BENT FLAILING ELBOWS + SPLAYED OPEN FINGERS
  roundLimb(ctx, ox - 86, oy + 522, ox - 220, oy + 506, ox - 322, oy + 634, 22);
  drawOpenComicHand(ctx, ox - 328, oy + 640, 2.38, 1.15, 1.08);
  roundLimb(ctx, ox + 58, oy + 504, ox + 196, oy + 498, ox + 324, oy + 426, 22);
  drawOpenComicHand(ctx, ox + 334, oy + 422, -0.32, 1.18, 1.08);

  // 3. TWISTED LEANING-BACK WHITE BEAN TORSO
  ctx.save();
  ctx.translate(ox - 18, oy + 616);
  ctx.rotate(-0.24);
  const tPath = () => {
    ctx.beginPath();
    ctx.moveTo(-64, -142);
    ctx.bezierCurveTo(-96, -24, -96, 102, -62, 162);
    ctx.quadraticCurveTo(0, 186, 70, 154);
    ctx.bezierCurveTo(96, 78, 90, -40, 62, -142);
    ctx.closePath();
  };
  tPath();
  ctx.fillStyle = WHITE; ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = SOFT_SHADE; ctx.fillRect(-108, -160, 46, 360);
  ctx.restore();
  tPath();
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 17.5; ctx.stroke();
  ctx.restore();

  // 4. HEAD + SUBTLE WARM BACKLIT RIM
  const hx = ox - 56, hy = oy + 326, hr = 224;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-0.15);

  ctx.fillStyle = WHITE;
  ctx.beginPath(); ctx.ellipse(0, 0, hr * 1.04, hr * 0.96, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.clip();
  const hs = ctx.createRadialGradient(42, -46, hr * 0.52, -16, 16, hr * 1.12);
  hs.addColorStop(0.0, 'rgba(253,251,247,0)');
  hs.addColorStop(0.8, 'rgba(232,222,208,0)');
  hs.addColorStop(1.0, 'rgba(216,204,190,0.34)');
  ctx.fillStyle = hs; ctx.fillRect(-hr * 1.2, -hr * 1.2, hr * 2.4, hr * 2.4);
  ctx.strokeStyle = WARM_RIM; ctx.lineWidth = 20;
  ctx.beginPath(); ctx.ellipse(0, 0, hr * 1.01, hr * 0.935, 0, -Math.PI * 0.48, Math.PI * 0.18); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 19;
  ctx.beginPath(); ctx.ellipse(0, 0, hr * 1.04, hr * 0.96, 0, 0, Math.PI * 2); ctx.stroke();

  // 5. GENUINE MID-AIR PANIC EXPRESSION (NOT happy laughing!)
  // Wide slightly uneven circular white eyes with tiny shaking pupils + stressed under-eye lines
  for (const [ex, ey, er] of [[-84, 2, 70], [74, -4, 62]]) {
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 13;
    ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Tiny shaking panic pupils
    ctx.fillStyle = ESPRESSO;
    ctx.beginPath(); ctx.arc(ex + 8, ey + 8, 11.5, 0, Math.PI * 2); ctx.fill();
    // Curved under-eye stress lines
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(ex - 32, ey + er + 14); ctx.quadraticCurveTo(ex, ey + er + 22, ex + 30, ey + er + 12); ctx.stroke();
  }
  // STEEP panicked eyebrows slanted UP-INWARD (/ \) in pure terror!
  ctx.fillStyle = ESPRESSO;
  ctx.save(); ctx.translate(-92, -88); ctx.rotate(-0.48); ctx.beginPath(); ctx.roundRect(-54, -14, 108, 28, 8); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(76, -92); ctx.rotate(0.46); ctx.beginPath(); ctx.roundRect(-52, -14, 104, 28, 8); ctx.fill(); ctx.restore();

  // WIDE GAPING SCREAMING FROWN MOUTH (arched terrified top jaw + upper teeth ridge + tongue!)
  const mPath = () => {
    ctx.beginPath();
    ctx.moveTo(-88, 134);
    ctx.quadraticCurveTo(-8, 66, 94, 112);        // terrified HIGH upper arch (NOT flat smile!)
    ctx.quadraticCurveTo(106, 152, 72, 162);
    ctx.quadraticCurveTo(-8, 138, -74, 166);       // trembling downturned lower jaw
    ctx.quadraticCurveTo(-96, 164, -88, 134);
    ctx.closePath();
  };
  mPath();
  ctx.fillStyle = '#3B1817'; ctx.fill();
  ctx.save(); ctx.clip();
  // Crisp upper teeth ridge hugging top arch
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.ellipse(2, 76, 86, 36, 0.08, 0, Math.PI * 2); ctx.fill();
  // Pink screaming tongue curving along bottom
  ctx.fillStyle = '#E0645E';
  ctx.beginPath(); ctx.ellipse(8, 162, 62, 34, 0.04, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  mPath();
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 14; ctx.stroke();

  // 6. LIFTED COBALT BASEBALL CAP (generous forehead clearance above brows!)
  ctx.save();
  ctx.translate(-8, -178);
  ctx.rotate(-0.14);
  ctx.fillStyle = '#2B7AD4';
  ctx.beginPath(); ctx.ellipse(0, 26, 198, 126, 0, Math.PI, 0, false); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = '#5CA8F4';
  ctx.beginPath(); ctx.ellipse(48, -32, 124, 82, 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1E589E';
  ctx.fillRect(-210, -120, 118, 165);
  ctx.restore();
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.ellipse(0, 26, 198, 126, 0, Math.PI, 0, false); ctx.closePath(); ctx.stroke();
  ctx.lineWidth = 8.5;
  ctx.beginPath(); ctx.moveTo(-16, -98); ctx.quadraticCurveTo(-82, -26, -86, 26); ctx.stroke();
  ctx.fillStyle = '#2466B5'; ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(26, 2); ctx.quadraticCurveTo(186, -34, 276, 14);
  ctx.quadraticCurveTo(192, 46, 48, 36); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();

  // 7. CRISP SMALL WHITE-FILLED, DARK-OUTLINED TEARDROP SWEAT DROPS strictly OUTSIDE both cheeks!
  const drop = (dx, dy, sc, ang) => {
    ctx.save(); ctx.translate(dx, dy); ctx.rotate(ang); ctx.scale(sc, sc);
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.quadraticCurveTo(22, 6, 0, 24);
    ctx.quadraticCurveTo(-22, 6, 0, -32);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  };
  drop(-288, -18, 0.88, -0.58);
  drop(-304, 62, 0.68, -0.76);
  drop(284, -36, 0.90, 0.56);
  drop(306, 46, 0.70, 0.72);

  // 8. CLEAN FLUFFY OUTLINED STEAM PUFF popping off left edge of cap!
  ctx.save();
  ctx.translate(-278, -238);
  const puffs = [[0, 0, 38], [46, -16, 33], [36, 24, 28], [-32, 26, 24]];
  ctx.fillStyle = ESPRESSO;
  for (const [px, py, pr] of puffs) { ctx.beginPath(); ctx.arc(px, py, pr + 11, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#FFFDF8';
  for (const [px, py, pr] of puffs) { ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();

  ctx.restore(); // end head
  return c;
}
