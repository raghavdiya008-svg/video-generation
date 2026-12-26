/**
 * True Per-Frame Rigged 2D Flat Ink-Outlined Character & Insert Renderers
 * - Warm dark espresso ink #2B1F1A (zero #000000!)
 * - Flat matte white bodies + subtle golden sunlit right rim
 * - Full procedural limb cycles, squash/stretch, lip-sync, blinks, cap physics, sweat arcs
 * - Dedicated comic flashback cards (piano, bus, goose), Polaroid insert & Macro Mug-Turn insert!
 */
export const ESPRESSO = '#2B1F1A';
const WHITE = '#FDFBF7';
const SOFT_SHADE = '#E8DFD2';
const WARM_RIM = 'rgba(255, 228, 162, 0.85)';

function limb(ctx, x0, y0, x1, y1, bendX, bendY, w = 22) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ESPRESSO;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo((x0 + x1) * 0.5 + bendX, (y0 + y1) * 0.5 + bendY, x1, y1);
  ctx.stroke();
}

function shoe(ctx, x, y, dir = 1, rot = 0, rx = 44, ry = 15) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = ESPRESSO;
  ctx.beginPath();
  ctx.ellipse(dir * rx * 0.42, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function openHand(ctx, x, y, angle = 0, scale = 1, spread = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  ctx.fillStyle = ESPRESSO;
  ctx.strokeStyle = ESPRESSO;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 10;
  for (const [a, len] of [[-0.95 * spread, 27], [-0.34 * spread, 34], [0.24 * spread, 32], [0.86 * spread, 25]]) {
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * len, Math.sin(a) * len); ctx.stroke();
  }
  ctx.restore();
}

/**
 * MOE — Deadpan Barista Rig (1280x1780)
 * p: { mouthOpen, blink, eyeX, eyeY, browTilt, mugLift, breathe, armPose, squash, sigh }
 */
