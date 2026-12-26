import { FaceKey } from '../engine/types';

export interface AnimatedPose {
  position: [number, number, number];
  yaw: number;
  lean: number;
  twist: number;
  roll: number;
  squash: number;
  head: [number, number, number]; // [pitch, yaw, roll]
  armL: [number, number, number]; // [swingX, spreadZ, twistY]
  armR: [number, number, number];
  legL: [number, number, number];
  legR: [number, number, number];
  face: FaceKey;
}

export type MotionClipName =
  | 'idle_breathe_look'
  | 'walk_cycle'
  | 'cast_raise'
  | 'sit_idle'
  | 'kneel_slump'
  | 'knockback_tumble';

export interface FaceSwapCue {
  atOffsetSec: number;
  face: FaceKey;
}

export interface CharacterKeyframe {
  atOffsetSec: number;
  position?: [number, number, number];
  yaw?: number;
  lean?: number;
  twist?: number;
  roll?: number;
  squash?: number;
  head?: [number, number, number];
  armL?: [number, number, number];
  armR?: [number, number, number];
  legL?: [number, number, number];
  legR?: [number, number, number];
  ease?: 'smooth' | 'backOut' | 'spring';
}

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

export const easeInOutCubic = (x: number) => {
  const t = clamp(x);
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
};

export const easeBackOut = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const u = clamp(x) - 1;
  return 1 + c3 * u * u * u + c1 * u * u;
};

export const easeSpring = (x: number) => {
  const t = clamp(x);
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 - Math.exp(-7 * t) * Math.cos(t * 14);
};

function applyEase(t: number, mode: CharacterKeyframe['ease'] = 'smooth'): number {
  if (mode === 'backOut') return easeBackOut(t);
  if (mode === 'spring') return easeSpring(t);
  return easeInOutCubic(t);
}

export const NEUTRAL_POSE: AnimatedPose = {
  position: [0, 0, 0],
  yaw: 0,
  lean: 0,
  twist: 0,
  roll: 0,
  squash: 1,
  head: [0, 0, 0],
  armL: [0.04, -0.10, 0],
  armR: [0.04, 0.10, 0],
  legL: [0, 0, 0],
  legR: [0, 0, 0],
  face: 'deadpan',
};

/** Resolve timestamped mid-shot face swaps (`faceTimeline`) */
export function resolveFaceTimeline(
  offsetSec: number,
  defaultFace: FaceKey,
  timeline?: FaceSwapCue[]
): FaceKey {
  if (!timeline || timeline.length === 0) return defaultFace;
  let active = defaultFace;
  for (const cue of timeline) {
    if (offsetSec >= cue.atOffsetSec) active = cue.face;
  }
  return active;
}

/**
 * Reusable deterministic motion clips driven purely by offsetSec inside a shot.
 * (No useFrame, no Math.random!)
 */
