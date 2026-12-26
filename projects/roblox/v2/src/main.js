import * as THREE from 'three';
import {
  clamp, lerp, smooth, easeOut, back, wobble, makeRobloxRig, pose, mixPose, setSvgCaption,
} from './kit.js';
import { makeStage } from './post.js';
import { makeTextures, buildWorld } from './world.js';
import { CAPTIONS, DURATION } from '../../v1_arcane_climax/src/timeline.js';

const canvas = document.getElementById('gl-canvas');
const svgWords = document.getElementById('words');
const flashEl = document.getElementById('flash-layer');

const stage = makeStage(canvas, {
  sky: '#1d314f',
  sunFrom: [16, 26, 20],
  sun: 2.05,
  sunColor: 0xf4f8ff,
  hemi: 1.25,
  hemiSky: 0xc2dfff,
  ground: 0x6f5944,
  glow: 0.48,
  env: 0.36,
  inkStrength: 0.46,
  inkColor: 0x0b0d16,
  vignette: 0.24,
});
const { scene, camera } = stage;

const tex = makeTextures();
const world = buildWorld(scene, tex);

const hero = makeRobloxRig({
  skin: '#f0d7c4',
  torsoMap: tex.heroCoat,
  torsoColor: '#4c403c',
  sleeveColor: '#3f3532',
  cuffColor: '#d7a94f',
  collarColor: '#efe9df',
  beltColor: '#1d1816',
  buckleColor: '#e5be66',
  pantsColor: '#2a2526',
  shoeColor: '#191616',
  soleColor: '#47362a',
  hairStyle: 'hero',
  hairColor: '#201b24',
  hairAccent: '#362d40',
  defaultFace: 'calm',
  face: { brow: '#231c24', iris: '#4da6ff', blush: false },
});
scene.add(hero.root);

const assn = makeRobloxRig({
  skin: '#f2dac8',
  torsoMap: tex.assnTunic,
  torsoColor: '#2c2934',
  sleeveColor: '#2f2c38',
  cuffColor: '#a82838',
  collarColor: '#a82838',
  beltColor: '#1c1a22',
  buckleColor: '#a0a8bd',
  pantsColor: '#24222c',
  shoeColor: '#1a1820',
  soleColor: '#4c4856',
  hairStyle: 'assassin',
  hairColor: '#f3f6ff',
  hairAccent: '#d6e2f8',
  defaultFace: 'shock',
  face: { brow: '#c9d4e8', iris: '#d93d4c', blush: false },
});
// Attach sculpted red-hilted dagger to assassin's left arm elbow!
const dagger = new THREE.Group();
const dMat = new THREE.MeshStandardMaterial({ color: 0xd8e0ec, roughness: 0.20, metalness: 0.88 });
const gMat = new THREE.MeshStandardMaterial({ color: 0xd93836, roughness: 0.34, metalness: 0.28 });
const grip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), new THREE.MeshStandardMaterial({ color: 0x262121, roughness: 0.72 }));
grip.position.y = -0.22;
const guard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.20), gMat);
guard.position.y = 0.08;
const blade = new THREE.Mesh(new THREE.BoxGeometry(0.20, 1.08, 0.07), dMat);
blade.position.y = 0.66;
const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 4), dMat);
tip.rotation.y = Math.PI / 4; tip.scale.set(1, 1, 0.38); tip.position.y = 1.38;
dagger.add(grip, guard, blade, tip);
dagger.position.set(0, -0.82, 0.36);
dagger.rotation.set(Math.PI * 0.44, 0, -0.15);
assn.elbowL.add(dagger);
scene.add(assn.root);

function resetVFX() {
  world.groundCrack.material.opacity = 0;
  world.floorRune.material.opacity = 0;
  world.arrayGroup.visible = false;
  world.barrierGroup.visible = false;
  world.surpriseCircle.group.visible = false;
  world.overheadCircle.group.visible = false;
  world.lightningBolt.visible = false;
  world.earthPillar.visible = false;
  world.tornado.group.visible = false;
  world.dashLines.visible = false;
  world.blastSphere.material.uniforms.uOpacity.value = 0;
  world.spellLight.intensity = 0;
  world.rockChunks.forEach((rc) => (rc.mesh.visible = false));
  world.sparkles.forEach((sp) => (sp.visible = false));
}

