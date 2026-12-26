/**
 * Edison Steel Balls — High-Craft Animated 2.5D Film Compositor
 * Combines cohesive Pixar stop-motion miniature plates with live animated lighting,
 * pixel-locked X-ray scanline sweep, golden dust motes, acoustic clang ripples,
 * water caustics, live EEG oscilloscope, grain, vignette, camera shake & crisp captions.
 */

const W = 1080;
const H = 1920;
const DURATION = 39.24;

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const capEl = document.getElementById('caption-text');

const CAPTIONS = [
  [0.00, 1.35, 'If you fall asleep'],
  [1.35, 2.35, 'holding two steel balls,'],
  [2.35, 3.60, 'you might wake up'],
  [3.60, 4.35, 'a genius.'],
  [4.35, 5.55, 'You see, first you put'],
  [5.55, 6.75, 'two metal plates on the floor,'],
  [6.75, 8.15, 'sit down right above them,'],
  [8.15, 9.55, 'and hold a steel ball in each hand.'],
  [9.55, 11.45, 'Then, just let yourself drift off.'],
  [11.45, 12.95, "Now, here's the weird part."],
  [12.95, 14.20, 'The second you fall asleep,'],
  [14.20, 15.35, 'your hands go limp,'],
  [15.35, 16.90, 'the balls smash into the plates,'],
  [16.90, 18.45, 'and the noise jolts you awake!'],
  [18.45, 20.30, 'Sounds like the worst nap ever.'],
  [20.30, 22.15, 'But Thomas Edison was rumored'],
  [22.15, 23.65, 'to do it on purpose.'],
  [23.65, 25.05, "That's because right before deep sleep,"],
  [25.05, 26.35, 'your brain hits a strange halfway state'],
  [26.35, 27.65, 'called hypnagogia,'],
  [27.65, 29.45, 'where it starts connecting ideas'],
  [29.45, 31.10, "it never would while you're awake."],
  [31.10, 32.55, 'Normally, you sink right past it'],
  [32.55, 33.75, 'and forget everything.'],
  [33.75, 35.15, 'But the crash yanks you out'],
  [35.15, 36.25, 'right in the middle of it.'],
  [36.25, 37.85, 'So you wake up holding the idea'],
  [37.85, 39.24, 'instead of the balls.'],
];

const PANEL_FILES = {
  hook: '01_study_hook.jpg',
  smug: '02_smug_closeup.jpg',
  topdown: '03_topdown_pov.jpg',
  xray: '04_xray_drop.jpg',
  grumpy: '05_grumpy_awake.jpg',
  edison: '06_edison_lab.jpg',
  underwater: '07_underwater_dive.jpg',
  hypna: '08_hypnagogia_closeup.jpg',
  cork: '09_corkboard_magnet_car.jpg',
  elevator: '10_elevator_jolt.jpg',
  payoff: '11_idea_payoff.jpg',
};

const imgs = {};
const dust = Array.from({ length: 70 }, (_, i) => ({
  x: ((i * 197.3) % W),
  y: ((i * 313.7) % H),
  r: 1.4 + (i % 4) * 0.9,
  spd: 14 + (i % 5) * 9,
  ph: i * 1.7,
}));
const bubbles = Array.from({ length: 40 }, (_, i) => ({
  x: 60 + ((i * 211.1) % (W - 120)),
  y: ((i * 277.3) % H),
  r: 3 + (i % 6) * 2.8,
  spd: 55 + (i % 5) * 22,
  ph: i * 0.9,
}));

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => { const x = clamp01(t); return x < 0.5 ? 2*x*x : 1 - Math.pow(-2*x + 2, 2)/2; };
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeOutBack = (t) => { const c1 = 1.70158, c3 = c1 + 1, x = clamp01(t) - 1; return 1 + c3*x*x*x + c1*x*x; };

function getImg(key) {
  return imgs[key] || imgs.hook;
}

