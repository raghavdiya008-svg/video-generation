/**
 * Keyframe Animation Core (After Effects / Blender-grade interpolation curves)
 * + deterministic PRNG + 2-bone IK + spring overshoot + lip-sync envelope reader.
 */
export const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const lerp = (a, b, t) => a + (b - a) * t;

export const EASINGS = {
  hold: () => 0,
  lin: (t) => t,
  in: (t) => t * t * t,
  out: (t) => 1 - Math.pow(1 - t, 3),
  io: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => {
    const c1 = 1.70158, c3 = c1 + 1, x = t - 1;
    return 1 + c3 * x * x * x + c1 * x * x;
  },
  softBack: (t) => {
    const c1 = 1.05, c3 = c1 + 1, x = t - 1;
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

export function kf(track, t, fallback = 0) {
  if (!track || !track.length) return fallback;
  if (t <= track[0][0]) return track[0][1];
  const last = track[track.length - 1];
  if (t >= last[0]) return last[1];
  for (let i = 0; i < track.length - 1; i++) {
    const [t0, v0, ease] = track[i];
    const [t1, v1] = track[i + 1];
    if (t >= t0 && t <= t1) {
      if (ease === 'hold') return v0;
      const u = clamp01((t - t0) / Math.max(1e-6, t1 - t0));
      return lerp(v0, v1, (EASINGS[ease || 'io'] || EASINGS.io)(u));
    }
  }
  return last[1];
}

export function autoBlink(t, period = 3.2, offset = 0.5, dur = 0.13) {
  const p = (t + offset) % period;
  return p > dur ? 0 : Math.sin((p / dur) * Math.PI);
}

export function impulseShake(t, tHit, amp = 18, dur = 0.36, freq = 62) {
  const dt = t - tHit;
  if (dt < 0 || dt > dur) return 0;
  return Math.sin(dt * freq) * amp * Math.pow(1 - dt / dur, 2.0);
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 2-bone IK solver for curved natural elbow/knee arcs */
export function solveIK(x0, y0, x1, y1, len1, len2, bendDir = 1) {
  const dx = x1 - x0, dy = y1 - y0;
  const d = Math.max(0.001, Math.min(len1 + len2 - 0.5, Math.hypot(dx, dy)));
  const a = (len1 * len1 - len2 * len2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, len1 * len1 - a * a));
  const mx = x0 + (a * dx) / d, my = y0 + (a * dy) / d;
  return { x: mx + (bendDir * h * -dy) / d, y: my + (bendDir * h * dx) / d };
}