function spinCircle(unit, t, spd = 1.0) {
  unit.outer.rotation.z = t * spd;
  unit.inner.rotation.z = -t * spd * 1.65;
}

function animateArray16(t, rev = 1.0, x = 0, y = 0, z = 0) {
  world.arrayGroup.visible = true;
  world.arrayGroup.position.set(x, y, z);
  for (const c of world.circles16) {
    const lp = clamp((rev - c.idx * 0.04) / 0.35);
    c.group.scale.setScalar(Math.max(0.001, back(lp)));
    c.outer.rotation.z = t * (c.idx % 2 === 0 ? 0.65 : -0.65) + c.idx;
    c.inner.rotation.z = -t * (c.idx % 2 === 0 ? 1.15 : -1.15);
    c.coreMat.opacity = lp * (rev > 0.6 ? 0.92 * (0.55 + 0.45 * Math.sin(t * 7.5 + c.idx * 1.1)) : 0.35);
    const sh = world.shards16[c.idx];
    sh.visible = lp > 0.1;
    sh.rotation.x = t * 1.4 + c.idx;
    sh.rotation.y = t * 1.9 + c.idx * 0.7;
    sh.position.y = 4.2 + c.row * 2.95 + Math.sin(t * 3.2 + c.idx) * 0.28;
  }
}

function updateCaptions(t) {
  for (const [s, e, w] of CAPTIONS) {
    if (t >= s && t < e) {
      const pop = back((t - s) / 0.12);
      setSvgCaption(svgWords, w, { x: 540, y: 1290, size: 96, scale: lerp(0.72, 1.0, Math.min(1.16, pop)) });
      return;
    }
  }
  setSvgCaption(svgWords, '');
}

