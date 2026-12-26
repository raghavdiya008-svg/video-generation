import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import { RoundedBox, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { FaceKey } from '../engine/types';
import { createFaceTexture, createStarFlareTexture } from '../engine/textures';
import { createOutfitFabricPbr, PbrTextureSet } from './pbrTextures';
import { AnimatedPose } from './Animator';

const FACE_KEYS: FaceKey[] = [
  'deadpan', 'smirk', 'shocked', 'cocky_grin', 'yelling', 'wincing', 'calm_smile', 'blink',
];

const FACE_FILE_MAP: Record<FaceKey, string> = {
  deadpan: 'deadpan',
  smirk: 'smirk',
  shocked: 'shocked',
  cocky_grin: 'cocky_grin',
  yelling: 'cocky_grin',
  wincing: 'wincing',
  calm_smile: 'calm_smile',
  blink: 'calm_smile',
};

interface AssetManifest {
  hair: string[];
  faces: string[];
}

let cachedManifest: Promise<AssetManifest> | null = null;
function getManifest(): Promise<AssetManifest> {
  if (!cachedManifest) {
    cachedManifest = fetch(staticFile('assets/manifest.json'))
      .then((r) => (r.ok ? r.json() : { hair: [], faces: [] }))
      .catch(() => ({ hair: [], faces: [] }));
  }
  return cachedManifest;
}

/** Optional GLB hair sub-component using drei's useGLTF inside a <Suspense> boundary */
const GlbHairMesh: React.FC<{ url: string }> = ({ url }) => {
  const gltf = useGLTF(url);
  return <primitive object={gltf.scene.clone()} position={[0, 0.16, 0]} />;
};

/** Multi-strand curved flat anime hair strip (smooth rounded bevel, zero pointy cones!) */
function makeLayeredStrand(
  points: [number, number, number][],
  baseWidth: number,
  thickness = 0.052,
  segs = 12
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const frames = curve.computeFrenetFrames(segs, false);
  const pos: number[] = [];
  const idx: number[] = [];
  const ring = [[-1, 0], [-0.45, 0.85], [0.45, 0.85], [1, 0], [0, -0.75]];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const w = baseWidth * Math.sin(Math.pow(t, 0.48) * Math.PI * 0.90 + 0.22) * (1 - t * 0.36);
    const th = thickness * (1 - t * 0.62);
    for (const [cx, cy] of ring) {
      pos.push(pt.x + B.x * cx * w + N.x * cy * th, pt.y + B.y * cx * w + N.y * cy * th, pt.z + B.z * cx * w + N.z * cy * th);
    }
  }
  const stride = ring.length;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < stride; j++) {
      const nj = (j + 1) % stride;
      const a = i * stride + j;
      const b = i * stride + nj;
      const c = (i + 1) * stride + j;
      const d = (i + 1) * stride + nj;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Deterministically preload transparent PNG faces with Remotion delayRender() */
function usePngFaceDecals(fallbacks: Record<FaceKey, THREE.CanvasTexture>): Record<FaceKey, THREE.Texture> {
  const [loaded, setLoaded] = useState<Partial<Record<FaceKey, THREE.Texture>>>({});
  useEffect(() => {
    let alive = true;
    const handle = delayRender('EngineV2 loading face decals');
    getManifest()
      .then(async (m) => {
        if (!alive || !m.faces?.length) return;
        const loader = new THREE.TextureLoader();
        const next: Partial<Record<FaceKey, THREE.Texture>> = {};
        await Promise.all(
          FACE_KEYS.map(async (fk) => {
            const fname = FACE_FILE_MAP[fk];
            if (!m.faces.includes(fname)) return;
            try {
              const tex = await loader.loadAsync(staticFile(`assets/faces/${fname}.png`));
              tex.colorSpace = THREE.SRGBColorSpace;
              tex.anisotropy = 8;
              tex.needsUpdate = true;
              next[fk] = tex;
            } catch {
              /* fallback to canvas */
            }
          })
        );
        if (alive) setLoaded(next);
      })
      .finally(() => continueRender(handle));
    return () => { alive = false; };
  }, []);
  return { ...fallbacks, ...loaded };
}

export interface BlockyRigProps {
  role: 'baker' | 'rogue';
  pose: AnimatedPose;
  skinColor?: string;
  torsoColor?: string;
  sleeveColor?: string;
  pantsColor?: string;
  shoeColor?: string;
  hairColor?: string;
  hairAccent?: string;
  irisColor?: string;
  browColor?: string;
  /** Optional PBR texture overrides (falls back cleanly to procedural fabric/fold/stitching PBR!) */
  outfitMap?: THREE.Texture;
  outfitNormalMap?: THREE.Texture;
  outfitRoughnessMap?: THREE.Texture;
  /** Optional hair GLB URL (loaded via useGLTF when provided) */
  hairGlb?: string;
  /** Optional HDR 4-point star eye glint intensity (0..1) */
  eyeGlint?: number;
  visible?: boolean;
}

/**
 * Engine v2 Beveled R6 Rig (`src/scene/BlockyRig.tsx`):
 * - Uses @react-three/drei RoundedBox (radius=0.07, smoothness=4) on torso, head, arms & legs
 * - Procedural PBR outfit fallback (map + normalMap + roughnessMap) with optional slot overrides
 * - Transparent anime PNG faces + optional useGLTF hair slot w/ smooth multi-strand hair shell fallback
 */
export const BlockyRig: React.FC<BlockyRigProps> = ({
  role,
  pose,
  skinColor = '#ffdcc2',
  torsoColor,
  sleeveColor,
  pantsColor,
  shoeColor = '#1b1d28',
  hairColor,
  hairAccent,
  irisColor,
  browColor = '#201a20',
  outfitMap,
  outfitNormalMap,
  outfitRoughnessMap,
  hairGlb,
  eyeGlint = 0,
  visible = true,
}) => {
  const isBaker = role === 'baker';
  const tColor = torsoColor ?? (isBaker ? '#384861' : '#3d364a');
  const slColor = sleeveColor ?? (isBaker ? '#ded4c2' : '#373145');
  const pColor = pantsColor ?? (isBaker ? '#2b3344' : '#262433');
  const hColor = hairColor ?? (isBaker ? '#2b201d' : '#29293a');
  const hAccent = hairAccent ?? (isBaker ? '#46342e' : '#4f506e');
  const iColor = irisColor ?? (isBaker ? '#ffb838' : '#ff4c65');

  const defaultPbr: PbrTextureSet = useMemo(() => createOutfitFabricPbr(role), [role]);
  const starTex = useMemo(() => createStarFlareTexture(), []);

  const geos = useMemo(() => {
    const faceGeo = new THREE.PlaneGeometry(1.06, 1.02);

    const strands = isBaker
      ? [
          makeLayeredStrand([[-0.12, 0.50, 0.48], [-0.30, 0.34, 0.72], [-0.46, 0.14, 0.69]], 0.17, 0.055),
          makeLayeredStrand([[0.12, 0.50, 0.48], [0.30, 0.34, 0.72], [0.46, 0.14, 0.69]], 0.17, 0.055),
          makeLayeredStrand([[-0.42, 0.44, 0.30], [-0.66, 0.20, 0.46], [-0.71, -0.06, 0.36]], 0.17, 0.055),
          makeLayeredStrand([[0.42, 0.44, 0.30], [0.66, 0.20, 0.46], [0.71, -0.06, 0.36]], 0.17, 0.055),
          makeLayeredStrand([[0.0, 0.52, 0.50], [-0.08, 0.35, 0.75], [-0.14, 0.18, 0.74]], 0.14, 0.048),
          makeLayeredStrand([[-0.18, 0.56, 0.10], [-0.26, 0.58, -0.34], [-0.24, 0.24, -0.78]], 0.19, 0.06),
          makeLayeredStrand([[0.18, 0.56, 0.10], [0.26, 0.58, -0.34], [0.24, 0.24, -0.78]], 0.19, 0.06),
        ]
      : [
          makeLayeredStrand([[-0.18, 0.50, 0.46], [-0.40, 0.32, 0.73], [-0.56, 0.12, 0.67]], 0.18, 0.055),
          makeLayeredStrand([[0.02, 0.52, 0.48], [0.14, 0.35, 0.76], [0.24, 0.16, 0.72]], 0.17, 0.055),
          makeLayeredStrand([[0.22, 0.48, 0.44], [0.46, 0.30, 0.70], [0.60, 0.10, 0.62]], 0.18, 0.055),
          makeLayeredStrand([[-0.46, 0.42, 0.26], [-0.71, 0.18, 0.38], [-0.74, -0.10, 0.28]], 0.17, 0.055),
          makeLayeredStrand([[0.46, 0.42, 0.26], [0.71, 0.18, 0.38], [0.74, -0.10, 0.28]], 0.17, 0.055),
          makeLayeredStrand([[-0.18, 0.58, 0.20], [-0.26, 0.72, -0.18], [-0.22, 0.44, -0.78]], 0.20, 0.065),
          makeLayeredStrand([[0.18, 0.58, 0.20], [0.26, 0.72, -0.18], [0.22, 0.44, -0.78]], 0.20, 0.065),
          makeLayeredStrand([[0.0, 0.60, 0.24], [0.02, 0.78, -0.18], [0.0, 0.46, -0.80]], 0.21, 0.065),
        ];

    return { faceGeo, strands };
  }, [isBaker]);

  const fallbacks = useMemo<Record<FaceKey, THREE.CanvasTexture>>(
    () => ({
      deadpan: createFaceTexture('deadpan', iColor, browColor),
      smirk: createFaceTexture('smirk', iColor, browColor),
      shocked: createFaceTexture('shocked', iColor, browColor),
      cocky_grin: createFaceTexture('yelling', iColor, browColor),
      yelling: createFaceTexture('yelling', iColor, browColor),
      wincing: createFaceTexture('wincing', iColor, browColor),
      calm_smile: createFaceTexture('deadpan', iColor, browColor),
      blink: createFaceTexture('blink', iColor, browColor),
    }),
    [iColor, browColor]
  );

  const faces = usePngFaceDecals(fallbacks);
  if (!visible) return null;

  const sq = Math.max(0.68, Math.min(1.38, pose.squash));
  const invSq = 1 / Math.sqrt(sq);

  const hairFallback = (
    <group position={[0, 0, 0]}>
      {/* Top/forehead beveled RoundedBox crown matching RoundedBox head corners cleanly */}
      <RoundedBox args={[1.46, 0.48, 1.46]} radius={0.21} smoothness={5} position={[0, 0.50, -0.01]} castShadow>
        <meshStandardMaterial color={hColor} roughness={0.60} metalness={0.02} />
      </RoundedBox>
      {/* Back/side hair shell wrapping behind cheeks and ears without covering eyes */}
      <RoundedBox args={[1.46, 0.86, 1.12]} radius={0.18} smoothness={4} position={[0, 0.16, -0.24]} castShadow>
        <meshStandardMaterial color={hColor} roughness={0.60} metalness={0.02} />
      </RoundedBox>
      <group position={[0, 0.14, 0.02]}>
        {geos.strands.map((g, i) => (
          <mesh key={i} geometry={g} castShadow>
            <meshStandardMaterial color={i % 2 === 0 ? hColor : hAccent} roughness={0.56} metalness={0.03} />
          </mesh>
        ))}
      </group>
      {isBaker && (
        <group position={[0, 0.72, -0.03]} rotation={[-0.06, 0, 0.06]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.78, 0.76, 0.28, 28]} />
            <meshStandardMaterial color="#e6dfd2" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.36, 0]} scale={[1.08, 0.72, 1.06]} castShadow>
            <sphereGeometry args={[0.72, 24, 18]} />
            <meshStandardMaterial color="#ede6d8" roughness={0.76} />
          </mesh>
        </group>
      )}
    </group>
  );

  return (
    <group position={pose.position} rotation={[0, pose.yaw, 0]}>
      <group position={[0, 2.0, 0]} rotation={[pose.lean, pose.twist, pose.roll]} scale={[invSq, sq, invSq]}>
        {/* Torso (beveled RoundedBox radius=0.07, smoothness=4!) */}
        <group position={[0, 1.0, 0]}>
          <RoundedBox args={[2.0, 2.0, 1.02]} radius={0.07} smoothness={4} castShadow receiveShadow>
            <meshStandardMaterial color={tColor} roughness={0.58} metalness={0.08} />
          </RoundedBox>
          {/* PBR outfit panel (map + normalMap + roughnessMap) */}
          <mesh position={[0, 0, 0.515]}>
            <planeGeometry args={[1.88, 1.88]} />
            <meshStandardMaterial
              map={outfitMap ?? defaultPbr.map}
              normalMap={outfitNormalMap ?? defaultPbr.normalMap}
              normalScale={new THREE.Vector2(0.35, 0.35)}
              roughnessMap={outfitRoughnessMap ?? defaultPbr.roughnessMap}
              roughness={1.0}
              metalness={0.14}
              polygonOffset
              polygonOffsetFactor={-1}
              polygonOffsetUnits={-2}
            />
          </mesh>

          {/* Neck -> Head pivot */}
          <group position={[0, 1.04, 0]} rotation={pose.head}>
            <group position={[0, 0.62, 0]}>
              <RoundedBox args={[1.32, 1.24, 1.32]} radius={0.28} smoothness={4} castShadow receiveShadow>
                <meshStandardMaterial color={skinColor} roughness={0.44} metalness={0.02} />
              </RoundedBox>

              {/* Flat transparent PNG anime face decal seated cleanly in front of RoundedBox face! */}
              <mesh geometry={geos.faceGeo} position={[0, -0.04, 0.668]}>
                <meshBasicMaterial
                  map={faces[pose.face]}
                  transparent
                  depthWrite={false}
                  polygonOffset
                  polygonOffsetFactor={-2}
                  polygonOffsetUnits={-4}
                />
              </mesh>

              {/* Crisp HDR 4-point star eye glint */}
              {eyeGlint > 0.02 && (
                <mesh position={[0.21, 0.03, 0.72]} rotation={[0, 0, eyeGlint * 0.6]}>
                  <planeGeometry args={[0.42 * (0.45 + 0.55 * eyeGlint), 0.42 * (0.45 + 0.55 * eyeGlint)]} />
                  <meshBasicMaterial
                    map={starTex}
                    color={new THREE.Color('#ffd85c').multiplyScalar(2.5 * eyeGlint)}
                    toneMapped={false}
                    transparent
                    opacity={Math.min(1, eyeGlint * 1.15)}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                  />
                </mesh>
              )}

              {/* Optional GLB hair slot via useGLTF OR smooth multi-strand layered fallback */}
              {hairGlb ? (
                <Suspense fallback={hairFallback}>
                  <GlbHairMesh url={hairGlb} />
                </Suspense>
              ) : (
                hairFallback
              )}
            </group>
          </group>

          {/* Left Arm (tight against torso at -1.42, beveled RoundedBox!) */}
          <group position={[-1.42, 0.74, 0]} rotation={[pose.armL[0], pose.armL[2], pose.armL[1]]}>
            <RoundedBox args={[0.94, 1.62, 0.94]} radius={0.07} smoothness={4} position={[0, -0.58, 0]} castShadow receiveShadow>
              <meshStandardMaterial color={slColor} roughness={0.56} metalness={0.06} />
            </RoundedBox>
            <RoundedBox args={[0.88, 0.42, 0.88]} radius={0.07} smoothness={4} position={[0, -1.52, 0]} castShadow>
              <meshStandardMaterial color={skinColor} roughness={0.44} />
            </RoundedBox>
          </group>

          {/* Right Arm (tight against torso at +1.42, beveled RoundedBox!) */}
          <group position={[1.42, 0.74, 0]} rotation={[pose.armR[0], pose.armR[2], pose.armR[1]]}>
            <RoundedBox args={[0.94, 1.62, 0.94]} radius={0.07} smoothness={4} position={[0, -0.58, 0]} castShadow receiveShadow>
              <meshStandardMaterial color={slColor} roughness={0.56} metalness={0.06} />
            </RoundedBox>
            <RoundedBox args={[0.88, 0.42, 0.88]} radius={0.07} smoothness={4} position={[0, -1.52, 0]} castShadow>
              <meshStandardMaterial color={skinColor} roughness={0.44} />
            </RoundedBox>
            {!isBaker && (
              <group position={[0, -1.62, 0.40]} rotation={[Math.PI * 0.44, 0, -0.1]}>
                <RoundedBox args={[0.14, 0.48, 0.14]} radius={0.02} smoothness={2} position={[0, -0.22, 0]}>
                  <meshStandardMaterial color="#231c20" roughness={0.7} />
                </RoundedBox>
                <RoundedBox args={[0.48, 0.14, 0.20]} radius={0.03} smoothness={2} position={[0, 0.06, 0]}>
                  <meshStandardMaterial color="#c73242" roughness={0.3} metalness={0.45} />
                </RoundedBox>
                <mesh position={[0, 0.68, 0]} castShadow>
                  <boxGeometry args={[0.17, 1.15, 0.06]} />
                  <meshStandardMaterial color="#dde5f2" roughness={0.16} metalness={0.92} />
                </mesh>
              </group>
            )}
          </group>
        </group>

        {/* Beveled Legs cleanly grounded on y = 0 */}
        <group position={[-0.49, 0, 0]} rotation={[pose.legL[0], pose.legL[2], pose.legL[1]]}>
          <RoundedBox args={[0.96, 1.62, 0.96]} radius={0.07} smoothness={4} position={[0, -0.80, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={pColor} roughness={0.62} />
          </RoundedBox>
          <RoundedBox args={[0.98, 0.42, 1.06]} radius={0.07} smoothness={4} position={[0, -1.78, 0.04]} castShadow>
            <meshStandardMaterial color={shoeColor} roughness={0.54} metalness={0.12} />
          </RoundedBox>
        </group>
        <group position={[0.49, 0, 0]} rotation={[pose.legR[0], pose.legR[2], pose.legR[1]]}>
          <RoundedBox args={[0.96, 1.62, 0.96]} radius={0.07} smoothness={4} position={[0, -0.80, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={pColor} roughness={0.62} />
          </RoundedBox>
          <RoundedBox args={[0.98, 0.42, 1.06]} radius={0.07} smoothness={4} position={[0, -1.78, 0.04]} castShadow>
            <meshStandardMaterial color={shoeColor} roughness={0.54} metalness={0.12} />
          </RoundedBox>
        </group>
      </group>
    </group>
  );
};
