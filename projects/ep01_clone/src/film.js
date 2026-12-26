/**
 * EP. 1 — "I Cloned Myself to Do My Homework"
 * 100% Pure-Code 60fps Keyframe Animation synced directly to uploaded VO + RMS lip-sync envelope!
 * Zero image gen, zero video gen, zero static slideshows.
 */
import { kf, autoBlink, impulseShake, clamp01, lerp, EASINGS } from './keyframes.js';
import {
  W, H, drawPendantLight, drawKitchenBackdrop, drawKitchenTable,
  drawPizzaPlate, drawCrustPiece, drawBedroomBackdrop, drawBedroomDeskFront,
  drawToasterCloner, drawLaptop, drawLidsDrawerCounter, drawFilmGrain,
} from './sets.js';
import { drawClone } from './rig.js';

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const capEl = document.getElementById('caption-text');
const timeCard = document.getElementById('time-card');
const momTag = document.getElementById('mom-tag');

export const DURATION = 67.03;

// Load exact 60fps RMS lip-sync envelope computed from user's uploaded MP3!
let ENV = [];
let ENV_FPS = 60;

// Exact speaker + caption timeline matched directly to the 31 detected speech segments!
const LINES = [
  { s: 0.15,  e: 2.30,  who: 'you',  text: 'I cloned myself to do my homework.' },
  { s: 2.55,  e: 5.20,  who: 'you',  text: 'He just told me that slice was for family.' },
  { s: 5.50,  e: 6.70,  who: 'c5',   text: 'You can have the crust.' },
  { s: 6.95,  e: 7.90,  who: 'you',  text: 'Page six.' },
  { s: 7.90,  e: 8.85,  who: 'you',  text: 'Show your work.' },
  { s: 8.95,  e: 11.75, who: 'you',  text: "Make one mistake so she knows it's me." },
  { s: 12.05, e: 15.10, who: 'c2',   text: 'You built a machine that makes people' },
  { s: 15.10, e: 16.30, who: 'c2',   text: "because you didn't wanna do fractions?" },
  { s: 16.55, e: 18.25, who: 'you',  text: 'It also makes toast.' },
  { s: 18.45, e: 20.00, who: 'you',  text: "Don't touch that setting." },
  { s: 20.50, e: 22.40, who: 'you',  text: 'Why are there five of me?' },
  { s: 22.85, e: 25.00, who: 'c2',   text: 'I made a guy to do the worksheet.' },
  { s: 25.55, e: 26.60, who: 'c5',   text: 'We all did.' },
  { s: 26.60, e: 29.80, who: 'c5',   text: 'I ran out of stickers, so I just did the worksheet.' },
  { s: 30.35, e: 31.60, who: 'you',  text: 'Fifty percent?' },
  { s: 31.60, e: 33.40, who: 'you',  text: 'I said one mistake.' },
  { s: 33.75, e: 36.25, who: 'c5',   text: 'I made it on question one and carried it through.' },
  { s: 36.35, e: 37.55, who: 'c5',   text: 'I showed my work.' },
  { s: 37.85, e: 38.80, who: 'mom',  text: 'Pizza!' },
  { s: 38.80, e: 41.95, who: 'mom',  text: 'Whoever unloaded the dishwasher gets the last slice.' },
  { s: 42.15, e: 44.30, who: 'you',  text: 'You did the dishwasher too?' },
  { s: 44.75, e: 45.45, who: 'c5',   text: 'Yeah.' },
  { s: 45.45, e: 48.80, who: 'c5',   text: "You kept walking past it saying, \"I'll do it in a sec.\"" },
  { s: 48.90, e: 51.10, who: 'c5',   text: 'I wanted to see how long a sec was.' },
  { s: 51.40, e: 52.60, who: 'you',  text: 'How long?' },
  { s: 53.00, e: 54.40, who: 'c5',   text: 'Since Thursday.' },
  { s: 54.65, e: 57.95, who: 'you',  text: "Mom, you know I'm your actual son, right?" },
  { s: 58.35, e: 61.30, who: 'mom',  text: 'Which one of you knows where the small lids go?' },
  { s: 61.95, e: 63.05, who: 'you',  text: 'I can learn.' },
  { s: 63.35, e: 65.45, who: 'mom',  text: "That's what I said on Thursday." },
];

