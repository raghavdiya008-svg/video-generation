import { CameraPreset, RigPose, ShotSpec } from './types';
import { cameraShake, clamp, dampSpring, easeOutCubic, isBlinking, lerp } from './math';

export interface SceneFrameState {
  cameraPos: [number, number, number];
  cameraLook: [number, number, number];
  cameraFov: number;
  cameraRoll: number;
  bakerPose: RigPose;
  roguePose: RigPose;
  doorOpen: number;
  showMoon: boolean;
  eyeGlow: number;
  daggerGlow: number;
  snapFlare: number;
  flashOpacity: number;
}

/**
 * Hard-cut choreographer driven 100% by Remotion's useCurrentFrame().
 * NO slow orbiting cameras — alternates tight reaction close-ups, dramatic wides,
 * and low-angle impact shots with crisp damped camera shake!
 */
export function evaluateShotFrame(shot: ShotSpec, frame: number, fps: number): SceneFrameState {
  const ageFrames = Math.max(0, frame - shot.startFrame);
  const lenFrames = Math.max(1, shot.endFrame - shot.startFrame);
  const p = clamp(ageFrames / lenFrames);
  const t = frame / fps;
  const age = ageFrames / fps;
  const breath = Math.sin(t * 2.8);

  const [sx, sy] = cameraShake(frame, ageFrames, shot.shake);

  // Default resting poses grounded cleanly at y = 0
  const bakerFace = shot.bakerFace === 'deadpan' && isBlinking(frame, 12) ? 'blink' : shot.bakerFace;
  const rogueFace = shot.rogueFace === 'shocked' && isBlinking(frame, 44) ? 'shocked' : shot.rogueFace;

  let bakerPose: RigPose = {
    position: [-1.95, 0, -0.3],
    yaw: 0.25,
    lean: breath * 0.02,
    armL: [0.04, -0.14 - breath * 0.02, 0], // outward flare on -X side is negative Z!
    armR: [0.04, 0.14 + breath * 0.02, 0],  // outward flare on +X side is positive Z!
    legL: [0, 0, 0],
    legR: [0, 0, 0],
    head: [0, 0, 0],
    face: bakerFace,
    visible: true,
  };

  let roguePose: RigPose = {
    position: [2.15, 0, 0.8],
    yaw: -0.58,
    lean: breath * 0.02,
    armL: [0.06, -0.16, 0],
    armR: [-0.85, 0.22, 0],
    legL: [0, 0, 0],
    legR: [0, 0, 0],
    head: [0, 0, 0],
    face: rogueFace,
    visible: shot.rogueVisible,
  };

  let cameraPos: [number, number, number] = [0, 4.2, 13.5];
  let cameraLook: [number, number, number] = [0, 3.4, 0];
  let cameraFov = 46;
  let cameraRoll = 0;
  let doorOpen = 0;
  let showMoon = true;
  let eyeGlow = 0;
  let daggerGlow = 0;
  let snapFlare = 0;
  let flashOpacity = 0;

  const cam: CameraPreset = shot.camera;

  switch (cam) {
    case 'wide_baker':
      showMoon = true;
      cameraPos = [-0.5, 4.0, lerp(14.0, 12.8, p)];
      cameraLook = [-2.0, 3.6, -1.6];
      cameraFov = 48;
      break;

    case 'cu_baker':
      showMoon = false;
      cameraPos = [-1.5, 4.35, lerp(5.9, 5.3, easeOutCubic(p))];
      cameraLook = [-1.95, 4.25, -0.3];
      cameraFov = 38;
      bakerPose.yaw = 0.15;
      break;

    case 'low_baker_aura':
      showMoon = false;
      cameraPos = [-1.4, 2.15, lerp(9.4, 8.4, p)];
      cameraLook = [-1.95, 4.35, -0.6];
      cameraFov = 50;
      bakerPose.yaw = 0.12;
      bakerPose.armL = [-0.20, -0.18, 0];
      bakerPose.armR = [0.05, 0.18, 0];
      bakerPose.squash = 1 + dampSpring(age, 18, 7) * 0.08;
      flashOpacity = p < 0.2 ? (1 - p / 0.2) * 0.18 : 0;
      break;

    case 'wide_alley_moon':
      showMoon = true;
      cameraPos = [1.5, 4.6, 16.0];
      cameraLook = [0.2, 4.2, -2.5];
      cameraFov = 50;
      roguePose.position = [lerp(5.8, 1.8, easeOutCubic(p)), Math.abs(Math.sin(t * 18)) * 0.25, -1.2];
      roguePose.yaw = -0.95;
      roguePose.lean = 0.22;
      roguePose.legL = [Math.sin(t * 18) * 0.72, 0, 0];
      roguePose.legR = [-Math.sin(t * 18) * 0.72, 0, 0];
      roguePose.armL = [-Math.sin(t * 18) * 0.60, -0.14, 0];
      roguePose.armR = [Math.sin(t * 18) * 0.60, 0.16, 0];
      doorOpen = 0;
      flashOpacity = 0;
      break;

    case 'low_rogue_kick':
      // ZERO milky fade! Clean side-hinge door swing + rogue kicking LEFT straight into door!
      showMoon = false;
      doorOpen = easeOutCubic(clamp(age / 0.25));
      cameraPos = [3.8, 3.1, 9.2];
      cameraLook = [-0.4, 2.8, -3.2];
      cameraFov = 50;
      bakerPose.position = [-2.55, 0, -2.6];
      bakerPose.yaw = 0.42;
      roguePose.position = [1.25, 0.0, -3.4];
      roguePose.yaw = -2.45; // kicks cleanly left-inward toward bakery door!
      roguePose.lean = -0.15;
      roguePose.legL = [-1.08, 0, 0];
      roguePose.armL = [0.35, -0.28, 0];
      roguePose.armR = [-0.50, 0.28, 0];
      roguePose.squash = 0.94 + dampSpring(age, 26, 8) * 0.10;
      flashOpacity = 0;
      break;

    case 'cu_rogue':
      showMoon = false;
      doorOpen = 1;
      cameraPos = [1.4, 4.35, lerp(6.6, 5.9, p)];
      cameraLook = [2.15, 4.15, 0.8];
      cameraFov = 38;
      roguePose.yaw = -0.28;
      roguePose.armR = [-1.25, 0.16, 0.12];
      roguePose.armL = [0.16, -0.18, 0];
      daggerGlow = 0.9;
      break;

    case 'two_shot_standoff':
      showMoon = false;
      doorOpen = 1;
      cameraPos = [0.4, 3.8, 12.6];
      cameraLook = [0.0, 3.5, 0.0];
      cameraFov = 45;
      break;

    case 'cu_baker_dutch':
      showMoon = false;
      doorOpen = 1;
      cameraPos = [-1.5, 4.2, lerp(6.0, 5.25, easeOutCubic(p))];
      cameraLook = [-1.95, 4.25, -0.3];
      cameraFov = 37;
      cameraRoll = -0.11;
      bakerPose.yaw = 0.18;
      bakerPose.head = [-0.04, 0.08, -0.08];
      // Sharp additive 4-point star eye glint popping in for ~8 frames and fading cleanly!
      eyeGlow = ageFrames >= 2 && ageFrames <= 11 ? Math.sin(((ageFrames - 2) / 9) * Math.PI) : 0;
      break;

    case 'hero_runes_wide':
      // Extra low upward-tilted angle on "SLAMMED" + NO moon + baker holds smirk!
      showMoon = false;
      doorOpen = 1;
      cameraPos = [0.2, 1.32, 17.6];
      cameraLook = [0.0, 4.75, -0.8];
      cameraFov = 52;
      bakerPose.position = [-2.35, 0, -0.2];
      bakerPose.yaw = 0.24;
      bakerPose.face = 'smirk';
      bakerPose.armL = [-0.06, -0.12, 0];
      bakerPose.armR = [-0.42, 0.14, 0];
      bakerPose.squash = 1 + dampSpring(age, 20, 8) * 0.06;
      roguePose.position = [2.45, 0, 0.7];
      roguePose.yaw = -0.60;
      roguePose.armL = [-0.28, -0.18, 0];
      roguePose.armR = [-0.30, 0.18, 0];
      roguePose.lean = -0.08;
      flashOpacity = ageFrames < 2 ? 0.52 : 0;
      break;

    case 'low_rogue_trapped':
      showMoon = false;
      doorOpen = 1;
      cameraPos = [1.8, 1.85, 9.4];
      cameraLook = [2.15, 3.4, 0.8];
      cameraFov = 50;
      roguePose.position = [2.15, 0.0, 0.8];
      roguePose.yaw = -0.35;
      roguePose.armL = [-0.9, -0.58, 0];
      roguePose.armR = [-0.9, 0.58, 0];
      roguePose.squash = 0.90 + dampSpring(age, 24, 9) * 0.12;
      break;

    case 'cu_baker_hero':
      showMoon = false;
      doorOpen = 1;
      cameraPos = [-1.3, 4.1, lerp(6.8, 6.1, p)];
      cameraLook = [-1.95, 4.2, -0.3];
      cameraFov = 39;
      cameraRoll = -0.06;
      bakerPose.yaw = 0.18;
      bakerPose.head = [-0.04, 0.06, -0.05];
      break;

    case 'cu_rogue_shock':
      showMoon = false;
      doorOpen = 1;
      cameraPos = [1.6, 4.35, lerp(6.2, 5.6, p)];
      cameraLook = [2.15, 4.25, 0.8];
      cameraFov = 37;
      roguePose.yaw = -0.22;
      roguePose.head = [0, Math.sin(t * 24) * 0.05, 0];
      roguePose.armL = [-0.5, -0.38, 0];
      roguePose.armR = [-0.5, 0.38, 0];
      break;

    case 'high_trap_reveal':
      showMoon = false;
      doorOpen = 1;
      cameraPos = [2.2, 8.2, 12.2];
      cameraLook = [2.0, 2.6, 0.5];
      cameraFov = 50;
      roguePose.position = [2.15, 0.25 + Math.sin(t * 14) * 0.15, 0.8];
      roguePose.armL = [0, -1.25, 0];
      roguePose.armR = [0, 1.25, 0];
      break;

    case 'cu_baker_snap':
      // Tight punch-in: right hand raised in crisp snap pose w/ fingertip star flash!
      showMoon = false;
      doorOpen = 1;
      cameraPos = [-0.6, 4.05, lerp(7.8, 7.0, easeOutCubic(p))];
      cameraLook = [-1.25, 4.0, 0.1];
      cameraFov = 42;
      bakerPose.yaw = 0.26;
      bakerPose.face = 'smirk';
      bakerPose.armR = [-1.52, 0.20, 0];
      bakerPose.armL = [0.1, -0.14, 0];
      bakerPose.head = [0, 0.12, -0.05];
      snapFlare = p > 0.18 ? Math.max(0.35, 1.0 - Math.abs(p - 0.50) * 2.0) : 0.35;
      flashOpacity = 0;
      break;

    case 'finale_blast':
      // Exact 2-frame pure white impact flash + heavy shake + NO moon + baker HOLDS smirk & raised snap arm!
      showMoon = false;
      doorOpen = 1;
      cameraPos = [0.4, 2.9, lerp(14.5, 16.2, easeOutCubic(p))];
      cameraLook = [0.9, 4.0, 0.6];
      cameraFov = 52;
      bakerPose.yaw = 0.25;
      bakerPose.face = 'smirk';
      bakerPose.armR = [-1.52, 0.20, 0]; // held raised snap pose!
      bakerPose.armL = [0.1, -0.14, 0];
      roguePose.position = [2.2 + p * 0.9, 1.1 + easeOutCubic(p) * 5.2, 0.8];
      roguePose.lean = -0.35 - p * 0.78;
      roguePose.roll = p * 1.1;
      roguePose.armL = [0.2, -1.4, 0];
      roguePose.armR = [0.2, 1.4, 0];
      roguePose.legL = [0.5, 0, 0];
      roguePose.legR = [-0.5, 0, 0];
      flashOpacity = ageFrames < 2 ? 0.96 : ageFrames < 6 ? (1 - (ageFrames - 2) / 4) * 0.35 : 0;
      break;
  }

  return {
    cameraPos: [cameraPos[0] + sx, cameraPos[1] + sy, cameraPos[2]],
    cameraLook,
    cameraFov,
    cameraRoll,
    bakerPose,
    roguePose,
    doorOpen,
    showMoon,
    eyeGlow,
    daggerGlow,
    snapFlare,
    flashOpacity,
  };
}
