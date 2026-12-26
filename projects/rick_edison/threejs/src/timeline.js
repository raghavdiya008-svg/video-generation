import * as THREE from 'three';

/**
 * Exact 39.24s Rick's Clips 3D Stickman timeline synced to Thomas Edison steel-balls audio!
 */
export const DURATION = 39.24;

// Synced crisp 2-3 word caption beats from master.wav + ref_a.jpg / ref_b.jpg
export const CAPTIONS = [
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

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeOutBack = (t) => {
  const c1 = 1.70158, c3 = c1 + 1;
  const x = clamp01(t) - 1;
  return 1 + c3 * x * x * x + c1 * x * x;
};

function autoBlink(t, period = 3.2, offset = 0.0) {
  const m = (t + offset) % period;
  if (m < 0.07) return m / 0.07;
  if (m < 0.14) return 1 - (m - 0.07) / 0.07;
  return 0;
}

function impulseShake(t, t0, amp = 0.18, decay = 0.34, freq = 48) {
  const dt = t - t0;
  if (dt < 0 || dt > decay) return 0;
  return Math.sin(dt * freq) * amp * Math.exp((-dt / decay) * 4.0);
}

export function getCaption(t) {
  for (const [s, e, text] of CAPTIONS) {
    if (t >= s && t < e) {
      const words = text.split(' ');
      const progress = clamp01((t - s) / Math.max(0.01, e - s));
      const activeIdx = Math.min(words.length - 1, Math.floor(progress * words.length));
      const pop = easeOutBack((t - s) / 0.14);
      return { text, words, activeIdx, scale: lerp(0.88, 1.0, Math.min(1.05, pop)) };
    }
  }
  return { text: '', words: [], activeIdx: -1, scale: 1 };
}

function updateRings(ringObj, p) {
  ringObj.rings.forEach((r, i) => {
    const lp = clamp01(p - i * 0.12);
    r.scale.setScalar(0.6 + lp * 3.0);
    r.material.opacity = lp > 0 && lp < 1 ? (1 - lp) * 0.90 : 0;
  });
}

function hideAllRings(sets) {
  sets.soundRings.rings.forEach((r) => (r.material.opacity = 0));
  sets.eRings.rings.forEach((r) => (r.material.opacity = 0));
}

export function applyTimeline(t, hero, edison, sets, camera, ui, lights = null) {
  // Default resets
  sets.study.visible = false;
  sets.lab.visible = false;
  sets.ocean.visible = false;
  sets.cork.visible = false;
  sets.elev.visible = false;
  sets.ballL.visible = true;
  sets.ballR.visible = true;
  sets.sketchbook.visible = false;
  sets.causticPlane.material.opacity = 0;
  hero.root.visible = true;
  edison.root.visible = false;
  hero.setXray(false);
  hero.sitPose();
  hero.setBlink(autoBlink(t, 3.1, 0.35));
  edison.setBlink(autoBlink(t, 3.4, 1.1));
  hero.root.position.set(0, 0, 0);
  hero.root.rotation.set(0, 0, 0);
  hideAllRings(sets);

  // Default moody dramatic Study/Lab lighting (SpotLight bulb dominates + warm readable face fill!)
  if (lights) {
    lights.hemi.intensity = 0.68;
    lights.hemi.color.setHex(0xf6e3c2);
    lights.hemi.groundColor.setHex(0x262f34);
    lights.key.intensity = 0.62;
    lights.key.color.setHex(0xffdfb0);
  }

  ui.scanline.style.opacity = '0';
  ui.depthHud.style.opacity = '0';
  ui.hypnaTitle.style.opacity = '0';
  ui.menloTitle.style.opacity = '0';
  ui.flash.style.opacity = '0';

  // Gentle hanging bulb sway & drifting dust motes
  sets.studyBulb.rotation.z = Math.sin(t * 1.15) * 0.035;
  if (sets.labBulb) sets.labBulb.rotation.z = Math.sin(t * 1.05 + 0.8) * 0.03;
  sets.dust.rotation.y = t * 0.07;
  sets.dust.position.y = Math.sin(t * 0.65) * 0.14;

  // ====== 0.00 - 2.35: Study Room Hook (asleep -> jolted awake!) ======
  if (t < 2.35) {
    sets.study.visible = true;
    const jolt = t > 1.35;
    hero.setFace(jolt ? 'wavy_shock' : 'sleep_closed');
    if (jolt) {
      const jp = (t - 1.35) / 0.35;
      hero.body.position.y = 2.75 + Math.max(0, Math.sin(clamp01(jp) * Math.PI) * 0.28);
      hero.headPivot.rotation.z = Math.sin(t * 28) * 0.04 * (1 - clamp01(jp));
    } else {
      hero.headPivot.rotation.x = 0.14;
      hero.headPivot.rotation.z = 0.08 * Math.sin(t * 1.4);
    }
    sets.ballL.position.copy(hero.getHandWorldPos(-1)).add(new THREE.Vector3(0, -0.22, 0.08));
    sets.ballR.position.copy(hero.getHandWorldPos(1)).add(new THREE.Vector3(0, -0.22, 0.08));
    camera.fov = 44;
    camera.position.set(0, 4.1, lerp(10.8, 10.1, t / 2.35));
    camera.lookAt(0, 3.05, 0);

  // ====== 2.35 - 4.35: Close-up smug ("wake up a genius!") ======
  } else if (t < 4.35) {
    sets.study.visible = true;
    const p = (t - 2.35) / 2.0;
    hero.setFace('smug');
    hero.headPivot.rotation.z = -0.05;
    sets.ballL.position.copy(hero.getHandWorldPos(-1)).add(new THREE.Vector3(0, -0.22, 0.08));
    sets.ballR.position.copy(hero.getHandWorldPos(1)).add(new THREE.Vector3(0, -0.22, 0.08));
    camera.fov = 40;
    camera.position.set(0, 4.45, lerp(7.2, 6.2, p));
    camera.lookAt(0, 4.15, 0);

  // ====== 4.35 - 9.55: Wide setup shot (pick up balls -> smile!) ======
  } else if (t < 9.55) {
    sets.study.visible = true;
    const p = (t - 4.35) / 5.2;
    if (p < 0.42) {
      hero.setFace('focused');
      hero.body.rotation.x = 0.14 * Math.sin((p / 0.42) * Math.PI);
      // Balls start resting on wooden side stools, then slide into hands!
      sets.ballL.position.set(-2.95, 2.38, -0.4);
      sets.ballR.position.set(2.95, 2.38, -0.4);
    } else if (p < 0.72) {
      hero.setFace('focused');
      const gp = (p - 0.42) / 0.30;
      const hl = hero.getHandWorldPos(-1);
      const hr = hero.getHandWorldPos(1);
      hero.rightArm.pivot.rotation.z = lerp(-1.1, -0.44, easeOut(gp));
      hero.leftArm.pivot.rotation.z = lerp(1.1, 0.44, easeOut(gp));
      sets.ballL.position.lerpVectors(new THREE.Vector3(-2.95, 2.38, -0.4), hl.add(new THREE.Vector3(0, -0.22, 0.08)), easeOut(gp));
      sets.ballR.position.lerpVectors(new THREE.Vector3(2.95, 2.38, -0.4), hr.add(new THREE.Vector3(0, -0.22, 0.08)), easeOut(gp));
    } else {
      hero.setFace('happy_arch');
      sets.ballL.position.copy(hero.getHandWorldPos(-1)).add(new THREE.Vector3(0, -0.22, 0.08));
      sets.ballR.position.copy(hero.getHandWorldPos(1)).add(new THREE.Vector3(0, -0.22, 0.08));
    }
    camera.fov = 46;
    camera.position.set(0, 4.35, lerp(11.6, 10.6, p));
    camera.lookAt(0, 3.0, 0);

  // ====== 9.55 - 11.45: Dramatic TOP-DOWN POV over hands & concentric rug! ======
  } else if (t < 11.45) {
    sets.study.visible = true;
    const p = (t - 9.55) / 1.9;
    hero.setFace('sleep_closed');
    hero.rightArm.pivot.rotation.set(-0.95, 0, -0.28);
    hero.leftArm.pivot.rotation.set(-0.95, 0, 0.28);
    sets.ballL.position.copy(hero.getHandWorldPos(-1)).add(new THREE.Vector3(0, -0.20, 0.04));
    sets.ballR.position.copy(hero.getHandWorldPos(1)).add(new THREE.Vector3(0, -0.20, 0.04));
    camera.fov = 56;
    camera.position.set(0, lerp(7.8, 7.2, p), 1.65);
    camera.lookAt(0, 0.3, 1.15);

  // ====== 11.45 - 18.45: X-RAY BLUE BODY + BRAIN + DROP + CLANG + JOLT! ======
  } else if (t < 18.45) {
    sets.study.visible = true;
    const p = (t - 11.45) / 7.0;
    // Sweep horizontal cyan scanline across first 0.7s
    if (t < 12.15) {
      const sp = (t - 11.45) / 0.7;
      ui.scanline.style.opacity = '1';
      ui.scanline.style.top = `${lerp(18, 86, sp)}%`;
      hero.setXray(sp > 0.38, -1);
      hero.setFace('sleep_closed');
    } else {
      // Pulse travels DOWN arm at 14.0-15.1s, then JOLTS UP spine at 16.9-18.1s!
      let pulseT = -1;
      if (t >= 13.8 && t < 15.1) pulseT = (t - 13.8) / 1.3;
      else if (t >= 16.7 && t < 18.0) pulseT = 1.0 - (t - 16.7) / 1.3;
      hero.setXray(true, pulseT);
    }

    // Side profile rotation so the brain & spine read razor-sharp!
    hero.root.rotation.y = -0.68;
    const dropT = t - 15.05;
    if (dropT < 0) {
      // Holding balls limply
      sets.ballL.position.copy(hero.getHandWorldPos(-1)).add(new THREE.Vector3(0, -0.22, 0));
      sets.ballR.position.copy(hero.getHandWorldPos(1)).add(new THREE.Vector3(0, -0.22, 0));
    } else {
      // Real gravity drop + metallic bounce on floor plates!
      const h0 = 2.05;
      const g = 22.0;
      const hitT = Math.sqrt(2 * (h0 - 0.44) / g); // ~0.38s
      const calcY = (dt) => {
        if (dt < hitT) return Math.max(0.44, h0 - 0.5 * g * dt * dt);
        const bt = dt - hitT;
        return 0.44 + Math.max(0, 3.2 * bt - 10.5 * bt * bt);
      };
      const yl = calcY(dropT);
      const yr = calcY(Math.max(0, dropT - 0.08));
      sets.ballL.position.set(-1.12, yl, 1.38);
      sets.ballR.position.set(1.12, yr, 1.38);
      if (dropT >= hitT) {
        updateRings(sets.soundRings, (dropT - hitT) / 1.4);
      }
    }
    if (t > 16.95 && t < 17.25) ui.flash.style.opacity = String((1 - (t - 16.95) / 0.3) * 0.42);

    camera.fov = 44;
    camera.position.set(2.2, 3.5, lerp(11.4, 10.6, p));
    camera.lookAt(0, 2.7, 0.2);

  // ====== 18.45 - 20.30: Grumpy awake close-up ("worst nap ever.") ======
  } else if (t < 20.30) {
    sets.study.visible = true;
    sets.ballL.position.set(-1.12, 0.44, 1.38);
    sets.ballR.position.set(1.12, 0.44, 1.38);
    hero.setFace('grumpy');
    const p = (t - 18.45) / 1.85;
    camera.fov = 38;
    camera.position.set(0, 4.45, lerp(6.8, 5.9, p));
    camera.lookAt(0, 4.18, 0);

  // ====== 20.30 - 23.65: Thomas Edison's Menlo Park Lab! ======
  } else if (t < 23.65) {
    sets.lab.visible = true;
    hero.root.visible = false;
    edison.root.visible = true;
    edison.sitPose();
    edison.setFace(t < 22.4 ? 'sleep_closed' : 'edison_wink');
    sets.ballL.position.copy(edison.getHandWorldPos(-1)).add(new THREE.Vector3(0, -0.22, 0.08));
    sets.ballR.position.copy(edison.getHandWorldPos(1)).add(new THREE.Vector3(0, -0.22, 0.08));
    ui.menloTitle.style.opacity = '0.92';
    const p = (t - 20.30) / 3.35;
    camera.fov = 46;
    camera.position.set(0, 4.1, lerp(11.2, 9.6, p));
    camera.lookAt(0, 3.4, 0);

  // ====== 23.65 - 26.35: Underwater Brain-Wave Dive! ======
  } else if (t < 26.35) {
    if (lights) { lights.hemi.intensity = 1.05; lights.hemi.color.setHex(0x88d8f0); lights.key.intensity = 0.72; lights.key.color.setHex(0xb8ecff); }
    sets.ocean.visible = true;
    sets.ballL.visible = false;
    sets.ballR.visible = false;
    const p = (t - 23.65) / 2.70;
    ui.depthHud.style.opacity = '1';
    hero.root.position.set(-0.2, lerp(4.8, -5.2, p), -0.6);
    hero.body.rotation.set(0, 0, Math.sin(t * 2.4) * 0.06);
    hero.setFace('sleep_closed');
    // Animate EEG scrolling wave!
    const pos = sets.brainWave.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const amp = 0.25 + 0.55 * Math.exp(-Math.pow((y + 2.6) / 2.2, 2));
      pos.setX(i, 3.1 + Math.sin(y * 2.4 + t * 8.0) * amp);
    }
    pos.needsUpdate = true;
    sets.floatIcons.forEach((ic, i) => {
      ic.rotation.x = t * 1.1 + i;
      ic.rotation.y = t * 1.4 + i * 0.5;
    });
    camera.fov = 48;
    camera.position.set(0, lerp(3.0, -3.5, p), 14.2);
    camera.lookAt(0, lerp(2.0, -4.0, p), -1.0);

  // ====== 26.35 - 27.65: Extreme Hypnagogia face close-up w/ water caustics! ======
  } else if (t < 27.65) {
    if (lights) { lights.hemi.intensity = 1.05; lights.hemi.color.setHex(0x9ee6ff); lights.key.intensity = 0.75; lights.key.color.setHex(0xcff3ff); }
    sets.ocean.visible = true;
    sets.ballL.visible = false;
    sets.ballR.visible = false;
    const p = (t - 26.35) / 1.30;
    hero.root.position.set(0, 0.0, 0);
    hero.body.position.set(0, 2.75, 0);
    hero.setFace('hypna_glow');
    sets.causticPlane.material.opacity = 0.36;
    sets.causticTex.offset.set(t * 0.14, t * 0.08);
    ui.hypnaTitle.style.opacity = String(clamp01(p * 2.2));
    camera.fov = 38;
    camera.position.set(0, 4.7, lerp(5.8, 4.4, p));
    camera.lookAt(0, 4.5, 0);

  // ====== 27.65 - 31.10: Corkboard Detective Wall -> MAGNET CAR!! ======
  } else if (t < 31.10) {
    if (lights) { lights.hemi.intensity = 1.12; lights.hemi.color.setHex(0xffe6c2); lights.key.intensity = 0.88; lights.key.color.setHex(0xffefd6); }
    sets.cork.visible = true;
    hero.root.visible = false;
    sets.ballL.visible = false;
    sets.ballR.visible = false;
    const p = (t - 27.65) / 3.45;
    camera.fov = 42;
    if (p < 0.48) {
      const sp = p / 0.48;
      camera.position.set(lerp(-3.2, 2.8, sp), lerp(3.6, 0.6, sp), 10.6);
      camera.lookAt(lerp(-2.8, 2.2, sp), lerp(3.4, 0.4, sp), -1.0);
    } else {
      const zp = easeOut((p - 0.48) / 0.52);
      camera.position.set(lerp(2.8, 0.0, zp), lerp(0.6, 0.0, zp), lerp(10.6, 8.2, zp));
      camera.lookAt(0, -0.1, -0.82);
    }

  // ====== 31.10 - 36.25: Elevator Threshold Gate + Dial + Drop + YANK AWAKE! ======
  } else if (t < 36.25) {
    if (lights) { lights.hemi.intensity = 0.92; lights.hemi.color.setHex(0xffd9a3); lights.key.intensity = 0.82; lights.key.color.setHex(0xffe4bc); }
    sets.elev.visible = true;
    const p = (t - 31.10) / 5.15;
    hero.root.position.set(-1.1, 0, 0);
    // Needle swings steadily toward DEEP SLEEP (D)!
    sets.needlePivot.rotation.z = lerp(1.05, -1.18, easeOut(Math.min(1, p * 1.15)));
    // Gate slides partially shut in background
    sets.gateGroup.position.x = lerp(0, 1.4, Math.min(1, p * 1.2));

    if (t < 33.75) {
      hero.setFace('sleep_closed');
      sets.ballL.position.copy(hero.getHandWorldPos(-1)).add(new THREE.Vector3(0, -0.22, 0.08));
      sets.ballR.position.copy(hero.getHandWorldPos(1)).add(new THREE.Vector3(0, -0.22, 0.08));
    } else {
      // CRASH! Yanks hero awake!
      const ct = t - 33.75;
      hero.setFace('yanked_shock');
      hero.body.position.y = 2.75 + Math.max(0, Math.sin(clamp01(ct / 0.35) * Math.PI) * 0.3);
      sets.ballL.position.set(-1.12, 0.44, 1.38);
      sets.ballR.position.set(1.12, 0.44, 1.38);
      updateRings(sets.eRings, ct / 1.4);
      if (ct < 0.25) ui.flash.style.opacity = String((1 - ct / 0.25) * 0.38);
      // Warm golden HYPNAGOGIA doorway reveal!
      sets.shaftGlow.material.opacity = clamp01((ct - 0.5) / 1.2) * 0.65;
    }
    camera.fov = 48;
    camera.position.set(0.3, 4.4, lerp(13.6, 12.2, p));
    camera.lookAt(-0.2, 3.8, -1.5);

  // ====== 36.25 - 39.24: Final Payoff — Holding Up the MAGNET CAR Sketchbook! ======
  } else {
    sets.study.visible = true;
    const p = (t - 36.25) / 2.99;
    hero.setFace(p < 0.68 ? 'big_grin' : 'happy_arch');
    // Left stick arm triumphantly raised holding the spiral sketchbook clearly beside his head!
    hero.leftArm.pivot.rotation.set(-0.22, 0, 2.38);
    sets.sketchbook.visible = true;
    const handPos = hero.getHandWorldPos(1);
    sets.sketchbook.position.copy(handPos).add(new THREE.Vector3(0.28, 0.52, 0.36));
    sets.sketchbook.rotation.z = -0.05;

    // Steel balls sit resting calmly on the metal plates below!
    sets.ballL.position.set(-1.12, 0.44, 1.38);
    sets.ballR.position.set(1.12, 0.44, 1.38);

    camera.fov = 44;
    camera.position.set(0.55, 4.15, lerp(10.6, 12.2, easeOut(p)));
    camera.lookAt(0.55, 3.85, 0);
  }

  // Subtle continuous handheld camera breathing + punchy impact shake on jolts/clangs!
  const breathX = Math.sin(t * 0.92) * 0.045 + Math.sin(t * 1.73) * 0.015;
  const breathY = Math.cos(t * 0.78) * 0.032;
  const shake =
    impulseShake(t, 1.35, 0.14, 0.28, 46) +
    impulseShake(t, 15.43, 0.22, 0.36, 54) +
    impulseShake(t, 33.75, 0.24, 0.38, 52);
  camera.position.x += breathX + shake;
  camera.position.y += breathY + shake * 0.55;
  camera.updateProjectionMatrix();
}
