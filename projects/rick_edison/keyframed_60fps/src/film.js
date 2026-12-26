/**
 * Edison Steel Balls — 100% Pure-Code Keyframe-Animated 60fps Film
 * Zero AI images, zero AI video gen, zero static slideshows.
 * Every pose, blink, limb arc, ball drop, needle, gate, yarn & camera move is keyframed!
 */
import { kf, autoBlink, impulseShake, gravityDrop, clamp01, lerp, EASINGS } from './keyframes.js';
import {
  W, H,
  drawFloorAndRug, drawStudyBackground, drawStools, drawWoodChair,
  drawPlate, drawSteelBall, drawSoundRipples, drawEdisonBulbAndCone,
  drawMenloLabBackground, drawCorkboardScene, drawMagnetCarArt,
  drawElevatorBackground, drawUnderwaterScene, drawFilmFinish,
} from './assets_draw.js';
import { drawStickman } from './character_rig.js';

export const DURATION = 39.24;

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

// ===== KEYFRAME CAMERA & CHARACTER TRACKS =====
const TRK = {
  // Study opening (0..2.35s) — sleepy head nod -> sharp jolt awake w/ overshoot!
  hookHeadY:  [[0.0, 0, 'io'], [1.10, 26, 'in'], [1.32, 34, 'out'], [1.46, -24, 'back'], [1.72, 0, 'io']],
  hookHeadR:  [[0.0, -0.04, 'io'], [1.15, 0.14, 'io'], [1.35, 0.0, 'back'], [1.65, -0.02, 'io']],
  hookSy:     [[0.0, 1.0, 'io'], [1.28, 0.94, 'in'], [1.42, 1.08, 'back'], [1.68, 1.0, 'io']],
  hookSx:     [[0.0, 1.0, 'io'], [1.28, 1.05, 'in'], [1.42, 0.94, 'back'], [1.68, 1.0, 'io']],
  hookEyeWide:[[0.0, 0, 'hold'], [1.32, 0.95, 'back'], [2.35, 0.9, 'hold']],
  hookBlink:  [[0.0, 1, 'hold'], [1.31, 0, 'out'], [2.35, 0, 'hold']],

  // Setup shot (4.35..9.55s) — reaches smoothly to stools to grab steel balls!
  setLHandX:  [[4.35, -245, 'hold'], [6.40, -245, 'io'], [7.15, -390, 'back'], [8.05, -250, 'back'], [9.55, -248, 'io']],
  setLHandY:  [[4.35,  112, 'hold'], [6.40,  112, 'io'], [7.15,   32, 'io'],   [8.05,  112, 'back'], [9.55,  116, 'io']],
  setRHandX:  [[4.35,  245, 'hold'], [6.40,  245, 'io'], [7.15,  390, 'back'], [8.05,  250, 'back'], [9.55,  248, 'io']],
  setRHandY:  [[4.35,  112, 'hold'], [6.40,  112, 'io'], [7.15,   32, 'io'],   [8.05,  112, 'back'], [9.55,  116, 'io']],
  setHeadR:   [[4.35, 0.0, 'io'], [5.5, -0.06, 'io'], [6.9, 0.06, 'io'], [8.1, -0.03, 'io'], [9.55, 0.02, 'io']],
  setBrowY:   [[4.35, 0, 'io'], [7.8, -10, 'back'], [9.55, -6, 'io']],

  // X-ray sequence (11.45..18.45s) — scan -> switch off -> pulse down -> drop -> clang -> pulse up -> jolt!
  xrayScanY:  [[11.45, 220, 'io'], [12.35, 1650, 'io']],
  xrayHandY:  [[11.45, 112, 'hold'], [14.70, 112, 'in'], [15.10, 152, 'back'], [17.45, 152, 'out'], [17.65, 62, 'back'], [18.45, 92, 'io']],
  xrayJoltY:  [[11.45, 0, 'hold'], [17.45, 0, 'out'], [17.60, -48, 'back'], [17.95, 0, 'bounce']],

  // Edison Lab (20.30..23.65s) — gentle breathing, head tilt, playful wink!
  edHeadR:    [[20.30, -0.03, 'io'], [21.90, 0.05, 'io'], [22.45, -0.05, 'back'], [23.65, -0.03, 'io']],
  edWinkR:    [[20.30, 0, 'hold'], [22.25, 0, 'io'], [22.42, 1.0, 'out'], [23.35, 1.0, 'io'], [23.58, 0.0, 'out']],
  edBrowY:    [[20.30, 0, 'io'], [22.30, -14, 'back'], [23.65, -10, 'io']],

  // Underwater dive (23.65..26.35s)
  diveY:      [[23.65, 520, 'io'], [26.35, 1160, 'io']],

  // Hypnagogia close-up (26.35..27.65s) — eyes snap WIDE glowing cyan!
  hypnaBlink: [[26.35, 1.0, 'hold'], [26.62, 1.0, 'out'], [26.78, 0.0, 'back']],
  hypnaGlow:  [[26.35, 0.0, 'hold'], [26.68, 0.0, 'out'], [26.92, 1.0, 'back']],

  // Corkboard (27.65..31.10s) — red yarn draws in + MAGNET CAR!! pops!
  corkYarn:   [[27.65, 0.0, 'io'], [29.45, 1.0, 'out']],
  corkPop:    [[27.65, 0.72, 'back'], [28.35, 1.0, 'softBack'], [29.75, 1.0, 'io'], [30.45, 1.18, 'back']],

  // Elevator (31.10..36.25s) — dial sweeps, brass gate closes, crash & jump-scare!
  elevNeedle: [[31.10, -1.25, 'io'], [34.50, 0.55, 'io'], [35.35, 1.18, 'in'], [35.60, 0.35, 'elastic']],
  elevGate:   [[31.10, 0.05, 'io'], [34.90, 0.92, 'io'], [35.55, 0.45, 'back']],
  elevJumpY:  [[31.10, 0, 'hold'], [35.35, 0, 'out'], [35.52, -78, 'back'], [35.88, -12, 'bounce']],

  // Final payoff (36.25..39.24s) — triumphant arm swing lifting MAGNET CAR! sketchbook!
  payRHandX:  [[36.25, 248, 'hold'], [36.48, 290, 'in'], [36.88, 305, 'elastic'], [39.24, 298, 'io']],
  payRHandY:  [[36.25, 112, 'hold'], [36.48, 138, 'in'], [36.88, -235, 'elastic'], [39.24, -225, 'io']],
  payMouth:   [[36.25, 0, 'hold']], // uses 'grin'
};

