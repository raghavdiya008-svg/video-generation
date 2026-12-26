/**
 * Option 2 V2 — Studio-Grade Pure-2D Illustrated Golden-Hour Diner (1080x1920)
 * Complete art-direction polish: sculpted fluffy clouds, soft volumetric sun rays,
 * curved Art-Deco diner fins + interior stools/pendants, weathered wood-grain boardwalk
 * with golden sheen, dynamic bent-knee sprint runner, elevated barista proportions,
 * and layered depth separation. Zero 3D boxes, zero AI images, zero Blender.
 */
const W = 1080, H = 1920;
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

const INK = '#231711';
const INK_MID = '#493528';
const INK_FAR = '#8f6b4e';
const CREAM = '#fffcf5';
const WARM_SHADE = '#e7d5bc';
const GOLD_RIM = '#ffe6a3';

let seed = 108;
const rand = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

function drawQuad(pts, fill, stroke = null, lw = 3) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.stroke(); }
}

/** Fluffy painterly cumulus cloud with warm sunlit top & soft cool-peach underside! */
function drawPainterlyCloud(cx, cy, s, flip = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(flip * s, s);
  const base = [
    [-190, 56, 52], [-128, 30, 68], [-58, -12, 86], [28, -42, 92],
    [112, 4, 72], [176, 42, 54], [60, 58, 66], [-40, 64, 62],
  ];
  // Soft atmospheric outer glow halo
  const hg = ctx.createRadialGradient(18, 8, 40, 0, 20, 260);
  hg.addColorStop(0, 'rgba(255,244,214,0.45)');
  hg.addColorStop(1, 'rgba(255,244,214,0)');
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.ellipse(0, 20, 270, 140, 0, 0, Math.PI * 2); ctx.fill();

  // Warm peach-taupe soft underside
  const ug = ctx.createLinearGradient(0, -60, 0, 110);
  ug.addColorStop(0, '#f5e1c2');
  ug.addColorStop(1, '#d2bc9f');
  ctx.fillStyle = ug;
  ctx.beginPath();
  for (const [x, y, r] of base) { ctx.moveTo(x + r, y + 12); ctx.arc(x, y + 12, r, 0, Math.PI * 2); }
  ctx.fill();

  // Bright creamy sunlit puff tops
  const tg = ctx.createLinearGradient(0, -135, 0, 55);
  tg.addColorStop(0, '#fffbf0');
  tg.addColorStop(0.65, '#f9ebd2');
  tg.addColorStop(1, '#eed7b6');
  ctx.fillStyle = tg;
  ctx.beginPath();
  for (const [x, y, r] of base) { ctx.moveTo(x + r * 0.9, y - 6); ctx.arc(x, y - 6, r * 0.9, 0, Math.PI * 2); }
  ctx.fill();

  // Bright backlit rim wisps along right-top edge
  ctx.strokeStyle = 'rgba(255,253,240,0.85)';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(28, -42, 84, -Math.PI * 0.65, -Math.PI * 0.08); ctx.stroke();
  ctx.beginPath(); ctx.arc(112, 4, 65, -Math.PI * 0.55, -Math.PI * 0.12); ctx.stroke();
  ctx.restore();
}

function drawPlant(x, y, sc = 1, ink = INK_MID) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  ctx.fillStyle = 'rgba(42,26,18,0.28)';
  ctx.beginPath(); ctx.ellipse(-12, 4, 58, 13, 0, 0, Math.PI * 2); ctx.fill();
  const leaves = [
    [-20, -86, -0.62, 0.95, '#468244'], [18, -94, 0.54, 0.96, '#589c50'],
    [-46, -64, -1.04, 0.82, '#3a6b38'], [46, -66, 0.98, 0.82, '#69b05d'],
    [-2, -112, -0.06, 1.08, '#72bd64'], [30, -48, 1.22, 0.72, '#477d42'],
    [-34, -44, -1.24, 0.72, '#53914d'],
  ];
  for (const [lx, ly, ang, ls, col] of leaves) {
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(ang); ctx.scale(ls, ls);
    ctx.fillStyle = col; ctx.strokeStyle = ink; ctx.lineWidth = 3.6;
    ctx.beginPath(); ctx.moveTo(0, 42); ctx.quadraticCurveTo(-26, 8, 0, -38); ctx.quadraticCurveTo(26, 8, 0, 42); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,244,195,0.42)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 34); ctx.lineTo(0, -24); ctx.stroke();
    ctx.restore();
  }
  const pg = ctx.createLinearGradient(-40, 0, 40, 0);
  pg.addColorStop(0, '#8f4f32'); pg.addColorStop(0.55, '#b96c46'); pg.addColorStop(1, '#d6895e');
  ctx.fillStyle = pg; ctx.strokeStyle = ink; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-38, -48); ctx.lineTo(38, -48); ctx.lineTo(27, 0); ctx.quadraticCurveTo(0, 8, -27, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#cf8157';
  ctx.beginPath(); ctx.roundRect(-45, -62, 90, 17, 5); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/** Draw mini metal café patio table + 2 chairs tucked right in front of diner windows! */
function drawMiniCafeSet(x, y, sc = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc);
  ctx.fillStyle = 'rgba(42,28,18,0.22)';
  ctx.beginPath(); ctx.ellipse(-6, 4, 62, 12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6f655a'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  // Left & right chairs
  for (const sx of [-42, 42]) {
    ctx.beginPath();
    ctx.moveTo(sx - 12, 0); ctx.lineTo(sx - 8, -36); ctx.lineTo(sx + 10, -36); ctx.lineTo(sx + 12, 0);
    ctx.moveTo(sx + (sx < 0 ? -10 : 10), -36); ctx.lineTo(sx + (sx < 0 ? -16 : 16), -68);
    ctx.stroke();
    ctx.fillStyle = '#8b5b3e';
    ctx.fillRect(sx - 12, -40, 24, 6);
  }
  // Round table pedestal + top
  ctx.strokeStyle = '#5e554b'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -48); ctx.stroke();
  ctx.fillStyle = '#dfd1bc'; ctx.strokeStyle = '#5e554b'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(0, -50, 34, 9, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.restore();
}

/** Organic tapered comic limb (slightly thicker near shoulder/hip, crisper near wrist/ankle!) */
function drawTaperedLimb(x0, y0, cx, cy, x1, y1, w0 = 20, w1 = 15, col = INK) {
  const steps = 18;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, mt = 1 - t;
    pts.push({
      x: mt * mt * x0 + 2 * mt * t * cx + t * t * x1,
      y: mt * mt * y0 + 2 * mt * t * cy + t * t * y1,
      w: w0 + (w1 - w0) * t,
    });
  }
  ctx.fillStyle = col;
  ctx.strokeStyle = col;
  ctx.lineCap = 'round';
  for (let i = 0; i < steps; i++) {
    ctx.lineWidth = (pts[i].w + pts[i + 1].w) * 0.5;
    ctx.beginPath();
    ctx.moveTo(pts[i].x, pts[i].y);
    ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
    ctx.stroke();
  }
}

