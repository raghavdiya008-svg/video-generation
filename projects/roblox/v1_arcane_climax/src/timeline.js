import * as THREE from 'three';

/**
 * Shot-for-shot timeline synced to C:\Users\dksha\Downloads\video.mp4 (126.0s -> 146.0s).
 * All times t are in seconds [0.00, 20.00].
 */

export const DURATION = 20.0;

// Exact word captions extracted from the 2fps reference sheets!
export const CAPTIONS = [
  [0.00, 0.70, 'disappeared'],
  [0.70, 0.96, 'the'],
  [0.96, 1.32, 'assassin'],
  [1.32, 1.72, 'immediately'],
  [1.72, 2.08, 'rushed'],
  [2.08, 2.38, 'toward'],
  [2.38, 2.75, 'me'],
  [2.75, 3.00, 'before'],
  [3.00, 3.22, 'his'],
  [3.22, 3.48, 'dagger'],
  [3.48, 3.68, 'could'],
  [3.68, 3.88, 'reach'],
  [3.88, 4.10, 'me'],
  [4.10, 4.38, 'three'],
  [4.38, 4.66, 'magic'],
  [4.66, 4.92, 'circles'],
  [4.92, 5.18, 'formed'],
  [5.18, 5.34, 'a'],
  [5.34, 5.62, 'barrier'],
  [5.62, 5.88, 'he'],
  [5.88, 6.24, 'quickly'],
  [6.24, 6.56, 'jumped'],
  [6.56, 6.80, 'behind'],
  [6.80, 7.05, 'me'],
  [7.05, 7.45, 'however'],
  [7.45, 7.82, 'another'],
  [7.82, 8.10, 'magic'],
  [8.10, 8.42, 'circle'],
  [8.42, 8.64, 'was'],
  [8.64, 8.95, 'already'],
  [8.95, 9.25, 'waiting'],
  [9.25, 9.48, 'him'],
  [9.48, 9.65, 'the'],
  [9.65, 9.95, 'attack'],
  [9.95, 10.22, 'sent'],
  [10.22, 10.48, 'him'],
  [10.48, 10.88, 'flying'],
  [10.88, 11.16, 'how'],
  [11.16, 11.38, 'are'],
  [11.38, 11.60, 'you'],
  [11.60, 11.92, 'casting'],
  [11.92, 12.14, 'so'],
  [12.14, 12.36, 'many'],
  [12.36, 12.56, 'spells'],
  [12.56, 12.74, 'at'],
  [12.74, 12.92, 'once'],
  [12.92, 13.10, 'i'],
  [13.10, 13.38, 'smiled'],
  [13.38, 13.62, 'why'],
  [13.62, 13.84, 'would'],
  [13.84, 14.00, 'i'],
  [14.00, 14.28, 'cast'],
  [14.28, 14.48, 'them'],
  [14.48, 14.68, 'one'],
  [14.68, 14.84, 'at'],
  [14.84, 15.05, 'time'],
  [15.05, 15.32, 'the'],
  [15.32, 15.62, 'assassin'],
  [15.62, 15.92, 'started'],
  [15.92, 16.22, 'moving'],
  [16.22, 16.45, 'even'],
  [16.45, 16.72, 'faster'],
  [16.72, 16.95, 'but'],
  [16.95, 17.20, 'where'],
  [17.20, 17.48, 'moved'],
  [17.48, 17.85, 'always'],
  [17.85, 18.28, 'a'],
  [18.28, 18.68, 'spell'],
  [18.68, 19.38, 'waiting'],
  [19.38, 20.00, 'him'],
];

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeOutBack = (t) => {
  const c1 = 1.70158, c3 = c1 + 1;
  const x = clamp01(t) - 1;
  return 1 + c3 * x * x * x + c1 * x * x;
};

