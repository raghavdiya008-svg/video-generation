import React from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { easeInOutCubic } from './Animator';

export type CameraMotionPreset =
  | 'dolly_push'
  | 'slow_arc'
  | 'over_shoulder'
  | 'overhead_topdown'
  | 'low_angle_tilt'
  | 'impact_shake';

export interface CameraTrack {
  preset?: CameraMotionPreset;
  fromPos: [number, number, number];
  toPos: [number, number, number];
  fromTarget: [number, number, number];
  toTarget: [number, number, number];
  fromFov: number;
  toFov: number;
  handheld?: number; // subtle deterministic breathing amplitude
  shake?: number;    // damped impact shake magnitude
  roll?: number;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export interface ResolvedCamera {
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
  roll: number;
  focusDistance: number;
}

/**
 * Pure deterministic camera track resolver driven 100% by Remotion's useCurrentFrame().
 * Includes cubic ease-in-out interpolation, subtle sine handheld breathing, and damped shake.
 */
export function resolveCameraTrack(
  track: CameraTrack,
  frame: number,
  shotStartFrame: number,
  shotEndFrame: number
): ResolvedCamera {
  const ageFrames = Math.max(0, frame - shotStartFrame);
  const lenFrames = Math.max(1, shotEndFrame - shotStartFrame);
  const e = easeInOutCubic(Math.min(1, ageFrames / lenFrames));

  let px = lerp(track.fromPos[0], track.toPos[0], e);
  let py = lerp(track.fromPos[1], track.toPos[1], e);
  let pz = lerp(track.fromPos[2], track.toPos[2], e);
  const tx = lerp(track.fromTarget[0], track.toTarget[0], e);
  const ty = lerp(track.fromTarget[1], track.toTarget[1], e);
  const tz = lerp(track.fromTarget[2], track.toTarget[2], e);
  const fov = lerp(track.fromFov, track.toFov, e);

  // Subtle curved arc offset when using `slow_arc`
  if (track.preset === 'slow_arc') {
    const r0 = Math.hypot(track.fromPos[0] - tx, track.fromPos[2] - tz);
    const a0 = Math.atan2(track.fromPos[0] - tx, track.fromPos[2] - tz);
    const a1 = Math.atan2(track.toPos[0] - tx, track.toPos[2] - tz);
    const r1 = Math.hypot(track.toPos[0] - tx, track.toPos[2] - tz);
    const a = lerp(a0, a1, e);
    const r = lerp(r0, r1, e);
    px = tx + Math.sin(a) * r;
    pz = tz + Math.cos(a) * r;
  }

  // Deterministic handheld breathing motion (pseudo-Perlin harmonic sum)
  const h = track.handheld ?? 0.045;
  const bx = (Math.sin(frame * 0.083) * 0.65 + Math.cos(frame * 0.171 + 1.2) * 0.35) * h;
  const by = (Math.cos(frame * 0.097 + 0.4) * 0.65 + Math.sin(frame * 0.213) * 0.35) * h * 0.7;

  // Damped impact shake
  let sx = 0;
  let sy = 0;
  const sh = track.shake ?? (track.preset === 'impact_shake' ? 0.28 : 0);
  if (sh > 0) {
    const decay = Math.exp(-ageFrames * 0.18);
    sx = Math.sin(frame * 2.8) * Math.cos(frame * 1.5) * sh * decay;
    sy = Math.cos(frame * 3.1) * Math.sin(frame * 1.9) * sh * 0.75 * decay;
  }

  const pos: [number, number, number] = [px + bx + sx, py + by + sy, pz];
  const target: [number, number, number] = [tx, ty, tz];
  const focusDistance = Math.hypot(pos[0] - target[0], pos[1] - target[1], pos[2] - target[2]);

  return {
    pos,
    target,
    fov,
    roll: track.roll ?? 0,
    focusDistance,
  };
}

export const CameraRig: React.FC<{ resolved: ResolvedCamera }> = ({ resolved }) => {
  const { camera } = useThree();
  const cam = camera as THREE.PerspectiveCamera;
  cam.position.set(resolved.pos[0], resolved.pos[1], resolved.pos[2]);
  cam.fov = resolved.fov;
  cam.up.set(Math.sin(resolved.roll), Math.cos(resolved.roll), 0);
  cam.lookAt(resolved.target[0], resolved.target[1], resolved.target[2]);
  cam.updateProjectionMatrix();
  return null;
};
