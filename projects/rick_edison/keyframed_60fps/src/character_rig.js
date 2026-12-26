/**
 * Articulated Keyframe-Driven Stickman Rig (Hero & Thomas Edison!)
 * Supports full joint animation, squash-and-stretch, blinks, pupil tracking,
 * morphing mouths, hair follow-through, AND translucent X-ray brain mode!
 */
import { clamp01, lerp } from './keyframes.js';

const INK = '#1d1714';

function solveTwoBoneIK(x0, y0, x1, y1, len1, len2, bendDir = 1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const d = Math.max(0.001, Math.min(len1 + len2 - 0.5, Math.hypot(dx, dy)));
  const a = (len1 * len1 - len2 * len2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, len1 * len1 - a * a));
  const mx = x0 + (a * dx) / d;
  const my = y0 + (a * dy) / d;
  return {
    x: mx + (bendDir * h * -dy) / d,
    y: my + (bendDir * h * dx) / d,
  };
}

function drawLimb(ctx, x0, y0, x1, y1, len1, len2, bendDir, thickness, color, outline = true) {
  const j = solveTwoBoneIK(x0, y0, x1, y1, len1, len2, bendDir);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (outline) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = thickness + 10;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(j.x, j.y, x1, y1); ctx.stroke();
  }
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(j.x, j.y, x1, y1); ctx.stroke();
  return j;
}

/**
 * Draw the complete articulated character!
 * pose = {
 *   cx, cy, scale, rot, sx, sy,
 *   headX, headY, headRot,
 *   lHand: [x,y], rHand: [x,y], lFoot: [x,y], rFoot: [x,y], // world offsets from (cx,cy)
 *   armBendL, armBendR,
 *   role: 'hero' | 'edison',
 *   blink: 0..1 (1 = closed), winkRight: 0..1,
 *   browL: rad, browR: rad, browY: px,
 *   eyeX, eyeY: pupil offset, eyeGlow: 0..1, eyeWide: 0..1,
 *   mouth: 'smile' | 'smug' | 'frown' | 'wavy' | 'shockO' | 'grin' | 'calm' | 'focused',
 *   sweat: 0..1,
 *   xray: 0..1, pulseT: -1..1, switchOn: 0..1
 * }
 */