export function getActiveCaption(t) {
  for (const [s, e, w] of CAPTIONS) {
    if (t >= s && t < e) {
      const pop = easeOutBack((t - s) / 0.11);
      return { word: w, scale: lerp(0.72, 1.0, Math.min(1.12, pop)) };
    }
  }
  return { word: '', scale: 1 };
}

function resetVFX(world) {
  world.groundCrack.material.opacity = 0;
  world.floorRune.material.opacity = 0;
  world.floorRune.material.color.setHex(0xffd070);
  world.arrayGroup.visible = false;
  world.barrierGroup.visible = false;
  world.surpriseCircle.group.visible = false;
  world.overheadCircle.group.visible = false;
  world.lightningBolt.visible = false;
  world.earthPillar.visible = false;
  world.tornado.group.visible = false;
  world.dashLines.visible = false;
  world.blastSphere.material.opacity = 0;
  world.spellLight.intensity = 0;
  for (const rc of world.rockChunks) rc.mesh.visible = false;
  for (const sp of world.sparkles) sp.visible = false;
}

function animateArray16(world, t, revealProgress = 1.0, x = 0, y = 0, z = 0) {
  world.arrayGroup.visible = true;
  world.arrayGroup.position.set(x, y, z);
  for (const c of world.circles16) {
    const delay = c.idx * 0.04;
    const lp = clamp01((revealProgress - delay) / 0.35);
    const sc = easeOutBack(lp);
    c.group.scale.setScalar(Math.max(0.001, sc));
    c.outer.rotation.z = t * (c.idx % 2 === 0 ? 0.65 : -0.65) + c.idx;
    c.inner.rotation.z = -t * (c.idx % 2 === 0 ? 1.15 : -1.15);
    // Pulsing energy cores
    const pulse = 0.55 + 0.45 * Math.sin(t * 7.5 + c.idx * 1.1);
    c.coreMat.opacity = lp * (revealProgress > 0.6 ? 0.92 * pulse : 0.35);
    const sh = world.shards16[c.idx];
    sh.visible = lp > 0.1;
    sh.rotation.x = t * 1.4 + c.idx;
    sh.rotation.y = t * 1.9 + c.idx * 0.7;
    sh.position.y = 4.2 + c.row * 2.95 + Math.sin(t * 3.2 + c.idx) * 0.28;
  }
}

function spinCircle(unit, t, speed = 1.0) {
  unit.outer.rotation.z = t * speed;
  unit.inner.rotation.z = -t * speed * 1.65;
}

