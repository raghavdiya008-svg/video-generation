/**
 * Live 1024x1024 Canvas 2D renderer for expressive, pure-white, thick-inked stickman characters!
 * Designed to sit inside a real 3D golden-hour Three.js world and cast REAL diagonal ground shadows.
 */
const INK = '#211813';
const WHITE = '#fdfbf6';
const SHADE = '#e2dbd0';

function drawRoundLimb(ctx, x0, y0, cx, cy, x1, y1, w = 22) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = INK;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(cx, cy, x1, y1);
  ctx.stroke();
}

function drawShoe(ctx, x, y, dir = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.ellipse(dir * 16, 0, 30, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHandFingers(ctx, x, y, angle = 0, splay = 1, flip = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip, 1);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  // Palm
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
  // 3 snappy comic fingers
  for (const [a, len] of [[-0.65 * splay, 26], [0.0, 31], [0.62 * splay, 24]]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len);
    ctx.stroke();
  }
  ctx.restore();
}

/** Deadpan Barista stickman holding a thick-outlined steaming coffee mug! */
export function drawBaristaCanvas() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 1480;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);

  // Subtle scale up into clean canvas framing (feet right at y=1410!)
  const ox = 512;

  // --- LEGS (planted solidly on boardwalk) ---
  drawRoundLimb(ctx, ox - 56, 1110, ox - 60, 1265, ox - 58, 1396, 28);
  drawRoundLimb(ctx, ox + 58, 1110, ox + 64, 1265, ox + 68, 1396, 28);
  drawShoe(ctx, ox - 60, 1404, -1, 0.04);
  drawShoe(ctx, ox + 68, 1406, 1, 0.02);

  // --- BACK ARM (left side tucked relaxed beside apron) ---
  drawRoundLimb(ctx, ox - 92, 835, ox - 148, 965, ox - 122, 1085, 24);
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.arc(ox - 122, 1088, 16, 0, Math.PI * 2); ctx.fill();

  // --- WHITE BEAN TORSO ---
  ctx.fillStyle = WHITE;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(ox - 78, 725);
  ctx.bezierCurveTo(ox - 115, 860, ox - 120, 1010, ox - 86, 1125);
  ctx.quadraticCurveTo(ox, 1152, ox + 88, 1125);
  ctx.bezierCurveTo(ox + 122, 1010, ox + 114, 860, ox + 78, 725);
  ctx.closePath();
  ctx.fill();
  // Subtle right-side flat cel shadow crescent
  ctx.save();
  ctx.clip();
  ctx.fillStyle = SHADE;
  ctx.fillRect(ox + 42, 700, 120, 480);
  ctx.restore();
  ctx.stroke();

  // --- GOLDEN-OCHRE BARISTA APRON (thick ink + 2-tone cel shadow!) ---
  const apLeft = ox - 82, apRight = ox + 74;
  // Neck straps
  ctx.fillStyle = '#d9a84e';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 13;
  ctx.fillRect(ox - 70, 702, 26, 110); ctx.strokeRect(ox - 70, 702, 26, 110);
  ctx.fillRect(ox + 34, 702, 26, 110); ctx.strokeRect(ox + 34, 702, 26, 110);
  // Main apron cloth
  ctx.beginPath();
  ctx.moveTo(ox - 76, 790);
  ctx.lineTo(ox + 68, 790);
  ctx.lineTo(ox + 86, 955);
  ctx.quadraticCurveTo(ox + 104, 1085, ox + 96, 1150);
  ctx.quadraticCurveTo(ox - 6, 1172, ox - 108, 1150);
  ctx.quadraticCurveTo(ox - 106, 1080, ox - 92, 955);
  ctx.closePath();
  ctx.fill();
  // Soft warm cel shadow along right edge
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#be8c34';
  ctx.fillRect(ox + 32, 780, 120, 410);
  // Slight highlight rim along left sunlit edge!
  ctx.fillStyle = 'rgba(255, 244, 210, 0.45)';
  ctx.fillRect(ox - 115, 780, 22, 410);
  ctx.restore();
  ctx.lineWidth = 16;
  ctx.stroke();

  // Waist tie back strap
  ctx.strokeStyle = INK;
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(ox + 78, 932); ctx.lineTo(ox + 112, 916); ctx.stroke();

  // --- FRONT ARM holding steaming coffee mug ---
  drawRoundLimb(ctx, ox + 92, 835, ox + 178, 985, ox + 52, 998, 25);

  // --- CHUNKY 2D COFFEE MUG + STEAM ---
  const mx = ox - 74, my = 965;
  // Soft wavy steam wisps rising above coffee
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 250, 238, 0.72)';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  for (const [sx, h, sway] of [[-28, 110, 22], [12, 132, -18]]) {
    ctx.beginPath();
    ctx.moveTo(mx + sx, my - 98);
    ctx.bezierCurveTo(mx + sx - sway, my - 98 - h * 0.4, mx + sx + sway, my - 98 - h * 0.75, mx + sx - 4, my - 98 - h);
    ctx.stroke();
  }
  ctx.restore();

  // Handle
  ctx.strokeStyle = INK;
  ctx.lineWidth = 34;
  ctx.beginPath(); ctx.arc(mx + 78, my - 10, 42, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
  ctx.strokeStyle = '#efe6d5';
  ctx.lineWidth = 14;
  ctx.beginPath(); ctx.arc(mx + 78, my - 10, 42, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();

  // Mug body
  ctx.fillStyle = '#f2e8d6';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(mx - 88, my - 88);
  ctx.lineTo(mx + 88, my - 88);
  ctx.lineTo(mx + 80, my + 58);
  ctx.quadraticCurveTo(mx, my + 98, mx - 80, my + 58);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#d8cbb4';
  ctx.fillRect(mx + 22, my - 95, 90, 210);
  ctx.restore();
  ctx.stroke();

  // Coffee rim oval
  ctx.fillStyle = '#472a18';
  ctx.beginPath(); ctx.ellipse(mx, my - 88, 86, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f2e8d6'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(mx, my - 88, 86, 24, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.ellipse(mx, my - 88, 90, 27, 0, 0, Math.PI * 2); ctx.stroke();
  // Little specular glint on coffee
  ctx.strokeStyle = 'rgba(255,232,190,0.48)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(mx - 12, my - 88, 44, Math.PI * 0.15, Math.PI * 0.45); ctx.stroke();

  // Fist gripping handle
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.ellipse(mx + 114, my - 10, 34, 29, -0.15, 0, Math.PI * 2); ctx.fill();

  // --- OVERSIZED PURE-WHITE COMIC HEAD ---
  const hx = ox, hy = 450, hr = 290;
  ctx.fillStyle = WHITE;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 20;
  ctx.beginPath();
  ctx.ellipse(hx, hy, hr * 1.03, hr * 0.96, 0, 0, Math.PI * 2);
  ctx.fill();
  // Crisp flat crescent cel shadow along bottom-right edge (matching golden-hour sun left-back!)
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#e5ded2';
  ctx.beginPath();
  ctx.ellipse(hx + 72, hy + 56, hr * 1.04, hr * 0.98, 0, 0, Math.PI * 2);
  ctx.fill();
  // Restore sunlit bright cream-white interior
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.ellipse(hx - 14, hy - 14, hr * 0.98, hr * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.stroke();

  // --- ICONIC ULTRA-DEADPAN FACE ---
  // Chunky rectangular eyebrows slightly furrowed down
  ctx.fillStyle = INK;
  const drawBrow = (bx, by, w, h, ang) => {
    ctx.save(); ctx.translate(bx, by); ctx.rotate(ang);
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 8); ctx.fill();
    ctx.restore();
  };
  drawBrow(hx - 118, hy - 22, 118, 36, -0.06);
  drawBrow(hx + 106, hy - 26, 118, 36, 0.08);
  // Subtle angry/exasperated furrow crease between brows
  ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx - 20, hy - 44); ctx.quadraticCurveTo(hx - 12, hy - 16, hx - 22, hy + 2); ctx.stroke();

  // Deadpan dark dot eyes (slightly shifted toward running guy!)
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.ellipse(hx - 112, hy + 48, 22, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx + 94, hy + 44, 22, 24, 0, 0, Math.PI * 2); ctx.fill();

  // Flat unimpressed mouth
  ctx.strokeStyle = INK; ctx.lineWidth = 16; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx - 68, hy + 162);
  ctx.quadraticCurveTo(hx - 6, hy + 150, hx + 48, hy + 158);
  ctx.stroke();

  return c;
}

