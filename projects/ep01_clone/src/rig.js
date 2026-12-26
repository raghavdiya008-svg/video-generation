/**
 * Tactile Rick's Clips Character Rig — YOU + Clones (#2, #3, #4, #5)
 * Features: clay-shaded oval head, warm rim highlight, knit hoodie w/ swaying drawstrings,
 * masking-tape number stickers, tired under-eye bags on #5, IK bezier limbs, expressive hands,
 * blinking eyelids, pupil darts, brow acting & REAL AUDIO-DRIVEN LIP-SYNC!
 */
import { clamp01, solveIK } from './keyframes.js';

const INK = '#1c1614';

function drawLimb(ctx, x0, y0, x1, y1, len1, len2, bendDir, thick, color) {
  const j = solveIK(x0, y0, x1, y1, len1, len2, bendDir);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = thick + 10;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(j.x, j.y, x1, y1); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = thick;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(j.x, j.y, x1, y1); ctx.stroke();
}

function drawHand(ctx, hx, hy, mode = 'open', angle = 0) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(angle);
  ctx.fillStyle = '#2c2420'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
  if (mode === 'point') {
    ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 15; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(8, -2); ctx.lineTo(36, -6); ctx.stroke();
    ctx.strokeStyle = '#2c2420'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(8, -2); ctx.lineTo(36, -6); ctx.stroke();
  } else if (mode === 'grab') {
    ctx.beginPath(); ctx.ellipse(0, 0, 21, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

/**
 * Draw YOU or any Clone (#2/#3/#4/#5)
 * opt = {
 *   x, y, scale, flipX, sx, sy, rot,
 *   hoodie: '#3567a2', sticker: null | '2' | '3' | '4' | '5',
 *   tired: false (gives #5 hilarious deadpan eye bags & slouched vibe!),
 *   headX, headY, headRot, swayT,
 *   lHand: [dx,dy], rHand: [dx,dy], lHandMode, rHandMode, lHandRot, rHandRot, armBendL, armBendR,
 *   seated: true,
 *   blink: 0..1, browL, browR, browY, eyeX, eyeY, eyeWide: 0..1,
 *   talk: 0..1 (from live audio RMS envelope!),
 *   mood: 'neutral' | 'annoyed' | 'smug' | 'deadpan' | 'shock' | 'plead' | 'tired',
 *   sweat: 0..1, alpha: 1
 * }
 */
export function drawClone(ctx, opt) {
  const x = opt.x ?? 540, y = opt.y ?? 1080;
  const sc = opt.scale ?? 1.0;
  const fx = opt.flipX ? -1 : 1;
  const hoodie = opt.hoodie ?? '#3a6ea5';
  const tired = !!opt.tired;
  const swayT = opt.swayT ?? 0;

  ctx.save();
  ctx.globalAlpha = opt.alpha ?? 1;
  ctx.translate(x, y);
  ctx.rotate(opt.rot ?? 0);
  ctx.scale(sc * fx * (opt.sx ?? 1), sc * (opt.sy ?? 1));

  // Legs (if standing, extend below torso!)
  if (!opt.seated) {
    drawLimb(ctx, -58, 128, -72, 345, 118, 122, -1, 18, '#2b2320');
    drawLimb(ctx,  58, 128,  72, 345, 118, 122,  1, 18, '#2b2320');
    for (const [fxp, dir] of [[-72, -1], [72, 1]]) {
      ctx.fillStyle = '#241e1b'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.ellipse(fxp + dir * 12, 352, 30, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
  } else {
    drawLimb(ctx, -60, 124, -108, 290, 110, 110, -1, 17, '#2b2320');
    drawLimb(ctx,  60, 124,  108, 290, 110, 110,  1, 17, '#2b2320');
  }

  // Back arm drawn behind torso if opted
  const lHand = opt.lHand ?? [-195, 110];
  const rHand = opt.rHand ?? [ 195, 110];
  if (opt.backArmL) {
    drawLimb(ctx, -96, -54, lHand[0], lHand[1], 145, 145, opt.armBendL ?? -1, 16, '#2b2320');
    drawHand(ctx, lHand[0], lHand[1], opt.lHandMode, opt.lHandRot ?? 0);
  }

  // ---- OVERSIZED COZY KNIT HOODIE TORSO ----
  const slouch = tired ? 10 : 0;
  ctx.save();
  ctx.translate(0, slouch);
  // Hoodie shoulder shadow / rim
  const tg = ctx.createRadialGradient(-34, -46, 16, 0, 20, 185);
  tg.addColorStop(0.0, '#ffffff');
  tg.addColorStop(0.28, hoodie);
  tg.addColorStop(1.0, '#161b22');

  ctx.fillStyle = hoodie; ctx.strokeStyle = INK; ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(-114, -108, 228, 258, 98);
  ctx.fill();
  ctx.stroke();

  // Soft 3D shading overlay inside hoodie
  ctx.save();
  ctx.beginPath(); ctx.roundRect(-114, -108, 228, 258, 98); ctx.clip();
  ctx.globalAlpha = 0.34;
  ctx.fillStyle = tg;
  ctx.fillRect(-120, -115, 240, 270);
  // Warm side rim highlight
  ctx.strokeStyle = 'rgba(255,228,175,0.45)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(-104, -70); ctx.quadraticCurveTo(-116, 20, -96, 120); ctx.stroke();
  ctx.restore();

  // Hood collar bunch around neck
  ctx.fillStyle = hoodie; ctx.strokeStyle = INK; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(0, -102, 74, 24, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Kangaroo pocket
  ctx.strokeStyle = 'rgba(0,0,0,0.34)'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-64, 58); ctx.lineTo(64, 58);
  ctx.lineTo(76, 122); ctx.lineTo(-76, 122); ctx.closePath();
  ctx.stroke();

  // Swaying secondary-motion drawstrings!
  const ds = Math.sin(swayT * 2.8) * 7 + (opt.headRot ?? 0) * 18;
  ctx.strokeStyle = '#efe8db'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-22, -88); ctx.quadraticCurveTo(-24 + ds * 0.4, -38, -22 + ds, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo( 22, -88); ctx.quadraticCurveTo( 24 + ds * 0.4, -38,  22 + ds,  6); ctx.stroke();

  // Handwritten masking-tape CLONE NUMBER STICKER ("2", "3", "4", "5"!)
  if (opt.sticker) {
    ctx.save();
    ctx.translate(22, -16);
    ctx.rotate(opt.stickerRot ?? -0.10);
    ctx.scale(opt.stickerScale ?? 1.0, opt.stickerScale ?? 1.0);
    // Slight shadow
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(-38 + 4, -44 + 5, 76, 88);
    // Yellowish torn masking tape!
    ctx.fillStyle = '#f2e4b0'; ctx.strokeStyle = '#8b7a4a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-38, -44, 76, 88, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1d1917';
    ctx.font = '900 58px "Comic Sans MS", "Montserrat", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(opt.sticker, 0, 22);
    ctx.restore();
  }
  ctx.restore();

  // Front arms (curved natural 2-bone IK!)
  if (!opt.backArmL) {
    drawLimb(ctx, -96, -54 + slouch, lHand[0], lHand[1], 148, 148, opt.armBendL ?? -1, 16, '#2b2320');
    drawHand(ctx, lHand[0], lHand[1], opt.lHandMode, opt.lHandRot ?? 0);
  }
  drawLimb(ctx, 96, -54 + slouch, rHand[0], rHand[1], 148, 148, opt.armBendR ?? 1, 16, '#2b2320');
  drawHand(ctx, rHand[0], rHand[1], opt.rHandMode, opt.rHandRot ?? 0);

  // ---- HEAD GROUP (clay-shaded oval + rim light + hair bounce!) ----
  ctx.save();
  ctx.translate(opt.headX ?? 0, -246 + slouch + (opt.headY ?? 0));
  ctx.rotate(opt.headRot ?? 0);

  // Ears
  for (const sx of [-166, 166]) {
    ctx.fillStyle = '#e7cfb0'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.ellipse(sx, 10, 26, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  // Smooth matte warm clay oval head
  const hg = ctx.createRadialGradient(-44, -54, 18, 0, 0, 198);
  hg.addColorStop(0.0, '#fff2df');
  hg.addColorStop(0.58, '#efd7ba');
  hg.addColorStop(1.0, '#c2a482');
  ctx.fillStyle = hg; ctx.strokeStyle = INK; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.ellipse(0, 0, 170, 154, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

  // Warm rim highlight along cheek/crown edge
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, 169, 153, 0, 0, Math.PI * 2); ctx.clip();
  ctx.strokeStyle = 'rgba(255,232,180,0.48)'; ctx.lineWidth = 12;
  ctx.beginPath(); ctx.arc(0, 0, 158, -Math.PI * 0.85, -Math.PI * 0.42); ctx.stroke();

  // Rosy cheek blush
  ctx.fillStyle = 'rgba(222,124,112,0.22)';
  ctx.beginPath(); ctx.ellipse(-94, 42, 30, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse( 94, 42, 30, 18, 0, 0, Math.PI * 2); ctx.fill();

  // Sculpted chestnut-brown messy parted hair!
  const hairShift = Math.sin(swayT * 2.2) * 3;
  const hGrad = ctx.createLinearGradient(0, -162, 0, -40);
  hGrad.addColorStop(0, '#7c5539'); hGrad.addColorStop(1, '#3d2517');
  ctx.fillStyle = hGrad; ctx.strokeStyle = INK; ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(-182, -16);
  ctx.quadraticCurveTo(-124, -92 + hairShift, -32, -80);
  ctx.quadraticCurveTo(-8, -112, 12, -90);
  ctx.quadraticCurveTo(96, -116 - hairShift, 182, -26);
  ctx.lineTo(182, -184); ctx.lineTo(-182, -184); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(32,18,10,0.46)'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-10, -152); ctx.quadraticCurveTo(-24, -114, -32, -82);
  ctx.moveTo(32, -150); ctx.quadraticCurveTo(78, -116, 118, -70);
  ctx.moveTo(-58, -148); ctx.quadraticCurveTo(-96, -112, -134, -64);
  ctx.stroke();
  ctx.restore();

  // Hilarious tired under-eye bags on Clone #5 (did the worksheet AND dishwasher!)
  if (tired) {
    ctx.strokeStyle = 'rgba(110,82,78,0.62)'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(-64, 24, 24, 0.25, Math.PI - 0.25); ctx.stroke();
    ctx.beginPath(); ctx.arc( 64, 24, 24, 0.25, Math.PI - 0.25); ctx.stroke();
  }

  // ---- EYES + BROWS ----
  const blink = clamp01(opt.blink ?? 0);
  const wide = opt.eyeWide ?? 0;
  const ex = (opt.eyeX ?? 0) * fx; // un-mirror gaze direction cleanly!
  const ey = opt.eyeY ?? 0;
  const mood = opt.mood ?? 'neutral';

  for (const [side, ox] of [[-1, -64], [1, 64]]) {
    ctx.save();
    ctx.translate(ox, 8);
    if (blink > 0.72) {
      ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-24, 2); ctx.quadraticCurveTo(0, 12, 24, 2); ctx.stroke();
    } else {
      const openH = (1 - blink * 0.85) * (tired ? 0.62 : 1.0);
      if (wide > 0.25 || mood === 'shock' || mood === 'plead') {
        const rad = 26 + wide * 10;
        ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.ellipse(0, 0, rad, rad * openH, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#151213';
        ctx.beginPath(); ctx.arc(ex, ey, 8.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(ex - 3, ey - 3, 3.2, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = INK;
        ctx.beginPath(); ctx.ellipse(ex, ey, 14, 16 * openH, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath(); ctx.arc(ex - 4, ey - 5, 4.2, 0, Math.PI * 2); ctx.fill();
        // Flat tired upper eyelid cut!
        if (tired || mood === 'deadpan' || mood === 'smug') {
          ctx.strokeStyle = INK; ctx.lineWidth = 8;
          ctx.beginPath(); ctx.moveTo(-22, -10); ctx.lineTo(22, -10); ctx.stroke();
        }
      }
    }
    ctx.restore();

    // Brows
    let bRot = side < 0 ? (opt.browL ?? 0) : (opt.browR ?? 0);
    let bY = -42 + (opt.browY ?? 0);
    if (mood === 'annoyed') { bRot += side * -0.26; bY += 6; }
    else if (mood === 'plead') { bRot += side * 0.28; bY -= 6; }
    else if (mood === 'shock') { bY -= 16; }
    else if (mood === 'smug') { bRot += side < 0 ? 0.16 : -0.22; }
    ctx.save();
    ctx.translate(ox, bY);
    ctx.rotate(bRot);
    ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-24, 0); ctx.lineTo(24, 0); ctx.stroke();
    ctx.restore();
  }

  // ---- AUDIO-DRIVEN LIP-SYNC MOUTH ----
  const talk = clamp01(opt.talk ?? 0);
  ctx.save();
  ctx.translate(0, 74);
  ctx.strokeStyle = INK; ctx.lineWidth = 8.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (talk > 0.12) {
    // Dynamic mouth opening driven strictly by uploaded voice RMS!
    const mw = 24 + talk * 18;
    const mh = 8 + talk * 28;
    ctx.fillStyle = '#331618';
    ctx.beginPath();
    ctx.ellipse(0, 4, mw, mh, 0, 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
    if (talk > 0.35) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-mw * 0.55, 4 - mh + 3, mw * 1.1, Math.min(10, mh * 0.4));
    }
    ctx.fillStyle = '#df6c76';
    ctx.beginPath(); ctx.ellipse(0, 4 + mh * 0.52, mw * 0.45, Math.max(4, mh * 0.28), 0, 0, Math.PI * 2); ctx.fill();
  } else if (mood === 'smug') {
    ctx.beginPath(); ctx.moveTo(-26, 4); ctx.quadraticCurveTo(10, 14, 30, -8); ctx.stroke();
  } else if (mood === 'annoyed' || mood === 'tired') {
    ctx.beginPath(); ctx.moveTo(-24, 8); ctx.quadraticCurveTo(0, -4, 24, 8); ctx.stroke();
  } else if (mood === 'shock') {
    ctx.fillStyle = '#2c1416';
    ctx.beginPath(); ctx.ellipse(0, 4, 20, 26, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  } else if (mood === 'plead') {
    ctx.beginPath(); ctx.moveTo(-26, 8); ctx.quadraticCurveTo(0, -8, 26, 8); ctx.stroke();
  } else if (mood === 'deadpan') {
    ctx.beginPath(); ctx.moveTo(-24, 4); ctx.lineTo(24, 4); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(-20, 2); ctx.quadraticCurveTo(0, 10, 20, 2); ctx.stroke();
  }
  ctx.restore();

  // Sweat drop
  if ((opt.sweat ?? 0) > 0.05) {
    ctx.save();
    ctx.globalAlpha = opt.sweat;
    ctx.translate(120, -28);
    ctx.fillStyle = '#8ee6ff'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.quadraticCurveTo(15, 6, 0, 18); ctx.quadraticCurveTo(-15, 6, 0, -20); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();
}
