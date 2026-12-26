import React, { useMemo } from 'react';
import * as THREE from 'three';
import { VfxKey } from './types';
import { createRuneCircleTexture, createStarFlareTexture } from './textures';
import { clamp, easeOutBack, easeOutCubic } from './math';

export interface MagicVfxProps {
  vfx: VfxKey;
  frame: number;
  shotStartFrame: number;
  fps: number;
}

const hdr = (hex: string, mult: number) => new THREE.Color(hex).multiplyScalar(mult);

/**
 * Selective-Bloom additive magic VFX.
 * Every glowing material sets `toneMapped={false}` and HDR RGB > 1.0 so ONLY magic blooms
 * while characters and the bakery stay razor crisp!
 */
export const MagicVfx: React.FC<MagicVfxProps> = ({ vfx, frame, shotStartFrame, fps }) => {
  const t = frame / fps;
  const age = Math.max(0, (frame - shotStartFrame) / fps);

  const texGold = useMemo(() => createRuneCircleTexture('#ffcf5c'), []);
  const texCyan = useMemo(() => createRuneCircleTexture('#6de8ff'), []);
  const texFlare = useMemo(() => createStarFlareTexture(), []);

  const boltGeos = useMemo(() => {
    const makeBolt = (seed: number, r: number) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 10; i++) {
        const u = i / 10;
        const x = i === 0 || i === 10 ? 0 : Math.sin(i * 4.3 + seed) * 0.42;
        const z = i === 0 || i === 10 ? 0 : Math.cos(i * 3.1 + seed) * 0.36;
        pts.push(new THREE.Vector3(x, (1 - u) * 11.5, z));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, r, 6, false);
    };
    return [makeBolt(0.4, 0.14), makeBolt(2.1, 0.10), makeBolt(4.0, 0.12)];
  }, []);

  if (vfx === 'none' || vfx === 'eye_flash') return null;

  const pop = easeOutBack(clamp(age / 0.24));
  const spin = t * 1.4;

  // Reusable concentric dual-ring rune disc
  const RuneDisc = ({
    pos,
    rot = [0, 0, 0],
    size = 4.2,
    color = '#ffc84a',
    mult = 2.4,
    speed = 1.0,
    scale = 1.0,
    opacity = 0.95,
  }: {
    pos: [number, number, number];
    rot?: [number, number, number];
    size?: number;
    color?: string;
    mult?: number;
    speed?: number;
    scale?: number;
    opacity?: number;
  }) => (
    <group position={pos} rotation={rot} scale={[scale, scale, scale]}>
      <mesh rotation={[0, 0, spin * speed]}>
        <planeGeometry args={[size, size]} />
        <meshBasicMaterial
          map={color === '#6de8ff' ? texCyan : texGold}
          color={hdr(color, mult)}
          toneMapped={false}
          transparent
          opacity={opacity}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh position={[0, 0, 0.05]} rotation={[0, 0, -spin * speed * 1.6]}>
        <planeGeometry args={[size * 0.62, size * 0.62]} />
        <meshBasicMaterial
          map={texGold}
          color={hdr('#fff3c4', mult * 0.95)}
          toneMapped={false}
          transparent
          opacity={opacity * 0.85}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </mesh>
    </group>
  );

  // 4-point star flare
  const StarFlare = ({
    pos,
    size = 2.2,
    color = '#ffdc75',
    mult = 3.2,
    rotZ = 0,
  }: {
    pos: [number, number, number];
    size?: number;
    color?: string;
    mult?: number;
    rotZ?: number;
  }) => (
    <mesh position={pos} rotation={[0, 0, rotZ]}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial
        map={texFlare}
        color={hdr(color, mult)}
        toneMapped={false}
        transparent
        opacity={0.95}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
        side={THREE.DoubleSide}
      />
    </mesh>
  );

  return (
    <group>
      {vfx === 'aura_warm' && (
        <>
          <RuneDisc pos={[-2.6, 3.6, -2.1]} size={5.2} color="#ffc84a" mult={2.6} scale={0.4 + 0.6 * pop} />
          <RuneDisc pos={[-2.6, 0.06, -0.4]} rot={[-Math.PI / 2, 0, 0]} size={5.8} color="#ffb938" mult={2.2} scale={pop} />
          <StarFlare pos={[-1.0, 4.9, -0.5]} size={1.6 + Math.sin(t * 14) * 0.3} rotZ={t * 1.6} />
          <pointLight position={[-2.6, 3.0, 0.8]} color="#ffbe55" intensity={24} distance={16} decay={1.6} />
        </>
      )}

      {vfx === 'kick_spark' && (
        <>
          <StarFlare pos={[-0.2, 2.1, -4.7]} size={2.8 * (1 - clamp(age / 0.45))} color="#ffe088" mult={3.0} rotZ={age * 3.2} />
          <RuneDisc pos={[-0.2, 0.06, -4.5]} rot={[-Math.PI / 2, 0, 0]} size={3.2} color="#ffaa48" mult={1.9} scale={0.5 + easeOutCubic(age / 0.35) * 0.8} opacity={1 - clamp(age / 0.55)} />
          <pointLight position={[-0.2, 2.4, -4.0]} color="#ffaa55" intensity={22 * (1 - clamp(age / 0.45))} distance={14} decay={1.8} />
        </>
      )}

      {vfx === 'dagger_glint' && (
        <StarFlare pos={[4.0, 3.3, 1.9]} size={1.8 + Math.sin(t * 20) * 0.35} color="#ff99aa" mult={3.6} rotZ={t * 2.2} />
      )}

      {(vfx === 'rune_wall' || vfx === 'snap_flare') && (
        <>
          {/* Dramatic glowing concentric Rank-S rune wall behind the quiet baker */}
          <RuneDisc pos={[-2.0, 3.9, -2.8]} size={6.4} color="#ffc442" mult={1.85} scale={pop} speed={0.8} />
          <RuneDisc pos={[-4.8, 6.4, -3.7]} size={3.6} color="#ffae34" mult={1.72} scale={pop} speed={-1.2} />
          <RuneDisc pos={[1.3, 6.0, -3.5]} size={3.8} color="#58e2ff" mult={1.75} scale={pop} speed={1.3} />
          <RuneDisc pos={[-4.8, 2.0, -3.1]} size={2.8} color="#58e2ff" mult={1.65} scale={pop} speed={-1.4} />
          <RuneDisc pos={[1.0, 1.9, -3.0]} size={3.0} color="#ffcb54" mult={1.70} scale={pop} speed={1.1} />
          {/* Foreground framing ground rune */}
          <RuneDisc pos={[-1.9, 0.06, -0.2]} rot={[-Math.PI / 2, 0, 0]} size={6.2} color="#ffc442" mult={1.65} scale={pop} />
          {/* Sharp 4-point star flares (sleek, NOT blown-out blobs!) */}
          <StarFlare pos={[-4.5, 6.5, -2.8]} size={1.25 + Math.sin(t * 11) * 0.22} color="#ffe488" mult={2.15} rotZ={t * 0.9} />
          <StarFlare pos={[1.3, 6.0, -2.5]} size={1.15 + Math.cos(t * 13) * 0.2} color="#8eeeff" mult={2.10} rotZ={-t * 1.1} />
          <StarFlare pos={[-2.0, 7.8, -2.2]} size={1.2 + Math.sin(t * 15) * 0.2} color="#fff2c8" mult={2.2} rotZ={t * 1.5} />
          {/* Subtle backlighting positioned BEHIND baker so his face & apron stay crisp! */}
          <pointLight position={[-2.0, 3.8, -2.4]} color="#ffbe52" intensity={12} distance={18} decay={1.8} />
          {vfx === 'snap_flare' && (
            <StarFlare pos={[-0.55, 3.85, 0.72]} size={1.6 * Math.max(0.2, 1 - Math.abs(age - 0.14) * 3.2)} color="#ffffff" mult={2.9} rotZ={age * 5.0} />
          )}
        </>
      )}

      {vfx === 'rune_trap' && (
        <>
          {/* Trap ring + glowing bolts slamming around the cocky rogue */}
          <RuneDisc pos={[2.7, 0.06, 0.9]} rot={[-Math.PI / 2, 0, 0]} size={6.4} color="#ffc644" mult={2.6} scale={0.7 + 0.3 * pop} speed={1.8} />
          <RuneDisc pos={[2.7, 7.2, 0.9]} rot={[Math.PI / 2, 0, 0]} size={5.2} color="#6de8ff" mult={2.6} scale={pop} speed={-2.2} />
          {/* 3 vertical HDR energy bolts locking the rogue in! */}
          <group position={[1.1, 0, 1.8]} rotation={[0, Math.floor(frame / 2) * 0.8, 0]}>
            <mesh geometry={boltGeos[0]}>
              <meshBasicMaterial color={hdr('#ffdf78', 3.4)} toneMapped={false} transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
          <group position={[4.2, 0, 0.2]} rotation={[0, Math.floor(frame / 2) * 1.1, 0]}>
            <mesh geometry={boltGeos[1]}>
              <meshBasicMaterial color={hdr('#7deaff', 3.5)} toneMapped={false} transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
          <group position={[2.7, 0, -0.7]} rotation={[0, Math.floor(frame / 2) * 1.7, 0]}>
            <mesh geometry={boltGeos[2]}>
              <meshBasicMaterial color={hdr('#ffcb52', 3.2)} toneMapped={false} transparent opacity={0.90} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>
          <pointLight position={[2.2, 3.2, -1.2]} color="#ffbe55" intensity={16} distance={16} decay={1.8} />
        </>
      )}

      {vfx === 'blast_finale' && (
        <>
          <RuneDisc pos={[2.7, 0.08, 0.9]} rot={[-Math.PI / 2, 0, 0]} size={9.5} color="#ffd058" mult={2.8} scale={0.6 + easeOutCubic(age / 0.45) * 0.8} />
          {/* Concentric expanding glowing shockwave torus rim (keeps rogue readable inside!) */}
          <mesh position={[2.7, 2.8, 0.9]} rotation={[Math.PI / 2 + age * 0.4, 0, 0]} scale={[1 + easeOutCubic(age / 0.65) * 4.2, 1 + easeOutCubic(age / 0.65) * 4.2, 1]}>
            <torusGeometry args={[1.1, 0.14, 12, 36]} />
            <meshBasicMaterial color={hdr('#ffe07a', 3.6)} toneMapped={false} transparent opacity={Math.max(0.15, 1 - age * 0.9)} blending={THREE.AdditiveBlending} depthWrite={false} />
          </mesh>
          <StarFlare pos={[2.7, 3.2, 2.1]} size={6.5 * Math.max(0.25, 1 - age * 0.85)} color="#fff2c2" mult={4.5} rotZ={age * 2.4} />
          <pointLight position={[2.4, 3.4, -0.8]} color="#ffbb44" intensity={24} distance={22} decay={1.6} />
        </>
      )}
    </group>
  );
};
