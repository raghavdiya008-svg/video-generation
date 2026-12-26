import React, { useMemo } from 'react';
import * as THREE from 'three';
import { createSeamlessGroundTexture, createBakerySignTexture } from './textures';
import { seededRng } from './math';

export interface NightStageProps {
  doorOpen: number; // 0 = closed, 1 = kicked wide inward!
  showMoon?: boolean;
}

/** Clean low-poly midnight bakery stage w/ seamless pavers, glowing windows, high moon & fog */
export const NightStage: React.FC<NightStageProps> = ({ doorOpen, showMoon = true }) => {
  const ground = useMemo(() => createSeamlessGroundTexture(), []);
  const signTex = useMemo(() => createBakerySignTexture(), []);

  // Deterministic low-poly pine tree placements framing back alley
  const trees = useMemo(() => {
    const r = seededRng(88);
    const out: { x: number; z: number; s: number; col: string }[] = [];
    for (let i = 0; i < 16; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (8.5 + r() * 9.0);
      const z = -9.5 - r() * 14.0;
      const s = 0.85 + r() * 0.65;
      const col = i % 3 === 0 ? '#1d3632' : i % 3 === 1 ? '#23423c' : '#182b2c';
      out.push({ x, z, s, col });
    }
    return out;
  }, []);

  return (
    <group>
      {/* Night sky fog so horizon melts cleanly into deep indigo */}
      <color attach="background" args={['#111b30']} />
      <fog attach="fog" args={['#17243e', 18, 52]} />

      {/* Balanced readable night lighting: ONLY HDR magic exceeds bloom threshold 1.18! */}
      <hemisphereLight args={['#a9c8ff', '#323a4c', 0.65]} />
      <directionalLight
        position={[-9, 14, 13]}
        intensity={1.32}
        color="#fff0d8"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-camera-bottom={-18}
        shadow-camera-near={1}
        shadow-camera-far={50}
        shadow-bias={-0.0005}
        shadow-normalBias={0.04}
      />
      {/* Dedicated warm front face fill + cool rim light so faces never turn muddy gray! */}
      <directionalLight position={[0, 5, 14]} intensity={0.62} color="#fff2e4" />
      <directionalLight position={[10, 11, -14]} intensity={1.25} color="#86c0ff" />

      {/* Seamless cobblestone ground plane (ZERO visible tiling seams!) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial
          map={ground.map}
          bumpMap={ground.bump}
          bumpScale={0.18}
          roughness={0.86}
          metalness={0.04}
        />
      </mesh>

      {/* Moon pushed far high-left out of character silhouettes (hidden on medium/close/payoff shots!) */}
      {showMoon && (
        <mesh position={[-14.5, 28.5, -56]}>
          <sphereGeometry args={[2.8, 24, 24]} />
          <meshBasicMaterial color={new THREE.Color('#e6f0ff').multiplyScalar(1.18)} toneMapped={false} />
        </mesh>
      )}

      {/* Cozy Midnight Bakery Storefront behind left-center */}
      <group position={[-2.6, 0, -7.8]}>
        {/* Main brick/plaster building body */}
        <mesh position={[0, 4.4, 0]} castShadow receiveShadow>
          <boxGeometry args={[10.8, 8.8, 4.6]} />
          <meshStandardMaterial color="#3c3442" roughness={0.82} />
        </mesh>
        {/* Warm pitched low-poly roof overhang */}
        <mesh position={[0, 9.4, 0.2]} castShadow>
          <boxGeometry args={[11.6, 1.4, 5.2]} />
          <meshStandardMaterial color="#272d3d" roughness={0.76} />
        </mesh>
        {/* Striped awning */}
        <mesh position={[0, 4.9, 2.95]} rotation={[0.35, 0, 0]} castShadow>
          <boxGeometry args={[10.2, 0.35, 1.9]} />
          <meshStandardMaterial color="#9e3d3a" roughness={0.7} />
        </mesh>
        {/* Bakery Sign */}
        <mesh position={[0, 6.45, 2.38]}>
          <planeGeometry args={[5.8, 1.8]} />
          <meshStandardMaterial map={signTex} emissive="#ffbf66" emissiveIntensity={0.22} roughness={0.5} />
        </mesh>
        {/* Warm glowing left bakery display window */}
        <mesh position={[-3.0, 2.5, 2.33]}>
          <planeGeometry args={[2.8, 2.4]} />
          <meshBasicMaterial color={new THREE.Color('#ffcf82').multiplyScalar(1.06)} />
        </mesh>
        {/* Window mullion frame */}
        <mesh position={[-3.0, 2.5, 2.36]}>
          <boxGeometry args={[0.14, 2.45, 0.08]} />
          <meshStandardMaterial color="#2c1d16" roughness={0.8} />
        </mesh>
        {/* Dark doorway recess w/ subtle warm interior floor glow */}
        <mesh position={[2.2, 2.1, 2.24]}>
          <planeGeometry args={[2.45, 4.25]} />
          <meshBasicMaterial color="#2a1f18" />
        </mesh>
        {/* Hinged wooden door swinging cleanly OUTWARD/SIDEWAYS on side hinge (zero clipping!) */}
        <group position={[1.0, 2.1, 2.34]} rotation={[0, -doorOpen * 1.65, 0]}>
          <mesh position={[1.2, 0, 0]} castShadow>
            <boxGeometry args={[2.35, 4.15, 0.18]} />
            <meshStandardMaterial color="#6e4429" roughness={0.72} />
          </mesh>
          {/* Door glass inset */}
          <mesh position={[1.2, 0.85, 0.10]}>
            <planeGeometry args={[1.35, 1.55]} />
            <meshBasicMaterial color="#ffca74" />
          </mesh>
          {/* Brass doorknob */}
          <mesh position={[2.05, -0.15, 0.16]}>
            <sphereGeometry args={[0.12, 10, 10]} />
            <meshStandardMaterial color="#e5b94c" metalness={0.8} roughness={0.25} />
          </mesh>
        </group>
      </group>

      {/* Low-poly side crate & wooden flour barrel */}
      <mesh position={[-6.4, 0.65, -2.8]} castShadow receiveShadow>
        <boxGeometry args={[1.3, 1.3, 1.3]} />
        <meshStandardMaterial color="#755236" roughness={0.82} />
      </mesh>
      <mesh position={[5.8, 0.8, -3.2]} castShadow receiveShadow>
        <cylinderGeometry args={[0.72, 0.68, 1.6, 10]} />
        <meshStandardMaterial color="#64452c" roughness={0.84} />
      </mesh>

      {/* Street Lantern on left giving crisp rim warmth */}
      <group position={[-7.8, 0, -1.2]}>
        <mesh position={[0, 3.6, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.18, 7.2, 8]} />
          <meshStandardMaterial color="#2a2d3a" roughness={0.55} metalness={0.6} />
        </mesh>
        <mesh position={[0, 7.35, 0]}>
          <boxGeometry args={[0.72, 0.92, 0.72]} />
          <meshBasicMaterial color={new THREE.Color('#ffd076').multiplyScalar(1.35)} toneMapped={false} />
        </mesh>
        <pointLight position={[0, 7.1, 0]} color="#ffc166" intensity={18} distance={18} decay={1.6} />
      </group>

      {/* Low-poly pine trees framing horizon */}
      {trees.map((tr, i) => (
        <group key={i} position={[tr.x, 0, tr.z]} scale={[tr.s, tr.s, tr.s]}>
          <mesh position={[0, 1.6, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.42, 3.2, 7]} />
            <meshStandardMaterial color="#4a372a" roughness={0.9} />
          </mesh>
          <mesh position={[0, 4.0, 0]} castShadow>
            <coneGeometry args={[2.1, 3.6, 7]} />
            <meshStandardMaterial color={tr.col} roughness={0.86} flatShading />
          </mesh>
          <mesh position={[0, 6.0, 0]} castShadow>
            <coneGeometry args={[1.6, 3.2, 7]} />
            <meshStandardMaterial color={tr.col} roughness={0.86} flatShading />
          </mesh>
          <mesh position={[0, 7.8, 0]} castShadow>
            <coneGeometry args={[1.05, 2.5, 7]} />
            <meshStandardMaterial color={tr.col} roughness={0.86} flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
};
