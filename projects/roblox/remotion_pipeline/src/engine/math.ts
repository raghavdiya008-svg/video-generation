export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / Math.max(1e-6, b - a));
  return t * t * (3 - 2 * t);
};
export const easeOutCubic = (x: number) => 1 - (1 - clamp(x)) ** 3;
export const easeOutBack = (x: number) => {
  const u = clamp(x) - 1;
  return 1 + 2.7 * u ** 3 + 1.7 * u ** 2;
};
export const dampSpring = (age: number, freq = 22, decay = 7) =>
  age > 0 ? Math.exp(-decay * age) * Math.sin(freq * age) : 0;

/** Deterministic PRNG (never Math.random!) */
export function seededRng(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic camera micro-shake driven purely by frame number */
export function cameraShake(frame: number, ageFrames: number, strength: number): [number, number] {
  if (strength <= 0 || ageFrames < 0) return [0, 0];
  const decay = Math.exp(-ageFrames * 0.24);
  const sx = Math.sin(frame * 2.91 + 0.7) * Math.cos(frame * 1.47);
  const sy = Math.cos(frame * 3.17 + 1.9) * Math.sin(frame * 1.83);
  return [sx * strength * decay, sy * strength * 0.72 * decay];
}

/** Deterministic blink window check */
export function isBlinking(frame: number, offset = 0): boolean {
  const p = (frame + offset) % 95;
  return p >= 90 && p <= 93;
}
