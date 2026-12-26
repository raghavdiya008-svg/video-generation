/**
 * Upgraded V2 Live 2D-Ink Stickman renderer:
 * - Warm sunlit golden rim highlight matching golden-hour backlight!
 * - Warm boardwalk/peach cel shadows (NEVER cold dead grey!)
 * - Crisp thick-ink seamless curves & hands
 * - Separate soft transparent steam canvas so coffee wisps stay silky while character casts crisp alphaTest shadow!
 */
const INK = '#231812';
const WHITE = '#fffcf5';
const WARM_SHADE = '#e6d8c3';
const GOLDEN_RIM = 'rgba(255, 224, 152, 0.85)';

function drawRoundLimb(ctx, x0, y0, cx, cy, x1, y1, w = 24) {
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
  ctx.ellipse(dir * 18, 0, 32, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHandFingers(ctx, x, y, angle = 0, splay = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = INK;
  ctx.fillStyle = INK;
  ctx.lineWidth = 11;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
  for (const [a, len] of [[-0.68 * splay, 27], [0.0, 32], [0.64 * splay, 25]]) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len); ctx.stroke();
  }
  ctx.restore();
}

export function drawBaristaV2() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 1480;
  const ctx = c.getContext('2d');
  const ox = 512;

  // Soft translucent coffee steam canvas (rendered separately WITHOUT alphaTest clipping!)
  const sc = document.createElement('canvas');
  sc.width = 512; sc.height = 512;
  const sctx = sc.getContext('2d');
  const g1 = sctx.createLinearGradient(0, 420, 0, 60);
  g1.addColorStop(0, 'rgba(255,248,232,0.58)');
  g1.addColorStop(0.55, 'rgba(255,248,232,0.32)');
  g1.addColorStop(1, 'rgba(255,248,232,0.0)');
  sctx.strokeStyle = g1; sctx.lineWidth = 24; sctx.lineCap = 'round';
  sctx.beginPath(); sctx.moveTo(215, 420); sctx.bezierCurveTo(165, 310, 265, 220, 210, 95); sctx.stroke();
  sctx.lineWidth = 18;
  sctx.beginPath(); sctx.moveTo(295, 415); sctx.bezierCurveTo(335, 315, 250, 215, 300, 125); sctx.stroke();

  // Legs
  drawRoundLimb(ctx, ox - 56, 1110, ox - 60, 1265, ox - 58, 1396, 28);
  drawRoundLimb(ctx, ox + 58, 1110, ox + 64, 1265, ox + 68, 1396, 28);
  drawShoe(ctx, ox - 60, 1406, -1, 0.04);
  drawShoe(ctx, ox + 68, 1408, 1, 0.02);

  // Relaxed left arm
  drawRoundLimb(ctx, ox - 92, 835, ox - 152, 965, ox - 122, 1085, 24);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ox - 122, 1088, 16, 0, Math.PI * 2); ctx.fill();

  // White bean torso with warm sunlit right rim + bottom-left warm shadow!
  ctx.fillStyle = WHITE; ctx.strokeStyle = INK; ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(ox - 78, 725);
  ctx.bezierCurveTo(ox - 115, 860, ox - 120, 1010, ox - 86, 1125);
  ctx.quadraticCurveTo(ox, 1152, ox + 88, 1125);
  ctx.bezierCurveTo(ox + 122, 1010, ox + 114, 860, ox + 78, 725);
  ctx.closePath();
  ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = WARM_SHADE; ctx.fillRect(ox - 130, 700, 88, 480);
  ctx.fillStyle = GOLDEN_RIM; ctx.fillRect(ox + 82, 700, 44, 480);
  ctx.restore();
  ctx.stroke();

  // Barista Golden-Ochre Apron
  ctx.fillStyle = '#d9a446'; ctx.strokeStyle = INK; ctx.lineWidth = 13;
  ctx.fillRect(ox - 70, 702, 26, 110); ctx.strokeRect(ox - 70, 702, 26, 110);
  ctx.fillRect(ox + 34, 702, 26, 110); ctx.strokeRect(ox + 34, 702, 26, 110);
  ctx.beginPath();
  ctx.moveTo(ox - 76, 790); ctx.lineTo(ox + 68, 790);
  ctx.lineTo(ox + 86, 955); ctx.quadraticCurveTo(ox + 104, 1085, ox + 96, 1150);
  ctx.quadraticCurveTo(ox - 6, 1172, ox - 108, 1150);
  ctx.quadraticCurveTo(ox - 106, 1080, ox - 92, 955);
  ctx.closePath();
  ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = '#bd872e'; ctx.fillRect(ox - 125, 780, 96, 410);
  ctx.fillStyle = 'rgba(255, 232, 165, 0.58)'; ctx.fillRect(ox + 72, 780, 40, 410);
  ctx.restore();
  ctx.lineWidth = 16; ctx.stroke();

  // Back apron tie
  ctx.strokeStyle = INK; ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(ox + 78, 932); ctx.lineTo(ox + 112, 916); ctx.stroke();

  // Front arm holding mug
  drawRoundLimb(ctx, ox + 92, 835, ox + 178, 985, ox + 52, 998, 25);

  // Chunky coffee mug
  const mx = ox - 74, my = 965;
  ctx.strokeStyle = INK; ctx.lineWidth = 34;
  ctx.beginPath(); ctx.arc(mx + 78, my - 10, 42, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
  ctx.strokeStyle = '#f2e8d6'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.arc(mx + 78, my - 10, 42, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();

  ctx.fillStyle = '#f6ecd9'; ctx.strokeStyle = INK; ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(mx - 88, my - 88); ctx.lineTo(mx + 88, my - 88);
  ctx.lineTo(mx + 80, my + 58); ctx.quadraticCurveTo(mx, my + 98, mx - 80, my + 58);
  ctx.closePath();
  ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = '#d6c6ad'; ctx.fillRect(mx - 100, my - 95, 76, 210);
  ctx.fillStyle = 'rgba(255,244,210,0.55)'; ctx.fillRect(mx + 58, my - 95, 36, 210);
  ctx.restore();
  ctx.stroke();

  // Coffee rim
  ctx.fillStyle = '#472a18';
  ctx.beginPath(); ctx.ellipse(mx, my - 88, 86, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f6ecd9'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(mx, my - 88, 86, 24, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.ellipse(mx, my - 88, 90, 27, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,232,190,0.52)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(mx - 12, my - 88, 44, Math.PI * 0.15, Math.PI * 0.45); ctx.stroke();

  // Fist gripping handle
  ctx.fillStyle = INK;
  ctx.beginPath(); ctx.ellipse(mx + 114, my - 10, 34, 29, -0.15, 0, Math.PI * 2); ctx.fill();

  // Oversized head with warm sunlit rim on top-right + warm cel crescent bottom-left!
  const hx = ox, hy = 450, hr = 290;
  ctx.fillStyle = WHITE; ctx.strokeStyle = INK; ctx.lineWidth = 20;
  ctx.beginPath(); ctx.ellipse(hx, hy, hr * 1.03, hr * 0.96, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = WARM_SHADE;
  ctx.beginPath(); ctx.ellipse(hx - 48, hy + 52, hr * 1.02, hr * 0.96, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = WHITE;
  ctx.beginPath(); ctx.ellipse(hx + 22, hy - 18, hr * 0.96, hr * 0.92, 0, 0, Math.PI * 2); ctx.fill();
  // Crisp warm golden rim edge along backlit right side!
  ctx.strokeStyle = GOLDEN_RIM; ctx.lineWidth = 22;
  ctx.beginPath(); ctx.ellipse(hx - 2, hy, hr * 1.00, hr * 0.93, 0, -Math.PI * 0.45, Math.PI * 0.25); ctx.stroke();
  ctx.restore();
  // Re-declare full head ellipse path because save/restore doesn't save current path!
  ctx.strokeStyle = INK; ctx.lineWidth = 20;
  ctx.beginPath(); ctx.ellipse(hx, hy, hr * 1.03, hr * 0.96, 0, 0, Math.PI * 2); ctx.stroke();

  // Deadpan face
  ctx.fillStyle = INK;
  const brow = (bx, by, w, h, ang) => {
    ctx.save(); ctx.translate(bx, by); ctx.rotate(ang);
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 8); ctx.fill();
    ctx.restore();
  };
  brow(hx - 118, hy - 22, 118, 36, -0.06);
  brow(hx + 106, hy - 26, 118, 36, 0.08);
  ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(hx - 20, hy - 44); ctx.quadraticCurveTo(hx - 12, hy - 16, hx - 22, hy + 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(hx - 112, hy + 48, 22, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx + 94, hy + 44, 22, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(hx - 68, hy + 162); ctx.quadraticCurveTo(hx - 6, hy + 150, hx + 48, hy + 158); ctx.stroke();

  return { body: c, steam: sc };
}

export function drawRunnerV2() {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 1120;
  const ctx = c.getContext('2d');
  const ox = 520, oy = 120;

  drawRoundLimb(ctx, ox - 32, oy + 675, ox - 135, oy + 765, ox - 245, oy + 900, 23);
  drawShoe(ctx, ox - 252, oy + 912, -1, -0.58);
  drawRoundLimb(ctx, ox + 36, oy + 668, ox + 215, oy + 648, ox + 345, oy + 785, 23);
  drawShoe(ctx, ox + 356, oy + 792, 1, -0.45);
  drawRoundLimb(ctx, ox - 68, oy + 465, ox - 215, oy + 475, ox - 310, oy + 625, 21);
  drawHandFingers(ctx, ox - 315, oy + 632, 2.2, 1.05);
  drawRoundLimb(ctx, ox + 66, oy + 460, ox + 210, oy + 455, ox + 335, oy + 408, 21);
  drawHandFingers(ctx, ox + 344, oy + 404, -0.25, 1.08);

  // Tilted torso
  ctx.save(); ctx.translate(ox - 12, oy + 565); ctx.rotate(-0.14);
  ctx.fillStyle = WHITE; ctx.strokeStyle = INK; ctx.lineWidth = 17;
  ctx.beginPath();
  ctx.moveTo(-58, -125); ctx.bezierCurveTo(-86, -20, -90, 92, -60, 145);
  ctx.quadraticCurveTo(0, 168, 66, 138); ctx.bezierCurveTo(88, 70, 82, -35, 58, -125);
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = WARM_SHADE; ctx.fillRect(-100, -140, 74, 320); ctx.restore();
  ctx.stroke(); ctx.restore();

  // Head
  const hx = ox - 40, hy = oy + 300, hr = 205;
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(-0.10);
  ctx.fillStyle = WHITE; ctx.strokeStyle = INK; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.ellipse(0, 0, hr * 1.03, hr * 0.96, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = WARM_SHADE; ctx.beginPath(); ctx.ellipse(-34, 34, hr * 1.02, hr * 0.96, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = WHITE; ctx.beginPath(); ctx.ellipse(16, -12, hr * 0.96, hr * 0.92, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = GOLDEN_RIM; ctx.lineWidth = 18;
  ctx.beginPath(); ctx.ellipse(0, 0, hr * 1.0, hr * 0.93, 0, -Math.PI * 0.45, Math.PI * 0.25); ctx.stroke();
  ctx.restore();
  // Re-declare full runner head ellipse path!
  ctx.strokeStyle = INK; ctx.lineWidth = 17;
  ctx.beginPath(); ctx.ellipse(0, 0, hr * 1.03, hr * 0.96, 0, 0, Math.PI * 2); ctx.stroke();

  // Wide panic eyes
  for (const [ex, ey, er] of [[-78, -6, 62], [68, -10, 56]]) {
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(ex + 6, ey + 6, 13, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(ex - 28, ey + er + 14); ctx.quadraticCurveTo(ex, ey + er + 22, ex + 26, ey + er + 12); ctx.stroke();
  }
  ctx.fillStyle = INK;
  ctx.save(); ctx.translate(-92, -88); ctx.rotate(-0.48); ctx.beginPath(); ctx.roundRect(-52, -16, 104, 30, 8); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(68, -94); ctx.rotate(0.45); ctx.beginPath(); ctx.roundRect(-48, -16, 96, 30, 8); ctx.fill(); ctx.restore();

  // Screaming mouth
  ctx.fillStyle = '#3a1a1a'; ctx.strokeStyle = INK; ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(-76, 86); ctx.quadraticCurveTo(-4, 62, 82, 74);
  ctx.quadraticCurveTo(106, 128, 34, 152); ctx.quadraticCurveTo(-62, 166, -76, 86);
  ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(-90, 58, 200, 38);
  ctx.fillStyle = '#df6864'; ctx.beginPath(); ctx.ellipse(22, 148, 62, 34, -0.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore(); ctx.stroke();

  // Sweat drops
  ctx.fillStyle = '#effaff'; ctx.strokeStyle = INK; ctx.lineWidth = 8;
  for (const [dx, dy, sc, ang] of [[-142, 42, 0.9, -0.35], [-162, 102, 0.65, -0.45], [164, -76, 1.0, 0.4], [198, -16, 0.85, 0.55]]) {
    ctx.save(); ctx.translate(dx, dy); ctx.rotate(ang); ctx.scale(sc, sc);
    ctx.beginPath(); ctx.moveTo(0, -28); ctx.quadraticCurveTo(22, 8, 0, 24); ctx.quadraticCurveTo(-22, 8, 0, -28); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  // Cobalt Baseball Cap
  ctx.save(); ctx.translate(-8, -122); ctx.rotate(-0.18);
  ctx.fillStyle = '#2d7ad1'; ctx.strokeStyle = INK; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.ellipse(0, 14, 188, 128, 0, Math.PI, 0, false); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = '#5ca7f0'; ctx.beginPath(); ctx.ellipse(54, -46, 118, 86, 0.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#1e589e'; ctx.fillRect(-190, -120, 130, 160);
  ctx.restore(); ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-40, -110); ctx.quadraticCurveTo(-86, -32, -88, 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(42, -110); ctx.quadraticCurveTo(88, -32, 92, 14); ctx.stroke();
  ctx.fillStyle = '#2669b8'; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.moveTo(32, -6); ctx.quadraticCurveTo(188, -42, 268, 2); ctx.quadraticCurveTo(192, 34, 48, 26); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();

  // Seamless anime steam puff (outline pass THEN white fill pass so zero ugly inner rings!)
  ctx.save(); ctx.translate(-235, -182);
  const puffs = [[0, 0, 32], [36, -12, 28], [28, 20, 24], [-26, 22, 20]];
  ctx.fillStyle = INK;
  for (const [px, py, pr] of puffs) { ctx.beginPath(); ctx.arc(px, py, pr + 10, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#ffffff';
  for (const [px, py, pr] of puffs) { ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();

  ctx.restore();
  return c;
}
