import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { EffectComposer, Bloom, N8AO, DepthOfField, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { LightingPreset, LightingRig } from './scene/LightingRig';
import { BlockyRig } from './scene/BlockyRig';
import { CameraRig, CameraTrack, resolveCameraTrack } from './scene/CameraRig';
import {
  evaluateMotionClip,
  resolveFaceTimeline,
  FaceSwapCue,
} from './scene/Animator';
import {
  createWoodPlankPbr,
  createMarbleTilePbr,
  createMossyDirtPbr,
} from './scene/pbrTextures';
import { createRuneCircleTexture, createStarFlareTexture } from './engine/textures';
import { seededRng } from './engine/math';

interface ShowcaseShot {
  id: string;
  label: string;
  startFrame: number;
  endFrame: number;
  lightingPreset: LightingPreset;
  camera: CameraTrack;
}

const SHOTS: ShowcaseShot[] = [
  {
    id: 'cozy_sunset',
    label: 'COZY SUNSET · PBR WOOD + GOD RAYS + WALK',
    startFrame: 0,
    endFrame: 100,
    lightingPreset: 'cozy_sunset',
    camera: {
      preset: 'dolly_push',
      fromPos: [-1.4, 3.8, 13.6],
      toPos: [-0.6, 3.6, 10.6],
      fromTarget: [-0.5, 3.2, 0.2],
      toTarget: [-0.3, 3.3, 0.6],
      fromFov: 44,
      toFov: 42,
      handheld: 0.05,
    },
  },
  {
    id: 'marble_hall',
    label: 'MARBLE HALL · REFLECTIVE TILE + ARC + FACE SWAPS',
    startFrame: 100,
    endFrame: 200,
    lightingPreset: 'marble_hall',
    camera: {
      preset: 'slow_arc',
      fromPos: [-5.6, 3.6, 17.6],
      toPos: [5.2, 3.5, 16.8],
      fromTarget: [0.0, 3.1, -0.2],
      toTarget: [0.0, 3.2, -0.2],
      fromFov: 48,
      toFov: 46,
      handheld: 0.04,
    },
  },
  {
    id: 'night_camp',
    label: 'NIGHT CAMP · FLICKERING FIRE + HDR MAGIC + KNOCKBACK',
    startFrame: 200,
    endFrame: 300,
    lightingPreset: 'night_camp',
    camera: {
      preset: 'low_angle_tilt',
      fromPos: [0.3, 2.2, 20.6],
      toPos: [-0.2, 2.5, 19.0],
      fromTarget: [0.1, 3.1, -0.3],
      toTarget: [0.2, 3.4, -0.4],
      fromFov: 50,
      toFov: 48,
      handheld: 0.06,
      shake: 0.22,
    },
  },
];

const ShowcaseScene: React.FC<{ frame: number; fps: number }> = ({ frame, fps }) => {
  const shot = SHOTS.find((s) => frame >= s.startFrame && frame < s.endFrame) ?? SHOTS[2];
  const offsetSec = (frame - shot.startFrame) / fps;
  const resolvedCam = resolveCameraTrack(shot.camera, frame, shot.startFrame, shot.endFrame);

  const wood = useMemo(() => createWoodPlankPbr([4, 4]), []);
  const marble = useMemo(() => createMarbleTilePbr([6, 6]), []);
  const dirt = useMemo(() => createMossyDirtPbr([6, 6]), []);
  const runeGold = useMemo(() => createRuneCircleTexture('#ffc948'), []);
  const starTex = useMemo(() => createStarFlareTexture(), []);

  const trees = useMemo(() => {
    const r = seededRng(77);
    return Array.from({ length: 12 }, (_, i) => ({
      x: (i % 2 === 0 ? -1 : 1) * (5.8 + r() * 8.0),
      z: -6.5 - r() * 11.0,
      s: 0.85 + r() * 0.65,
      col: i % 2 === 0 ? '#1d362d' : '#244035',
    }));
  }, []);

  // Deterministic campfire flame flicker
  const flameH = 1.0 + 0.22 * Math.sin(frame * 0.72) + 0.14 * Math.cos(frame * 1.41);

  // Per-shot character animation clips + mid-shot faceTimeline swaps!
  const bakerFacesS1: FaceSwapCue[] = [
    { atOffsetSec: 0.0, face: 'deadpan' },
    { atOffsetSec: 1.2, face: 'calm_smile' },
    { atOffsetSec: 2.3, face: 'smirk' },
  ];
  const rogueFacesS2: FaceSwapCue[] = [
    { atOffsetSec: 0.0, face: 'cocky_grin' },
    { atOffsetSec: 1.4, face: 'shocked' },
    { atOffsetSec: 2.4, face: 'wincing' },
  ];
  const bakerFacesS3: FaceSwapCue[] = [
    { atOffsetSec: 0.0, face: 'deadpan' },
    { atOffsetSec: 0.9, face: 'smirk' },
  ];
  const rogueFacesS3: FaceSwapCue[] = [
    { atOffsetSec: 0.0, face: 'cocky_grin' },
    { atOffsetSec: 0.8, face: 'shocked' },
    { atOffsetSec: 1.6, face: 'wincing' },
  ];

  let bakerPose;
  let roguePose;
  let rogueVisible = true;
  let eyeGlint = 0;

  if (shot.id === 'cozy_sunset') {
    const face = resolveFaceTimeline(offsetSec, 'deadpan', bakerFacesS1);
    bakerPose =
      offsetSec < 1.8
        ? evaluateMotionClip('walk_cycle', offsetSec, {
            position: [-0.4, 0, -2.6 + offsetSec * 1.4],
            yaw: 0.20,
            face,
          })
        : evaluateMotionClip('idle_breathe_look', offsetSec - 1.8, {
            position: [-0.4, 0, -0.08],
            yaw: 0.16,
            face,
          });
    roguePose = evaluateMotionClip('idle_breathe_look', offsetSec, { position: [4, 0, 0], face: 'deadpan' });
    rogueVisible = false;
    eyeGlint = offsetSec > 2.35 && offsetSec < 2.75 ? Math.sin(((offsetSec - 2.35) / 0.4) * Math.PI) : 0;
  } else if (shot.id === 'marble_hall') {
    bakerPose = evaluateMotionClip('idle_breathe_look', offsetSec, {
      position: [-2.35, 0, -0.4],
      yaw: 0.30,
      face: offsetSec > 1.5 ? 'smirk' : 'deadpan',
    });
    const rf = resolveFaceTimeline(offsetSec, 'cocky_grin', rogueFacesS2);
    roguePose =
      offsetSec < 1.3
        ? evaluateMotionClip('walk_cycle', offsetSec, {
            position: [2.45, 0, -2.2 + offsetSec * 1.5],
            yaw: -0.30,
            face: rf,
          })
        : evaluateMotionClip('cast_raise', offsetSec - 1.3, {
            position: [2.45, 0, -0.25],
            yaw: -0.35,
            face: rf,
          });
  } else {
    bakerPose = evaluateMotionClip('cast_raise', offsetSec, {
      position: [-2.4, 0, -0.6],
      yaw: 0.34,
      face: resolveFaceTimeline(offsetSec, 'deadpan', bakerFacesS3),
    });
    const rf = resolveFaceTimeline(offsetSec, 'cocky_grin', rogueFacesS3);
    roguePose =
      offsetSec < 1.15
        ? evaluateMotionClip('idle_breathe_look', offsetSec, {
            position: [2.1, 0, -0.2],
            yaw: -0.52,
            face: rf,
          })
        : evaluateMotionClip('knockback_tumble', offsetSec - 1.15, {
            position: [2.1, 0, -0.2],
            yaw: -0.52,
            face: rf,
          });
  }

  // Dynamic magic pointLight for night_camp
  const magicLight =
    shot.lightingPreset === 'night_camp' && offsetSec > 0.35
      ? { color: '#ffcb4d', intensity: 30, position: [-2.0, 3.8, -1.6] as [number, number, number] }
      : null;

  return (
    <>
      <CameraRig resolved={resolvedCam} />
      <LightingRig
        preset={shot.lightingPreset}
        frame={frame}
        campfirePos={[0.0, 0.95, 1.5]}
        magicLight={magicLight}
      />

      {/* Preset-specific PBR Ground + Minimal Architectural Framing */}
      {shot.lightingPreset === 'cozy_sunset' && (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[60, 60]} />
            <meshStandardMaterial
              map={wood.map}
              normalMap={wood.normalMap}
              normalScale={new THREE.Vector2(1.0, 1.0)}
              roughnessMap={wood.roughnessMap}
              roughness={1.0}
            />
          </mesh>
          {/* Warm plaster back wall + glowing sunset window frame */}
          <mesh position={[0, 5.2, -5.8]} receiveShadow>
            <boxGeometry args={[20, 11, 0.6]} />
            <meshStandardMaterial color="#8e6c54" roughness={0.86} />
          </mesh>
          <mesh position={[-3.4, 5.0, -5.44]}>
            <planeGeometry args={[4.4, 4.4]} />
            <meshBasicMaterial color={new THREE.Color('#ffbe6e').multiplyScalar(1.35)} toneMapped={false} />
          </mesh>
          <mesh position={[-3.4, 5.0, -5.38]}>
            <boxGeometry args={[0.18, 4.5, 0.14]} />
            <meshStandardMaterial color="#422a1c" roughness={0.78} />
          </mesh>
          <mesh position={[-3.4, 5.0, -5.38]}>
            <boxGeometry args={[4.5, 0.18, 0.14]} />
            <meshStandardMaterial color="#422a1c" roughness={0.78} />
          </mesh>
        </group>
      )}

      {shot.lightingPreset === 'marble_hall' && (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[70, 70]} />
            <meshStandardMaterial
              map={marble.map}
              normalMap={marble.normalMap}
              normalScale={new THREE.Vector2(0.75, 0.75)}
              roughnessMap={marble.roughnessMap}
              roughness={1.0}
              metalness={0.12}
            />
          </mesh>
          {/* Clean classical hall columns catching soft specular highlights */}
          {[-5.6, -2.0, 2.0, 5.6].map((px, i) => (
            <group key={i} position={[px, 0, -5.6]}>
              <mesh position={[0, 5.0, 0]} castShadow receiveShadow>
                <cylinderGeometry args={[0.62, 0.68, 10, 20]} />
                <meshStandardMaterial color="#eef1f6" roughness={0.28} metalness={0.05} />
              </mesh>
              <mesh position={[0, 0.35, 0]} receiveShadow>
                <boxGeometry args={[1.65, 0.7, 1.65]} />
                <meshStandardMaterial color="#d4dae4" roughness={0.35} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {shot.lightingPreset === 'night_camp' && (
        <group>
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[80, 80]} />
            <meshStandardMaterial
              map={dirt.map}
              normalMap={dirt.normalMap}
              normalScale={new THREE.Vector2(1.2, 1.2)}
              roughnessMap={dirt.roughnessMap}
              roughness={1.0}
            />
          </mesh>
          {/* Flickering warm orange campfire logs + glowing embers + flames */}
          <group position={[0.0, 0, 1.5]}>
            {[0, Math.PI / 3, (2 * Math.PI) / 3].map((rot, i) => (
              <mesh key={i} position={[0, 0.22, 0]} rotation={[0, rot, Math.PI / 2]} castShadow>
                <cylinderGeometry args={[0.16, 0.18, 1.9, 8]} />
                <meshStandardMaterial color="#3c2618" roughness={0.92} />
              </mesh>
            ))}
            <mesh position={[0, 0.55 * flameH, 0]} scale={[0.7, flameH, 0.7]}>
              <coneGeometry args={[0.55, 1.45, 7]} />
              <meshBasicMaterial color={new THREE.Color('#ff7b24').multiplyScalar(2.4)} toneMapped={false} transparent opacity={0.92} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[0.12, 0.48 * flameH, 0.08]} scale={[0.45, flameH * 0.85, 0.45]}>
              <coneGeometry args={[0.45, 1.2, 7]} />
              <meshBasicMaterial color={new THREE.Color('#ffde5a').multiplyScalar(2.9)} toneMapped={false} transparent opacity={0.95} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          </group>

          {/* Low-poly pine forest framing background */}
          {trees.map((tr, i) => (
            <group key={i} position={[tr.x, 0, tr.z]} scale={[tr.s, tr.s, tr.s]}>
              <mesh position={[0, 1.6, 0]} castShadow>
                <cylinderGeometry args={[0.28, 0.42, 3.2, 7]} />
                <meshStandardMaterial color="#3d2c22" roughness={0.9} />
              </mesh>
              <mesh position={[0, 4.2, 0]} castShadow>
                <coneGeometry args={[2.1, 3.8, 7]} />
                <meshStandardMaterial color={tr.col} roughness={0.86} flatShading />
              </mesh>
              <mesh position={[0, 6.4, 0]} castShadow>
                <coneGeometry args={[1.5, 3.2, 7]} />
                <meshStandardMaterial color={tr.col} roughness={0.86} flatShading />
              </mesh>
            </group>
          ))}

          {/* Selective-bloom golden HDR magic circle + star flares */}
          {offsetSec > 0.35 && (
            <group position={[-2.35, 3.7, -2.1]} rotation={[0, 0, frame * 0.03]}>
              <mesh>
                <planeGeometry args={[5.8, 5.8]} />
                <meshBasicMaterial
                  map={runeGold}
                  color={new THREE.Color('#ffcb48').multiplyScalar(2.0)}
                  toneMapped={false}
                  transparent
                  opacity={0.95}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh position={[0, 0, 0.06]} rotation={[0, 0, -frame * 0.05]}>
                <planeGeometry args={[3.5, 3.5]} />
                <meshBasicMaterial
                  map={runeGold}
                  color={new THREE.Color('#fff0a8').multiplyScalar(1.8)}
                  toneMapped={false}
                  transparent
                  opacity={0.88}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
              <mesh position={[2.6, 2.3, 0.3]} rotation={[0, 0, frame * 0.06]}>
                <planeGeometry args={[1.6, 1.6]} />
                <meshBasicMaterial
                  map={starTex}
                  color={new THREE.Color('#ffe282').multiplyScalar(2.6)}
                  toneMapped={false}
                  transparent
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            </group>
          )}
        </group>
      )}

      {/* Beveled R6 Characters */}
      <BlockyRig role="baker" pose={bakerPose} eyeGlint={eyeGlint} />
      <BlockyRig role="rogue" pose={roguePose} visible={rogueVisible} />

      {/* Engine v2 Post-Processing: N8AO + Dynamic DepthOfField + Selective Bloom + Vignette */}
      <EffectComposer multisampling={0}>
        <N8AO aoRadius={1.2} intensity={shot.lightingPreset === 'night_camp' ? 1.8 : 2.1} distanceFalloff={0.8} />
        <DepthOfField
          target={resolvedCam.target}
          focalLength={0.045}
          bokehScale={shot.lightingPreset === 'cozy_sunset' ? 2.4 : 2.0}
        />
        <Bloom mipmapBlur luminanceThreshold={1.0} intensity={0.62} radius={0.58} />
        <Vignette eskil={false} offset={0.28} darkness={shot.lightingPreset === 'marble_hall' ? 0.22 : 0.42} />
      </EffectComposer>
    </>
  );
};

export const EngineV2Showcase: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const shot = SHOTS.find((s) => frame >= s.startFrame && frame < s.endFrame) ?? SHOTS[2];

  return (
    <AbsoluteFill style={{ backgroundColor: '#0d1629', overflow: 'hidden' }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          powerPreference: 'high-performance',
        }}
        camera={{ fov: 44, near: 0.25, far: 120, position: [0, 3.6, 12] }}
      >
        <ShowcaseScene frame={frame} fps={fps} />
      </ThreeCanvas>

      {/* Subtle clean bottom pill badge showing active preset (outside Bloom!) */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 92,
          display: 'flex',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        <span
          style={{
            fontFamily: '"Montserrat", "Segoe UI", sans-serif',
            fontWeight: 800,
            fontSize: 28,
            letterSpacing: 1.5,
            color: '#ffffff',
            backgroundColor: 'rgba(10,14,24,0.68)',
            padding: '12px 26px',
            borderRadius: 999,
            border: '2px solid rgba(255,255,255,0.22)',
          }}
        >
          {shot.label}
        </span>
      </div>
    </AbsoluteFill>
  );
};