/** Draw image covering 1080x1920 cleanly with smooth camera transform */
function drawPlate(im, scale = 1.0, panX = 0, panY = 0, rot = 0, alpha = 1.0) {
  if (!im || !im.naturalWidth) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(W / 2 + panX, H / 2 + panY);
  ctx.rotate(rot);
  const ir = im.naturalWidth / im.naturalHeight;
  const cr = W / H;
  let dw, dh;
  if (ir > cr) { dh = H; dw = H * ir; } else { dw = W; dh = W / ir; }
  dw *= scale; dh *= scale;
  ctx.drawImage(im, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
}

/** Floating golden dust motes & warm Edison bulb breathing flare */
function drawDustAndGlow(t, bulbX = 540, bulbY = 390, glowAlpha = 0.28, color = '255,212,130') {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  const flicker = 0.88 + 0.12 * Math.sin(t * 7.3) * Math.cos(t * 11.1);
  const g = ctx.createRadialGradient(bulbX, bulbY, 12, bulbX, bulbY, 440);
  g.addColorStop(0, `rgba(${color}, ${(glowAlpha * flicker).toFixed(3)})`);
  g.addColorStop(0.45, `rgba(${color}, ${(glowAlpha * 0.35 * flicker).toFixed(3)})`);
  g.addColorStop(1, `rgba(${color}, 0)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  for (const d of dust) {
    const x = (d.x + Math.sin(t * 0.7 + d.ph) * 28 + W) % W;
    const y = (d.y - t * d.spd + H * 20) % H;
    const a = 0.22 + 0.35 * (0.5 + 0.5 * Math.sin(t * 2.2 + d.ph));
    ctx.fillStyle = `rgba(255,232,175,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(x, y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** 3D-perspective expanding golden acoustic clang ripples on metal plates */
function drawSoundRipples(tLocal, cx, cy, count = 4) {
  if (tLocal < 0 || tLocal > 2.2) return;
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < count; i++) {
    const p = (tLocal - i * 0.16) / 1.1;
    if (p <= 0 || p >= 1) continue;
    const rx = lerp(70, 560, easeOut(p));
    const ry = rx * 0.26;
    const a = (1 - p) * 0.92;
    ctx.strokeStyle = `rgba(255, 240, 185, ${a.toFixed(3)})`;
    ctx.lineWidth = lerp(12, 3, p);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Crisp 4-point chrome specular twinkle */
function drawGlint(x, y, size, alpha, rot = 0) {
  if (alpha <= 0.01) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalCompositeOperation = 'screen';
  ctx.fillStyle = `rgba(255,250,230,${alpha.toFixed(3)})`;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? size : size * 0.18;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Animated glowing underwater bubbles + depth ruler + live EEG brain wave */
function drawUnderwaterHUD(t, progress) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const b of bubbles) {
    const x = b.x + Math.sin(t * 1.6 + b.ph) * 20;
    const y = (b.y - t * b.spd + H * 20) % H;
    ctx.strokeStyle = 'rgba(175,242,255,0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, b.r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();

  // Left vertical depth scale
  ctx.save();
  ctx.strokeStyle = 'rgba(236, 224, 190, 0.78)';
  ctx.fillStyle = 'rgba(236, 224, 190, 0.92)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(90, 220); ctx.lineTo(90, 1340); ctx.stroke();
  for (let i = 0; i < 20; i++) {
    const y = 220 + i * 58;
    const w = i % 4 === 0 ? 32 : 14;
    ctx.beginPath(); ctx.moveTo(90, y); ctx.lineTo(90 + w, y); ctx.stroke();
  }
  ctx.font = '800 32px "Montserrat", "Segoe UI", sans-serif';
  ctx.fillText('AWAKE', 136, 270);
  ctx.fillText('LIGHT SLEEP', 136, 540);
  ctx.fillStyle = '#9eeeff';
  ctx.fillText('? ? ?', 136, 860);
  ctx.fillStyle = '#b9ccf0';
  ctx.fillText('DEEP SLEEP', 136, 1280);

  // Live animated EEG brain-wave line on right!
  ctx.strokeStyle = '#7cf0ff';
  ctx.lineWidth = 5;
  ctx.shadowColor = '#4de2ff';
  ctx.shadowBlur = 16;
  ctx.beginPath();
  for (let i = 0; i < 110; i++) {
    const y = 220 + i * 10;
    const amp = 14 + 46 * Math.exp(-Math.pow((y - 840) / 170, 2));
    const x = 940 + Math.sin(y * 0.045 + t * 9.5) * amp;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

/** Subtle animated film vignette + fine cinema grain */
function drawFilmFinish(t, flashAlpha = 0) {
  const vig = ctx.createRadialGradient(W / 2, H * 0.44, W * 0.25, W / 2, H * 0.48, H * 0.65);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(5,7,8,0.48)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  if (flashAlpha > 0.005) {
    ctx.fillStyle = `rgba(255,248,225,${flashAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function render(t) {
  ctx.clearRect(0, 0, W, H);
  let flash = 0;

  // ====== 0.00 - 2.35: Study Room Hook (gentle push + chrome glint!) ======
  if (t < 2.35) {
    const p = t / 2.35;
    drawPlate(getImg('hook'), lerp(1.02, 1.09, easeInOut(p)), 0, lerp(0, -18, p));
    drawDustAndGlow(t, 540, 368, 0.24);
    drawGlint(266, 1185, 22 + 12 * Math.sin(t * 9), 0.78, t * 1.1);
    drawGlint(814, 1185, 22 + 12 * Math.cos(t * 9), 0.78, -t * 1.1);

  // ====== 2.35 - 4.35: Smug Close-Up ("you might wake up a genius.") ======
  } else if (t < 4.35) {
    const p = (t - 2.35) / 2.0;
    drawPlate(getImg('smug'), lerp(1.02, 1.10, easeOut(p)), 0, lerp(14, -8, p), lerp(-0.008, 0.005, p));
    drawDustAndGlow(t, 540, 260, 0.22);
    if (p < 0.14) flash = (1 - p / 0.14) * 0.22;

  // ====== 4.35 - 9.55: Study Room Setup (slow pan across plates + chrome sparkles) ======
  } else if (t < 9.55) {
    const p = (t - 4.35) / 5.2;
    drawPlate(getImg('hook'), lerp(1.09, 1.01, easeInOut(p)), lerp(-16, 12, p), lerp(28, -10, p));
    drawDustAndGlow(t, 540, 368, 0.26);
    // Highlight both metal plates right on "two metal plates on the floor"!
    if (t > 5.3 && t < 7.1) {
      const rp = (t - 5.3) / 1.8;
      drawSoundRipples(rp * 0.9, 220, 1620, 2);
      drawSoundRipples(rp * 0.9, 860, 1620, 2);
    }
    drawGlint(266, 1185, 26 * (0.6 + 0.4 * Math.sin(t * 6)), 0.85, t * 0.9);
    drawGlint(814, 1185, 26 * (0.6 + 0.4 * Math.cos(t * 6)), 0.85, -t * 0.9);

  // ====== 9.55 - 11.45: Dramatic Top-Down POV ("just let yourself drift off.") ======
  } else if (t < 11.45) {
    const p = (t - 9.55) / 1.9;
    drawPlate(getImg('topdown'), lerp(1.0, 1.12, easeInOut(p)), 0, lerp(-12, 18, p), lerp(0.0, 0.025, p));
    drawDustAndGlow(t, 540, 960, 0.14);

  // ====== 11.45 - 18.45: PIXEL-LOCKED X-RAY SCANLINE SWEEP + FALL + CLANG + JOLT! ======
  } else if (t < 18.45) {
    const p = (t - 11.45) / 7.0;
    const shake = (t > 16.05 && t < 16.65) ? Math.sin(t * 88) * 18 * (1 - (t - 16.05) / 0.6) : 0;
    const sc = lerp(1.02, 1.09, easeInOut(p));

    // Draw base solid study hook first
    drawPlate(getImg('hook'), sc, shake, shake * 0.5);

    // Sweeping vertical X-ray reveal line!
    const sweepP = clamp01((t - 11.45) / 1.15);
    const sweepY = lerp(0, H, easeInOut(sweepP));
    if (sweepP > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, sweepY);
      ctx.clip();
      drawPlate(getImg('xray'), sc, shake, shake * 0.5);
      ctx.restore();
    }
    // Glowing cyan scan beam during sweep
    if (sweepP > 0 && sweepP < 0.99) {
      ctx.save();
      ctx.fillStyle = 'rgba(130,240,255,0.92)';
      ctx.shadowColor = '#3ce6ff';
      ctx.shadowBlur = 32;
      ctx.fillRect(0, sweepY - 6, W, 12);
      ctx.restore();
    }
    // Pulsing golden clang ripples synced right onto the white enamel plates!
    if (t >= 16.05) {
      const rt = t - 16.05;
      drawSoundRipples(rt, 220, 1620, 4);
      drawSoundRipples(rt, 860, 1620, 4);
      if (rt < 0.22) flash = (1 - rt / 0.22) * 0.44;
    }
    // Subtle cyan rim atmosphere
    drawDustAndGlow(t, 540, 860, 0.20, '90,225,255');

  // ====== 18.45 - 20.30: Grumpy Awake Close-Up ("worst nap ever.") ======
  } else if (t < 20.30) {
    const p = (t - 18.45) / 1.85;
    drawPlate(getImg('grumpy'), lerp(1.03, 1.10, easeOut(p)), 0, lerp(10, -8, p));
    drawDustAndGlow(t, 540, 260, 0.24);
    if (p < 0.12) flash = (1 - p / 0.12) * 0.28;

  // ====== 20.30 - 23.65: Thomas Edison's Menlo Park Lab! ======
  } else if (t < 23.65) {
    const p = (t - 20.30) / 3.35;
    drawPlate(getImg('edison'), lerp(1.02, 1.11, easeInOut(p)), lerp(-14, 14, p), lerp(10, -14, p));
    drawDustAndGlow(t, 540, 380, 0.30, '255,196,102');
    // Subtle vintage placard overlay top-right
    ctx.save();
    ctx.globalAlpha = clamp01((p - 0.12) * 3.0) * 0.90;
    ctx.fillStyle = '#f2d292';
    ctx.font = '700 28px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 10;
    ctx.fillText('MENLO PARK · LABORATORY', W - 54, 240);
    ctx.restore();

  // ====== 23.65 - 26.35: Underwater Brain-Wave Dive! ======
  } else if (t < 26.35) {
    const p = (t - 23.65) / 2.7;
    drawPlate(getImg('underwater'), lerp(1.04, 1.13, easeInOut(p)), 0, lerp(42, -48, p));
    drawUnderwaterHUD(t, p);

  // ====== 26.35 - 27.65: Hypnagogia Glowing Cyan Eyes Close-Up! ======
  } else if (t < 27.65) {
    const p = (t - 26.35) / 1.3;
    drawPlate(getImg('hypna'), lerp(1.02, 1.12, easeOut(p)), 0, lerp(10, -10, p));
    drawDustAndGlow(t, 540, 820, 0.25, '95,230,255');
    ctx.save();
    ctx.globalAlpha = clamp01(p * 2.4);
    ctx.fillStyle = '#f2fbff';
    ctx.font = '800 72px "Montserrat", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(65,215,255,0.95)';
    ctx.shadowBlur = 24;
    ctx.fillText('HYPNAGOGIA', W / 2, 1375);
    ctx.restore();

  // ====== 27.65 - 31.10: Corkboard Detective Wall -> MAGNET CAR!! ======
  } else if (t < 31.10) {
    const p = (t - 27.65) / 3.45;
    drawPlate(getImg('cork'), lerp(1.02, 1.16, easeInOut(p)), lerp(-28, 8, p), lerp(24, -12, p), lerp(-0.015, 0.008, p));
    drawDustAndGlow(t, 540, 820, 0.22, '255,215,150');

  // ====== 31.10 - 36.25: Elevator Threshold Gate + Jolt Awake! ======
  } else if (t < 36.25) {
    const p = (t - 31.10) / 5.15;
    const crashT = t - 33.75;
    const shake = (crashT > 0 && crashT < 0.55) ? Math.sin(t * 92) * 16 * (1 - crashT / 0.55) : 0;
    drawPlate(getImg('elevator'), lerp(1.02, 1.10, easeInOut(p)), shake, lerp(10, -10, p) + shake * 0.5);
    if (crashT > 0) {
      drawSoundRipples(crashT, 225, 1615, 4);
      drawSoundRipples(crashT, 855, 1615, 4);
      if (crashT < 0.22) flash = (1 - crashT / 0.22) * 0.36;
    }
    drawDustAndGlow(t, 540, 320, 0.24, '255,205,120');

  // ====== 36.25 - 39.24: Final Payoff — MAGNET CAR! Sketchbook Grin ======
  } else {
    const p = (t - 36.25) / 2.99;
    drawPlate(getImg('payoff'), lerp(1.08, 1.01, easeOut(p)), 0, lerp(-12, 8, p));
    drawDustAndGlow(t, 540, 380, 0.30);
    drawGlint(215, 1615, 22 + 10 * Math.sin(t * 8), 0.72, t);
    drawGlint(865, 1615, 22 + 10 * Math.cos(t * 8), 0.72, -t);
  }

  drawFilmFinish(t, flash);

  // Synced crisp bold caption
  let active = null;
  for (const [s, e, text] of CAPTIONS) {
    if (t >= s && t < e) { active = { s, text }; break; }
  }
  if (active) {
    const pop = easeOutBack((t - active.s) / 0.13);
    capEl.textContent = active.text;
    capEl.style.transform = `scale(${lerp(0.84, 1.0, Math.min(1.06, pop)).toFixed(3)})`;
  } else {
    capEl.textContent = '';
  }
}

async function loadAll() {
  const entries = Object.entries(PANEL_FILES);
  await Promise.all(entries.map(([key, file]) => new Promise((resolve) => {
    const im = new Image();
    im.onload = () => { imgs[key] = im; resolve(); };
    im.onerror = () => { resolve(); };
    im.src = `./assets/panels/${file}`;
  })));
}

window.__DURATION__ = DURATION;
window.__READY__ = false;
window.__renderAtTime = (t) => { render(t); return true; };

loadAll().then(() => {
  render(0.4);
  window.__READY__ = true;
  if (new URLSearchParams(window.location.search).get('capture') !== '1') {
    const hud = document.getElementById('hud');
    hud.style.display = 'block';
    const start = performance.now();
    const tick = (now) => {
      const t = ((now - start) / 1000) % DURATION;
      render(t);
      hud.textContent = `Cinema 2.5D — ${t.toFixed(2)}s / ${DURATION.toFixed(1)}s`;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
});