export function applyTimeline(t, hero, assn, world, camera, flashEl) {
  resetVFX(world);
  hero.resetPose();
  assn.resetPose();
  hero.root.visible = true;
  assn.root.visible = true;
  flashEl.style.opacity = '0';

  // Gentle flag flutter always alive
  world.flags.forEach((f, i) => {
    f.rotation.y = Math.sin(t * 4.2 + i * 1.3) * 0.22;
  });

  // Subtle breathing defaults
  const breath = Math.sin(t * 2.8) * 0.03;

  // ====== SHOT 1 (0.00 - 0.70): Tight shocked assassin close-up ("disappeared") ======
  if (t < 0.70) {
    hero.root.visible = false;
    assn.root.position.set(0, 0, 0);
    assn.root.rotation.set(0, 0, 0);
    assn.setFace('assn_shock_line');
    assn.rightArmPivot.rotation.z = -0.18;
    assn.leftArmPivot.rotation.z = 0.18;
    const p = t / 0.70;
    camera.fov = 38;
    camera.position.set(0.0, 4.35, lerp(5.1, 4.65, p));
    camera.lookAt(0, 4.15, 0);

  // ====== SHOT 2 (0.70 - 1.72): Assassin slams onto orange ground-crack mandala! ======
  } else if (t < 1.72) {
    const p = (t - 0.70) / 1.02;
    hero.root.visible = false;
    assn.root.position.set(0, 0, 0);
    if (p < 0.35) {
      assn.setFace('assn_shock_line');
      assn.body.position.y = lerp(3.4, 3.0, easeOut(p / 0.35));
      assn.rightArmPivot.rotation.z = -0.35;
      assn.leftArmPivot.rotation.z = 0.35;
    } else {
      // Crouch ground-slam pose!
      const sp = clamp01((p - 0.35) / 0.25);
      assn.setFace('assn_angry');
      assn.body.position.y = lerp(3.0, 2.25, easeOut(sp));
      assn.body.rotation.x = lerp(0, 0.32, sp);
      assn.rightArmPivot.rotation.set(-1.15, 0, -0.38);
      assn.leftArmPivot.rotation.set(-1.15, 0, 0.38);
      assn.rightLegPivot.rotation.x = -0.55;
      assn.leftLegPivot.rotation.x = 0.65;

      // Orange ground-crack mandala + flying rocks!
      world.groundCrack.material.opacity = clamp01((p - 0.32) / 0.15) * 0.96;
      const crackScale = lerp(0.55, 1.25, easeOut((p - 0.32) / 0.45));
      world.groundCrack.scale.setScalar(crackScale);
      world.spellLight.color.setHex(0xff7728);
      world.spellLight.intensity = 28 * clamp01((p - 0.32) / 0.15);
      world.spellLight.position.set(0, 1.6, 1.5);

      const rt = Math.max(0, t - 1.05);
      for (const rc of world.rockChunks) {
        rc.mesh.visible = true;
        const dist = rc.speed * rt;
        const ry = Math.max(0.24, rc.vy * rt * 0.85 - 6.8 * rt * rt);
        rc.mesh.position.set(Math.cos(rc.angle) * (2.2 + dist), ry, Math.sin(rc.angle) * (2.2 + dist));
        rc.mesh.rotation.set(rc.rotSpeed.x * rt, rc.rotSpeed.y * rt, rc.rotSpeed.z * rt);
      }
    }
    const shake = p > 0.35 && p < 0.68 ? Math.sin(t * 72) * 0.14 * (1 - (p - 0.35) / 0.33) : 0;
    camera.fov = 44;
    camera.position.set(shake, lerp(3.4, 2.85, p) + shake * 0.7, lerp(10.8, 9.0, p));
    camera.lookAt(0, 2.45, 0);

  // ====== SHOT 3 (1.72 - 2.75): Assassin sprints fast across camp ("rushed toward me") ======
  } else if (t < 2.75) {
    const p = (t - 1.72) / 1.03;
    hero.root.visible = false;
    const stride = Math.sin(t * 18);
    assn.root.position.set(lerp(1.2, -0.4, p), Math.abs(stride) * 0.35, lerp(-2.5, 2.0, p));
    assn.root.rotation.y = -0.18;
    assn.setFace('assn_angry');
    assn.body.rotation.x = 0.52;
    assn.rightArmPivot.rotation.set(-0.9 - stride * 0.55, 0, -0.35);
    assn.leftArmPivot.rotation.set(0.85 + stride * 0.45, 0, 0.35);
    assn.rightLegPivot.rotation.x = stride * 0.9;
    assn.leftLegPivot.rotation.x = -stride * 0.9;
    camera.fov = 46;
    camera.position.set(lerp(1.8, 0.8, p), 3.35, lerp(10.2, 8.2, p));
    camera.lookAt(assn.root.position.x, 3.0, assn.root.position.z);

  // ====== SHOT 4 (2.75 - 3.88): Crazy grin dagger lunge + white sparkle burst! ======
  } else if (t < 3.88) {
    const p = (t - 2.75) / 1.13;
    hero.root.visible = false;
    const hop = Math.sin(t * 16) * 0.28;
    assn.root.position.set(0, Math.max(0, hop), lerp(-1.5, 2.4, p));
    assn.setFace('assn_crazy');
    assn.body.rotation.x = 0.12;
    assn.leftArmPivot.rotation.set(-1.35, 0.25, 0.25); // dagger thrust!
    assn.rightArmPivot.rotation.set(0.55, 0, -0.42);
    assn.rightLegPivot.rotation.x = Math.sin(t * 16) * 0.7;
    assn.leftLegPivot.rotation.x = -Math.sin(t * 16) * 0.7;

    if (p > 0.48) {
      const sp = world.sparkles[0];
      sp.visible = true;
      sp.position.set(1.15, 3.1, assn.root.position.z + 1.5);
      const sz = lerp(0.5, 2.7, easeOut((p - 0.48) / 0.32));
      sp.scale.set(sz, sz, 1);
      sp.material.opacity = 0.92;
      sp.material.rotation = t * 2.5;
    }
    camera.fov = 44;
    camera.position.set(0.2, 3.6, lerp(10.8, 7.6, p));
    camera.lookAt(0, 3.4, assn.root.position.z);

  // ====== SHOT 5 (3.88 - 4.92): Hero calm + 3 huge magic circles ignite! ======
  } else if (t < 4.92) {
    const p = (t - 3.88) / 1.04;
    assn.root.visible = false;
    hero.root.position.set(0, 0, 0);
    hero.setFace('hero_calm');
    hero.rightArmPivot.rotation.z = -0.18 - breath;
    hero.leftArmPivot.rotation.z = 0.18 + breath;

    animateArray16(world, t, lerp(0.25, 1.35, p), 0, -0.2, -1.5);
    world.spellLight.color.setHex(0xffd782);
    world.spellLight.intensity = 38;
    world.spellLight.position.set(0, 6.2, -1.0);
    // Soft flash right on ignition beat
    if (p < 0.22) flashEl.style.opacity = String((1 - p / 0.22) * 0.22);

    camera.fov = 46;
    camera.position.set(0, 3.85, lerp(12.4, 10.6, p));
    camera.lookAt(0, 4.4, 0);

  // ====== SHOT 6 (4.92 - 5.62): Barrier blocks assassin + flash & sparkles! ======
  } else if (t < 5.62) {
    const p = (t - 4.92) / 0.70;
    hero.root.visible = false;
    assn.root.position.set(0, 0, 0);
    assn.setFace('assn_shock_line');
    assn.leftArmPivot.rotation.set(-1.1, 0, 0.3);
    assn.rightArmPivot.rotation.set(0.3, 0, -0.4);

    world.barrierGroup.visible = true;
    world.barrierGroup.position.set(0, 2.6, 1.45);
    world.barrierGroup.scale.setScalar(0.95);
    spinCircle(world.barrierMain, t, 1.8);
    spinCircle(world.barrierSub1, t, -2.2);
    spinCircle(world.barrierSub2, t, 2.0);
    world.barrierMain.outerMat.opacity = 0.72;
    world.barrierMain.innerMat.opacity = 0.40;
    world.spellLight.color.setHex(0x88e6ff);
    world.spellLight.intensity = 16;
    world.spellLight.position.set(0, 2.8, 3.2);

    // Sparkling barrier impact burst
    for (let i = 0; i < 6; i++) {
      const sp = world.sparkles[i];
      sp.visible = true;
      sp.position.set(Math.cos(i * 1.1) * 1.8, 1.9 + Math.sin(i * 1.7) * 1.0, 2.2);
      const s = 1.1 + Math.sin(t * 14 + i) * 0.45;
      sp.scale.set(s, s, 1);
      sp.material.opacity = 0.85;
    }
    if (p < 0.25) flashEl.style.opacity = String((1 - p / 0.25) * 0.26);

    camera.fov = 42;
    camera.position.set(0.25, 3.8, lerp(9.4, 8.2, p));
    camera.lookAt(0, 3.6, 0);

  // ====== SHOT 7 (5.62 - 7.05): Wide shot — assassin leaps over hero behind him! ======
  } else if (t < 7.05) {
    const p = (t - 5.62) / 1.43;
    hero.root.position.set(1.5, 0, 0);
    hero.root.rotation.y = 0;
    hero.setFace('hero_calm');
    hero.rightArmPivot.rotation.z = -0.14;
    hero.leftArmPivot.rotation.z = 0.14;

    // 4 floating background circles high above camp
    world.barrierGroup.visible = true;
    world.barrierGroup.position.set(-1.5, 8.8, -5.0);
    world.barrierGroup.scale.setScalar(1.1);
    spinCircle(world.barrierMain, t, 1.0);
    spinCircle(world.barrierSub1, t, -1.2);
    spinCircle(world.barrierSub2, t, 1.3);

    // Assassin parabolic jump right-to-left over hero's head!
    const x = lerp(4.2, -3.2, p);
    const y = Math.sin(p * Math.PI) * 5.2;
    assn.root.position.set(x, y, -0.5);
    assn.root.rotation.y = -Math.PI * 0.35;
    assn.setFace('assn_angry');
    assn.body.rotation.x = lerp(-0.6, 0.45, p);
    assn.leftArmPivot.rotation.set(-1.5, 0, 0.2);
    assn.rightLegPivot.rotation.x = 0.7;
    assn.leftLegPivot.rotation.x = -0.8;

    camera.fov = 48;
    camera.position.set(0, 4.4, 17.5);
    camera.lookAt(0.2, 4.0, -1.0);

  // ====== SHOT 8 (7.05 - 8.10): 2-shot — assassin sneaks behind calm hero! ======
  } else if (t < 8.10) {
    const p = (t - 7.05) / 1.05;
    hero.root.position.set(1.65, 0, 1.0);
    hero.root.rotation.y = -0.15;
    hero.setFace('hero_calm');

    assn.root.position.set(-1.65, 0, -0.9);
    assn.root.rotation.y = 0.2;
    assn.setFace(p < 0.65 ? 'assn_crazy' : 'assn_shock_line');
    assn.leftArmPivot.rotation.set(-2.25, 0, 0.45); // raising dagger cleanly to the side!
    assn.rightArmPivot.rotation.z = -0.35;

    // Surprise circle quietly manifests behind assassin!
    world.surpriseCircle.group.visible = true;
    world.surpriseCircle.group.position.set(-1.85, 3.6, -2.5);
    const sc = lerp(0.1, 1.12, easeOutBack(clamp01((p - 0.15) / 0.55)));
    world.surpriseCircle.group.scale.setScalar(sc);
    spinCircle(world.surpriseCircle, t, 1.4);
    world.spellLight.color.setHex(0xffcb6e);
    world.spellLight.intensity = 16 * sc;
    world.spellLight.position.set(-1.8, 3.8, -1.8);

    camera.fov = 42;
    camera.position.set(0, 3.85, lerp(13.0, 12.0, p));
    camera.lookAt(0, 3.5, 0);

  // ====== SHOT 9 (8.10 - 9.48): Tight close-up on shocked assassin turning back! ======
  } else if (t < 9.48) {
    const p = (t - 8.10) / 1.38;
    hero.root.visible = false;
    assn.root.position.set(0, 0, 0);
    assn.setFace('assn_shock_o');
    assn.headPivot.rotation.y = lerp(0.55, 0.08, easeOut(Math.min(1, p * 1.8)));
    assn.leftArmPivot.rotation.set(-1.6, 0, 0.35);
    assn.rightArmPivot.rotation.set(-0.35, 0, -0.45);

    world.surpriseCircle.group.visible = true;
    world.surpriseCircle.group.position.set(-1.4, 4.1, -1.9);
    world.surpriseCircle.group.scale.setScalar(1.38);
    spinCircle(world.surpriseCircle, t, 1.6);
    world.spellLight.color.setHex(0x88dcff);
    world.spellLight.intensity = 30;
    world.spellLight.position.set(-1.0, 4.2, -1.2);

    camera.fov = 38;
    camera.position.set(0.35, 4.25, lerp(6.8, 5.9, p));
    camera.lookAt(-0.15, 3.9, 0);

  // ====== SHOT 10 (9.48 - 9.95): Cyan floor burst launches assassin skyward! ======
  } else if (t < 9.95) {
    const p = (t - 9.48) / 0.47;
    hero.root.position.set(2.2, 0, -0.4);
    hero.setFace('hero_calm');

    assn.root.position.set(-1.8, lerp(0.5, 4.4, easeOut(p)), 0.2);
    assn.body.rotation.x = lerp(0, -0.6, p);
    assn.setFace('assn_shock_o');
    assn.rightArmPivot.rotation.z = -1.9;
    assn.leftArmPivot.rotation.z = 1.9;

    world.floorRune.material.color.setHex(0x6de8ff);
    world.floorRune.material.opacity = 0.96;
    world.floorRune.scale.setScalar(lerp(0.7, 1.45, p));
    world.spellLight.color.setHex(0x6de8ff);
    world.spellLight.intensity = 42;
    world.spellLight.position.set(-1.6, 2.2, 0.8);
    if (p < 0.22) flashEl.style.opacity = String((1 - p / 0.22) * 0.45);

    camera.fov = 46;
    camera.position.set(0, 3.6, 12.6);
    camera.lookAt(0, 3.6, 0);

  // ====== SHOT 11 (9.95 - 10.88): Sent flying sideways into blue-white tent! ======
  } else if (t < 10.88) {
    const p = (t - 9.95) / 0.93;
    hero.root.visible = false;
    assn.root.position.set(lerp(-5.8, -13.2, easeOut(p)), lerp(3.4, 2.2, p), 4.0);
    assn.root.rotation.set(0.2, 1.0, lerp(0.5, 1.45, p));
    assn.setFace('assn_shock_o');
    assn.rightArmPivot.rotation.z = -1.4;
    assn.leftArmPivot.rotation.z = 1.4;
    const shake = p > 0.65 ? Math.sin(t * 70) * 0.2 : 0;

    camera.fov = 48;
    camera.position.set(-5.8 + shake, 4.1, 15.2);
    camera.lookAt(-12.5, 3.4, 3.2);

  // ====== SHOT 12 (10.88 - 12.92): Close-up panicked assassin ("How are you casting...") ======
  } else if (t < 12.92) {
    const p = (t - 10.88) / 2.04;
    hero.root.visible = false;
    assn.root.position.set(-10.2, 0, 1.8);
    assn.root.rotation.set(0, 0.55, 0);
    assn.setFace('assn_shock_o');
    assn.rightArmPivot.rotation.set(-0.2 + Math.sin(t * 14) * 0.12, 0, -0.55);
    assn.leftArmPivot.rotation.set(-0.2 - Math.sin(t * 14) * 0.12, 0, 0.55);
    assn.headPivot.rotation.y = Math.sin(t * 8) * 0.08;

    camera.fov = 38;
    camera.position.set(-6.8, 4.15, lerp(8.4, 7.6, p));
    camera.lookAt(-10.2, 3.85, 1.8);

  // ====== SHOT 13 (12.92 - 13.38): Hero face snap from calm -> SMUG SMIRK ("I smiled") ======
  } else if (t < 13.38) {
    const p = (t - 12.92) / 0.46;
    assn.root.visible = false;
    hero.root.position.set(0, 0, 0);
    hero.setFace(p < 0.38 ? 'hero_calm' : 'hero_smirk');
    hero.headPivot.rotation.z = -0.04;

    animateArray16(world, t, 1.5, 0, -0.6, -0.8);
    world.spellLight.color.setHex(0xffd782);
    world.spellLight.intensity = 35;

    camera.fov = 36;
    camera.position.set(0, 4.35, lerp(5.4, 4.8, p));
    camera.lookAt(0, 4.3, 0);

  // ====== SHOT 14 (13.38 - 15.05): Wide money shot — FULL 16-CIRCLE ARRAY GLOWING! ======
  } else if (t < 15.05) {
    const p = (t - 13.38) / 1.67;
    assn.root.visible = false;
    hero.root.position.set(0, 0, 0.6);
    hero.setFace('hero_smirk');
    hero.rightArmPivot.rotation.z = -0.32 - breath;
    hero.leftArmPivot.rotation.z = 0.32 + breath;

    animateArray16(world, t, 1.6, 0, -0.5, -1.5);
    world.spellLight.color.setHex(0xffe096);
    world.spellLight.intensity = 45;
    world.spellLight.position.set(0, 7.5, -0.5);

    // Big bright 4-point star flares across the 16 circles!
    for (let i = 0; i < 8; i++) {
      const ci = world.circles16[i * 2];
      const sp = world.sparkles[i];
      sp.visible = true;
      sp.position.copy(ci.group.position).add(new THREE.Vector3(0, -0.5, -1.0));
      const sz = 2.6 + Math.sin(t * 9 + i * 1.3) * 1.1;
      sp.scale.set(sz, sz, 1);
      sp.material.opacity = 0.92;
      sp.material.rotation = t * 1.1 + i;
    }

    camera.fov = 50;
    camera.position.set(0, 4.6, lerp(13.2, 16.2, p));
    camera.lookAt(0, 6.4, -1.8);

  // ====== SHOT 15 (15.05 - 16.72): Red speed-dash zig-zag across camp! ======
  } else if (t < 16.72) {
    const p = (t - 15.05) / 1.67;
    hero.root.position.set(0, 0, -0.5);
    hero.setFace('hero_calm');
    animateArray16(world, t, 1.6, 0, -0.2, -3.2);

    // Assassin darts rapidly side to side leaving red motion streaks!
    assn.root.position.set(Math.sin(t * 14) * 5.8, 0.2, 1.8);
    assn.root.rotation.y = Math.cos(t * 14) > 0 ? 1.2 : -1.2;
    assn.body.rotation.x = 0.45;
    assn.setFace('assn_angry');

    world.dashLines.visible = true;
    world.dashLines.children.forEach((l, i) => {
      l.position.x = Math.sin(t * 18 + i) * 2.2;
    });

    camera.fov = 50;
    camera.position.set(lerp(0, 1.2, p), 4.0, lerp(18.5, 16.5, p));
    camera.lookAt(0, 4.0, -1.0);

  // ====== SHOT 16 (16.72 - 17.20): Assassin lands on golden rune trap ("where he moved") ======
  } else if (t < 17.20) {
    const p = (t - 16.72) / 0.48;
    hero.root.visible = false;
    assn.root.position.set(0, 0, 0);
    assn.setFace('assn_shock_line');
    world.floorRune.material.color.setHex(0xffcb6e);
    world.floorRune.material.opacity = 0.95;
    world.floorRune.scale.setScalar(1.0);
    world.floorRune.rotation.z = t * 1.4;
    animateArray16(world, t, 1.6, 0, 0.5, -5.0);
    camera.fov = 46;
    camera.position.set(0, 4.2, 11.2);
    camera.lookAt(0, 3.0, 0);

  // ====== SHOT 17 (17.20 - 17.85): Overhead circle strikes with VIOLET LIGHTNING! ======
  } else if (t < 17.85) {
    const p = (t - 17.20) / 0.65;
    hero.root.visible = false;
    assn.root.position.set(0, 0, 0);
    assn.setFace('assn_shock_o');
    assn.rightArmPivot.rotation.z = -1.6;
    assn.leftArmPivot.rotation.z = 1.6;

    world.overheadCircle.group.visible = true;
    spinCircle(world.overheadCircle, t, 3.0);
    world.lightningBolt.visible = true;
    world.lightningBolt.rotation.y = Math.floor(t * 24) * 0.9;
    world.floorRune.material.color.setHex(0xd17dff);
    world.floorRune.material.opacity = 0.98;
    world.floorRune.scale.setScalar(1.3);
    world.spellLight.color.setHex(0xc87aff);
    world.spellLight.intensity = 26;
    world.spellLight.position.set(0, 5.2, 2.2);
    if (p < 0.25) flashEl.style.opacity = String((1 - p / 0.25) * 0.28);

    const shake = Math.sin(t * 80) * 0.22;
    camera.fov = 48;
    camera.position.set(shake, 4.2, 12.6);
    camera.lookAt(0, 5.5, 0);

  // ====== SHOT 18 (17.85 - 18.28): Earth pillar erupts launching assassin sky-high! ======
  } else if (t < 18.28) {
    const p = (t - 17.85) / 0.43;
    hero.root.visible = false;
    world.earthPillar.visible = true;
    world.earthPillar.scale.set(1, lerp(0.15, 1.15, easeOut(p * 1.4)), 1);

    assn.root.position.set(0, lerp(1.5, 7.6, easeOut(p)), 0.2);
    assn.body.rotation.x = lerp(-0.2, 0.25, p);
    assn.setFace('assn_shock_o');
    assn.rightArmPivot.rotation.z = -2.2;
    assn.leftArmPivot.rotation.z = 2.2;
    animateArray16(world, t, 1.6, 0, 1.5, -8.0);

    camera.fov = 50;
    camera.position.set(0, 4.5, 15.2);
    camera.lookAt(0, 6.2, 0);

  // ====== SHOT 19 (18.28 - 19.38): CYAN SPIRAL TORNADO VORTEX lifts assassin! ======
  } else if (t < 19.38) {
    const p = (t - 18.28) / 1.10;
    hero.root.visible = false;
    assn.root.position.set(0, 2.2 + Math.sin(p * Math.PI * 0.85) * 1.4, 0);
    assn.root.rotation.y = t * 5.2;
    assn.body.rotation.x = 0.22;
    assn.setFace('assn_sweat');
    assn.rightArmPivot.rotation.z = -1.7;
    assn.leftArmPivot.rotation.z = 1.7;
    assn.rightLegPivot.rotation.x = 0.6;
    assn.leftLegPivot.rotation.x = -0.6;

    world.tornado.group.visible = true;
    world.tornado.group.rotation.y = -t * 5.8;
    world.floorRune.material.color.setHex(0xffd27a);
    world.floorRune.material.opacity = 0.92;
    world.floorRune.scale.setScalar(1.05);
    world.spellLight.color.setHex(0x64f0ff);
    world.spellLight.intensity = 42;
    world.spellLight.position.set(0, 5.0, 2.0);

    camera.fov = 50;
    camera.position.set(0, 5.2, lerp(14.8, 13.0, p));
    camera.lookAt(0, 5.2, 0);

  // ====== SHOT 20 (19.38 - 20.00): Golden Explosion Finisher ("for him")! ======
  } else {
    const p = (t - 19.38) / 0.62;
    hero.root.visible = false;
    assn.root.position.set(0, lerp(3.4, 4.8, p), 0);
    assn.root.rotation.set(0.35, -0.5, lerp(0.15, 0.72, p));
    assn.setFace('assn_shock_o');
    assn.rightArmPivot.rotation.z = -2.1;
    assn.leftArmPivot.rotation.z = 2.1;

    animateArray16(world, t, 1.6, 0, 0.2, -3.5);
    world.blastSphere.position.set(0, 4.2, -0.3);
    world.blastSphere.scale.setScalar(lerp(1.2, 5.4, easeOut(p)));
    world.blastSphere.material.opacity = lerp(0.56, 0.28, p);
    world.spellLight.color.setHex(0xffc95e);
    world.spellLight.intensity = 28;
    world.spellLight.position.set(0, 4.5, 2.0);
    if (p < 0.24) flashEl.style.opacity = String((1 - p / 0.24) * 0.28);

    const shake = Math.sin(t * 68) * 0.2 * (1 - p);
    camera.fov = 48;
    camera.position.set(shake, 4.2, 13.5);
    camera.lookAt(0, 4.4, 0);
  }

  camera.updateProjectionMatrix();
}