/** Panicking Customer stickman in Cobalt Blue Baseball Cap sprinting mid-air! */
export function drawRunnerCanvas() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 1120;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, c.width, c.height);

  const ox = 520, oy = 120;

  // --- SPRINTING BENT LEGS (mid-air leaping cartoon pose!) ---
  drawRoundLimb(ctx, ox - 32, oy + 675, ox - 135, oy + 765, ox - 245, oy + 900, 23);
  drawShoe(ctx, ox - 252, oy + 912, -1, -0.58);
  drawRoundLimb(ctx, ox + 36, oy + 668, ox + 215, oy + 648, ox + 345, oy + 785, 23);
  drawShoe(ctx, ox + 356, oy + 792, 1, -0.45);

  // --- FLAILING PANIC ARMS + 3-FINGER COMIC HANDS ---
  drawRoundLimb(ctx, ox - 68, oy + 465, ox - 215, oy + 475, ox - 310, oy + 625, 21);
  drawHandFingers(ctx, ox - 315, oy + 632, 2.2, 1.05, 1);

  drawRoundLimb(ctx, ox + 66, oy + 460, ox + 210, oy + 455, ox + 335, oy + 408, 21);
  drawHandFingers(ctx, ox + 344, oy + 404, -0.25, 1.08, 1);

  // --- WHITE TILTED BEAN TORSO ---
  ctx.save();
  ctx.translate(ox - 12, oy + 565);
  ctx.rotate(-0.14);
  ctx.fillStyle = WHITE;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(-58, -125);
  ctx.bezierCurveTo(-86, -20, -90, 92, -60, 145);
  ctx.quadraticCurveTo(0, 168, 66, 138);
  ctx.bezierCurveTo(88, 70, 82, -35, 58, -125);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = SHADE;
  ctx.fillRect(24, -140, 100, 320);
  ctx.restore();
  ctx.stroke();
  ctx.restore();

  // --- OVERSIZED HEAD ---
  const hx = ox - 40, hy = oy + 300, hr = 205;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-0.10);
  ctx.fillStyle = WHITE;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 17;
  ctx.beginPath(); ctx.ellipse(0, 0, hr * 1.03, hr * 0.96, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = SHADE;
  ctx.beginPath(); ctx.ellipse(48, 36, hr * 1.04, hr * 0.98, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = WHITE;
  ctx.beginPath(); ctx.ellipse(-10, -10, hr * 0.98, hr * 0.92, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.stroke();

  // --- SCREAMING PANIC FACE ---
  // Giant wide-open cartoon eyes with tiny trembling pupils!
  for (const [ex, ey, er] of [[-78, -6, 62], [68, -10, 56]]) {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(ex + 6, ey + 6, 13, 0, Math.PI * 2); ctx.fill();
    // Under-eye stress wobble lines
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(ex - 28, ey + er + 14); ctx.quadraticCurveTo(ex, ey + er + 22, ex + 26, ey + er + 12); ctx.stroke();
  }
  // Steep panicked eyebrows
  ctx.fillStyle = INK;
  ctx.save(); ctx.translate(-92, -88); ctx.rotate(-0.48); ctx.beginPath(); ctx.roundRect(-52, -16, 104, 30, 8); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(68, -94); ctx.rotate(0.45); ctx.beginPath(); ctx.roundRect(-48, -16, 96, 30, 8); ctx.fill(); ctx.restore();

  // Screaming wide mouth with teeth bar & red tongue!
  ctx.fillStyle = '#3a1a1a';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(-76, 86);
  ctx.quadraticCurveTo(-4, 62, 82, 74);
  ctx.quadraticCurveTo(106, 128, 34, 152);
  ctx.quadraticCurveTo(-62, 166, -76, 86);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Upper teeth strip
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-90, 58, 200, 38);
  // Pink tongue
  ctx.fillStyle = '#d96462';
  ctx.beginPath(); ctx.ellipse(22, 148, 62, 34, -0.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  ctx.stroke();

  // Flying comic sweat drops around cheeks
  ctx.fillStyle = '#f2fbff'; ctx.strokeStyle = INK; ctx.lineWidth = 8;
  for (const [dx, dy, sc, ang] of [[-142, 42, 0.9, -0.35], [-162, 102, 0.65, -0.45], [164, -76, 1.0, 0.4], [198, -16, 0.85, 0.55]]) {
    ctx.save(); ctx.translate(dx, dy); ctx.rotate(ang); ctx.scale(sc, sc);
    ctx.beginPath(); ctx.moveTo(0, -28); ctx.quadraticCurveTo(22, 8, 0, 24); ctx.quadraticCurveTo(-22, 8, 0, -28); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // --- COBALT BLUE BASEBALL CAP (thick ink + 2-tone cel highlight!) ---
  ctx.save();
  ctx.translate(-8, -122);
  ctx.rotate(-0.18);
  // Dome
  ctx.fillStyle = '#2d7ad1';
  ctx.strokeStyle = INK;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.ellipse(0, 14, 188, 128, 0, Math.PI, 0, false);
  ctx.closePath();
  ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = '#53a0ed';
  ctx.beginPath(); ctx.ellipse(-52, -48, 118, 86, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1e589e';
  ctx.fillRect(68, -120, 140, 160);
  ctx.restore();
  ctx.stroke();
  // Cap seams
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-40, -110); ctx.quadraticCurveTo(-86, -32, -88, 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(42, -110); ctx.quadraticCurveTo(88, -32, 92, 14); ctx.stroke();
  // Curved visor brim pointing right toward the barista!
  ctx.fillStyle = '#2669b8';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(32, -6);
  ctx.quadraticCurveTo(188, -42, 268, 2);
  ctx.quadraticCurveTo(192, 34, 48, 26);
  ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();

  // --- ANIME PANIC STEAM PUFF beside hat! ---
  ctx.save();
  ctx.translate(-235, -182);
  ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.arc(0, 0, 32, 0, Math.PI * 2);
  ctx.arc(36, -12, 28, 0, Math.PI * 2);
  ctx.arc(28, 20, 24, 0, Math.PI * 2);
  ctx.arc(-26, 22, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, 32, Math.PI * 0.72, Math.PI * 1.72);
  ctx.arc(36, -12, 28, Math.PI * 1.25, Math.PI * 0.25);
  ctx.arc(28, 20, 24, Math.PI * 1.7, Math.PI * 0.75);
  ctx.arc(-26, 22, 20, Math.PI * 0.1, Math.PI * 1.15);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
  return c;
}