function renderFrame(t) {
  resetVFX();
  hero.root.visible = true;
  assn.root.visible = true;
  flashEl.style.opacity = '0';

  // Alive ambient motion (flags + drifting firefly motes)
  world.flags.forEach((f, i) => (f.rotation.y = Math.sin(t * 4.2 + i * 1.3) * 0.22));
  world.dust.forEach((d) => {
    d.m.position.x = d.bx + Math.sin(t * d.sp + d.ph) * 0.55;
    d.m.position.y = d.by + Math.cos(t * d.sp * 0.8 + d.ph) * 0.45;
  });

  // Dynamic per-shot DoF settings
  let focusDist = 11.0;
  let dofAmount = 5.0;
  let ink = 0.44;
  const breath = Math.sin(t * 2.8);

  if (t < 0.70) {
    // SHOT 1: Tight shocked assassin close-up
    const p = t / 0.70;
    hero.root.visible = false;
    pose(assn, {
      x: 0, y: 0, z: 0,
      sq: 1 + wobble(t, 18, 8) * 0.08,
      armL: [12, 14, 18], armR: [12, 14, 18],
      head: [-4, 0, Math.sin(t * 24) * 1.5],
      face: 'shock',
    });
    camera.fov = 38;
    const zCam = lerp(5.4, 4.9, easeOut(p));
    camera.position.set(0, 4.25, zCam);
    camera.lookAt(0, 4.10, 0);
    focusDist = zCam; dofAmount = 8.5;

  } else if (t < 1.72) {
    // SHOT 2: Ground-slam impact w/ squash, wobble spring & bent knees!
    const p = (t - 0.70) / 1.02;
    hero.root.visible = false;
    const air = { x: 0, y: lerp(1.6, 0, easeOut(p / 0.35)), air: true, armL: [30, 26, 20], armR: [30, 26, 20], legL: [40, 6, 45], legR: [-15, 6, 35], sq: 1.12, face: 'shock' };
    const slamT = Math.max(0, t - 1.05);
    const slam = {
      x: 0, y: 0, sq: 0.84 + wobble(slamT, 24, 9) * 0.16,
      lean: 28, armL: [72, 22, 32], armR: [72, 22, 32],
      legL: [48, 8, 72], legR: [-22, 8, 66], head: [-14, 0, 0], face: 'yell',
    };
    pose(assn, p < 0.35 ? air : mixPose(air, slam, clamp((p - 0.35) / 0.16)));

    if (p >= 0.34) {
      world.groundCrack.material.opacity = clamp((p - 0.34) / 0.14) * 0.96;
      world.groundCrack.scale.setScalar(lerp(0.55, 1.28, easeOut((p - 0.34) / 0.45)));
      world.spellLight.color.setHex(0xff7728);
      world.spellLight.intensity = 30 * clamp((p - 0.34) / 0.14);
      world.spellLight.position.set(0, 1.6, 1.5);
      for (const rc of world.rockChunks) {
        rc.mesh.visible = true;
        const d = rc.speed * slamT;
        const ry = Math.max(0.24, rc.vy * slamT * 0.85 - 6.8 * slamT * slamT);
        rc.mesh.position.set(Math.cos(rc.angle) * (2.2 + d), ry, Math.sin(rc.angle) * (2.2 + d));
        rc.mesh.rotation.set(rc.rs[0] * slamT, rc.rs[1] * slamT, rc.rs[2] * slamT);
      }
    }
    const sh = p > 0.35 && p < 0.68 ? Math.sin(t * 72) * 0.15 * (1 - (p - 0.35) / 0.33) : 0;
    camera.fov = 44;
    camera.position.set(sh, lerp(3.4, 2.85, p) + sh * 0.6, lerp(11.0, 9.2, p));
    camera.lookAt(0, 2.45, 0);
    focusDist = 9.5; dofAmount = 5.5;

  } else if (t < 2.75) {
    // SHOT 3: Dynamic sprint with bent elbows & knees!
    const p = (t - 1.72) / 1.03;
    hero.root.visible = false;
    const ph = t * 18;
    const s = Math.sin(ph), c = Math.cos(ph);
    const z = lerp(-2.5, 2.0, p);
    pose(assn, {
      x: lerp(1.2, -0.4, p), y: Math.abs(s) * 0.42, z, yaw: -12, air: true,
      lean: 20, twist: 14 * s, roll: 5 * c,
      armL: [10 - 75 * s, 14, 68], armR: [10 + 75 * s, 14, 68],
      legL: [14 + 58 * s, 2, 18 + 75 * Math.max(0, c)], legR: [14 - 58 * s, 2, 18 + 75 * Math.max(0, -c)],
      head: [-12, -8 * s, 0], face: 'focus',
    });
    camera.fov = 46;
    camera.position.set(lerp(1.8, 0.8, p), 3.35, lerp(10.5, 8.5, p));
    camera.lookAt(assn.root.position.x, 3.0, z);
    focusDist = 8.6; dofAmount = 5.5;

  } else if (t < 3.88) {
    // SHOT 4: Dagger lunge + sparkle glint
    const p = (t - 2.75) / 1.13;
    hero.root.visible = false;
    const z = lerp(-1.5, 2.4, p);
    pose(assn, {
      x: 0, y: Math.max(0, Math.sin(t * 16) * 0.3), z, air: true,
      lean: 12, twist: -18,
      armL: [85, 16, 22], armR: [-28, 22, 26],
      legL: [40 * Math.sin(t * 16), 2, 25], legR: [-40 * Math.sin(t * 16), 2, 30],
      head: [-6, 12, 0], face: 'yell',
    });
    if (p > 0.46) {
      const sp = world.sparkles[0]; sp.visible = true;
      sp.position.set(1.15, 3.1, z + 1.5);
      const sz = lerp(0.5, 2.8, easeOut((p - 0.46) / 0.32));
      sp.scale.set(sz, sz, 1); sp.material.opacity = 0.94; sp.material.rotation = t * 2.5;
    }
    camera.fov = 44;
    camera.position.set(0.2, 3.6, lerp(11.0, 7.8, p));
    camera.lookAt(0, 3.35, z);
    focusDist = 7.4; dofAmount = 6.5;

  } else if (t < 4.92) {
    // SHOT 5: Hero calm + 16-circle array ignites behind him!
    const p = (t - 3.88) / 1.04;
    assn.root.visible = false;
    pose(hero, {
      armL: [6, 11 + breath * 1.5, 12], armR: [6, 11 + breath * 1.5, 12],
      lean: breath * 1.2, head: [-2, 0, 0], face: 'calm',
    });
    animateArray16(t, lerp(0.25, 1.35, p), 0, -0.2, -1.5);
    world.spellLight.color.setHex(0xffd782); world.spellLight.intensity = 42; world.spellLight.position.set(0, 6.2, -1.0);
    if (p < 0.22) flashEl.style.opacity = String((1 - p / 0.22) * 0.20);
    camera.fov = 46;
    const zCam = lerp(12.6, 10.6, p);
    camera.position.set(0, 3.85, zCam);
    camera.lookAt(0, 4.3, 0);
    focusDist = zCam; dofAmount = 3.8;

  } else if (t < 5.62) {
    // SHOT 6: Shield barrier blocks assassin!
    const p = (t - 4.92) / 0.70;
    hero.root.visible = false;
    pose(assn, {
      sq: 0.90 + wobble(t - 4.92, 26, 9) * 0.14,
      armL: [65, 18, 25], armR: [-18, 22, 30], lean: -8, face: 'shock',
    });
    world.barrierGroup.visible = true; world.barrierGroup.position.set(0, 2.6, 1.45); world.barrierGroup.scale.setScalar(0.95);
    spinCircle(world.barrierMain, t, 1.8); spinCircle(world.barrierSub1, t, -2.2); spinCircle(world.barrierSub2, t, 2.0);
    world.spellLight.color.setHex(0x88e6ff); world.spellLight.intensity = 22; world.spellLight.position.set(0, 2.8, 3.2);
    for (let i = 0; i < 6; i++) {
      const sp = world.sparkles[i]; sp.visible = true;
      sp.position.set(Math.cos(i * 1.1) * 1.8, 1.9 + Math.sin(i * 1.7) * 1.0, 2.2);
      const s = 1.1 + Math.sin(t * 14 + i) * 0.45; sp.scale.set(s, s, 1); sp.material.opacity = 0.88;
    }
    if (p < 0.25) flashEl.style.opacity = String((1 - p / 0.25) * 0.26);
    camera.fov = 42;
    camera.position.set(0.25, 3.8, lerp(9.5, 8.3, p));
    camera.lookAt(0, 3.6, 0);
    focusDist = 8.4; dofAmount = 5.0;

  } else if (t < 7.05) {
    // SHOT 7: Wide acrobatic leap over hero!
    const p = (t - 5.62) / 1.43;
    pose(hero, { x: 1.5, armL: [4, 10, 10], armR: [4, 10, 10], face: 'calm' });
    world.barrierGroup.visible = true; world.barrierGroup.position.set(-1.5, 8.8, -5.0); world.barrierGroup.scale.setScalar(1.1);
    spinCircle(world.barrierMain, t, 1.0); spinCircle(world.barrierSub1, t, -1.2); spinCircle(world.barrierSub2, t, 1.3);
    pose(assn, {
      x: lerp(4.2, -3.2, p), y: Math.sin(p * Math.PI) * 5.2, z: -0.5, yaw: -65, air: true,
      tilt: lerp(-24, 22, p), armL: [85, 16, 28], armR: [-20, 28, 35],
      legL: [52, 6, 65], legR: [-35, 6, 52], face: 'focus',
    });
    camera.fov = 48;
    camera.position.set(0, 4.4, 17.5);
    camera.lookAt(0.2, 4.0, -1.0);
    focusDist = 17.5; dofAmount = 2.6;

  } else if (t < 8.10) {
    // SHOT 8: Sneak behind calm hero + surprise circle manifests!
    const p = (t - 7.05) / 1.05;
    pose(hero, { x: 1.65, z: 1.0, yaw: -10, face: 'calm' });
    pose(assn, {
      x: -1.65, z: -0.9, yaw: 14,
      armL: [130, 24, 34], armR: [10, 20, 20],
      face: p < 0.65 ? 'yell' : 'shock',
    });
    world.surpriseCircle.group.visible = true; world.surpriseCircle.group.position.set(-1.85, 3.6, -2.5);
    const sc = lerp(0.1, 1.12, back(clamp((p - 0.15) / 0.55)));
    world.surpriseCircle.group.scale.setScalar(sc);
    spinCircle(world.surpriseCircle, t, 1.4);
    world.spellLight.color.setHex(0xffcb6e); world.spellLight.intensity = 18 * sc; world.spellLight.position.set(-1.8, 3.8, -1.8);
    camera.fov = 42;
    const zCam = lerp(13.0, 11.8, p);
    camera.position.set(0, 3.85, zCam);
    camera.lookAt(0, 3.5, 0);
    focusDist = zCam; dofAmount = 4.2;

  } else if (t < 9.48) {
    // SHOT 9: Tight shocked close-up turning head!
    const p = (t - 8.10) / 1.38;
    hero.root.visible = false;
    pose(assn, {
      head: [0, lerp(34, 4, easeOut(Math.min(1, p * 1.8))), 0],
      armL: [90, 20, 28], armR: [20, 26, 22], face: 'scared',
    });
    world.surpriseCircle.group.visible = true; world.surpriseCircle.group.position.set(-1.4, 4.1, -1.9); world.surpriseCircle.group.scale.setScalar(1.38);
    spinCircle(world.surpriseCircle, t, 1.6);
    world.spellLight.color.setHex(0x88dcff); world.spellLight.intensity = 32; world.spellLight.position.set(-1.0, 4.2, -1.2);
    camera.fov = 38;
    const zCam = lerp(6.8, 5.9, p);
    camera.position.set(0.35, 4.2, zCam);
    camera.lookAt(-0.15, 3.9, 0);
    focusDist = zCam; dofAmount = 8.0;

  } else if (t < 9.95) {
    // SHOT 10: Cyan floor burst launches assassin!
    const p = (t - 9.48) / 0.47;
    pose(hero, { x: 2.2, z: -0.4, face: 'calm' });
    pose(assn, {
      x: -1.8, y: lerp(0.3, 4.4, easeOut(p)), z: 0.2, air: true, sq: 1.16,
      tilt: lerp(0, -32, p), armL: [25, 110, 15], armR: [25, 110, 15],
      legL: [35, 12, 48], legR: [-25, 12, 40], face: 'scared',
    });
    world.floorRune.material.color.setHex(0x6de8ff); world.floorRune.material.opacity = 0.96;
    world.floorRune.scale.setScalar(lerp(0.7, 1.45, p));
    world.spellLight.color.setHex(0x6de8ff); world.spellLight.intensity = 45; world.spellLight.position.set(-1.6, 2.2, 0.8);
    if (p < 0.22) flashEl.style.opacity = String((1 - p / 0.22) * 0.40);
    camera.fov = 46;
    camera.position.set(0, 3.6, 12.6);
    camera.lookAt(0, 3.6, 0);
    focusDist = 12.6; dofAmount = 3.5;

  } else if (t < 10.88) {
    // SHOT 11: Flying sideways toward angled crash tent!
    const p = (t - 9.95) / 0.93;
    hero.root.visible = false;
    pose(assn, {
      x: lerp(-5.8, -13.0, easeOut(p)), y: lerp(3.4, 2.0, p), z: 4.0,
      yaw: 55, side: lerp(28, 78, p), air: true,
      armL: [15, 85, 25], armR: [15, 85, 25], legL: [40, 10, 50], legR: [-30, 10, 45], face: 'scared',
    });
    const sh = p > 0.65 ? Math.sin(t * 70) * 0.22 : 0;
    camera.fov = 48;
    camera.position.set(-5.8 + sh, 4.1, 15.2);
    camera.lookAt(-12.2, 3.4, 3.2);
    focusDist = 14.0; dofAmount = 3.2;

  } else if (t < 12.92) {
    // SHOT 12: Panicked close-up ("How are you casting so many spells at once?")
    const p = (t - 10.88) / 2.04;
    hero.root.visible = false;
    pose(assn, {
      x: -10.2, z: 2.2, yaw: 30,
      armL: [18 + Math.sin(t * 14) * 8, 30, 32], armR: [18 - Math.sin(t * 14) * 8, 30, 32],
      head: [0, Math.sin(t * 8) * 5, 0], face: 'scared',
    });
    camera.fov = 38;
    const zCam = lerp(8.6, 7.6, p);
    camera.position.set(-6.8, 4.15, zCam);
    camera.lookAt(-10.2, 3.85, 2.2);
    focusDist = 6.8; dofAmount = 6.8;

  } else if (t < 13.38) {
    // SHOT 13: Hero snaps from calm -> awakened SMIRK ("I smiled")
    const p = (t - 12.92) / 0.46;
    assn.root.visible = false;
    pose(hero, { head: [-2, 0, -3], face: p < 0.36 ? 'calm' : 'awakened' });
    animateArray16(t, 1.5, 0, -0.6, -0.8);
    world.spellLight.color.setHex(0xffd782); world.spellLight.intensity = 38;
    camera.fov = 36;
    const zCam = lerp(6.1, 5.4, p);
    camera.position.set(0, 4.30, zCam);
    camera.lookAt(0, 4.28, 0);
    focusDist = zCam; dofAmount = 7.2;

  } else if (t < 15.05) {
    // SHOT 14: Wide money shot — FULL 16-CIRCLE GLOWING ARRAY!
    const p = (t - 13.38) / 1.67;
    assn.root.visible = false;
    pose(hero, {
      z: 0.6, armL: [10, 18 + breath * 2, 14], armR: [10, 18 + breath * 2, 14],
      face: 'awakened',
    });
    animateArray16(t, 1.6, 0, -0.5, -1.5);
    world.spellLight.color.setHex(0xffe096); world.spellLight.intensity = 48; world.spellLight.position.set(0, 7.5, -0.5);
    for (let i = 0; i < 8; i++) {
      const ci = world.circles16[i * 2];
      const sp = world.sparkles[i]; sp.visible = true;
      sp.position.copy(ci.group.position).add(new THREE.Vector3(0, -0.5, -0.8));
      const sz = 2.6 + Math.sin(t * 9 + i * 1.3) * 1.1; sp.scale.set(sz, sz, 1); sp.material.opacity = 0.94; sp.material.rotation = t * 1.1 + i;
    }
    camera.fov = 50;
    const zCam = lerp(13.2, 16.4, p);
    camera.position.set(0, 4.6, zCam);
    camera.lookAt(0, 6.4, -1.8);
    focusDist = zCam; dofAmount = 2.4; ink = 0.36;

  } else if (t < 16.72) {
    // SHOT 15: Red speed-dash zig-zag
    const p = (t - 15.05) / 1.67;
    pose(hero, { z: -0.5, face: 'calm' });
    animateArray16(t, 1.6, 0, -0.2, -3.2);
    pose(assn, {
      x: Math.sin(t * 14) * 5.8, y: 0.25, z: 1.8, yaw: Math.cos(t * 14) > 0 ? 70 : -70,
      lean: 26, air: true, armL: [-20, 28, 45], armR: [55, 22, 48], legL: [45, 0, 55], legR: [-45, 0, 55], face: 'focus',
    });
    world.dashLines.visible = true;
    world.dashLines.children.forEach((l, i) => (l.position.x = Math.sin(t * 18 + i) * 2.2));
    camera.fov = 50;
    camera.position.set(lerp(0, 1.2, p), 4.0, lerp(18.5, 16.5, p));
    camera.lookAt(0, 4.0, -1.0);
    focusDist = 16.8; dofAmount = 2.6;

  } else if (t < 17.20) {
    // SHOT 16: Golden trap ring
    hero.root.visible = false;
    pose(assn, { sq: 0.94, face: 'shock' });
    world.floorRune.material.color.setHex(0xffcb6e); world.floorRune.material.opacity = 0.95;
    world.floorRune.scale.setScalar(1.0); world.floorRune.rotation.z = t * 1.4;
    animateArray16(t, 1.6, 0, 0.5, -5.0);
    camera.fov = 46; camera.position.set(0, 4.2, 11.2); camera.lookAt(0, 3.0, 0);
    focusDist = 11.2; dofAmount = 3.8;

  } else if (t < 17.85) {
    // SHOT 17: Overhead violet lightning strike!
    const p = (t - 17.20) / 0.65;
    hero.root.visible = false;
    pose(assn, {
      sq: 0.9 + wobble(t - 17.2, 32, 8) * 0.14,
      armL: [20, 92, 22], armR: [20, 92, 22], face: 'scared',
    });
    world.overheadCircle.group.visible = true; spinCircle(world.overheadCircle, t, 3.0);
    world.lightningBolt.visible = true; world.lightningBolt.rotation.y = Math.floor(t * 24) * 0.9;
    world.floorRune.material.color.setHex(0xd17dff); world.floorRune.material.opacity = 0.98; world.floorRune.scale.setScalar(1.3);
    world.spellLight.color.setHex(0xc87aff); world.spellLight.intensity = 34; world.spellLight.position.set(0, 5.2, 2.2);
    if (p < 0.25) flashEl.style.opacity = String((1 - p / 0.25) * 0.28);
    camera.fov = 48; camera.position.set(Math.sin(t * 80) * 0.22, 4.2, 12.6); camera.lookAt(0, 5.5, 0);
    focusDist = 12.6; dofAmount = 2.8;

  } else if (t < 18.28) {
    // SHOT 18: Earth pillar erupts!
    const p = (t - 17.85) / 0.43;
    hero.root.visible = false;
    world.earthPillar.visible = true;
    world.earthPillar.scale.set(1, lerp(0.15, 1.15, easeOut(p * 1.4)), 1);
    pose(assn, {
      y: lerp(1.5, 7.6, easeOut(p)), z: 0.2, air: true, sq: 1.15,
      armL: [15, 125, 18], armR: [15, 125, 18], legL: [30, 8, 45], legR: [-25, 8, 40], face: 'scared',
    });
    animateArray16(t, 1.6, 0, 1.5, -8.0);
    camera.fov = 50; camera.position.set(0, 4.5, 15.2); camera.lookAt(0, 6.2, 0);
    focusDist = 15.2; dofAmount = 2.6;

  } else if (t < 19.38) {
    // SHOT 19: Cyan spiral tornado vortex!
    const p = (t - 18.28) / 1.10;
    hero.root.visible = false;
    pose(assn, {
      y: 2.2 + Math.sin(p * Math.PI * 0.85) * 1.4, yaw: (t * 290) % 360, air: true,
      tilt: 12, armL: [10, 96, 20], armR: [10, 96, 20], legL: [35, 6, 48], legR: [-32, 6, 44], face: 'wince',
    });
    world.tornado.group.visible = true; world.tornado.group.rotation.y = -t * 5.8;
    world.floorRune.material.color.setHex(0xffd27a); world.floorRune.material.opacity = 0.92; world.floorRune.scale.setScalar(1.05);
    world.spellLight.color.setHex(0x64f0ff); world.spellLight.intensity = 46; world.spellLight.position.set(0, 5.0, 2.0);
    camera.fov = 50; camera.position.set(0, 5.2, lerp(14.8, 13.0, p)); camera.lookAt(0, 5.2, 0);
    focusDist = 13.8; dofAmount = 3.0;

  } else {
    // SHOT 20: Golden Explosion Finisher ("for him")
    const p = (t - 19.38) / 0.62;
    hero.root.visible = false;
    pose(assn, {
      y: lerp(3.4, 4.8, p), yaw: -28, side: lerp(10, 42, p), air: true,
      armL: [18, 118, 18], armR: [18, 118, 18], face: 'scared',
    });
    animateArray16(t, 1.6, 0, 0.2, -3.5);
    world.blastSphere.position.set(0, 4.2, -0.3);
    world.blastSphere.scale.setScalar(lerp(1.2, 5.4, easeOut(p)));
    world.blastSphere.material.uniforms.uOpacity.value = lerp(0.88, 0.42, p);
    world.spellLight.color.setHex(0xffc95e); world.spellLight.intensity = 34; world.spellLight.position.set(0, 4.5, 2.0);
    if (p < 0.24) flashEl.style.opacity = String((1 - p / 0.24) * 0.28);
    camera.fov = 48; camera.position.set(Math.sin(t * 68) * 0.2 * (1 - p), 4.2, 13.5); camera.lookAt(0, 4.4, 0);
    focusDist = 13.5; dofAmount = 2.8;
  }

  camera.updateProjectionMatrix();
  updateCaptions(t);
  stage.render({ focusDist, dofAmount, ink });
}

window.__DURATION__ = DURATION;
window.__READY__ = false;
window.__renderAtTime = (t) => { renderFrame(t); return true; };

const markReady = () => {
  renderFrame(0.35);
  window.__READY__ = true;
};
THREE.DefaultLoadingManager.onLoad = markReady;
setTimeout(markReady, 750);

if (new URLSearchParams(window.location.search).get('capture') !== '1') {
  const hud = document.getElementById('hud-preview');
  hud.style.display = 'block';
  const start = performance.now();
  const loop = (now) => {
    const t = ((now - start) / 1000) % DURATION;
    renderFrame(t);
    hud.textContent = `Roblox v2 — ${t.toFixed(2)}s / ${DURATION.toFixed(1)}s`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