function drawShoe(x, y, dir = 1, rot = 0, rx = 32, ry = 12) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.ellipse(dir * rx * 0.45, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawFingers(x, y, ang = 0, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(scale, scale);
  ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineWidth = 8.5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill();
  for (const [a, len] of [[-0.76, 26], [-0.08, 31], [0.58, 24]]) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len); ctx.stroke();
  }
  ctx.restore();
}

function render() {
  // =====================================================================
  // 1. GOLDEN-HOUR SKY + VOLUMETRIC CLOUDS + CREPUSCULAR SUN RAYS
  // =====================================================================
  const sky = ctx.createLinearGradient(0, 0, 0, 1060);
  sky.addColorStop(0.00, '#1472a1');
  sky.addColorStop(0.28, '#39a3bf');
  sky.addColorStop(0.56, '#8cd0cf');
  sky.addColorStop(0.84, '#fbe0ae');
  sky.addColorStop(1.00, '#fff0ce');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, 1100);

  // Soft feathery volumetric clouds
  drawPainterlyCloud(225, 295, 1.05, 1);
  drawPainterlyCloud(965, 365, 1.18, -1);
  drawPainterlyCloud(565, 240, 0.56, 1);

  // Blazing golden-hour sun nestled right between diner & townhouse rooftops!
  const sunX = 770, sunY = 765;
  const sunG = ctx.createRadialGradient(sunX, sunY, 18, sunX, sunY, 720);
  sunG.addColorStop(0.00, 'rgba(255,253,234,0.98)');
  sunG.addColorStop(0.18, 'rgba(255,226,152,0.74)');
  sunG.addColorStop(0.48, 'rgba(255,204,118,0.28)');
  sunG.addColorStop(1.00, 'rgba(255,204,118,0.0)');
  ctx.fillStyle = sunG;
  ctx.fillRect(0, 0, W, 1340);

  // Subtle diagonal sun-shaft rays fanning across the sky gap
  ctx.save();
  ctx.translate(sunX, sunY);
  for (const [ang, w, al] of [[-2.42, 68, 0.14], [-2.12, 110, 0.10], [-1.78, 76, 0.09], [-1.32, 92, 0.08], [-0.88, 60, 0.07]]) {
    ctx.save(); ctx.rotate(ang);
    const rg = ctx.createLinearGradient(0, 0, 780, 0);
    rg.addColorStop(0, `rgba(255,244,198,${al})`);
    rg.addColorStop(1, 'rgba(255,244,198,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(780, -w); ctx.lineTo(780, w); ctx.lineTo(0, 14); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();

  // =====================================================================
  // 2. FAR HAZY BRICK TOWNHOUSES + FIRE ESCAPE + POWER LINES
  // =====================================================================
  // Center distant townhouse melting softly into golden haze
  drawQuad([[352, 536], [568, 578], [568, 1080], [352, 1080]], '#c9976c', INK_FAR, 2.5);
  drawQuad([[568, 578], [662, 616], [662, 1080], [568, 1080]], '#e5ba8b', INK_FAR, 2.5);
  drawQuad([[340, 520], [576, 566], [576, 594], [340, 548]], '#efd5b0', INK_FAR, 2.5);
  ctx.strokeStyle = 'rgba(145,98,64,0.20)'; ctx.lineWidth = 2;
  for (let y = 590; y < 860; y += 22) {
    ctx.beginPath(); ctx.moveTo(354, y); ctx.lineTo(564, y + 40); ctx.stroke();
  }
  for (const [wx, wy] of [[396, 650], [478, 666], [396, 772], [478, 788]]) {
    drawQuad([[wx, wy], [wx + 48, wy + 9], [wx + 48, wy + 86], [wx, wy + 77]], '#eed8b6', INK_FAR, 2.2);
    drawQuad([[wx + 7, wy + 8], [wx + 41, wy + 15], [wx + 41, wy + 78], [wx + 7, wy + 72]], '#a9a299');
    drawQuad([[wx + 7, wy + 8], [wx + 41, wy + 15], [wx + 41, wy + 40], [wx + 7, wy + 34]], 'rgba(255,232,175,0.65)');
  }

  // Right brick townhouse glowing strongly on backlit left edge
  drawQuad([[874, 462], [1085, 404], [1085, 1140], [874, 1140]], '#bf7c56', INK_MID, 3.2);
  drawQuad([[856, 444], [1088, 384], [1088, 428], [856, 488]], '#f2d9b2', INK_MID, 3.2);
  // Rich brick horizontal texture
  ctx.strokeStyle = 'rgba(105,58,36,0.22)'; ctx.lineWidth = 2;
  for (let y = 500; y < 880; y += 22) {
    ctx.beginPath(); ctx.moveTo(878, y); ctx.lineTo(1084, y - 55); ctx.stroke();
  }
  // Golden backlit edge rim
  ctx.strokeStyle = 'rgba(255,234,174,0.92)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(874, 462); ctx.lineTo(874, 920); ctx.stroke();
  for (const [wx, wy] of [[922, 565], [1014, 540], [922, 706], [1014, 681]]) {
    drawQuad([[wx, wy], [wx + 56, wy - 15], [wx + 56, wy + 82], [wx, wy + 97]], '#f0dbb8', INK_MID, 2.8);
    drawQuad([[wx + 8, wy + 8], [wx + 48, wy - 3], [wx + 48, wy + 74], [wx + 8, wy + 85]], '#8ca3b0');
    drawQuad([[wx + 8, wy + 8], [wx + 48, wy - 3], [wx + 48, wy + 34], [wx + 8, wy + 45]], '#ffe4a8');
  }
  // Fire escape iron rail
  ctx.strokeStyle = INK_MID; ctx.lineWidth = 3.5;
  ctx.beginPath(); ctx.moveTo(852, 760); ctx.lineTo(960, 732); ctx.lineTo(960, 804); ctx.lineTo(852, 834); ctx.stroke();
  for (let i = 0; i < 7; i++) {
    ctx.beginPath(); ctx.moveTo(860 + i * 16, 758 - i * 4.2); ctx.lineTo(860 + i * 16, 830 - i * 4.2); ctx.stroke();
  }

  // Sagging power lines across golden sun gap
  ctx.strokeStyle = 'rgba(115,82,58,0.42)'; ctx.lineWidth = 2.6;
  for (const [y0, sag, y1] of [[650, 752, 545], [676, 774, 574]]) {
    ctx.beginPath(); ctx.moveTo(575, y0); ctx.quadraticCurveTo(735, sag, 892, y1); ctx.stroke();
  }

  // =====================================================================
  // 3. RETRO ART-DECO CHROME & TEAL DINER (True 2-Point Perspective!)
  // =====================================================================
  // Steeper perspective angle for cinematic depth!
  drawQuad([[0, 620], [588, 845], [588, 1140], [0, 1228]], '#c8b89c', INK_MID, 3.8);

  // Warm interior amber windows
  const winG = ctx.createLinearGradient(0, 740, 0, 1100);
  winG.addColorStop(0.0, '#ffe09c');
  winG.addColorStop(0.45, '#c4833e');
  winG.addColorStop(1.0, '#5e3c24');
  drawQuad([[0, 728], [574, 874], [574, 1068], [0, 1105]], winG, INK_MID, 3.5);

  // Painted diner interior counter, booths, red stools & glowing globe pendants!
  ctx.save();
  ctx.beginPath(); ctx.moveTo(0, 728); ctx.lineTo(574, 874); ctx.lineTo(574, 1068); ctx.lineTo(0, 1105); ctx.closePath(); ctx.clip();
  // Counter strip
  drawQuad([[0, 1018], [574, 995], [574, 1070], [0, 1110]], '#4f3524');
  drawQuad([[0, 1012], [574, 990], [574, 1002], [0, 1026]], '#d9c5a6');
  // Red leather stool tops
  for (const [sx, sy, sc] of [[68, 1024, 1.0], [190, 1016, 0.88], [320, 1008, 0.76], [442, 1002, 0.66]]) {
    ctx.fillStyle = '#a84436';
    ctx.beginPath(); ctx.ellipse(sx, sy, 22 * sc, 9 * sc, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Glowing amber pendant globes hanging from ceiling
  for (const [lx, ly, sc] of [[86, 804, 1.0], [238, 840, 0.84], [386, 872, 0.70], [502, 898, 0.56]]) {
    const pg = ctx.createRadialGradient(lx, ly + 22 * sc, 3, lx, ly + 22 * sc, 92 * sc);
    pg.addColorStop(0, 'rgba(255,248,214,0.88)'); pg.addColorStop(1, 'rgba(255,210,120,0)');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(lx, ly + 22 * sc, 92 * sc, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#47362b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(lx, ly - 90); ctx.lineTo(lx, ly + 8 * sc); ctx.stroke();
    ctx.fillStyle = '#fff9df'; ctx.beginPath(); ctx.ellipse(lx, ly + 18 * sc, 16 * sc, 10 * sc, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Diagonal glass reflection sheen streaks
  drawQuad([[48, 720], [116, 720], [24, 1120], [-44, 1120]], 'rgba(255,248,225,0.16)');
  drawQuad([[296, 780], [344, 780], [252, 1120], [204, 1120]], 'rgba(255,248,225,0.13)');
  // Chrome mullions
  for (const mx of [138, 286, 422, 514]) {
    ctx.strokeStyle = '#5e554a'; ctx.lineWidth = mx < 200 ? 11 : mx < 360 ? 8.5 : 6.5;
    ctx.beginPath(); ctx.moveTo(mx, 748 + mx * 0.23); ctx.lineTo(mx, 1100 - mx * 0.06); ctx.stroke();
  }
  ctx.restore();

  // Lower fluted stainless steel diner wainscoting
  drawQuad([[0, 1104], [584, 1068], [584, 1150], [0, 1228]], '#b6afa2', INK_MID, 3.5);
  ctx.strokeStyle = '#847b70'; ctx.lineWidth = 2.5;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(0, 1128 + i * 24); ctx.lineTo(584, 1086 + i * 16); ctx.stroke();
  }

  // Sculpted curved Art-Deco teal/cream/coral roof fin (angled cleanly INTO perspective!)
  drawQuad([[118, 434], [218, 456], [218, 668], [118, 636]], '#3db0ba', INK_MID, 3.8);
  drawQuad([[146, 422], [198, 434], [198, 664], [146, 648]], '#f0e6d2', INK_MID, 3.2);
  drawQuad([[198, 444], [244, 458], [244, 676], [198, 664]], '#e7876e', INK_MID, 3.2);
  // Curved neon rim glow along left fin
  ctx.strokeStyle = '#a6f6ff'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(132, 464); ctx.lineTo(132, 620); ctx.stroke();
  ctx.strokeStyle = '#ffd5be'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(232, 474); ctx.lineTo(232, 650); ctx.stroke();
  // Smooth rounded top caps integrated with roofline
  ctx.fillStyle = '#3db0ba'; ctx.strokeStyle = INK_MID; ctx.lineWidth = 3.8;
  ctx.beginPath(); ctx.arc(168, 448, 52, Math.PI, 0.14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f0e6d2'; ctx.beginPath(); ctx.arc(172, 438, 28, Math.PI, 0.16); ctx.fill(); ctx.stroke();

  // Iconic ribbed chrome overhanging awning fascia!
  drawQuad([[0, 514], [612, 748], [612, 868], [0, 748]], '#ede3cf', INK_MID, 4.2);
  // Ribbed horizontal chrome fluting lines
  ctx.strokeStyle = 'rgba(255,252,240,0.88)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 534); ctx.lineTo(608, 756); ctx.stroke();
  drawQuad([[0, 608], [612, 788], [612, 822], [0, 664]], '#41b8c2', INK_MID, 3);
  drawQuad([[0, 568], [612, 768], [612, 788], [0, 608]], '#e98970', INK_MID, 2.5);
  // Deep soffit overhang + warm glowing bulbs
  drawQuad([[0, 748], [612, 868], [574, 878], [0, 780]], '#736454', INK_MID, 3);
  for (const [bx, by, r] of [[84, 762, 13], [238, 796, 10.5], [388, 828, 8.5], [508, 852, 7]]) {
    const bg = ctx.createRadialGradient(bx, by, 2, bx, by, r * 4.5);
    bg.addColorStop(0, 'rgba(255,244,195,0.94)'); bg.addColorStop(1, 'rgba(255,214,132,0)');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.arc(bx, by, r * 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff9df'; ctx.beginPath(); ctx.ellipse(bx, by, r * 1.4, r * 0.65, 0.14, 0, Math.PI * 2); ctx.fill();
  }

  // =====================================================================
  // 4. SIDEWALK, PATIO CLUTTER, ASPHALT & CURB
  // =====================================================================
  drawQuad([[0, 1148], [648, 1084], [692, 1114], [0, 1308]], '#c2b5a2', INK_MID, 3.5);
  drawQuad([[0, 1308], [692, 1114], [692, 1138], [0, 1344]], '#9c8f7d', INK_MID, 3);

  // Gritty sunlit asphalt road
  const roadG = ctx.createLinearGradient(0, 1130, 820, 1620);
  roadG.addColorStop(0.00, '#c0a57f');
  roadG.addColorStop(0.32, '#918373');
  roadG.addColorStop(1.00, '#6a6258');
  drawQuad([[0, 1344], [692, 1138], [1080, 1220], [1080, 1620], [0, 1756]], roadG);
  for (let i = 0; i < 4800; i++) {
    const px = rand() * 880, py = 1140 + rand() * 610;
    const v = rand() > 0.5 ? 255 : 28;
    ctx.fillStyle = `rgba(${v},${v - 6},${v - 14},${0.05 + rand() * 0.11})`;
    const sz = 1.4 + rand() * 2.5;
    ctx.fillRect(px, py, sz, sz);
  }

  // Diner outdoor café patio tables & chairs + A-frame menu + potted plants!
  drawMiniCafeSet(118, 1224, 0.92);
  drawMiniCafeSet(492, 1136, 0.68);
  drawPlant(32, 1236, 0.88);
  drawPlant(562, 1122, 0.56);

  // A-frame chalkboard menu near far corner
  ctx.save(); ctx.translate(618, 1114);
  drawQuad([[-22, -70], [22, -70], [30, 0], [-30, 0]], '#3b332c', INK_MID, 3.5);
  drawQuad([[-16, -62], [16, -62], [22, -10], [-22, -10]], '#435249');
  ctx.strokeStyle = '#efe5d0'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-11, -48); ctx.lineTo(10, -48); ctx.moveTo(-12, -36); ctx.lineTo(11, -36); ctx.moveTo(-9, -24); ctx.lineTo(8, -24); ctx.stroke();
  ctx.restore();

  // Metal guardrails along diner patio
  ctx.strokeStyle = '#6f665b'; ctx.lineWidth = 7.5; ctx.lineCap = 'round';
  const rail = (x0, y0, x1, y1, h) => {
    ctx.beginPath(); ctx.moveTo(x0, y0 - h); ctx.lineTo(x1, y1 - h); ctx.stroke();
    for (let i = 0; i <= 3; i++) {
      const f = i / 3, rx = x0 + (x1 - x0) * f, ry = y0 + (y1 - y0) * f;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx, ry - h); ctx.stroke();
    }
  };
  rail(16, 1255, 166, 1205, 108);
  rail(452, 1146, 598, 1112, 86);

  // Right striped café awning & umbrella
  drawQuad([[962, 680], [1080, 646], [1080, 815], [962, 822]], '#eedbb8', INK_MID, 3.5);
  ctx.strokeStyle = '#cf8d46'; ctx.lineWidth = 17;
  for (let ax = 984; ax < 1080; ax += 36) {
    ctx.beginPath(); ctx.moveTo(ax, 674); ctx.lineTo(ax - 8, 820); ctx.stroke();
  }
  ctx.save();
  ctx.strokeStyle = INK_MID; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(1048, 760); ctx.lineTo(1048, 1160); ctx.stroke();
  drawQuad([[876, 756], [1080, 616], [1080, 770]], '#f6ead2', INK_MID, 4.2);
  drawQuad([[908, 746], [1002, 676], [1024, 764]], '#d6944c', INK_MID, 2.5);
  ctx.restore();

  drawPlant(1038, 1126, 0.72, INK_MID);

  // Right boardwalk metal pipe guardrail
  ctx.strokeStyle = '#746f69'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(645, 1152); ctx.lineTo(1080, 1080); ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(645, 1295); ctx.lineTo(1080, 1235); ctx.stroke();
  for (let rx = 685; rx < 1080; rx += 64) {
    ctx.beginPath(); ctx.moveTo(rx, 1146 - (rx - 645) * 0.16); ctx.lineTo(rx, 1345 - (rx - 645) * 0.15); ctx.stroke();
  }

  // Dynamic curved shadow of the sprinting runner directly underneath on the sunlit asphalt!
  ctx.save();
  ctx.translate(275, 1412);
  ctx.fillStyle = 'rgba(48, 36, 28, 0.34)';
  ctx.beginPath(); ctx.ellipse(0, 0, 88, 16, -0.14, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(48, 36, 28, 0.30)'; ctx.lineWidth = 16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-40, 0); ctx.quadraticCurveTo(-88, 22, -138, 18); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(32, -2); ctx.quadraticCurveTo(86, -12, 124, -4); ctx.stroke();
  ctx.restore();

  // =====================================================================
  // 5. HONEY-GOLD WEATHERED BOARDWALK (Soft Painted Wood Grain + Sheen!)
  // =====================================================================
  // Soft shadow edge under boardwalk curb
  drawQuad([[0, 1742], [1080, 1318], [1080, 1378], [0, 1796]], '#5e3b22', INK, 3.8);
  const deckG = ctx.createLinearGradient(120, 1420, 980, 1920);
  deckG.addColorStop(0.00, '#e3ae6c');
  deckG.addColorStop(0.38, '#cd8e4a');
  deckG.addColorStop(0.75, '#b67438');
  deckG.addColorStop(1.00, '#8e5525');
  drawQuad([[0, 1742], [1080, 1318], [1080, 1920], [0, 1920]], deckG, INK, 4.2);

  // Soft golden sunlit sheen pool across the center-right planks!
  ctx.save();
  ctx.beginPath(); ctx.moveTo(0, 1742); ctx.lineTo(1080, 1318); ctx.lineTo(1080, 1920); ctx.lineTo(0, 1920); ctx.closePath(); ctx.clip();
  const sheen = ctx.createRadialGradient(690, 1520, 30, 690, 1540, 460);
  sheen.addColorStop(0, 'rgba(255,232,165,0.42)');
  sheen.addColorStop(1, 'rgba(255,232,165,0)');
  ctx.fillStyle = sheen; ctx.fillRect(0, 1300, W, 620);

  // Individual weathered wood planks with soft grain lines, nail heads & subtle bevel seams!
  const numPlanks = 8;
  const plankEdge = (i) => {
    const t = i / numPlanks;
    const xBot = -80 + t * 1360;
    const xTop = -40 + t * 1160;
    const yTop = 1748 - (xTop / 1080) * 408;
    return { xTop, yTop, xBot, yBot: 1920 };
  };
  for (let i = 0; i <= numPlanks; i++) {
    const e = plankEdge(i);
    // Warm soft brown groove instead of harsh black grid line
    ctx.strokeStyle = 'rgba(66,38,20,0.68)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(e.xTop, e.yTop); ctx.lineTo(e.xBot, e.yBot); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,236,184,0.38)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(e.xTop + 5, e.yTop - 1); ctx.lineTo(e.xBot + 7, e.yBot); ctx.stroke();
    if (i < numPlanks) {
      const e2 = plankEdge(i + 1);
      // Hand-drawn subtle wood grain streaks inside each plank
      for (let g = 0; g < 3; g++) {
        const gt = 0.22 + g * 0.28 + (rand() - 0.5) * 0.08;
        ctx.strokeStyle = g % 2 === 0 ? 'rgba(92,54,26,0.18)' : 'rgba(255,228,168,0.16)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(e.xTop + (e2.xTop - e.xTop) * gt, e.yTop + (e2.yTop - e.yTop) * gt);
        ctx.lineTo(e.xBot + (e2.xBot - e.xBot) * gt, e.yBot);
        ctx.stroke();
      }
      // Clean staggered cross-plank joint + tiny nail dots!
      const jt = 0.28 + ((i * 37) % 44) / 100;
      const x1 = e.xTop + (e.xBot - e.xTop) * jt, y1 = e.yTop + (e.yBot - e.yTop) * jt;
      const x2 = e2.xTop + (e2.xBot - e2.xTop) * jt, y2 = e2.yTop + (e2.yBot - e2.yTop) * jt;
      ctx.strokeStyle = 'rgba(66,38,20,0.52)'; ctx.lineWidth = 3.2;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.fillStyle = 'rgba(48,28,16,0.48)';
      ctx.beginPath(); ctx.arc((x1 * 3 + x2) / 4, (y1 * 3 + y2) / 4 + 10, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc((x1 + x2 * 3) / 4, (y1 + y2 * 3) / 4 + 10, 3.2, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Diagonal golden-hour shadows of the café railing across the boardwalk!
  ctx.strokeStyle = 'rgba(68, 38, 22, 0.22)'; ctx.lineWidth = 17;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(1080 - i * 95, 1310 + i * 35); ctx.lineTo(680 - i * 115, 1920); ctx.stroke();
  }
  ctx.restore();

  // Foreground right patio table edge peeking naturally beside Barista
  drawQuad([[968, 1185], [1085, 1165], [1085, 1218], [968, 1230]], '#dfd0b6', INK, 4.5);
  ctx.strokeStyle = '#6c665f'; ctx.lineWidth = 8.5;
  ctx.beginPath(); ctx.moveTo(1018, 1228); ctx.lineTo(1018, 1460); ctx.stroke();

  // =====================================================================
  // 6. PANICKING RUNNER (Bent-Knee Dynamic Sprint + Tapered Ink!)
  // =====================================================================
  ctx.save();
  ctx.translate(288, 1026);
  ctx.scale(0.88, 0.88);

  // Dynamic BENT-KNEE running stride (back leg kicked up + front leg leaping forward!)
  drawTaperedLimb(-22, 124, -108, 152, -138, 232, 18, 14);
  drawTaperedLimb(-138, 232, -158, 272, -184, 286, 14, 12);
  drawShoe(-186, 290, -1, -1.15, 28, 11);

  drawTaperedLimb(24, 118, 128, 116, 168, 174, 18, 14);
  drawTaperedLimb(168, 174, 206, 212, 246, 224, 14, 12);
  drawShoe(252, 220, 1, -0.52, 29, 11);

  // Bent flailing arms + splayed comic hands!
  drawTaperedLimb(-44, -14, -132, -10, -188, 56, 17, 13);
  drawFingers(-194, 62, 2.38, 0.94);
  drawTaperedLimb(42, -18, 118, 2, 188, -32, 17, 13);
  drawFingers(195, -36, -0.22, 0.96);

  // Forward-leaning pure-white bean torso
  ctx.save(); ctx.translate(-8, 52); ctx.rotate(-0.18);
  ctx.fillStyle = CREAM; ctx.strokeStyle = INK; ctx.lineWidth = 11.5;
  ctx.beginPath();
  ctx.moveTo(-38, -86); ctx.bezierCurveTo(-56, -12, -58, 62, -38, 96);
  ctx.quadraticCurveTo(0, 114, 44, 92); ctx.bezierCurveTo(60, 46, 54, -24, 38, -86);
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = WARM_SHADE; ctx.fillRect(-70, -96, 46, 220);
  ctx.fillStyle = GOLD_RIM; ctx.fillRect(35, -96, 28, 220);
  ctx.restore();
  ctx.stroke(); ctx.restore();

  // Head
  ctx.save(); ctx.translate(-28, -128); ctx.rotate(-0.12);
  const rh = 136;
  ctx.fillStyle = CREAM;
  ctx.beginPath(); ctx.ellipse(0, 0, rh * 1.03, rh * 0.96, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = WARM_SHADE; ctx.beginPath(); ctx.ellipse(-28, 24, rh, rh * 0.94, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = CREAM; ctx.beginPath(); ctx.ellipse(14, -10, rh * 0.96, rh * 0.92, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = GOLD_RIM; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.ellipse(0, 0, rh, rh * 0.93, 0, -Math.PI * 0.45, Math.PI * 0.28); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 11.5;
  ctx.beginPath(); ctx.ellipse(0, 0, rh * 1.03, rh * 0.96, 0, 0, Math.PI * 2); ctx.stroke();

  // Huge wide-eyed comic panic!
  for (const [ex, ey, er] of [[-52, -4, 42], [46, -8, 38]]) {
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex + 5, ey + 5, 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(ex - 20, ey + er + 10); ctx.quadraticCurveTo(ex, ey + er + 16, ex + 18, ey + er + 8); ctx.stroke();
  }
  ctx.fillStyle = INK;
  ctx.save(); ctx.translate(-60, -58); ctx.rotate(-0.46); ctx.beginPath(); ctx.roundRect(-34, -10, 68, 20, 6); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(46, -62); ctx.rotate(0.42); ctx.beginPath(); ctx.roundRect(-32, -10, 64, 20, 6); ctx.fill(); ctx.restore();

  // Expressive open-jaw scream mouth + red tongue!
  ctx.fillStyle = '#3b1818'; ctx.strokeStyle = INK; ctx.lineWidth = 8.5;
  ctx.beginPath();
  ctx.moveTo(-54, 62); ctx.quadraticCurveTo(-2, 34, 58, 52);
  ctx.quadraticCurveTo(72, 92, 18, 104); ctx.quadraticCurveTo(-46, 114, -54, 62);
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-62, 36, 134, 26);
  ctx.fillStyle = '#df6560'; ctx.beginPath(); ctx.ellipse(16, 100, 44, 24, -0.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore(); ctx.stroke();

  // Flying sweat droplets
  ctx.fillStyle = '#f2fbff'; ctx.strokeStyle = INK; ctx.lineWidth = 5.5;
  for (const [dx, dy, sc, ang] of [[-96, 26, 0.85, -0.35], [-108, 66, 0.65, -0.45], [108, -50, 0.95, 0.4], [132, -10, 0.82, 0.55]]) {
    ctx.save(); ctx.translate(dx, dy); ctx.rotate(ang); ctx.scale(sc, sc);
    ctx.beginPath(); ctx.moveTo(0, -22); ctx.quadraticCurveTo(16, 6, 0, 18); ctx.quadraticCurveTo(-16, 6, 0, -22); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // Cobalt Baseball Cap
  ctx.save(); ctx.translate(-6, -82); ctx.rotate(-0.18);
  ctx.fillStyle = '#2d7cd4'; ctx.strokeStyle = INK; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.ellipse(0, 10, 126, 86, 0, Math.PI, 0, false); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = '#5ba8f2'; ctx.beginPath(); ctx.ellipse(36, -30, 76, 56, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1e589e'; ctx.fillRect(-130, -80, 90, 110);
  ctx.restore(); ctx.stroke();
  ctx.fillStyle = '#266ab8';
  ctx.beginPath(); ctx.moveTo(22, -4); ctx.quadraticCurveTo(126, -28, 178, 2); ctx.quadraticCurveTo(126, 22, 32, 18); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();

  // Seamless anime panic steam puff!
  ctx.save(); ctx.translate(-162, -124);
  const pf = [[0, 0, 23], [26, -8, 20], [20, 14, 17], [-18, 15, 14]];
  ctx.fillStyle = INK; for (const [px, py, pr] of pf) { ctx.beginPath(); ctx.arc(px, py, pr + 6.5, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#fffcf5'; for (const [px, py, pr] of pf) { ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();

  ctx.restore(); // end runner head
  ctx.restore(); // end runner

  // =====================================================================
  // 7. DEADPAN BARISTA (Elevated Head, Full Apron Bib, Warm Ground Shadows!)
  // =====================================================================
  const bx = 788, by = 1665;
  ctx.save();
  ctx.fillStyle = 'rgba(54, 32, 18, 0.34)';
  ctx.beginPath(); ctx.moveTo(bx - 52, by); ctx.lineTo(bx - 210, 1920); ctx.lineTo(bx - 92, 1920); ctx.lineTo(bx + 18, by); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(bx + 26, by); ctx.lineTo(bx - 76, 1920); ctx.lineTo(bx + 36, 1920); ctx.lineTo(bx + 88, by); ctx.closePath(); ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(bx, by - 610);

  // Legs
  drawTaperedLimb(-44, 360, -48, 480, -46, 606, 22, 18);
  drawTaperedLimb(46, 360, 52, 480, 56, 606, 22, 18);
  drawShoe(-46, 610, -1, 0.04, 38, 14);
  drawShoe(58, 612, 1, 0.02, 38, 14);

  // Relaxed left arm
  drawTaperedLimb(-72, 118, -120, 232, -96, 328, 20, 16);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(-96, 330, 14, 0, Math.PI * 2); ctx.fill();

  // Crisp pure-white bean torso
  ctx.fillStyle = CREAM; ctx.strokeStyle = INK; ctx.lineWidth = 12.5;
  ctx.beginPath();
  ctx.moveTo(-58, 28); ctx.bezierCurveTo(-90, 145, -92, 275, -66, 372);
  ctx.quadraticCurveTo(0, 396, 68, 372); ctx.bezierCurveTo(94, 275, 90, 145, 58, 28);
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = WARM_SHADE; ctx.fillRect(-102, 20, 74, 390);
  ctx.fillStyle = GOLD_RIM; ctx.fillRect(60, 20, 44, 390);
  ctx.restore();
  ctx.stroke();

  // Golden-Ochre Apron with clean bib & sunlit right edge!
  ctx.fillStyle = '#d9a446'; ctx.strokeStyle = INK; ctx.lineWidth = 11;
  ctx.fillRect(-54, 14, 21, 92); ctx.strokeRect(-54, 14, 21, 92);
  ctx.fillRect(28, 14, 21, 92); ctx.strokeRect(28, 14, 21, 92);
  ctx.beginPath();
  ctx.moveTo(-60, 88); ctx.lineTo(54, 88);
  ctx.lineTo(68, 224); ctx.quadraticCurveTo(82, 332, 74, 392);
  ctx.quadraticCurveTo(-4, 412, -84, 392);
  ctx.quadraticCurveTo(-82, 332, -70, 224);
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = '#b98229'; ctx.fillRect(-100, 80, 70, 340);
  ctx.fillStyle = 'rgba(255,232,165,0.58)'; ctx.fillRect(54, 80, 36, 340);
  ctx.restore();
  ctx.lineWidth = 12; ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(64, 206); ctx.lineTo(94, 194); ctx.stroke();

  // Front arm holding mug
  drawTaperedLimb(74, 122, 142, 244, 42, 254, 20, 17);

  // Silky curling coffee steam wisps
  const mx = -56, my = 228;
  ctx.save();
  const stG = ctx.createLinearGradient(0, my - 68, 0, my - 210);
  stG.addColorStop(0, 'rgba(255,250,238,0.72)');
  stG.addColorStop(0.55, 'rgba(255,248,228,0.34)');
  stG.addColorStop(1, 'rgba(255,248,228,0)');
  ctx.strokeStyle = stG; ctx.lineWidth = 14; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(mx - 22, my - 72); ctx.bezierCurveTo(mx - 42, my - 118, mx + 6, my - 156, mx - 20, my - 204); ctx.stroke();
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(mx + 12, my - 72); ctx.bezierCurveTo(mx + 34, my - 115, mx - 8, my - 152, mx + 16, my - 192); ctx.stroke();
  ctx.restore();

  // Rounded ceramic coffee mug
  ctx.strokeStyle = INK; ctx.lineWidth = 26;
  ctx.beginPath(); ctx.arc(mx + 60, my - 6, 32, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
  ctx.strokeStyle = '#f2e8d6'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(mx + 60, my - 6, 32, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
  ctx.fillStyle = '#f7eedc'; ctx.strokeStyle = INK; ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(mx - 68, my - 66); ctx.lineTo(mx + 68, my - 66);
  ctx.lineTo(mx + 62, my + 46); ctx.quadraticCurveTo(mx, my + 78, mx - 62, my + 46);
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = '#d4c3a7'; ctx.fillRect(mx - 80, my - 76, 56, 165);
  ctx.fillStyle = 'rgba(255,244,210,0.62)'; ctx.fillRect(mx + 44, my - 76, 32, 165);
  ctx.restore();
  ctx.stroke();

  ctx.fillStyle = '#472a18';
  ctx.beginPath(); ctx.ellipse(mx, my - 66, 66, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.ellipse(mx, my - 66, 69, 20, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,228,175,0.52)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(mx - 8, my - 66, 34, Math.PI * 0.15, Math.PI * 0.48); ctx.stroke();
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.ellipse(mx + 88, my - 6, 26, 22, -0.15, 0, Math.PI * 2); ctx.fill();

  // Elevated oversized deadpan head showing clean bib/shoulder separation!
  const hx = 0, hy = -196, hr = 204;
  ctx.fillStyle = CREAM;
  ctx.beginPath(); ctx.ellipse(hx, hy, hr * 1.03, hr * 0.96, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = WARM_SHADE;
  ctx.beginPath(); ctx.ellipse(hx - 40, hy + 42, hr * 1.02, hr * 0.96, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = CREAM;
  ctx.beginPath(); ctx.ellipse(hx + 18, hy - 14, hr * 0.96, hr * 0.92, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = GOLD_RIM; ctx.lineWidth = 20;
  ctx.beginPath(); ctx.ellipse(hx - 2, hy, hr, hr * 0.93, 0, -Math.PI * 0.45, Math.PI * 0.28); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 14.5;
  ctx.beginPath(); ctx.ellipse(hx, hy, hr * 1.03, hr * 0.96, 0, 0, Math.PI * 2); ctx.stroke();

  // Chunky expressive deadpan brows + furrow crease + unimpressed gaze
  ctx.fillStyle = INK;
  const brow = (px, py, w, h, ang) => {
    ctx.save(); ctx.translate(px, py); ctx.rotate(ang);
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 7); ctx.fill(); ctx.restore();
  };
  brow(hx - 90, hy - 20, 92, 29, -0.05);
  brow(hx + 80, hy - 24, 92, 29, 0.08);
  ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx - 14, hy - 36); ctx.quadraticCurveTo(hx - 8, hy - 14, hx - 16, hy + 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(hx - 86, hy + 36, 17, 19, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx + 72, hy + 34, 17, 19, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(hx - 54, hy + 124); ctx.quadraticCurveTo(hx - 4, hy + 114, hx + 36, hy + 120); ctx.stroke();

  ctx.restore(); // end barista

  // =====================================================================
  // 8. UNIFIED ILLUSTRATION FINISH (Sky Dust Motes + Paper Grain + Vignette)
  // =====================================================================
  for (let i = 0; i < 24; i++) {
    const dx = rand() * W, dy = 240 + rand() * 640;
    const dr = 3 + rand() * 6;
    const mg = ctx.createRadialGradient(dx, dy, 0, dx, dy, dr * 2.2);
    mg.addColorStop(0, `rgba(255,244,200,${0.22 + rand() * 0.25})`);
    mg.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(dx, dy, dr * 2.2, 0, Math.PI * 2); ctx.fill();
  }
  for (let i = 0; i < 9000; i++) {
    const gx = rand() * W, gy = rand() * H;
    const v = rand() > 0.5 ? 255 : 28;
    ctx.fillStyle = `rgba(${v},${v - 8},${v - 16},0.025)`;
    ctx.fillRect(gx, gy, 2, 2);
  }
  const vig = ctx.createRadialGradient(W * 0.52, H * 0.48, 380, W * 0.5, H * 0.5, 1180);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(26,18,12,0.26)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

render();
window.__READY__ = true;