export function evaluateMotionClip(
  clip: MotionClipName,
  offsetSec: number,
  base: Partial<AnimatedPose> = {}
): AnimatedPose {
  const p: AnimatedPose = { ...NEUTRAL_POSE, ...base };
  const t = Math.max(0, offsetSec);

  switch (clip) {
    case 'idle_breathe_look': {
      const b = Math.sin(t * 2.5);
      p.lean += b * 0.025;
      p.squash = 1 + b * 0.015;
      p.head = [
        p.head[0] + Math.sin(t * 1.4) * 0.05,
        p.head[1] + Math.sin(t * 1.15) * 0.24,
        p.head[2] + Math.cos(t * 0.9) * 0.04,
      ];
      p.armL = [p.armL[0] + b * 0.04, p.armL[1] - 0.02 * Math.abs(b), 0];
      p.armR = [p.armR[0] - b * 0.04, p.armR[1] + 0.02 * Math.abs(b), 0];
      break;
    }

    case 'walk_cycle': {
      const ph = t * 6.8;
      const s = Math.sin(ph);
      const bob = Math.abs(Math.cos(ph)) * 0.16;
      p.position = [p.position[0], p.position[1] + bob, p.position[2]];
      p.lean += 0.08;
      p.twist = s * 0.12;
      p.roll = Math.cos(ph) * 0.04;
      p.legL = [s * 0.62, 0, 0];
      p.legR = [-s * 0.62, 0, 0];
      p.armL = [-s * 0.56, -0.10, 0];
      p.armR = [s * 0.56, 0.10, 0];
      p.head = [p.head[0] - 0.04, p.head[1] - s * 0.08, 0];
      break;
    }

    case 'cast_raise': {
      // Anticipation dip (0-0.28s) -> spring raise arm (0.28-0.68s) -> confident hold w/ breath
      if (t < 0.28) {
        const k = easeInOutCubic(t / 0.28);
        p.lean = lerp(0, 0.18, k);
        p.squash = lerp(1, 0.90, k);
        p.armR = lerp3([0.05, 0.10, 0], [0.45, 0.18, 0], k);
        p.armL = lerp3([0.05, -0.10, 0], [0.22, -0.22, 0], k);
      } else {
        const k = easeSpring((t - 0.28) / 0.42);
        const holdBreath = Math.sin((t - 0.7) * 3.0) * 0.03;
        p.lean = lerp(0.18, -0.06, k) + holdBreath;
        p.squash = lerp(0.90, 1.04, k);
        p.armR = lerp3([0.45, 0.18, 0], [-1.75, 0.28, 0], k);
        p.armL = lerp3([0.22, -0.22, 0], [-0.22, -0.28, 0], k);
        p.head = [lerp(0.08, -0.08, k), p.head[1], lerp(0, -0.06, k)];
      }
      break;
    }

    case 'sit_idle': {
      const b = Math.sin(t * 2.2);
      p.position = [p.position[0], p.position[1] - 0.95, p.position[2]];
      p.legL = [-1.48, -0.05, 0];
      p.legR = [-1.48, 0.05, 0];
      p.armL = [-0.55, -0.10, 0];
      p.armR = [-0.55, 0.10, 0];
      p.lean = 0.06 + b * 0.025;
      p.head = [0.06, Math.sin(t * 1.1) * 0.18, 0];
      break;
    }

    case 'kneel_slump': {
      const b = Math.sin(t * 1.8);
      p.position = [p.position[0], p.position[1] - 0.72, p.position[2]];
      p.lean = 0.36 + b * 0.03;
      p.legL = [-1.2, -0.08, 0];
      p.legR = [0.45, 0.08, 0];
      p.armL = [0.15, -0.18, 0];
      p.armR = [0.15, 0.18, 0];
      p.head = [0.34 + b * 0.03, 0, 0];
      break;
    }

    case 'knockback_tumble': {
      const k = easeInOutCubic(clamp(t / 1.1));
      p.position = [p.position[0] + k * 2.6, p.position[1] + Math.sin(k * Math.PI) * 3.1, p.position[2] - k * 1.8];
      p.lean = lerp(0, -1.15, k);
      p.roll = lerp(0, 1.35, k);
      p.twist = lerp(0, 0.85, k);
      p.armL = [-0.45, -1.35, 0];
      p.armR = [-0.45, 1.35, 0];
      p.legL = [0.55, -0.14, 0];
      p.legR = [-0.55, 0.14, 0];
      p.squash = 1 + Math.sin(t * 16) * 0.06;
      break;
    }
  }

  return p;
}

/** Blend a list of partial CharacterKeyframes smoothly with optional overshoot/spring */
export function evaluateKeyframes(
  keyframes: CharacterKeyframe[],
  offsetSec: number,
  seed: AnimatedPose
): AnimatedPose {
  if (!keyframes.length) return seed;
  const sorted = [...keyframes].sort((a, b) => a.atOffsetSec - b.atOffsetSec);
  const full = (k: CharacterKeyframe, base: AnimatedPose): AnimatedPose => ({
    ...base,
    position: k.position ?? base.position,
    yaw: k.yaw ?? base.yaw,
    lean: k.lean ?? base.lean,
    twist: k.twist ?? base.twist,
    roll: k.roll ?? base.roll,
    squash: k.squash ?? base.squash,
    head: k.head ?? base.head,
    armL: k.armL ?? base.armL,
    armR: k.armR ?? base.armR,
    legL: k.legL ?? base.legL,
    legR: k.legR ?? base.legR,
  });

  if (offsetSec <= sorted[0].atOffsetSec) return full(sorted[0], seed);
  if (offsetSec >= sorted[sorted.length - 1].atOffsetSec) return full(sorted[sorted.length - 1], seed);

  let i = 0;
  while (i < sorted.length - 2 && offsetSec > sorted[i + 1].atOffsetSec) i++;
  const a = full(sorted[i], seed);
  const b = full(sorted[i + 1], seed);
  const rawT = (offsetSec - sorted[i].atOffsetSec) / Math.max(1e-5, sorted[i + 1].atOffsetSec - sorted[i].atOffsetSec);
  const e = applyEase(rawT, sorted[i + 1].ease);

  return {
    position: lerp3(a.position, b.position, e),
    yaw: lerp(a.yaw, b.yaw, e),
    lean: lerp(a.lean, b.lean, e),
    twist: lerp(a.twist, b.twist, e),
    roll: lerp(a.roll, b.roll, e),
    squash: lerp(a.squash, b.squash, e),
    head: lerp3(a.head, b.head, e),
    armL: lerp3(a.armL, b.armL, e),
    armR: lerp3(a.armR, b.armR, e),
    legL: lerp3(a.legL, b.legL, e),
    legR: lerp3(a.legR, b.legR, e),
    face: seed.face,
  };
}
