/**
 * Reusable Keyframe Animation Evaluator (After Effects / Blender-style curves)
 * Keyframe format: [timeSec, value, easingName = 'io']
 * Supported easings: 'hold', 'lin', 'in', 'out', 'io', 'back', 'softBack', 'elastic', 'bounce'
 */

export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a, b, t) => a + (b - a) * t;

export const EASINGS = {
  hold: () => 0,
  lin: (t) => t,
  in: (t) => t * t * t,
  out: (t) => 1 - Math.pow(1 - t, 3),
  io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  quadOut: (t) => 1 - (1 - t) * (1 - t),
  back: (t) => {
    const c1 = 1.70158;
    const c3 = c1 + 1;
    const x = t - 1;
    return 1 + c3 * x * x * x + c1 * x * x;
  },
  softBack: (t) => {
    const c1 = 1.15;
    const c3 = c1 + 1;
    const x = t - 1;
    return 1 + c3 * x * x * x + c1 * x * x;
  },
  elastic: (t) => {
    if (t === 0 || t === 1) return t;
    return Math.pow(2, -9 * t) * Math.sin((t * 9 - 0.75) * ((2 * Math.PI) / 3)) + 1;
  },
  bounce: (t) => {
    const n1 = 7.5625, d1 = 2.75;
    if (t < 1 / d1) return n1 * t * t;
    if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
    if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
    return n1 * (t -= 2.625 / d1) * t + 0.984375;
  },
};

/** Evaluate a single scalar keyframe track at time t */
export function kf(track, t, fallback = 0) {
  if (!track || track.length === 0) return fallback;
  if (t <= track[0][0]) return track[0][1];
  const last = track[track.length - 1];
  if (t >= last[0]) return last[1];
  for (let i = 0; i < track.length - 1; i++) {
    const [t0, v0, easeName] = track[i];
    const [t1, v1] = track[i + 1];
    if (t >= t0 && t <= t1) {
      if (easeName === 'hold') return v0;
      const u = clamp01((t - t0) / Math.max(1e-6, t1 - t0));
      const fn = EASINGS[easeName || 'io'] || EASINGS.io;
      return lerp(v0, v1, fn(u));
    }
  }
  return last[1];
}

/** Smooth periodic blink curve (returns 0 = open, 1 = closed) */
export function autoBlink(t, period = 3.1, offset = 0.7, dur = 0.14) {
  const phase = (t + offset) % period;
  if (phase > dur) return 0;
  return Math.sin((phase / dur) * Math.PI);
}

/** Damped impulse shake for impacts & jolts */
export function impulseShake(t, tHit, amp = 22, dur = 0.42, freq = 58) {
  const dt = t - tHit;
  if (dt < 0 || dt > dur) return 0;
  return Math.sin(dt * freq) * amp * Math.pow(1 - dt / dur, 2.0);
}

/** Physical gravity drop + realistic multi-bounce height solver */
export function gravityDrop(t, tRelease, yStart, yFloor, g = 4600, restitution = 0.36) {
  if (t <= tRelease) return yStart;
  let dt = t - tRelease;
  let h = yFloor - yStart; // positive distance downward (screen Y grows down!)
  let v = 0;
  let y = yStart;
  // First fall
  const t1 = Math.sqrt((2 * Math.max(0, h)) / g);
  if (dt <= t1) {
    return yStart + 0.5 * g * dt * dt;
  }
  dt -= t1;
  v = g * t1 * restitution;
  // Up to 3 crisp diminishing bounces
  for (let b = 0; b < 3; b++) {
    const tb = (2 * v) / g;
    if (tb < 0.025 || dt <= 0) return yFloor;
    if (dt <= tb) {
      return yFloor - (v * dt - 0.5 * g * dt * dt);
    }
    dt -= tb;
    v *= restitution;
  }
  return yFloor;
}

/** Deterministic seeded PRNG so every frame is pure f(t) */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