export function drawMoe(ctx, p = {}) {
  const {
    mouthOpen = 0,
    blink = 0,
    eyeX = 0,
    eyeY = 0,
    browTilt = 0,
    mugLift = 0,
    breathe = 0,
    armPose = 'hold', // 'hold' | 'photo'
    sigh = 0,
  } = p;

  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const ox = 640;
  const bodyY = Math.sin(breathe) * 8 + sigh * 10;

  // 1. Staggered 3/4 legs planted firmly (shoes always locked on boardwalk floor!)
  limb(ctx, ox - 50, 1295 + bodyY, ox - 102, 1686, -14, 10, 22);
  limb(ctx, ox + 50, 1295 + bodyY, ox + 92, 1668, 12, 8, 22);
  shoe(ctx, ox - 100, 1696, -1, 0.08, 60, 20);
  shoe(ctx, ox + 94, 1678, 1, -0.07, 56, 19);

  // 2. Left arm (tucked relax OR raising Polaroid photo!)
  if (armPose === 'photo') {
    limb(ctx, ox - 98, 956 + bodyY, ox - 285, 868 + bodyY, -35, 85, 22);
    // Mini Polaroid photo in hand
    ctx.save();
    ctx.translate(ox - 318, 822 + bodyY);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#FAF3E3';
    ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.roundRect(-58, -74, 116, 148, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#538EAB'; ctx.fillRect(-46, -62, 92, 88);
    // Tiny cute silhouettes inside Polaroid
    ctx.fillStyle = '#FDFBF7'; ctx.beginPath(); ctx.arc(-16, -24, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#2B7AD4'; ctx.beginPath(); ctx.arc(-16, -33, 14, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#FDFBF7'; ctx.beginPath(); ctx.arc(16, -14, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#E4728A'; ctx.beginPath(); ctx.arc(24, -24, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.fillStyle = ESPRESSO;
    ctx.beginPath(); ctx.ellipse(ox - 285, 868 + bodyY, 22, 18, -0.3, 0, Math.PI * 2); ctx.fill();
  } else {
    limb(ctx, ox - 102, 956 + bodyY, ox - 134, 1280 + bodyY, -44, 10, 21);
    ctx.fillStyle = ESPRESSO;
    ctx.beginPath(); ctx.ellipse(ox - 132, 1294 + bodyY, 19, 23, 0.14, 0, Math.PI * 2); ctx.fill();
  }

  // 3. Compact rounded pill white torso
  const torsoPath = () => {
    ctx.beginPath();
    ctx.moveTo(ox - 86, 822 + bodyY);
    ctx.bezierCurveTo(ox - 142, 945 + bodyY, ox - 146, 1195 + bodyY, ox - 102, 1326 + bodyY);
    ctx.quadraticCurveTo(ox + 2, 1368 + bodyY, ox + 108, 1324 + bodyY);
    ctx.bezierCurveTo(ox + 148, 1190 + bodyY, ox + 144, 945 + bodyY, ox + 86, 822 + bodyY);
    ctx.closePath();
  };
  torsoPath();
  ctx.fillStyle = WHITE; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = SOFT_SHADE; ctx.fillRect(ox - 160, 800 + bodyY, 48, 580); ctx.restore();
  torsoPath();
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 17; ctx.stroke();

  // 4. Rich mustard-ochre apron (#D99C3B) with smooth U-collar
  const apronPath = () => {
    ctx.beginPath();
    ctx.moveTo(ox - 74, 838 + bodyY);
    ctx.bezierCurveTo(ox - 84, 886 + bodyY, ox - 92, 928 + bodyY, ox - 102, 1020 + bodyY);
    ctx.quadraticCurveTo(ox - 122, 1185 + bodyY, ox - 134, 1342 + bodyY);
    ctx.quadraticCurveTo(ox - 2, 1384 + bodyY, ox + 128, 1342 + bodyY);
    ctx.quadraticCurveTo(ox + 120, 1185 + bodyY, ox + 100, 1020 + bodyY);
    ctx.bezierCurveTo(ox + 90, 928 + bodyY, ox + 82, 886 + bodyY, ox + 72, 838 + bodyY);
    ctx.bezierCurveTo(ox + 60, 832 + bodyY, ox + 48, 834 + bodyY, ox + 46, 848 + bodyY);
    ctx.bezierCurveTo(ox + 42, 912 + bodyY, ox + 22, 946 + bodyY, ox - 1, 946 + bodyY);
    ctx.bezierCurveTo(ox - 24, 946 + bodyY, ox - 44, 912 + bodyY, ox - 48, 848 + bodyY);
    ctx.bezierCurveTo(ox - 50, 834 + bodyY, ox - 62, 832 + bodyY, ox - 74, 838 + bodyY);
    ctx.closePath();
  };
  apronPath();
  ctx.fillStyle = '#D99C3B'; ctx.fill();
  ctx.save(); ctx.clip();
  const apG = ctx.createLinearGradient(ox - 140, 860, ox + 130, 1360);
  apG.addColorStop(0.0, 'rgba(110,62,12,0.28)');
  apG.addColorStop(0.45, 'rgba(255,224,150,0.02)');
  apG.addColorStop(1.0, 'rgba(255,238,180,0.34)');
  ctx.fillStyle = apG; ctx.fillRect(ox - 150, 820, 300, 580);
  ctx.restore();
  apronPath();
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 16; ctx.stroke();

  ctx.strokeStyle = 'rgba(43,31,26,0.25)'; ctx.lineWidth = 6.5;
  ctx.beginPath(); ctx.roundRect(ox - 54, 1152 + bodyY, 102, 86, 14); ctx.stroke();
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(ox + 108, 1102 + bodyY); ctx.quadraticCurveTo(ox + 148, 1094 + bodyY, ox + 162, 1082 + bodyY); ctx.stroke();

  // 5. Right arm + animated ceramic mug (lifts smoothly from chest to lips!)
  const mx = ox - 108 + mugLift * 68;
  const my = 1134 + bodyY - mugLift * 316;
  const mRot = mugLift * 0.28;
  const gripX = mx + 122 * Math.cos(mRot);
  const gripY = my - 2 + 122 * Math.sin(mRot) * 0.25;
  limb(ctx, ox + 108, 954 + bodyY, gripX, gripY, 96, 86 - mugLift * 55, 22);

  // 6. Head (large smooth matte white + warm backlit right rim!)
  const hx = ox, hy = 516 + bodyY * 1.15, hr = 348;
  ctx.fillStyle = WHITE;
  ctx.beginPath(); ctx.ellipse(hx, hy, hr * 1.03, hr * 0.97, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.clip();
  const hShade = ctx.createRadialGradient(hx + 70, hy - 70, hr * 0.56, hx - 20, hy + 20, hr * 1.15);
  hShade.addColorStop(0.0, 'rgba(253,251,247,0)');
  hShade.addColorStop(0.80, 'rgba(235,225,212,0)');
  hShade.addColorStop(1.0, 'rgba(220,208,194,0.34)');
  ctx.fillStyle = hShade; ctx.fillRect(hx - hr * 1.1, hy - hr * 1.1, hr * 2.2, hr * 2.2);
  ctx.strokeStyle = 'rgba(255,228,158,0.88)'; ctx.lineWidth = 28;
  ctx.beginPath(); ctx.ellipse(hx - 2, hy, hr * 1.005, hr * 0.945, 0, -Math.PI * 0.48, Math.PI * 0.22); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 21;
  ctx.beginPath(); ctx.ellipse(hx, hy, hr * 1.03, hr * 0.97, 0, 0, Math.PI * 2); ctx.stroke();

  // Deadpan face + animated brows, glance, blink & lip-sync!
  ctx.fillStyle = ESPRESSO;
  const drawBrow = (bx, by, w, h, ang) => {
    ctx.save(); ctx.translate(bx, by); ctx.rotate(ang);
    ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 10); ctx.fill();
    ctx.restore();
  };
  drawBrow(hx - 122 + eyeX * 0.3, hy - 32 + sigh * 8, 124, 36, -0.045 - browTilt);
  drawBrow(hx + 114 + eyeX * 0.3, hy - 32 + sigh * 8, 124, 36, 0.045 + browTilt);

  if (blink > 0.5) {
    ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 16;
    ctx.beginPath(); ctx.moveTo(hx - 148 + eyeX, hy + 56 + eyeY); ctx.lineTo(hx - 94 + eyeX, hy + 56 + eyeY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + 86 + eyeX, hy + 56 + eyeY); ctx.lineTo(hx + 140 + eyeX, hy + 56 + eyeY); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.ellipse(hx - 118 + eyeX, hy + 56 + eyeY, 23, 25, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(hx + 112 + eyeX, hy + 56 + eyeY, 23, 25, 0, 0, Math.PI * 2); ctx.fill();
  }

  // Subtle deadpan lip-sync mouth
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 17;
  if (mouthOpen > 0.14) {
    const mh = 10 + mouthOpen * 32;
    const mw = 54 + mouthOpen * 16;
    ctx.fillStyle = '#3B1817';
    ctx.beginPath(); ctx.roundRect(hx - mw / 2, hy + 180 - mh / 2, mw, mh, 12); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(hx - 70, hy + 186);
    ctx.quadraticCurveTo(hx - 4, hy + 178 + sigh * 8, hx + 58, hy + 185);
    ctx.stroke();
  }

  // 7. Tapered ceramic mug drawn OVER face when raised to lips!
  ctx.save();
  ctx.translate(mx, my);
  ctx.rotate(mRot);
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 36;
  ctx.beginPath(); ctx.arc(82, -2, 46, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();
  ctx.strokeStyle = '#F2E7D3'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.arc(82, -2, 46, -Math.PI * 0.48, Math.PI * 0.48); ctx.stroke();

  const mp = () => {
    ctx.beginPath();
    ctx.moveTo(-82, -98); ctx.lineTo(-68, 78);
    ctx.quadraticCurveTo(0, 124, 68, 78); ctx.lineTo(82, -98); ctx.closePath();
  };
  mp();
  const mgG = ctx.createLinearGradient(-86, 0, 86, 0);
  mgG.addColorStop(0.0, '#B9A17D'); mgG.addColorStop(0.32, '#E9DAC0');
  mgG.addColorStop(0.80, '#FCF6EC'); mgG.addColorStop(1.0, '#E2D0B2');
  ctx.fillStyle = mgG; ctx.fill();
  mp();
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 15.5; ctx.stroke();

  ctx.fillStyle = '#F9F1E4'; ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.ellipse(0, -98, 83, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3E2212';
  ctx.beginPath(); ctx.ellipse(0, -98, 67, 17, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,228,178,0.42)'; ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.arc(-4, -100, 38, Math.PI * 0.14, Math.PI * 0.46); ctx.stroke();
  ctx.fillStyle = ESPRESSO;
  ctx.beginPath(); ctx.ellipse(122, -2, 33, 27, -0.14, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/**
 * PIP — Rigged Blue-Cap (or RED-CAP loop!) Kid (1280x1320)
 * p: { capColor, pose, phase, mouthOpen, emotion, blink, blank, squashX, squashY, sweatPhase }
 */
export function drawPip(ctx, p = {}) {
  const {
    capColor = '#2B7AD4',
    capHi = '#5CA8F4',
    capDark = '#1E589E',
    pose = 'panic', // 'fly' | 'panic' | 'stand' | 'sprint' | 'shock' | 'blank'
    phase = 0,
    mouthOpen = 0,
    emotion = 'panic', // 'panic' | 'confused' | 'nervous' | 'shock' | 'blank'
    blink = 0,
    squashX = 1,
    squashY = 1,
    sweatPhase = 0,
    capLift = 0,
  } = p;

  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.translate(640, 1140);
  ctx.scale(squashX, squashY);
  ctx.translate(-640, -1140);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const ox = 640, oy = 180;
  let lean = -0.22;
  let lFoot = [ox - 282, oy + 964], lKnee = [ox - 208, oy + 868];
  let rFoot = [ox + 354, oy + 820], rKnee = [ox + 278, oy + 700];
  let lHand = [ox - 322, oy + 634], rHand = [ox + 324, oy + 426];
  let bodyDrop = 0;

  if (pose === 'fly') {
    lean = 0.56;
    const flutter = Math.sin(phase * 18) * 28;
    lKnee = [ox - 230, oy + 760 + flutter]; lFoot = [ox - 370, oy + 730 - flutter];
    rKnee = [ox - 190, oy + 840 - flutter]; rFoot = [ox - 340, oy + 870 + flutter];
    lHand = [ox + 260, oy + 360 + flutter * 0.6]; rHand = [ox + 320, oy + 480 - flutter * 0.6];
  } else if (pose === 'sprint') {
    lean = 0.34;
    const s1 = Math.sin(phase * 16), c1 = Math.cos(phase * 16);
    bodyDrop = Math.abs(c1) * 26;
    lKnee = [ox - 55 + s1 * 180, oy + 825 - Math.max(0, s1) * 95];
    lFoot = [ox - 90 + s1 * 290, oy + 950 - Math.max(0, c1) * 90];
    rKnee = [ox + 35 - s1 * 180, oy + 825 - Math.max(0, -s1) * 95];
    rFoot = [ox + 15 - s1 * 290, oy + 950 - Math.max(0, -c1) * 90];
    lHand = [ox - 220 - s1 * 180, oy + 520 + c1 * 65];
    rHand = [ox + 240 + s1 * 180, oy + 500 - c1 * 65];
  } else if (pose === 'stand' || pose === 'blank' || pose === 'shock') {
    lean = pose === 'shock' ? -0.14 : 0.0;
    const bob = pose === 'blank' ? 0 : Math.sin(phase * 3.0) * 8;
    bodyDrop = bob;
    lKnee = [ox - 78, oy + 845 + bob * 0.5]; lFoot = [ox - 84, oy + 996];
    rKnee = [ox + 78, oy + 845 + bob * 0.5]; rFoot = [ox + 84, oy + 996];
    if (pose === 'shock') {
      lHand = [ox - 235, oy + 440 + bob]; rHand = [ox + 235, oy + 430 + bob];
    } else if (pose === 'blank') {
      lHand = [ox - 128, oy + 785]; rHand = [ox + 128, oy + 785];
    } else {
      const gest = Math.sin(phase * 5) * 18;
      lHand = [ox - 210, oy + 625 + gest]; rHand = [ox + 210, oy + 605 - gest];
    }
  } else {
    // 'panic' mid-air wiggle
    const w = Math.sin(phase * 14) * 26;
    lean = -0.22 + Math.sin(phase * 8) * 0.05;
    lKnee = [ox - 208, oy + 868 + w]; lFoot = [ox - 282, oy + 964 - w];
    rKnee = [ox + 278, oy + 700 - w]; rFoot = [ox + 354, oy + 820 + w];
    lHand = [ox - 322, oy + 634 - w * 0.8]; rHand = [ox + 324, oy + 426 + w * 0.8];
  }

  // 1. Legs & shoes
  limb(ctx, ox - 44, oy + 725 + bodyDrop, lKnee[0], lKnee[1], -12, -22, 24);
  limb(ctx, lKnee[0], lKnee[1], lFoot[0], lFoot[1], -6, 12, 21);
  shoe(ctx, lFoot[0] - 4, lFoot[1] + 4, -1, pose === 'stand' || pose === 'blank' ? 0.04 : -0.9, 38, 13);

  limb(ctx, ox + 36, oy + 712 + bodyDrop, rKnee[0], rKnee[1], 14, -22, 24);
  limb(ctx, rKnee[0], rKnee[1], rFoot[0], rFoot[1], 8, 12, 21);
  shoe(ctx, rFoot[0] + 4, rFoot[1] + 4, 1, pose === 'stand' || pose === 'blank' ? -0.04 : -0.35, 38, 13);

  // 2. Arms & splayed hands
  limb(ctx, ox - 86, oy + 522 + bodyDrop, lHand[0], lHand[1], -28, 32, 22);
  openHand(ctx, lHand[0], lHand[1], pose === 'blank' ? 1.65 : 2.38, pose === 'blank' ? 0.88 : 1.12, pose === 'blank' ? 0.55 : 1.05);
  limb(ctx, ox + 58, oy + 504 + bodyDrop, rHand[0], rHand[1], 28, 22, 22);
  openHand(ctx, rHand[0], rHand[1], pose === 'blank' ? 1.48 : -0.32, pose === 'blank' ? 0.88 : 1.14, pose === 'blank' ? 0.55 : 1.05);

  // 3. White bean torso
  ctx.save();
  ctx.translate(ox - 12, oy + 616 + bodyDrop);
  ctx.rotate(lean);
  const tp = () => {
    ctx.beginPath();
    ctx.moveTo(-64, -142); ctx.bezierCurveTo(-96, -24, -96, 102, -62, 162);
    ctx.quadraticCurveTo(0, 186, 70, 154); ctx.bezierCurveTo(96, 78, 90, -40, 62, -142); ctx.closePath();
  };
  tp(); ctx.fillStyle = WHITE; ctx.fill();
  ctx.save(); ctx.clip(); ctx.fillStyle = SOFT_SHADE; ctx.fillRect(-108, -160, 46, 360); ctx.restore();
  tp(); ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 17.5; ctx.stroke();
  ctx.restore();

  // 4. Head + expression
  const hx = ox - 48 + (lean * 110), hy = oy + 328 + bodyDrop, hr = 224;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(lean * 0.55);

  ctx.fillStyle = WHITE;
  ctx.beginPath(); ctx.ellipse(0, 0, hr * 1.04, hr * 0.96, 0, 0, Math.PI * 2); ctx.fill();
  ctx.save(); ctx.clip();
  const hs = ctx.createRadialGradient(42, -46, hr * 0.52, -16, 16, hr * 1.12);
  hs.addColorStop(0.0, 'rgba(253,251,247,0)'); hs.addColorStop(0.8, 'rgba(232,222,208,0)'); hs.addColorStop(1.0, 'rgba(216,204,190,0.34)');
  ctx.fillStyle = hs; ctx.fillRect(-hr * 1.2, -hr * 1.2, hr * 2.4, hr * 2.4);
  ctx.strokeStyle = WARM_RIM; ctx.lineWidth = 20;
  ctx.beginPath(); ctx.ellipse(0, 0, hr * 1.01, hr * 0.935, 0, -Math.PI * 0.48, Math.PI * 0.18); ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 19;
  ctx.beginPath(); ctx.ellipse(0, 0, hr * 1.04, hr * 0.96, 0, 0, Math.PI * 2); ctx.stroke();

  if (emotion === 'blank') {
    // Haunting dead-blank stare after "Your sister."
    ctx.fillStyle = ESPRESSO;
    ctx.beginPath(); ctx.ellipse(-74, 10, 18, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(70, 8, 18, 22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 14;
    ctx.beginPath(); ctx.moveTo(-108, -42); ctx.lineTo(-42, -40); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(42, -40); ctx.lineTo(106, -42); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-36, 126); ctx.lineTo(36, 128); ctx.stroke();
  } else {
    const jitter = emotion === 'panic' ? Math.sin(phase * 42) * 3 : 0;
    const eySize = emotion === 'shock' ? 74 : emotion === 'confused' ? 56 : 68;
    for (const [ex, ey, er] of [[-84, 2, eySize], [74, -4, eySize * 0.9]]) {
      if (blink > 0.5) {
        ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 14;
        ctx.beginPath(); ctx.moveTo(ex - 42, ey); ctx.lineTo(ex + 42, ey); ctx.stroke();
      } else {
        ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 13;
        ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = ESPRESSO;
        const pr = emotion === 'confused' ? 14 : 11;
        ctx.beginPath(); ctx.arc(ex + 8 + jitter, ey + 6, pr, 0, Math.PI * 2); ctx.fill();
        if (emotion === 'panic' || emotion === 'shock') {
          ctx.lineWidth = 7;
          ctx.beginPath(); ctx.moveTo(ex - 30, ey + er + 13); ctx.quadraticCurveTo(ex, ey + er + 21, ex + 28, ey + er + 11); ctx.stroke();
        }
      }
    }
    ctx.fillStyle = ESPRESSO;
    if (emotion === 'confused') {
      ctx.save(); ctx.translate(-86, -86); ctx.rotate(-0.14); ctx.beginPath(); ctx.roundRect(-52, -13, 104, 26, 8); ctx.fill(); ctx.restore();
      ctx.save(); ctx.translate(74, -102); ctx.rotate(-0.24); ctx.beginPath(); ctx.roundRect(-50, -13, 100, 26, 8); ctx.fill(); ctx.restore();
    } else {
      ctx.save(); ctx.translate(-92, -88); ctx.rotate(-0.48); ctx.beginPath(); ctx.roundRect(-54, -14, 108, 28, 8); ctx.fill(); ctx.restore();
      ctx.save(); ctx.translate(76, -92); ctx.rotate(0.46); ctx.beginPath(); ctx.roundRect(-52, -14, 104, 28, 8); ctx.fill(); ctx.restore();
    }

    // Animated lip-sync screaming/talking mouth!
    const mO = Math.max(emotion === 'panic' ? 0.25 : 0.05, mouthOpen);
    const mp = () => {
      ctx.beginPath();
      const topY = 112 - mO * 44;
      const botY = 148 + mO * 26;
      ctx.moveTo(-82 * (0.65 + 0.35 * mO), 132);
      ctx.quadraticCurveTo(-4, topY, 86 * (0.65 + 0.35 * mO), 120);
      ctx.quadraticCurveTo(96 * (0.65 + 0.35 * mO), botY, 62 * (0.65 + 0.35 * mO), botY + 8);
      ctx.quadraticCurveTo(-4, botY - 4, -68 * (0.65 + 0.35 * mO), botY + 10);
      ctx.closePath();
    };
    mp(); ctx.fillStyle = '#3B1817'; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.ellipse(2, 92 - mO * 14, 82, 34, 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#E0645E';
    ctx.beginPath(); ctx.ellipse(8, 162 + mO * 10, 62, 32, 0.04, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    mp(); ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 14; ctx.stroke();
  }

  // 5. Baseball cap (blue default, RED in loop!) with subtle bounce/lift physics
  ctx.save();
  ctx.translate(-8, -178 - capLift * 46);
  ctx.rotate(-0.14 - capLift * 0.14);
  ctx.fillStyle = capColor;
  ctx.beginPath(); ctx.ellipse(0, 26, 198, 126, 0, Math.PI, 0, false); ctx.closePath(); ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = capHi;
  ctx.beginPath(); ctx.ellipse(48, -32, 124, 82, 0.22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = capDark;
  ctx.fillRect(-210, -120, 118, 165);
  ctx.restore();
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.ellipse(0, 26, 198, 126, 0, Math.PI, 0, false); ctx.closePath(); ctx.stroke();
  ctx.lineWidth = 8.5;
  ctx.beginPath(); ctx.moveTo(-16, -98); ctx.quadraticCurveTo(-82, -26, -86, 26); ctx.stroke();
  ctx.fillStyle = capColor; ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.moveTo(26, 2); ctx.quadraticCurveTo(186, -34, 276, 14);
  ctx.quadraticCurveTo(192, 46, 48, 36); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.restore();

  // Animated sweat drops & steam puff (hidden when blank/still!)
  if (emotion === 'panic' || emotion === 'shock' || pose === 'sprint' || pose === 'fly') {
    const drop = (dx, dy, sc, ang) => {
      ctx.save(); ctx.translate(dx, dy); ctx.rotate(ang); ctx.scale(sc, sc);
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(0, -32); ctx.quadraticCurveTo(22, 6, 0, 24); ctx.quadraticCurveTo(-22, 6, 0, -32); ctx.closePath();
      ctx.fill(); ctx.stroke(); ctx.restore();
    };
    const sp = (sweatPhase * 2.2) % 1;
    drop(-288 - sp * 42, -22 + sp * 48, 0.88 - sp * 0.25, -0.58);
    drop(-304 - ((sp + 0.5) % 1) * 38, 60 + ((sp + 0.5) % 1) * 44, 0.68, -0.76);
    drop(284 + sp * 42, -36 + sp * 48, 0.90 - sp * 0.25, 0.56);
    drop(306 + ((sp + 0.5) % 1) * 38, 44 + ((sp + 0.5) % 1) * 44, 0.70, 0.72);

    ctx.save();
    ctx.translate(-278 - Math.sin(phase * 10) * 10, -238 - Math.cos(phase * 10) * 8);
    const sc = 0.92 + Math.sin(phase * 12) * 0.14;
    ctx.scale(sc, sc);
    const puffs = [[0, 0, 38], [46, -16, 33], [36, 24, 28], [-32, 26, 24]];
    ctx.fillStyle = ESPRESSO;
    for (const [px, py, pr] of puffs) { ctx.beginPath(); ctx.arc(px, py, pr + 11, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#FFFDF8';
    for (const [px, py, pr] of puffs) { ctx.beginPath(); ctx.arc(px, py, pr, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }

  ctx.restore(); // end head
  ctx.restore(); // end squash/stretch
}

/** Update a solid #0e171f blurred source-in silhouette texture from Pip's live canvas (fast low-res soft shadow!) */
export function buildSilhouetteFrom(srcCanvas, dstCanvas) {
  const ctx = dstCanvas.getContext('2d');
  const w = dstCanvas.width, h = dstCanvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(srcCanvas, 0, 0, w, h);
  ctx.globalCompositeOperation = 'source-in';
  ctx.fillStyle = '#0e171f';
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'source-over';
}

/** Comic Flashback Cards (piano, bus, goose) — 1080x1920 crisp kinetic inserts! */
export function drawFlashbackCard(ctx, kind, prog) {
  const W = 1080, H = 1920;
  ctx.save();
  const shakeX = Math.sin(prog * 95) * (1 - prog * 0.5) * 18;
  const shakeY = Math.cos(prog * 80) * (1 - prog * 0.5) * 16;
  ctx.translate(W / 2 + shakeX, H / 2 + shakeY);
  const sc = 1.06 + prog * 0.08;
  ctx.scale(sc, sc);
  ctx.translate(-W / 2, -H / 2);

  // Radial comic burst background
  const bgMap = {
    piano: ['#F8D57E', '#C95A3A'],
    bus: ['#FFE580', '#D94330'],
    goose: ['#F4EFE4', '#4B96AC'],
  };
  const [c1, c2] = bgMap[kind];
  const g = ctx.createRadialGradient(W / 2, H / 2 - 40, 80, W / 2, H / 2, 1100);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(-60, -60, W + 120, H + 120);

  // Speed lines
  ctx.strokeStyle = 'rgba(255,255,255,0.45)';
  ctx.lineWidth = 10;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2 + prog * 0.4;
    ctx.beginPath();
    ctx.moveTo(W / 2 + Math.cos(a) * 280, H / 2 + Math.sin(a) * 280);
    ctx.lineTo(W / 2 + Math.cos(a) * 1050, H / 2 + Math.sin(a) * 1050);
    ctx.stroke();
  }

  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (kind === 'piano') {
    const dropY = -120 + prog * 280;
    ctx.save(); ctx.translate(W / 2, H / 2 - 120 + dropY); ctx.rotate(-0.18 + prog * 0.08);
    // Grand piano body
    ctx.fillStyle = ESPRESSO; ctx.strokeStyle = '#FDFBF7'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.roundRect(-290, -180, 580, 260, 28); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-290, -180); ctx.lineTo(-180, -340); ctx.lineTo(290, -180); ctx.closePath(); ctx.fill();
    // White & black keys
    ctx.fillStyle = '#FDFBF7'; ctx.fillRect(-250, 10, 500, 68);
    ctx.fillStyle = ESPRESSO;
    for (let k = -220; k < 210; k += 56) ctx.fillRect(k, 10, 28, 42);
    // Falling legs
    ctx.fillRect(-240, 80, 34, 150); ctx.fillRect(206, 80, 34, 150);
    ctx.restore();
    // Label stamp
    ctx.font = '900 120px Impact, Arial Black, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 18;
    ctx.strokeText('#12: PIANO', W / 2, 340); ctx.fillText('#12: PIANO', W / 2, 340);
  } else if (kind === 'bus') {
    const bx = -160 + prog * 260;
    ctx.save(); ctx.translate(W / 2 + bx * 0.4, H / 2 - 40);
    ctx.fillStyle = '#F2C144'; ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 22;
    ctx.beginPath(); ctx.roundRect(-340, -240, 680, 440, 48); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#D94330'; ctx.fillRect(-330, 30, 660, 100);
    ctx.fillStyle = '#2B5B78'; ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 16;
    ctx.beginPath(); ctx.roundRect(-270, -170, 540, 165, 22); ctx.fill(); ctx.stroke();
    // Glowing headlights
    ctx.fillStyle = '#FFF9C8';
    ctx.beginPath(); ctx.arc(-220, 140, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(220, 140, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    // Wheels
    ctx.fillStyle = ESPRESSO;
    ctx.beginPath(); ctx.arc(-220, 225, 62, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(220, 225, 62, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.font = '900 120px Impact, Arial Black, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 18;
    ctx.strokeText('#29: BUS', W / 2, 340); ctx.fillText('#29: BUS', W / 2, 340);
  } else if (kind === 'goose') {
    ctx.save(); ctx.translate(W / 2, H / 2 - 40); ctx.rotate(Math.sin(prog * 30) * 0.06);
    // Angry giant white goose head + neck
    ctx.fillStyle = WHITE; ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 24;
    ctx.beginPath();
    ctx.moveTo(-180, 480); ctx.quadraticCurveTo(-180, -80, -120, -240);
    ctx.bezierCurveTo(-90, -340, 160, -340, 160, -160);
    ctx.quadraticCurveTo(150, 20, 40, 120);
    ctx.quadraticCurveTo(-20, 260, 40, 480); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Screaming orange beak
    ctx.fillStyle = '#F07A28';
    ctx.beginPath(); ctx.moveTo(115, -180); ctx.lineTo(380, -240); ctx.lineTo(150, -110); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(125, -110); ctx.lineTo(360, -10); ctx.lineTo(100, -40); ctx.closePath(); ctx.fill(); ctx.stroke();
    // Glowing angry red eyes
    ctx.fillStyle = '#FF2A2A';
    ctx.beginPath(); ctx.arc(40, -195, 32, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ESPRESSO; ctx.beginPath(); ctx.arc(48, -195, 10, 0, Math.PI * 2); ctx.fill();
    // Angry brow
    ctx.lineWidth = 24; ctx.beginPath(); ctx.moveTo(-15, -245); ctx.lineTo(95, -205); ctx.stroke();
    ctx.font = '900 108px Impact, Arial Black, sans-serif'; ctx.fillStyle = '#FF2A2A'; ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 16;
    ctx.strokeText('HONK!', 130, -310); ctx.fillText('HONK!', 130, -310);
    ctx.restore();
    ctx.font = '900 112px Impact, Arial Black, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 18;
    ctx.strokeText('#47: THE GOOSE', W / 2, 340); ctx.fillText('#47: THE GOOSE', W / 2, 340);
  }
  ctx.restore();

  // Brief white impact flash at entry
  if (prog < 0.14) {
    ctx.fillStyle = `rgba(255,250,235,${(1 - prog / 0.14) * 0.72})`;
    ctx.fillRect(0, 0, W, H);
  }
}

/** Dedicated Macro Insert — Polaroid Photo of Pip hugging his little sister! */
export function drawPolaroidInsert(ctx, alpha = 1, slide = 0) {
  const W = 1080, H = 1920;
  ctx.save();
  ctx.globalAlpha = alpha;
  // Soft moody vignette backdrop so Polaroid pops sharply
  ctx.fillStyle = 'rgba(20, 18, 16, 0.56)';
  ctx.fillRect(0, 0, W, H);

  ctx.translate(W / 2, H / 2 - 40 + (1 - slide) * 240);
  ctx.rotate(-0.045);

  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.roundRect(-332, -396, 680, 816, 20); ctx.fill();
  // Polaroid card
  ctx.fillStyle = '#FAF2E1';
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 14;
  ctx.beginPath(); ctx.roundRect(-340, -408, 680, 816, 16); ctx.fill(); ctx.stroke();

  // Inner nostalgic sunny park photo
  ctx.save();
  ctx.beginPath(); ctx.rect(-298, -366, 596, 580); ctx.clip();
  const sg = ctx.createLinearGradient(0, -366, 0, 214);
  sg.addColorStop(0, '#58A8C2'); sg.addColorStop(0.65, '#F2D8A0'); sg.addColorStop(1, '#7CA865');
  ctx.fillStyle = sg; ctx.fillRect(-298, -366, 596, 580);
  // Warm sun bokeh
  ctx.fillStyle = 'rgba(255,248,210,0.5)'; ctx.beginPath(); ctx.arc(210, -280, 85, 0, Math.PI * 2); ctx.fill();

  // Smiling younger Pip (left) hugging little sister (right)
  // Pip body + blue cap
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.fillStyle = WHITE; ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.roundRect(-170, -10, 128, 220, 48); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(-106, -110, 108, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2B7AD4'; ctx.beginPath(); ctx.ellipse(-106, -172, 104, 62, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-40, -175); ctx.quadraticCurveTo(45, -190, 62, -162); ctx.lineTo(-30, -156); ctx.closePath(); ctx.fill(); ctx.stroke();
  // Happy curved eyes + big grin
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(-144, -108, 16, Math.PI, 0); ctx.stroke();
  ctx.beginPath(); ctx.arc(-68, -108, 16, Math.PI, 0); ctx.stroke();
  ctx.beginPath(); ctx.arc(-106, -78, 30, 0.15, Math.PI - 0.15); ctx.stroke();

  // Little sister (pink dress + cute hair bow + happy smile!)
  ctx.fillStyle = '#E87690'; ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(95, 22); ctx.lineTo(190, 210); ctx.lineTo(10, 210); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = WHITE;
  ctx.beginPath(); ctx.arc(102, -62, 92, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // Pink bow
  ctx.fillStyle = '#E85A7C';
  ctx.beginPath(); ctx.ellipse(152, -138, 28, 18, 0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(182, -124, 24, 16, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(70, -64, 14, Math.PI, 0); ctx.stroke();
  ctx.beginPath(); ctx.arc(134, -64, 14, Math.PI, 0); ctx.stroke();
  ctx.beginPath(); ctx.arc(102, -36, 22, 0.2, Math.PI - 0.2); ctx.stroke();
  // Hug arm wrapping around sister
  ctx.lineWidth = 16; ctx.strokeStyle = ESPRESSO;
  ctx.beginPath(); ctx.moveTo(-48, 38); ctx.quadraticCurveTo(50, 92, 134, 48); ctx.stroke();
  ctx.restore();

  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 10; ctx.strokeRect(-298, -366, 596, 580);
  // Subtle aged Polaroid caption
  ctx.font = 'italic 44px Georgia, serif';
  ctx.fillStyle = 'rgba(43,31,26,0.62)'; ctx.textAlign = 'center';
  ctx.fillText('summer · before #01', 0, 318);

  // Moe's fingers pinching the bottom white Polaroid border cleanly
  ctx.fillStyle = ESPRESSO;
  ctx.beginPath(); ctx.ellipse(-255, 362, 52, 36, -0.18, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(255, 356, 52, 36, 0.18, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/** Dedicated Macro Insert — Ceramic Mug Rotating to Reveal "LET HIM DRINK." filling ~60% width! */
export function drawMugTurnInsert(ctx, rot = 1, alpha = 1, t = 0) {
  const W = 1080, H = 1920;
  ctx.save();
  ctx.globalAlpha = alpha;
  // Soft warm blurred diner backdrop tint
  const bg = ctx.createRadialGradient(W / 2, H / 2 - 80, 120, W / 2, H / 2, 1100);
  bg.addColorStop(0, 'rgba(65,42,26,0.82)'); bg.addColorStop(1, 'rgba(18,14,12,0.94)');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  ctx.translate(W / 2, H / 2 - 40);
  // Mug handle swings from right side to left side as mug rotates!
  const hx = Math.cos(rot * Math.PI) * 320;
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 86;
  ctx.beginPath(); ctx.arc(hx, 20, 115, -Math.PI * 0.48, Math.PI * 0.48, hx < 0); ctx.stroke();
  ctx.strokeStyle = '#F2E7D3'; ctx.lineWidth = 38;
  ctx.beginPath(); ctx.arc(hx, 20, 115, -Math.PI * 0.48, Math.PI * 0.48, hx < 0); ctx.stroke();

  // Giant cream ceramic mug body
  const mugP = () => {
    ctx.beginPath();
    ctx.moveTo(-310, -290); ctx.lineTo(-270, 265);
    ctx.quadraticCurveTo(0, 385, 270, 265); ctx.lineTo(310, -290); ctx.closePath();
  };
  mugP();
  const mg = ctx.createLinearGradient(-320, 0, 320, 0);
  mg.addColorStop(0.0, '#BBA27B'); mg.addColorStop(0.32, '#EDE0C8');
  mg.addColorStop(0.76, '#FCF6EC'); mg.addColorStop(1.0, '#DFCEAE');
  ctx.fillStyle = mg; ctx.fill();
  ctx.save(); ctx.clip();

  // Messy shaky marker handwriting rotating into center view!
  const textX = (1 - rot) * 560;
  ctx.translate(textX, 0);
  ctx.rotate(-0.045);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#241814';
  ctx.font = 'bold 104px "Comic Sans MS", "Ink Free", cursive';
  ctx.fillText('LET HIM', 0, -58);
  ctx.font = '900 124px "Comic Sans MS", "Ink Free", cursive';
  ctx.fillText('DRINK.', 0, 74);
  // Messy double underline
  ctx.strokeStyle = '#241814'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-185, 114); ctx.quadraticCurveTo(0, 102, 195, 118); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-155, 134); ctx.quadraticCurveTo(10, 142, 165, 130); ctx.stroke();
  ctx.restore();

  mugP();
  ctx.strokeStyle = ESPRESSO; ctx.lineWidth = 26; ctx.stroke();
  // Rim + dark espresso
  ctx.fillStyle = '#FAF1E3'; ctx.beginPath(); ctx.ellipse(0, -290, 312, 82, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#3B1E10'; ctx.beginPath(); ctx.ellipse(0, -290, 260, 56, 0, 0, Math.PI * 2); ctx.fill();

  // Soft curling steam wisps
  ctx.strokeStyle = 'rgba(255,248,232,0.34)'; ctx.lineWidth = 26; ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const sx = -80 + i * 160;
    const sw = Math.sin(t * 2.5 + i) * 32;
    ctx.beginPath(); ctx.moveTo(sx, -320); ctx.bezierCurveTo(sx - sw, -460, sx + sw, -590, sx - sw * 0.5, -720); ctx.stroke();
  }
  ctx.restore();
}