function activeLine(t) {
  for (const L of LINES) {
    if (t >= L.s && t < L.e) return L;
  }
  return null;
}

function talkLevel(t, who) {
  const L = activeLine(t);
  if (!L || L.who !== who || !ENV.length) return 0;
  const idx = Math.min(ENV.length - 1, Math.max(0, Math.floor(t * ENV_FPS)));
  return ENV[idx] || 0;
}

// Color coding matching distinct hoodie colors so viewers INSTANTLY tell YOU vs CLONES apart!
const COL_YOU = '#3468a4'; // Cobalt blue
const COL_C2  = '#467d5e'; // Forest sage
const COL_C3  = '#6d5488'; // Muted plum
const COL_C4  = '#a16b3b'; // Warm rust
const COL_C5  = '#4d5866'; // Exhausted charcoal-slate!

function render(t) {
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  timeCard.style.opacity = '0';
  momTag.style.opacity = '0';
  const breath = Math.sin(t * 2.5) * 5;
  const active = activeLine(t);
  const momTalking = active && active.who === 'mom';

  // =========================================================================
  // ACT 1 (0.00 - 6.65s): KITCHEN TABLE COLD OPEN — #5 yanks pizza! (continuity fixed!)
  // =========================================================================
  if (t < 6.65) {
    // Punch-in tight onto deadpan #5 for "You can have the crust."
    const isCrustLine = t >= 5.45;
    const camZ = isCrustLine
      ? kf([[5.45, 1.08, 'back'], [5.80, 1.24, 'back'], [6.65, 1.26, 'io']], t)
      : kf([[0, 1.0, 'io'], [1.9, 1.06, 'io'], [5.45, 1.08, 'io']], t);
    const focusX = isCrustLine ? kf([[5.45, 540, 'out'], [5.80, 645, 'out']], t) : 540;
    const focusY = isCrustLine ? kf([[5.45, 960, 'out'], [5.80, 900, 'out']], t) : 960;
    const sh = impulseShake(t, 1.98, 16, 0.28, 65) + impulseShake(t, 5.58, 10, 0.22, 60);
    ctx.translate(W / 2 + sh, H / 2 + sh * 0.4); ctx.scale(camZ, camZ); ctx.translate(-focusX, -focusY);

    drawKitchenBackdrop(ctx, Math.sin(t * 0.5) * 10);

    // YOU reaches for pizza (left) — Clone #5 (grey hoodie, tired!) pulls plate away!
    const youReachX = kf([[0, 175, 'io'], [1.15, 290, 'out'], [2.05, 315, 'back'], [2.75, 165, 'io'], [6.65, 160, 'io']], t);
    const youReachY = kf([[0, 120, 'io'], [1.15, 145, 'out'], [2.05, 152, 'io'], [2.75, 125, 'io']], t);
    const c5PullX = kf([[0, -175, 'io'], [1.85, -175, 'in'], [2.25, -45, 'back'], [6.65, -40, 'io']], t);
    const plateX = kf([[0, 540, 'hold'], [1.88, 540, 'in'], [2.28, 695, 'back'], [6.65, 695, 'io']], t);

    drawClone(ctx, {
      x: 265, y: 1030 + breath * 0.5, scale: 0.90, hoodie: COL_YOU, seated: true, swayT: t,
      headRot: kf([[0, 0.04, 'io'], [2.1, 0.08, 'back'], [3.0, -0.04, 'io']], t),
      lHand: [-185, 120], rHand: [youReachX, youReachY], rHandMode: t < 2.2 ? 'grab' : 'open',
      eyeX: kf([[0, 6, 'io'], [2.1, 10, 'out'], [3.8, 4, 'io']], t),
      blink: autoBlink(t, 2.9, 0.4),
      mood: t < 1.95 ? 'neutral' : t < 5.4 ? 'annoyed' : 'shock',
      talk: talkLevel(t, 'you'),
    });

    // Continuity FIXED: Clone #5 (grey hoodie, sticker '5', tired eye bags!) owns the pizza!
    drawClone(ctx, {
      x: 815, y: 1030 + breath * 0.4, scale: 0.90, hoodie: COL_C5, sticker: '5', tired: true, seated: true, swayT: t + 1.1,
      headRot: kf([[0, -0.03, 'io'], [1.9, -0.06, 'back'], [5.5, -0.02, 'io']], t),
      lHand: [c5PullX, 145], lHandMode: 'grab', rHand: [185, 120],
      eyeX: -8,
      blink: autoBlink(t, 3.3, 1.2),
      mood: 'tired',
      talk: talkLevel(t, 'c5'),
    });

    drawKitchenTable(ctx, 1175);
    drawPizzaPlate(ctx, plateX, 1205, false, 1.0);
    drawPendantLight(ctx, t, 540, 290);

  // =========================================================================
  // ACT 2 (6.65 - 19.95s): BEDROOM — "15 MINUTES EARLIER" + Toaster-Cloner!
  // =========================================================================
  } else if (t < 19.95) {
    // Punch-in zoom + micro-shake right on "It also makes toast." & "Don't touch that setting."!
    const camZ = kf([
      [6.65, 0.96, 'io'],
      [12.0, 1.03, 'io'],
      [15.12, 1.04, 'out'],
      [15.42, 1.18, 'back'],
      [18.42, 1.14, 'out'],
      [18.72, 1.26, 'back'],
      [19.95, 1.22, 'io'],
    ], t);
    const focusX = kf([[6.65, 540, 'io'], [15.15, 540, 'out'], [15.48, 395, 'out'], [18.42, 395, 'out'], [18.75, 340, 'out']], t);
    const sh = impulseShake(t, 7.12, 11, 0.20, 66) + impulseShake(t, 15.22, 14, 0.26, 68) + impulseShake(t, 18.58, 12, 0.22, 62);
    ctx.translate(W / 2 + sh, H / 2 + sh * 0.4); ctx.scale(camZ, camZ); ctx.translate(-focusX, -960);

    if (t < 8.65) {
      timeCard.style.opacity = String(Math.min(1, (t - 6.65) * 4) * Math.min(1, (8.65 - t) * 3));
    }

    drawBedroomBackdrop(ctx, Math.sin(t * 0.55) * 14);

    // Sticker slap keyframe!
    const stickerScale = kf([[6.65, 0.0, 'hold'], [7.06, 0.0, 'out'], [7.22, 1.25, 'back'], [7.45, 1.0, 'io']], t);
    const slapX = kf([[6.65, 150, 'io'], [7.08, 395, 'back'], [7.65, 220, 'io'], [16.5, 180, 'io']], t);
    const slapY = kf([[6.65, 120, 'io'], [7.08, -20, 'back'], [7.65, 110, 'io'], [16.5, 95, 'io']], t);
    const toastPop = kf([[15.10, 0.0, 'hold'], [15.32, 1.0, 'elastic'], [18.0, 0.85, 'io'], [19.95, 0.85, 'hold']], t);

    // YOU standing on left gesturing at Clone #2 + Chrome Toaster-Cloner!
    drawClone(ctx, {
      x: 270, y: 1005 + breath * 0.5, scale: 0.86, hoodie: COL_YOU, seated: false, swayT: t,
      headRot: kf([[6.65, 0.02, 'io'], [16.5, -0.06, 'back']], t),
      lHand: [-185, 115], rHand: [slapX, slapY],
      rHandMode: t > 18.2 ? 'point' : 'open',
      eyeX: t > 15.2 && t < 18.0 ? -8 : 8,
      blink: autoBlink(t, 2.8, 0.6),
      mood: t < 12 ? 'neutral' : t < 16.5 ? 'smug' : 'annoyed',
      talk: talkLevel(t, 'you'),
    });

    // Clone #2 standing on right getting stickered "2" & holding laptop!
    drawClone(ctx, {
      x: 790, y: 1005 + breath * 0.4, scale: 0.86, hoodie: COL_C2,
      sticker: stickerScale > 0.05 ? '2' : null, stickerScale,
      seated: false, swayT: t + 0.9,
      headRot: kf([[12.0, -0.08, 'back'], [16.5, -0.02, 'io']], t),
      lHand: [-200, 128], rHand: [175, 115],
      eyeX: -8,
      blink: autoBlink(t, 3.1, 1.5),
      mood: t < 12 ? 'deadpan' : 'annoyed',
      talk: talkLevel(t, 'c2'),
    });

    // Draw grounded bedroom desk AFTER characters, then toaster & laptop cleanly on top!
    drawBedroomDeskFront(ctx, 1165);
    drawToasterCloner(ctx, t, 178, 1218, 0.90, 1.0, toastPop);
    drawLaptop(ctx, 565, 1245, 0.92, false);
    drawPendantLight(ctx, t, 540, 260, 0.24, '180,226,255');

  // =========================================================================
  // ACT 3 (19.95 - 37.65s): BEDROOM — 5 CLONES + "50%" LAPTOP REVEAL!
  // =========================================================================
  } else if (t < 37.65) {
    const isGradeShot = t >= 30.25 && t < 33.65;

    if (isGradeShot) {
      // Punch-in tight onto glowing laptop showing 50%!!
      const camZ = kf([[30.25, 1.68, 'back'], [33.65, 1.82, 'io']], t);
      const sh = impulseShake(t, 30.28, 16, 0.35, 68);
      ctx.translate(W / 2 + sh, H / 2); ctx.scale(camZ, camZ); ctx.translate(-W / 2, -H / 2 - 140);
      drawBedroomBackdrop(ctx, 0);
      drawBedroomDeskFront(ctx, 1165);
      drawToasterCloner(ctx, t, 165, 1218, 0.85, 0.9, 0.7);
      drawLaptop(ctx, 540, 1235, 1.25, true);
      drawPendantLight(ctx, t, 540, 260, 0.22, '255,120,110');
    } else {
      const camZ = kf([[19.95, 0.92, 'io'], [20.15, 1.03, 'back'], [25.6, 1.05, 'io'], [34.0, 1.10, 'io']], t);
      const sh = impulseShake(t, 20.05, 15, 0.30, 62);
      ctx.translate(W / 2 + sh, H / 2 + sh * 0.4); ctx.scale(camZ, camZ); ctx.translate(-W / 2, -H / 2);
      drawBedroomBackdrop(ctx, Math.sin(t * 0.45) * 10);

      // Back crowd: Clone #3 & Clone #4 peering awkwardly behind!
      drawClone(ctx, {
        x: 420, y: 880 + Math.sin(t * 2.2) * 3, scale: 0.62, hoodie: COL_C3, sticker: '3',
        seated: false, swayT: t + 0.5, blink: autoBlink(t, 3.0, 0.3), mood: 'deadpan',
      });
      drawClone(ctx, {
        x: 640, y: 880 + Math.sin(t * 2.4 + 1) * 3, scale: 0.62, hoodie: COL_C4, sticker: '4',
        seated: false, swayT: t + 1.4, blink: autoBlink(t, 3.4, 1.0), mood: 'neutral',
      });

      // Front row: YOU (left), Clone #2 (mid-left), Clone #5 (exhausted hero right!)
      drawClone(ctx, {
        x: 185, y: 1020 + breath * 0.5, scale: 0.78, hoodie: COL_YOU, seated: false, swayT: t,
        rHand: [t < 22.4 ? 225 : 175, t < 22.4 ? -45 : 115],
        rHandMode: t < 22.4 ? 'point' : 'open',
        blink: autoBlink(t, 2.7, 0.8),
        mood: t < 22.4 ? 'shock' : 'annoyed',
        sweat: t > 20.5 && t < 25.0 ? 0.9 : 0,
        talk: talkLevel(t, 'you'),
      });
      drawClone(ctx, {
        x: 495, y: 1020 + breath * 0.4, scale: 0.76, hoodie: COL_C2, sticker: '2', seated: false, swayT: t + 0.7,
        rHand: [200, 12], rHandMode: 'point',
        blink: autoBlink(t, 3.2, 1.7),
        mood: 'deadpan',
        talk: talkLevel(t, 'c2'),
      });
      // CLONE #5 — dark under-eye bags, slouched, exhausted legend!
      drawClone(ctx, {
        x: 845, y: 1020 + breath * 0.3, scale: 0.82, hoodie: COL_C5, sticker: '5', tired: true,
        seated: false, swayT: t + 1.8,
        lHand: [-180, 118], rHand: [165, 118],
        blink: autoBlink(t, 4.2, 0.2),
        mood: 'tired',
        talk: talkLevel(t, 'c5'),
      });

      drawBedroomDeskFront(ctx, 1165);
      drawToasterCloner(ctx, t, 152, 1218, 0.72, 1.0, 0.65);
      drawLaptop(ctx, 560, 1245, 0.86, t > 30.25);
      drawPendantLight(ctx, t, 540, 260, 0.24, '255,212,140');
    }

  // =========================================================================
  // ACT 4 (37.65 - 54.40s): ALL 4 CLONES POINT AT #5! -> "Since Thursday."
  // =========================================================================
  } else if (t < 54.40) {
    // Hard punch-in zoom right onto deadpan #5 on "Since Thursday."!
    const isThurs = t >= 52.85;
    const camZ = isThurs
      ? kf([[52.85, 1.06, 'out'], [53.20, 1.30, 'back'], [54.40, 1.33, 'io']], t)
      : kf([[37.65, 0.94, 'io'], [41.7, 1.0, 'io'], [42.05, 1.10, 'back'], [52.85, 1.06, 'io']], t);
    const focusX = isThurs ? kf([[52.85, 540, 'out'], [53.20, 660, 'out']], t) : 540;
    const focusY = isThurs ? kf([[52.85, 960, 'out'], [53.20, 915, 'out']], t) : 960;
    const sh = impulseShake(t, 41.78, 13, 0.24, 64) + impulseShake(t, 53.16, 15, 0.28, 66);
    const pointSnap = t >= 41.75;
    ctx.translate(W / 2 + sh, H / 2 + sh * 0.4); ctx.scale(camZ, camZ); ctx.translate(-focusX, -focusY);

    drawKitchenBackdrop(ctx, Math.sin(t * 0.4) * 10);

    // Back pointing clones (#3, #4, #2!) all snap-point simultaneously at #5!
    const pAngle = pointSnap ? -58 : 112;
    const pX = pointSnap ? 245 : 165;
    drawClone(ctx, {
      x: 155, y: 950, scale: 0.66, hoodie: COL_C3, sticker: '3', seated: false, swayT: t,
      rHand: [pX, pAngle], rHandMode: pointSnap ? 'point' : 'open', blink: autoBlink(t, 3.0, 0.4), mood: 'deadpan',
    });
    drawClone(ctx, {
      x: 365, y: 950, scale: 0.66, hoodie: COL_C4, sticker: '4', seated: false, swayT: t + 0.8,
      rHand: [pX, pAngle], rHandMode: pointSnap ? 'point' : 'open', blink: autoBlink(t, 3.5, 1.1), mood: 'deadpan',
    });
    drawClone(ctx, {
      x: 565, y: 950, scale: 0.66, hoodie: COL_C2, sticker: '2', seated: false, swayT: t + 1.5,
      rHand: [pX, pAngle], rHandMode: pointSnap ? 'point' : 'open', blink: autoBlink(t, 2.9, 0.9), mood: 'smug',
    });

    // YOU confronting #5
    drawClone(ctx, {
      x: 245, y: 1050 + breath * 0.4, scale: 0.84, hoodie: COL_YOU, seated: false, swayT: t + 0.3,
      rHand: [pointSnap ? 255 : 185, pointSnap ? 22 : 118],
      rHandMode: pointSnap ? 'point' : 'open',
      blink: autoBlink(t, 3.1, 0.5),
      mood: t > 52.8 ? 'shock' : 'annoyed',
      sweat: t > 53.0 ? 1.0 : 0,
      talk: talkLevel(t, 'you'),
    });

    // CLONE #5 deadpan stone-cold legend ("Since Thursday.")
    drawClone(ctx, {
      x: 830, y: 1045 + breath * 0.25, scale: 0.88, hoodie: COL_C5, sticker: '5', tired: true,
      seated: false, swayT: t + 2.0,
      blink: autoBlink(t, 4.5, 0.7),
      mood: 'tired',
      talk: talkLevel(t, 'c5'),
    });

    drawKitchenTable(ctx, 1210);
    drawPizzaPlate(ctx, 560, 1245, false, 0.92);
    drawPendantLight(ctx, t, 540, 290);

  // =========================================================================
  // ACT 5 (54.40 - 67.03s): SMALL-LIDS DRAWER + CRUST TEAR + HARD CUT!
  // =========================================================================
  } else {
    const isDrawerShot = t >= 58.35 && t < 61.95;

    if (isDrawerShot) {
      // #5 effortlessly opens the small-lids drawer without even looking!
      const openP = kf([[60.85, 0.0, 'hold'], [61.32, 1.0, 'back'], [61.95, 1.0, 'hold']], t);
      const dSh = impulseShake(t, 61.32, 10, 0.22, 66);
      ctx.translate(dSh, dSh * 0.4);
      drawLidsDrawerCounter(ctx, openP, t);
      drawClone(ctx, {
        x: 340, y: 1040, scale: 0.86, hoodie: COL_C5, sticker: '5', tired: true,
        seated: false, swayT: t,
        rHand: [kf([[58.35, 180, 'io'], [60.85, 310, 'out'], [61.32, 375, 'back']], t), kf([[58.35, 118, 'io'], [60.85, -148, 'out'], [61.32, -28, 'back']], t)],
        rHandMode: 'grab',
        eyeX: -6, // literally not even looking!
        blink: autoBlink(t, 4.0, 0.5),
        mood: 'tired',
      });
      drawPendantLight(ctx, t, 540, 250, 0.20);
    } else {
      // Final table showdown — punch-in on "I can learn." + crisp shake on crust rip!
      const isLearn = t >= 61.95 && t < 63.35;
      const camZ = isLearn
        ? kf([[61.95, 1.06, 'out'], [62.18, 1.28, 'back'], [63.35, 1.26, 'io']], t)
        : kf([[54.4, 1.0, 'io'], [63.35, 1.16, 'out'], [65.35, 1.08, 'io'], [66.6, 1.18, 'io']], t);
      const focusX = isLearn ? kf([[61.95, 540, 'out'], [62.18, 345, 'out']], t) : 540;
      const focusY = isLearn ? kf([[61.95, 960, 'out'], [62.18, 910, 'out']], t) : 960;
      const sh = impulseShake(t, 54.55, 14, 0.24, 65) + impulseShake(t, 62.08, 12, 0.22, 62) + impulseShake(t, 65.28, 14, 0.24, 68);
      ctx.translate(W / 2 + sh, H / 2 + sh * 0.4); ctx.scale(camZ, camZ); ctx.translate(-focusX, -focusY);

      drawKitchenBackdrop(ctx, 0);

      const plateX = kf([[54.4, 540, 'hold'], [54.65, 540, 'in'], [55.0, 695, 'back']], t);
      const youPull = kf([[61.4, 240, 'io'], [62.2, 140, 'io'], [65.3, 185, 'io']], t);
      const c5GiveX = kf([[64.8, -170, 'io'], [65.72, -355, 'back'], [66.4, -220, 'io']], t);
      const crustTorn = t >= 65.28;

      drawClone(ctx, {
        x: 265, y: 1030 + breath * 0.4, scale: 0.90, hoodie: COL_YOU, seated: true, swayT: t,
        rHand: [youPull, 138], rHandMode: 'open',
        blink: autoBlink(t, 2.8, 0.3),
        mood: t > 63.3 ? 'deadpan' : 'plead',
        sweat: t > 62.0 && t < 64.5 ? 0.9 : 0,
        talk: talkLevel(t, 'you'),
      });

      drawClone(ctx, {
        x: 815, y: 1030 + breath * 0.3, scale: 0.90, hoodie: COL_C5, sticker: '5', tired: true,
        seated: true, swayT: t + 1.4,
        lHand: [c5GiveX, 132], lHandMode: 'grab',
        blink: autoBlink(t, 4.1, 0.8),
        mood: 'tired',
        talk: talkLevel(t, 'c5'),
      });

      drawKitchenTable(ctx, 1175);
      drawPizzaPlate(ctx, plateX, 1205, crustTorn, 1.0);
      if (crustTorn) {
        const cx = lerp(695, 430, clamp01((t - 65.28) / 0.50));
        const cy = lerp(1185, 1152, clamp01((t - 65.28) / 0.50));
        drawCrustPiece(ctx, cx, cy, lerp(0.15, -0.1, clamp01((t - 65.28) / 0.5)));
      }
      drawPendantLight(ctx, t, 540, 290);
    }

    // Crisp hard cut to black on final 0.18s!
    if (t >= 66.85) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#07080a';
      ctx.fillRect(0, 0, W, H);
    }
  }

  ctx.restore();
  drawFilmGrain(ctx, t);

  // Off-camera Mom subtle speaker pill badge!
  momTag.style.opacity = momTalking ? '1' : '0';

  // Synced IG-safe bold outlined caption!
  if (active && t < 66.80) {
    const pop = EASINGS.back(clamp01((t - active.s) / 0.11));
    capEl.textContent = active.text;
    capEl.style.color = active.who === 'mom' ? '#ffd9df' : active.who === 'c5' ? '#d4e2f2' : '#ffffff';
    capEl.style.transform = `scale(${lerp(0.86, 1.0, Math.min(1.06, pop)).toFixed(3)})`;
  } else {
    capEl.textContent = '';
  }
}

window.__DURATION__ = DURATION;
window.__READY__ = false;
window.__renderAtTime = (t) => { render(t); return true; };

fetch('./assets/audio/envelope.json')
  .then((r) => r.json())
  .then((data) => {
    ENV = data.env || [];
    ENV_FPS = data.fps || 60;
    render(0.5);
    window.__READY__ = true;
    if (new URLSearchParams(window.location.search).get('capture') !== '1') {
      const hud = document.getElementById('hud');
      hud.style.display = 'block';
      const t0 = performance.now();
      const loop = (now) => {
        const t = ((now - t0) / 1000) % DURATION;
        render(t);
        hud.textContent = `EP. 1 Clone — ${t.toFixed(2)}s / ${DURATION.toFixed(1)}s`;
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }
  })
  .catch(() => {
    render(0.5);
    window.__READY__ = true;
  });