export function drawStickman(ctx, pose) {
  const isEdison = pose.role === 'edison';
  const sc = pose.scale ?? 1.0;
  const cx = pose.cx ?? 540;
  const cy = pose.cy ?? 1080;
  const isXray = (pose.xray ?? 0) > 0.5;
  const limbCol = isXray ? 'rgba(130, 232, 255, 0.85)' : '#2b2320';

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(pose.rot ?? 0);
  ctx.scale(sc * (pose.sx ?? 1.0), sc * (pose.sy ?? 1.0));

  // Legs (relative to hip at y = +125)
  const lFoot = pose.lFoot ?? [-112, 365];
  const rFoot = pose.rFoot ?? [ 112, 365];
  drawLimb(ctx, -64, 118, lFoot[0], lFoot[1], 148, 162, -1, 18, limbCol, !isXray);
  drawLimb(ctx,  64, 118, rFoot[0], rFoot[1], 148, 162,  1, 18, limbCol, !isXray);
  // Stylized rounded feet
  for (const [fx, fy, dir] of [[lFoot[0], lFoot[1], -1], [rFoot[0], rFoot[1], 1]]) {
    ctx.fillStyle = limbCol;
    ctx.strokeStyle = INK; ctx.lineWidth = isXray ? 0 : 4;
    ctx.beginPath(); ctx.ellipse(fx + dir * 10, fy + 8, 28, 16, 0, 0, Math.PI * 2); ctx.fill();
    if (!isXray) ctx.stroke();
  }

  // Torso (rounded pill sweater or Edison Victorian waistcoat!)
  const torsoCol = isXray ? 'rgba(65, 198, 255, 0.42)' : (isEdison ? '#2a2625' : '#3567a2');
  ctx.save();
  if (isXray) {
    ctx.strokeStyle = '#92eeff'; ctx.lineWidth = 6;
    ctx.shadowColor = '#4de2ff'; ctx.shadowBlur = 22;
  } else {
    ctx.strokeStyle = INK; ctx.lineWidth = 8;
  }
  ctx.fillStyle = torsoCol;
  ctx.beginPath();
  ctx.roundRect(-114, -108, 228, 260, 108);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  if (!isXray) {
    // Soft knit shading + warm rim highlight on torso
    const tg = ctx.createRadialGradient(-34, -36, 18, 0, 20, 180);
    tg.addColorStop(0, 'rgba(255,240,210,0.22)');
    tg.addColorStop(0.65, 'rgba(0,0,0,0)');
    tg.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = tg;
    ctx.beginPath(); ctx.roundRect(-114, -108, 228, 260, 108); ctx.fill();

    if (isEdison) {
      // Cream shirt V + black bow tie + brass waistcoat buttons
      ctx.fillStyle = '#f2ead9'; ctx.strokeStyle = INK; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-42, -98); ctx.lineTo(42, -98); ctx.lineTo(0, -4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#1b1716';
      ctx.beginPath(); ctx.roundRect(-28, -96, 56, 20, 6); ctx.fill();
      ctx.fillStyle = '#d4aa52';
      for (const by of [24, 64, 104]) {
        ctx.beginPath(); ctx.arc(0, by, 7, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else {
    // Glowing X-ray spine + ribs + fiber-optic nerve path!
    ctx.save();
    ctx.strokeStyle = 'rgba(200,248,255,0.6)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -90); ctx.lineTo(0, 128); ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const ry = -50 + i * 32;
      ctx.beginPath(); ctx.moveTo(-54, ry); ctx.quadraticCurveTo(0, ry - 12, 54, ry); ctx.stroke();
    }
    // Glowing golden electrical pulse path down spine to hands!
    const pT = pose.pulseT ?? -1;
    if (pT >= 0 && pT <= 1) {
      const lH = pose.lHand ?? [-240, 110];
      const py = lerp(-175, 40, Math.min(1, pT * 1.4));
      const px = lerp(0, lH[0] * 0.55, Math.max(0, (pT - 0.35) / 0.65));
      ctx.fillStyle = '#fff5b0';
      ctx.shadowColor = '#ffd447'; ctx.shadowBlur = 24;
      ctx.beginPath(); ctx.arc(px, py, 16, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-px, py, 16, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  // Arms! (connected cleanly from shoulders to target hand positions)
  const lHand = pose.lHand ?? [-240, 115];
  const rHand = pose.rHand ?? [ 240, 115];
  drawLimb(ctx, -98, -56, lHand[0], lHand[1], 145, 140, pose.armBendL ?? -1, 16, limbCol, !isXray);
  drawLimb(ctx,  98, -56, rHand[0], rHand[1], 145, 140, pose.armBendR ??  1, 16, limbCol, !isXray);
  for (const [hx, hy] of [lHand, rHand]) {
    ctx.fillStyle = limbCol;
    ctx.strokeStyle = INK; ctx.lineWidth = isXray ? 0 : 4;
    ctx.beginPath(); ctx.arc(hx, hy, 19, 0, Math.PI * 2); ctx.fill();
    if (!isXray) ctx.stroke();
  }

  // HEAD GROUP
  ctx.save();
  ctx.translate(pose.headX ?? 0, -258 + (pose.headY ?? 0));
  ctx.rotate(pose.headRot ?? 0);

  if (isXray) {
    // Translucent cyan glass skull + sculpted pink brain + glowing switch box!
    ctx.save();
    ctx.fillStyle = 'rgba(65, 198, 255, 0.36)';
    ctx.strokeStyle = '#92eeff'; ctx.lineWidth = 7;
    ctx.shadowColor = '#4de2ff'; ctx.shadowBlur = 28;
    ctx.beginPath(); ctx.ellipse(0, 0, 178, 162, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();

    // Sculpted pink brain hemispheres
    const bg = ctx.createRadialGradient(-20, -45, 12, 0, -18, 108);
    bg.addColorStop(0, '#ffb8c8'); bg.addColorStop(0.65, '#e27c95'); bg.addColorStop(1, '#9e3e58');
    ctx.fillStyle = bg; ctx.strokeStyle = '#6c2238'; ctx.lineWidth = 5;
    for (const dx of [-36, 36]) {
      ctx.beginPath(); ctx.ellipse(dx, -22, 60, 52, dx < 0 ? -0.15 : 0.15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // Cute gyri fold lines
    ctx.strokeStyle = 'rgba(120,36,60,0.55)'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-32, -26, 22, 0.3, 2.7);
    ctx.moveTo(10, -26); ctx.arc(32, -26, 22, 0.4, 2.9);
    ctx.stroke();

    // Glowing brainstem sleep switch box!
    const swOn = (pose.switchOn ?? 0) > 0.5;
    ctx.fillStyle = swOn ? '#fff5be' : '#d6dce6';
    ctx.strokeStyle = '#1b1d22'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.roundRect(-24, 34, 48, 62, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = swOn ? '#ff6a3d' : '#2a3340';
    ctx.fillRect(-10, swOn ? 46 : 66, 20, 20);
  } else {
    // Ears
    for (const sx of [-174, 174]) {
      ctx.fillStyle = '#e7cfb2'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.ellipse(sx, 8, 28, 34, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // Oversized smooth matte warm-cream oval head
    const hg = ctx.createRadialGradient(-44, -56, 18, 0, 0, 205);
    hg.addColorStop(0.0, '#fff2de');
    hg.addColorStop(0.60, '#f0d9bc');
    hg.addColorStop(1.0, '#c7ab88');
    ctx.fillStyle = hg; ctx.strokeStyle = INK; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.ellipse(0, 0, 178, 160, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Soft rosy cheek blush
    ctx.fillStyle = 'rgba(226, 130, 118, 0.22)';
    ctx.beginPath(); ctx.ellipse(-98, 42, 34, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse( 98, 42, 34, 20, 0, 0, Math.PI * 2); ctx.fill();

    // Painted parted hair cap (Hero chestnut brown / Edison silver-grey!)
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, 0, 179, 161, 0, 0, Math.PI * 2); ctx.clip();
    const hairG = ctx.createLinearGradient(0, -165, 0, -40);
    if (isEdison) {
      hairG.addColorStop(0, '#c6bdb0'); hairG.addColorStop(1, '#7c7368');
    } else {
      hairG.addColorStop(0, '#785237'); hairG.addColorStop(1, '#442b1c');
    }
    ctx.fillStyle = hairG; ctx.strokeStyle = INK; ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(-190, -16);
    ctx.quadraticCurveTo(-130, -96, -34, -84);
    ctx.quadraticCurveTo(-10, -118, 10, -94);
    ctx.quadraticCurveTo(96, -124, 190, -28);
    ctx.lineTo(190, -190); ctx.lineTo(-190, -190); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Hair strand crease lines
    ctx.strokeStyle = isEdison ? 'rgba(65,58,50,0.45)' : 'rgba(30,18,10,0.48)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-12, -160); ctx.quadraticCurveTo(-24, -120, -34, -88);
    ctx.moveTo(28, -158); ctx.quadraticCurveTo(72, -124, 118, -74);
    ctx.moveTo(-58, -154); ctx.quadraticCurveTo(-96, -118, -138, -68);
    ctx.stroke();
    ctx.restore();

    // Eyes (with blink, wink, dilation, electric cyan hypnagogia glow!)
    const blink = clamp01(pose.blink ?? 0);
    const winkR = clamp01(pose.winkRight ?? 0);
    const eyeWide = pose.eyeWide ?? 0;
    const eyeGlow = pose.eyeGlow ?? 0;
    const ex = pose.eyeX ?? 0;
    const ey = pose.eyeY ?? 0;

    for (const [side, ox] of [[-1, -68], [1, 68]]) {
      const localBlink = side > 0 ? Math.max(blink, winkR) : blink;
      ctx.save();
      ctx.translate(ox, 12);
      if (localBlink > 0.72) {
        // Closed curved eyelid
        ctx.strokeStyle = INK; ctx.lineWidth = 10; ctx.lineCap = 'round';
        ctx.beginPath();
        if (pose.mouth === 'grin' || (side > 0 && winkR > 0.5)) {
          ctx.moveTo(-28, 6); ctx.quadraticCurveTo(0, -24, 28, 6);
        } else {
          ctx.moveTo(-28, 0); ctx.quadraticCurveTo(0, 14, 28, 0);
        }
        ctx.stroke();
      } else {
        const openH = (1 - localBlink * 0.85);
        if (eyeWide > 0.2 || eyeGlow > 0.2) {
          // Big expressive sclera!
          const rad = 28 + eyeWide * 14;
          if (eyeGlow > 0.1) {
            ctx.save();
            ctx.shadowColor = '#3de0ff'; ctx.shadowBlur = 32 * eyeGlow;
            ctx.fillStyle = '#e8fbff';
            ctx.beginPath(); ctx.ellipse(0, 0, rad, rad * openH, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
          }
          ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 7;
          ctx.beginPath(); ctx.ellipse(0, 0, rad, rad * openH, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          if (eyeGlow > 0.1) {
            ctx.fillStyle = '#1d9cff';
            ctx.beginPath(); ctx.arc(ex, ey, rad * 0.62, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = '#121216';
          ctx.beginPath(); ctx.arc(ex, ey, eyeGlow > 0.1 ? rad * 0.30 : 9, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(ex - 6, ey - 7, eyeGlow > 0.1 ? 8 : 4, 0, Math.PI * 2); ctx.fill();
        } else {
          // Charming solid dark dot eyes
          ctx.fillStyle = INK;
          ctx.beginPath(); ctx.ellipse(ex, ey, 14, 17 * openH, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath(); ctx.arc(ex - 4, ey - 5, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();

      // Eyebrows!
      const bRot = side < 0 ? (pose.browL ?? 0) : (pose.browR ?? 0);
      const bY = -42 + (pose.browY ?? 0);
      ctx.save();
      ctx.translate(ox, bY);
      ctx.rotate(bRot);
      ctx.strokeStyle = isEdison ? '#6d655a' : INK;
      ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(26, 0); ctx.stroke();
      ctx.restore();
    }

    // Mouth morphs!
    const m = pose.mouth ?? 'calm';
    ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.save();
    ctx.translate(0, 82);
    if (m === 'calm') {
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.quadraticCurveTo(0, 8, 22, 0); ctx.stroke();
    } else if (m === 'smug') {
      ctx.beginPath(); ctx.moveTo(-28, 4); ctx.quadraticCurveTo(10, 18, 34, -10); ctx.stroke();
    } else if (m === 'frown') {
      ctx.beginPath(); ctx.moveTo(-28, 12); ctx.quadraticCurveTo(0, -10, 28, 12); ctx.stroke();
    } else if (m === 'focused') {
      ctx.beginPath(); ctx.moveTo(-18, 2); ctx.lineTo(18, 2); ctx.stroke();
    } else if (m === 'wavy') {
      ctx.beginPath();
      ctx.moveTo(-34, 4); ctx.quadraticCurveTo(-18, 20, -4, 4);
      ctx.quadraticCurveTo(0, -8, 4, 4);
      ctx.quadraticCurveTo(18, 20, 34, 4);
      ctx.stroke();
    } else if (m === 'shockO') {
      ctx.fillStyle = '#241416';
      ctx.beginPath(); ctx.ellipse(0, 6, 26, 32, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d86670';
      ctx.beginPath(); ctx.ellipse(0, 24, 15, 10, 0, 0, Math.PI * 2); ctx.fill();
    } else if (m === 'grin') {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-58, -10); ctx.quadraticCurveTo(0, 8, 58, -10);
      ctx.quadraticCurveTo(50, 52, 0, 52); ctx.quadraticCurveTo(-50, 52, -58, -10);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#d96e74';
      ctx.beginPath(); ctx.ellipse(0, 34, 24, 12, 0, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Glossy panic sweat drop!
    if ((pose.sweat ?? 0) > 0.05) {
      ctx.save();
      ctx.globalAlpha = pose.sweat;
      ctx.translate(122, -26 + (pose.sweatY ?? 0));
      ctx.fillStyle = '#8ee6ff'; ctx.strokeStyle = INK; ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(0, -24); ctx.quadraticCurveTo(18, 6, 0, 20); ctx.quadraticCurveTo(-18, 6, 0, -24);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
  ctx.restore();
}