function drawSketchbook(ctx, x, y, rot = -0.06, sc = 1.0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(sc, sc);
  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.roundRect(-124 + 10, -148 + 12, 248, 296, 10); ctx.fill();
  // Cream page
  ctx.fillStyle = '#f5ecd8'; ctx.strokeStyle = '#1d1714'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(-124, -148, 248, 296, 10); ctx.fill(); ctx.stroke();
  // Spiral wire rings along top
  ctx.fillStyle = '#26201c';
  for (let rx = -98; rx <= 98; rx += 28) {
    ctx.beginPath(); ctx.arc(rx, -130, 8, 0, Math.PI * 2); ctx.fill();
  }
  drawMagnetCarArt(ctx, 0, 26, 0.78);
  ctx.fillStyle = '#a82a1e';
  ctx.font = '900 31px "Montserrat", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MAGNET CAR!', 0, -68);
  ctx.restore();
}

/** Render a single pure frame at time t (seconds) */
function render(t) {
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  let flash = 0;

  // Global soft camera wrapper
  const breath = Math.sin(t * 2.5) * 6;
  const bulbSway = Math.sin(t * 1.15) * 0.032;

  // ====== SCENE 1 (0.00 - 2.35): Study Room Hook (nod -> JOLT awake!) ======
  if (t < 2.35) {
    const camZ = kf([[0, 1.0, 'io'], [1.3, 1.03, 'io'], [1.46, 1.08, 'back'], [2.35, 1.06, 'io']], t);
    const sh = impulseShake(t, 1.33, 16, 0.34, 62);
    ctx.translate(W / 2 + sh, H / 2 + sh * 0.4); ctx.scale(camZ, camZ); ctx.translate(-W / 2, -H / 2);

    drawStudyBackground(ctx, Math.sin(t * 0.6) * 8);
    drawFloorAndRug(ctx);
    drawStools(ctx, Math.sin(t * 0.6) * 8, true, false);
    drawPlate(ctx, 290, 1485, 1.02);
    drawPlate(ctx, 790, 1485, 1.02);
    drawWoodChair(ctx, 540, 1225);

    const lh = [-248, 114 + breath * 0.5];
    const rh = [ 248, 114 + breath * 0.5];
    drawStickman(ctx, {
      cx: 540, cy: 1090, scale: 1.02,
      sx: kf(TRK.hookSx, t, 1), sy: kf(TRK.hookSy, t, 1),
      headY: kf(TRK.hookHeadY, t, 0) + breath * 0.4,
      headRot: kf(TRK.hookHeadR, t, 0),
      lHand: lh, rHand: rh,
      blink: kf(TRK.hookBlink, t, 0),
      eyeWide: kf(TRK.hookEyeWide, t, 0),
      browY: t > 1.32 ? -18 : 0,
      mouth: t > 1.32 ? 'wavy' : 'calm',
    });
    drawSteelBall(ctx, 540 + lh[0] * 1.02, 1090 + (lh[1] + 50) * 1.02, 56, t * 5.0);
    drawSteelBall(ctx, 540 + rh[0] * 1.02, 1090 + (rh[1] + 50) * 1.02, 56, t * 5.0 + 1.2);
    drawEdisonBulbAndCone(ctx, t, 540, 290, bulbSway);

  // ====== SCENE 2 (2.35 - 4.35): Smug Close-Up ("wake up a genius.") ======
  } else if (t < 4.35) {
    const lt = t - 2.35;
    const camZ = kf([[2.35, 1.85, 'out'], [4.35, 2.02, 'io']], t);
    ctx.translate(W / 2, H / 2); ctx.scale(camZ, camZ); ctx.translate(-W / 2, -H / 2 + 110);

    drawStudyBackground(ctx, 18);
    drawWoodChair(ctx, 540, 1225);
    drawStickman(ctx, {
      cx: 540, cy: 1090, scale: 1.02,
      headRot: kf([[2.35, 0.04, 'io'], [3.2, -0.06, 'back'], [4.35, -0.04, 'io']], t),
      headY: breath * 0.4,
      blink: autoBlink(t, 2.9, 0.4),
      browL: 0.14, browR: -0.22, browY: kf([[2.35, -4, 'io'], [3.3, -12, 'back']], t),
      eyeX: kf([[2.35, 0, 'io'], [3.1, 4, 'io'], [4.0, 2, 'io']], t),
      mouth: 'smug',
    });
    drawEdisonBulbAndCone(ctx, t, 540, 310, bulbSway * 0.6, 0.16);
    if (lt < 0.16) flash = (1 - lt / 0.16) * 0.18;

  // ====== SCENE 3 (4.35 - 9.55): Study Room Setup (reaches to stools & grabs steel balls!) ======
  } else if (t < 9.55) {
    const camZ = kf([[4.35, 0.94, 'io'], [9.55, 1.04, 'io']], t);
    ctx.translate(W / 2, H / 2); ctx.scale(camZ, camZ); ctx.translate(-W / 2, -H / 2);

    drawStudyBackground(ctx, Math.sin(t * 0.5) * 14);
    drawFloorAndRug(ctx);
    drawStools(ctx, Math.sin(t * 0.5) * 14, true, false);
    drawPlate(ctx, 290, 1485, 1.02);
    drawPlate(ctx, 790, 1485, 1.02);
    if (t > 5.4 && t < 7.0) {
      drawSoundRipples(ctx, t - 5.4, 290, 1485, 2);
      drawSoundRipples(ctx, t - 5.5, 790, 1485, 2);
    }
    drawWoodChair(ctx, 540, 1225);

    const lh = [kf(TRK.setLHandX, t), kf(TRK.setLHandY, t) + breath * 0.4];
    const rh = [kf(TRK.setRHandX, t), kf(TRK.setRHandY, t) + breath * 0.4];
    drawStickman(ctx, {
      cx: 540, cy: 1090, scale: 1.02,
      headRot: kf(TRK.setHeadR, t),
      headY: breath * 0.4,
      lHand: lh, rHand: rh,
      blink: t > 8.15 ? 1.0 : autoBlink(t, 2.7, 0.2),
      browY: kf(TRK.setBrowY, t),
      browL: t < 7.9 ? 0.12 : -0.10,
      browR: t < 7.9 ? -0.12 : 0.10,
      mouth: t > 8.15 ? 'grin' : 'focused',
    });

    // Balls sit on wooden side stools until his hands grab them at t=7.15!
    if (t < 7.15) {
      drawSteelBall(ctx, 128, 1084, 54, t * 4);
      drawSteelBall(ctx, 952, 1084, 54, t * 4 + 1.1);
    } else {
      drawSteelBall(ctx, 540 + lh[0] * 1.02, 1090 + (lh[1] + 50) * 1.02, 56, t * 5);
      drawSteelBall(ctx, 540 + rh[0] * 1.02, 1090 + (rh[1] + 50) * 1.02, 56, t * 5 + 1.2);
    }
    drawEdisonBulbAndCone(ctx, t, 540, 290, bulbSway);

  // ====== SCENE 4 (9.55 - 11.45): Dramatic Top-Down Bird's-Eye POV ======
  } else if (t < 11.45) {
    const p = clamp01((t - 9.55) / 1.9);
    const camZ = lerp(1.0, 1.12, EASINGS.io(p));
    ctx.translate(W / 2, H / 2); ctx.scale(camZ, camZ); ctx.rotate(lerp(-0.02, 0.03, p)); ctx.translate(-W / 2, -H / 2);

    // Overhead dark wood planks + full concentric circular rug!
    ctx.fillStyle = '#25170e'; ctx.fillRect(-100, -100, W + 200, H + 200);
    ctx.strokeStyle = 'rgba(0,0,0,0.34)'; ctx.lineWidth = 4;
    for (let x = 0; x < W; x += 150) {
      ctx.beginPath(); ctx.moveTo(x, -100); ctx.lineTo(x, H + 100); ctx.stroke();
    }
    drawFloorAndRug(ctx, 880, 500, 500);
    drawPlate(ctx, 290, 1090, 1.24);
    drawPlate(ctx, 790, 1090, 1.24);

    // Top-down arms extending from upper sleeping shoulders over the plates
    const sway = Math.sin(t * 1.6) * 8;
    ctx.strokeStyle = '#1d1714'; ctx.lineWidth = 34; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(310, 390); ctx.quadraticCurveTo(255, 710, 290 + sway, 1005); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(770, 390); ctx.quadraticCurveTo(825, 710, 790 - sway, 1005); ctx.stroke();
    ctx.strokeStyle = '#2b2320'; ctx.lineWidth = 22;
    ctx.beginPath(); ctx.moveTo(310, 390); ctx.quadraticCurveTo(255, 710, 290 + sway, 1005); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(770, 390); ctx.quadraticCurveTo(825, 710, 790 - sway, 1005); ctx.stroke();

    // Steel spheres gleaming crisply inside top-down hands!
    drawSteelBall(ctx, 290 + sway, 1025, 86, t * 5.2);
    drawSteelBall(ctx, 790 - sway, 1025, 86, t * 5.2 + 1.5);

    // Forehead & top of chestnut hair peeking in from top edge
    ctx.fillStyle = '#3567a2'; ctx.strokeStyle = '#1d1714'; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.ellipse(540, 190, 320, 220, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const hg = ctx.createRadialGradient(480, 280, 20, 540, 310, 250);
    hg.addColorStop(0, '#785237'); hg.addColorStop(1, '#3b2416');
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.ellipse(540, 320, 235, 220, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // ====== SCENE 5 (11.45 - 18.45): X-RAY SCAN + LIMP HANDS + GRAVITY DROP + CLANG + JOLT! ======
  } else if (t < 18.45) {
    const sh = impulseShake(t, 15.58, 22, 0.45, 72) + impulseShake(t, 17.50, 20, 0.40, 68);
    const camZ = kf([[11.45, 1.0, 'io'], [16.5, 1.08, 'io'], [17.6, 1.04, 'back']], t);
    ctx.translate(W / 2 + sh, H / 2 + sh * 0.4); ctx.scale(camZ, camZ); ctx.translate(-W / 2, -H / 2);

    drawStudyBackground(ctx, 0);
    drawFloorAndRug(ctx);
    drawStools(ctx, 0, true, false);
    drawPlate(ctx, 290, 1485, 1.02);
    drawPlate(ctx, 790, 1485, 1.02);
    drawWoodChair(ctx, 540, 1225);

    // Physical gravity drop + realistic multi-bounce right onto the enamel plates!
    const yL = gravityDrop(t, 15.10, 1255, 1435, 4200, 0.36);
    const yR = gravityDrop(t, 15.18, 1255, 1435, 4200, 0.36);

    // Sound-wave clang rings expand on BOTH impacts!
    if (t > 15.42) drawSoundRipples(ctx, t - 15.42, 290, 1485, 4);
    if (t > 15.50) drawSoundRipples(ctx, t - 15.50, 790, 1485, 4);
    if (t > 17.30) {
      drawSoundRipples(ctx, t - 17.30, 290, 1485, 3);
      drawSoundRipples(ctx, t - 17.30, 790, 1485, 3);
    }

    const joltY = kf(TRK.xrayJoltY, t, 0);
    const handY = kf(TRK.xrayHandY, t, 112);
    const pulseDown = t >= 13.8 && t < 15.15 ? (t - 13.8) / 1.35 : -1;
    const pulseUp = t >= 16.5 && t < 17.55 ? 1 - (t - 16.5) / 1.05 : -1;
    const scanY = kf(TRK.xrayScanY, t, 1700);

    // Solid layer clipped below scanline
    const drawBase = (xrayOn) => {
      drawStickman(ctx, {
        cx: 540, cy: 1090 + joltY, scale: 1.02,
        lHand: [-248, handY], rHand: [248, handY],
        blink: t > 17.5 ? 0 : 1,
        eyeWide: t > 17.5 ? 1.0 : 0,
        mouth: t > 17.5 ? 'shockO' : 'calm',
        xray: xrayOn ? 1 : 0,
        pulseT: pulseDown >= 0 ? pulseDown : pulseUp,
        switchOn: t >= 14.5 && t < 17.4 ? 0 : 1,
      });
    };
    drawBase(false);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, scanY); ctx.clip();
    drawBase(true);
    ctx.restore();

    if (t < 12.38) {
      ctx.save();
      ctx.fillStyle = '#a6f4ff';
      ctx.shadowColor = '#3ce2ff'; ctx.shadowBlur = 32;
      ctx.fillRect(0, scanY - 7, W, 14);
      ctx.restore();
    }
    drawSteelBall(ctx, 290, yL, 56, t * 6.0);
    drawSteelBall(ctx, 790, yR, 56, t * 6.0 + 1.0);
    drawEdisonBulbAndCone(ctx, t, 540, 290, bulbSway, 0.22);
    if (t > 15.42 && t < 15.65) flash = (1 - (t - 15.42) / 0.23) * 0.42;
    if (t > 17.48 && t < 17.68) flash = (1 - (t - 17.48) / 0.20) * 0.35;

  // ====== SCENE 6 (18.45 - 20.30): Grumpy Awake Close-Up ("worst nap ever.") ======
  } else if (t < 20.30) {
    const camZ = kf([[18.45, 1.92, 'out'], [20.30, 2.08, 'io']], t);
    ctx.translate(W / 2, H / 2); ctx.scale(camZ, camZ); ctx.translate(-W / 2, -H / 2 + 110);

    drawStudyBackground(ctx, -10);
    drawWoodChair(ctx, 540, 1225);
    drawStickman(ctx, {
      cx: 540, cy: 1090, scale: 1.02,
      headY: breath * 0.4,
      headRot: kf([[18.45, -0.05, 'io'], [19.4, 0.02, 'io']], t),
      blink: autoBlink(t, 2.6, 0.3),
      browL: 0.34, browR: -0.34, browY: 14,
      mouth: 'frown',
    });
    drawEdisonBulbAndCone(ctx, t, 540, 310, bulbSway * 0.5, 0.16);

  // ====== SCENE 7 (20.30 - 23.65): Thomas Edison's Menlo Park Lab! ======
  } else if (t < 23.65) {
    const camZ = kf([[20.30, 0.96, 'io'], [23.65, 1.08, 'io']], t);
    ctx.translate(W / 2, H / 2); ctx.scale(camZ, camZ); ctx.translate(-W / 2, -H / 2);

    drawMenloLabBackground(ctx, Math.sin(t * 0.5) * 16);
    drawFloorAndRug(ctx, 1495, 470, 135, 'lab');
    drawStools(ctx, Math.sin(t * 0.5) * 16, false, true);
    drawPlate(ctx, 290, 1485, 1.02);
    drawPlate(ctx, 790, 1485, 1.02);
    drawWoodChair(ctx, 540, 1225);

    const lh = [-248, 114 + breath * 0.4];
    const rh = [ 248, 114 + breath * 0.4];
    drawStickman(ctx, {
      role: 'edison',
      cx: 540, cy: 1090, scale: 1.02,
      headRot: kf(TRK.edHeadR, t),
      headY: breath * 0.4,
      lHand: lh, rHand: rh,
      winkRight: kf(TRK.edWinkR, t),
      browY: kf(TRK.edBrowY, t),
      browL: -0.06, browR: -0.14,
      mouth: t > 22.25 ? 'smug' : 'calm',
    });
    drawSteelBall(ctx, 540 + lh[0] * 1.02, 1090 + (lh[1] + 50) * 1.02, 56, t * 5);
    drawSteelBall(ctx, 540 + rh[0] * 1.02, 1090 + (rh[1] + 50) * 1.02, 56, t * 5 + 1.2);
    drawEdisonBulbAndCone(ctx, t, 540, 290, bulbSway, 0.28);

  // ====== SCENE 8 (23.65 - 26.35): Underwater Brain-Wave Dive! ======
  } else if (t < 26.35) {
    drawUnderwaterScene(ctx, t);
    const dy = kf(TRK.diveY, t, 600);
    // Gentle swimming limb drag following vertical motion!
    const lag = Math.sin(t * 2.6) * 24;
    drawStickman(ctx, {
      cx: 530 + Math.sin(t * 1.4) * 22,
      cy: dy, scale: 0.72,
      rot: -0.12 + Math.sin(t * 1.3) * 0.08,
      headRot: 0.08 * Math.sin(t * 1.6),
      lHand: [-220, -10 + lag], rHand: [220, 12 - lag],
      lFoot: [-100, 320 + lag * 0.6], rFoot: [95, 310 - lag * 0.6],
      blink: 1.0,
      mouth: 'calm',
    });

  // ====== SCENE 9 (26.35 - 27.65): HYPNAGOGIA Glowing Cyan Eyes Snap Open! ======
  } else if (t < 27.65) {
    const camZ = kf([[26.35, 1.95, 'out'], [27.65, 2.22, 'io']], t);
    ctx.translate(W / 2, H / 2); ctx.scale(camZ, camZ); ctx.translate(-W / 2, -H / 2 + 100);

    drawUnderwaterScene(ctx, t, false);
    drawStickman(ctx, {
      cx: 540, cy: 1090, scale: 1.02,
      headY: Math.sin(t * 2.2) * 8,
      blink: kf(TRK.hypnaBlink, t, 0),
      eyeGlow: kf(TRK.hypnaGlow, t, 1),
      eyeWide: kf(TRK.hypnaGlow, t, 1),
      browY: -16 * kf(TRK.hypnaGlow, t, 1),
      mouth: 'focused',
    });
    // Animated translucent shimmering water caustic band across face!
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.strokeStyle = 'rgba(155, 240, 255, 0.34)'; ctx.lineWidth = 6;
    for (let i = 0; i < 6; i++) {
      const yy = 680 + i * 70 + Math.sin(t * 3.1 + i) * 18;
      ctx.beginPath();
      ctx.moveTo(220, yy);
      ctx.bezierCurveTo(420, yy - 24, 660, yy + 24, 860, yy);
      ctx.stroke();
    }
    ctx.restore();

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = clamp01((t - 26.6) * 2.8);
    ctx.fillStyle = '#f0fbff';
    ctx.font = '800 72px "Montserrat", sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(70,220,255,0.95)'; ctx.shadowBlur = 24;
    ctx.fillText('HYPNAGOGIA', W / 2, 1345);
    ctx.restore();

  // ====== SCENE 10 (27.65 - 31.10): Corkboard Detective Wall -> MAGNET CAR!! ======
  } else if (t < 31.10) {
    const camZ = kf([[27.65, 0.96, 'io'], [29.4, 1.0, 'io'], [31.10, 1.24, 'back']], t);
    ctx.translate(W / 2, H / 2); ctx.scale(camZ, camZ); ctx.translate(-W / 2, -H / 2);
    drawCorkboardScene(ctx, t, kf(TRK.corkYarn, t, 1), kf(TRK.corkPop, t, 1));

  // ====== SCENE 11 (31.10 - 36.25): Elevator Gate + Dial + Crash + Jump-Scare! ======
  } else if (t < 36.25) {
    const sh = impulseShake(t, 35.38, 22, 0.45, 70);
    const camZ = kf([[31.10, 0.96, 'io'], [35.3, 1.06, 'io'], [36.25, 1.03, 'io']], t);
    ctx.translate(W / 2 + sh, H / 2 + sh * 0.4); ctx.scale(camZ, camZ); ctx.translate(-W / 2, -H / 2);

    const glow = clamp01((t - 35.4) / 0.8) * 0.72;
    drawElevatorBackground(ctx, kf(TRK.elevNeedle, t), kf(TRK.elevGate, t), glow, t);
    drawPlate(ctx, 290, 1445, 1.02);
    drawPlate(ctx, 790, 1445, 1.02);
    drawWoodChair(ctx, 540, 1225);

    const yL = gravityDrop(t, 35.02, 1235, 1398, 4200, 0.36);
    const yR = gravityDrop(t, 35.08, 1235, 1398, 4200, 0.36);
    if (t > 35.32) drawSoundRipples(ctx, t - 35.32, 290, 1445, 4);
    if (t > 35.38) drawSoundRipples(ctx, t - 35.38, 790, 1445, 4);

    const jumpY = kf(TRK.elevJumpY, t, 0);
    drawStickman(ctx, {
      cx: 540, cy: 1090 + jumpY, scale: 1.0,
      lHand: [-248, t > 35.3 ? 35 : 114],
      rHand: [ 248, t > 35.3 ? 35 : 114],
      blink: t > 35.3 ? 0 : 1,
      eyeWide: t > 35.3 ? 1.0 : 0,
      browY: t > 35.3 ? -22 : 0,
      mouth: t > 35.3 ? 'shockO' : 'calm',
      sweat: t > 35.3 ? 1.0 : 0,
      sweatY: t > 35.3 ? (t - 35.3) * 28 : 0,
    });
    drawSteelBall(ctx, 290, yL, 56, t * 5.8);
    drawSteelBall(ctx, 790, yR, 56, t * 5.8 + 1.1);
    if (t > 35.34 && t < 35.56) flash = (1 - (t - 35.34) / 0.22) * 0.38;

  // ====== SCENE 12 (36.25 - 39.24): Final Payoff — Lifting MAGNET CAR! Sketchbook! ======
  } else {
    const camZ = kf([[36.25, 1.12, 'out'], [39.24, 0.98, 'io']], t);
    ctx.translate(W / 2, H / 2); ctx.scale(camZ, camZ); ctx.translate(-W / 2, -H / 2);

    drawStudyBackground(ctx, 0);
    drawFloorAndRug(ctx);
    drawStools(ctx, 0, true, false);
    drawPlate(ctx, 290, 1485, 1.02);
    drawPlate(ctx, 790, 1485, 1.02);
    drawWoodChair(ctx, 540, 1225);

    const rx = kf(TRK.payRHandX, t, 300);
    const ry = kf(TRK.payRHandY, t, -225);
    const bookRot = -0.06 + Math.sin(t * 5.2) * 0.04;

    drawStickman(ctx, {
      cx: 540, cy: 1090, scale: 1.02,
      headRot: kf([[36.25, 0.04, 'io'], [36.9, -0.05, 'back'], [39.24, -0.02, 'io']], t),
      headY: breath * 0.5,
      lHand: [-248, 114 + breath * 0.4],
      rHand: [rx, ry],
      armBendR: -1,
      blink: autoBlink(t, 2.8, 0.9),
      browY: -12,
      mouth: 'grin',
    });

    // Sketchbook physically attached to right stick hand!
    drawSketchbook(ctx, 540 + rx * 1.02 + 22, 1090 + ry * 1.02 - 120, bookRot, kf([[36.25, 0.78, 'back'], [36.88, 1.02, 'elastic']], t));

    // Chrome balls resting calmly inside white enamel plates!
    drawSteelBall(ctx, 290, 1435, 56, t * 4);
    drawSteelBall(ctx, 790, 1435, 56, t * 4 + 1.1);
    drawEdisonBulbAndCone(ctx, t, 540, 290, bulbSway, 0.28);
  }

  ctx.restore();
  drawFilmFinish(ctx, t, flash);

  // Synced crisp bold outlined captions
  let active = null;
  for (const [s, e, text] of CAPTIONS) {
    if (t >= s && t < e) { active = { s, text }; break; }
  }
  if (active) {
    const pop = EASINGS.back(clamp01((t - active.s) / 0.12));
    capEl.textContent = active.text;
    capEl.style.transform = `scale(${lerp(0.84, 1.0, Math.min(1.06, pop)).toFixed(3)})`;
  } else {
    capEl.textContent = '';
  }
}

// Deterministic Playwright frame hook
window.__DURATION__ = DURATION;
window.__READY__ = true;
window.__renderAtTime = (t) => { render(t); return true; };

render(0.5);

// Interactive playback when opened in browser
if (new URLSearchParams(window.location.search).get('capture') !== '1') {
  const hud = document.getElementById('hud');
  hud.style.display = 'block';
  const tStart = performance.now();
  const loop = (now) => {
    const t = ((now - tStart) / 1000) % DURATION;
    render(t);
    hud.textContent = `Pure Code Keyframes (60fps) — ${t.toFixed(2)}s / ${DURATION.toFixed(1)}s`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
