import React, { useEffect, useMemo, useState } from 'react';
import { continueRender, delayRender, staticFile } from 'remotion';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FaceKey, RigPose } from './types';
import { createFaceTexture, createStarFlareTexture } from './textures';

function addVertexAO(geo: THREE.BufferGeometry, strength = 0.16): THREE.BufferGeometry {
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const span = Math.max(1e-5, bb.max.y - bb.min.y);
  for (let i = 0; i < pos.count; i++) {
    const v = Math.max(0, Math.min(1, (pos.getY(i) - bb.min.y) / span));
    const s = 1 - strength * (1 - v) ** 1.45;
    col[i * 3] = s;
    col[i * 3 + 1] = s;
    col[i * 3 + 2] = s;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return geo;
}

function makeR6HeadGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const r = 0.64;
  const h = 0.60;
  const b = 0.20;
  pts.push(new THREE.Vector2(0.001, -h), new THREE.Vector2(r - b, -h));
  for (let i = 0; i <= 6; i++) {
    const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, -h + b + Math.sin(a) * b));
  }
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, h - b + Math.sin(a) * b));
  }
  pts.push(new THREE.Vector2(0.001, h));
  const geo = new THREE.LatheGeometry(pts, 32);
  addVertexAO(geo, 0.14);
  return geo;
}

/** Smooth curved flat swept anime hair strip (NO ConeGeometry spikes!) */
function makeFlatHairStrip(
  points: [number, number, number][],
  baseWidth: number,
  thickness = 0.045,
  segs = 10
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const frames = curve.computeFrenetFrames(segs, false);
  const pos: number[] = [];
  const idx: number[] = [];
  const ring = [
    [-1, 0],
    [0, 1],
    [1, 0],
    [0, -0.7],
  ];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const p = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Smooth wide sweep that tapers gently to a soft flat tip
    const w = baseWidth * Math.sin(Math.pow(t, 0.5) * Math.PI * 0.92 + 0.18) * (1 - t * 0.42);
    const th = thickness * (1 - t * 0.65);
    for (const [cx, cy] of ring) {
      pos.push(
        p.x + B.x * cx * w + N.x * cy * th,
        p.y + B.y * cx * w + N.y * cy * th,
        p.z + B.z * cx * w + N.z * cy * th
      );
    }
  }
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < 4; j++) {
      const nj = (j + 1) % 4;
      const a = i * 4 + j;
      const b = i * 4 + nj;
      const c = (i + 1) * 4 + j;
      const d = (i + 1) * 4 + nj;
      idx.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return addVertexAO(geo, 0.22);
}

const FACE_KEYS: FaceKey[] = ['deadpan', 'smirk', 'shocked', 'cocky_grin', 'yelling', 'wincing', 'calm_smile', 'blink'];

// Map legacy key aliases to the real uploaded transparent PNG filenames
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

let manifestPromise: Promise<AssetManifest> | null = null;
function loadAssetManifest(): Promise<AssetManifest> {
  if (!manifestPromise) {
    manifestPromise = fetch(staticFile('assets/manifest.json'))
      .then((r) => (r.ok ? r.json() : { hair: [], faces: [] }))
      .catch(() => ({ hair: [], faces: [] }));
  }
  return manifestPromise;
}

/**
 * Deterministically preload transparent PNG face decals listed in manifest.json
 * using Remotion delayRender()/continueRender() so NO frame ever renders a stale fallback!
 */
function useFaceDecals(fallbacks: Record<FaceKey, THREE.CanvasTexture>): Record<FaceKey, THREE.Texture> {
  const [loaded, setLoaded] = useState<Partial<Record<FaceKey, THREE.Texture>>>({});
  useEffect(() => {
    let active = true;
    const handle = delayRender('Loading transparent anime face PNGs');
    loadAssetManifest()
      .then(async (m) => {
        if (!active || !m.faces?.length) return;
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
              /* ignore missing single file */
            }
          })
        );
        if (active) setLoaded(next);
      })
      .finally(() => {
        continueRender(handle);
      });
    return () => {
      active = false;
    };
  }, []);
  return { ...fallbacks, ...loaded };
}

/** Optionally load hair .glb listed in public/assets/manifest.json */
function useOptionalHairGlb(role: 'baker' | 'rogue'): THREE.Object3D | null {
  const [obj, setObj] = useState<THREE.Object3D | null>(null);
  useEffect(() => {
    let active = true;
    loadAssetManifest().then((m) => {
      if (!active || !m.hair?.includes(role)) return;
      new GLTFLoader().load(staticFile(`assets/hair/${role}.glb`), (gltf) => {
        if (active) setObj(gltf.scene);
      });
    });
    return () => {
      active = false;
    };
  }, [role]);
  return obj;
}

export interface R6CharacterProps {
  role: 'baker' | 'rogue';
  pose: RigPose;
  torsoTexture: THREE.Texture;
  skinColor: string;
  torsoColor: string;
  sleeveColor: string;
  pantsColor: string;
  shoeColor: string;
  hairColor: string;
  hairAccent: string;
  irisColor: string;
  browColor: string;
  eyeGlow?: number;
  daggerGlow?: number;
  snapFlare?: number;
}

export const R6Character: React.FC<R6CharacterProps> = ({
  role,
  pose,
  torsoTexture,
  skinColor,
  torsoColor,
  sleeveColor,
  pantsColor,
  shoeColor,
  hairColor,
  hairAccent,
  irisColor,
  browColor,
  eyeGlow = 0,
  daggerGlow = 0,
  snapFlare = 0,
}) => {
  const isBaker = role === 'baker';
  const customHair = useOptionalHairGlb(role);

  const geos = useMemo(() => {
    const torso = addVertexAO(new RoundedBoxGeometry(2.0, 2.0, 1.0, 3, 0.08), 0.16);
    const limb = addVertexAO(new RoundedBoxGeometry(0.96, 1.98, 0.96, 3, 0.08), 0.16);
    const head = makeR6HeadGeometry();
    // Tuned arc for 1024x1024 transparent anime PNG decals (clean proportion & centered under bangs!)
    const faceArc = new THREE.CylinderGeometry(0.649, 0.649, 1.04, 32, 1, true, -0.84, 1.68);

    // Exact R6-matching hair cap shell (wraps flat upper head corners cleanly!)
    const capPts: THREE.Vector2[] = [
      new THREE.Vector2(0.66, 0.00),
      new THREE.Vector2(0.70, 0.03),
      new THREE.Vector2(0.72, 0.34),
      new THREE.Vector2(0.66, 0.48),
      new THREE.Vector2(0.48, 0.57),
      new THREE.Vector2(0.22, 0.62),
      new THREE.Vector2(0.001, 0.63),
    ];
    const cap = addVertexAO(new THREE.LatheGeometry(capPts, 32), 0.18);

    // Layered, curved, flat swept anime bangs & side locks (ZERO pointy cones!)
    const bakerStrips = [
      makeFlatHairStrip([[-0.12, 0.50, 0.44], [-0.28, 0.30, 0.68], [-0.46, 0.02, 0.64]], 0.17, 0.055),
      makeFlatHairStrip([[0.12, 0.50, 0.44], [0.28, 0.30, 0.68], [0.46, 0.02, 0.64]], 0.17, 0.055),
      makeFlatHairStrip([[-0.38, 0.42, 0.28], [-0.62, 0.18, 0.42], [-0.68, -0.10, 0.32]], 0.16, 0.05),
      makeFlatHairStrip([[0.38, 0.42, 0.28], [0.62, 0.18, 0.42], [0.68, -0.10, 0.32]], 0.16, 0.05),
      makeFlatHairStrip([[0.0, 0.52, 0.46], [-0.08, 0.32, 0.72], [-0.14, 0.12, 0.72]], 0.12, 0.045),
    ];

    const rogueStrips = [
      makeFlatHairStrip([[-0.18, 0.52, 0.42], [-0.40, 0.28, 0.69], [-0.56, -0.02, 0.62]], 0.18, 0.055),
      makeFlatHairStrip([[0.02, 0.54, 0.46], [0.14, 0.32, 0.73], [0.24, 0.04, 0.68]], 0.17, 0.055),
      makeFlatHairStrip([[0.22, 0.50, 0.40], [0.46, 0.28, 0.66], [0.60, 0.0, 0.56]], 0.18, 0.055),
      makeFlatHairStrip([[-0.44, 0.40, 0.24], [-0.68, 0.16, 0.34], [-0.72, -0.14, 0.24]], 0.16, 0.05),
      makeFlatHairStrip([[0.44, 0.40, 0.24], [0.68, 0.16, 0.34], [0.72, -0.14, 0.24]], 0.16, 0.05),
      // Swept top crown curves (lying smoothly back — NOT vertical spikes!)
      makeFlatHairStrip([[-0.18, 0.56, 0.22], [-0.26, 0.68, -0.18], [-0.22, 0.42, -0.68]], 0.19, 0.06),
      makeFlatHairStrip([[0.18, 0.56, 0.22], [0.26, 0.68, -0.18], [0.22, 0.42, -0.68]], 0.19, 0.06),
      makeFlatHairStrip([[0.0, 0.58, 0.26], [0.02, 0.74, -0.18], [0.0, 0.44, -0.74]], 0.20, 0.06),
    ];

    const chefHatBrim = addVertexAO(new THREE.CylinderGeometry(0.76, 0.74, 0.28, 24), 0.12);
    const chefHatPuff = addVertexAO(new THREE.SphereGeometry(0.72, 22, 16), 0.16);
    const blade = new THREE.BoxGeometry(0.18, 1.15, 0.06);
    return { torso, limb, head, faceArc, cap, bakerStrips, rogueStrips, chefHatBrim, chefHatPuff, blade };
  }, []);

  const fallbackFaces = useMemo<Record<FaceKey, THREE.CanvasTexture>>(
    () => ({
      deadpan: createFaceTexture('deadpan', irisColor, browColor),
      smirk: createFaceTexture('smirk', irisColor, browColor),
      shocked: createFaceTexture('shocked', irisColor, browColor),
      cocky_grin: createFaceTexture('yelling', irisColor, browColor),
      yelling: createFaceTexture('yelling', irisColor, browColor),
      wincing: createFaceTexture('wincing', irisColor, browColor),
      calm_smile: createFaceTexture('deadpan', irisColor, browColor),
      blink: createFaceTexture('blink', irisColor, browColor),
    }),
    [irisColor, browColor]
  );

  const faces = useFaceDecals(fallbackFaces);
  const starFlareTex = useMemo(() => createStarFlareTexture(), []);

  if (pose.visible === false) return null;

  const sq = pose.squash ?? 1;
  const invSq = 1 / Math.sqrt(Math.max(0.65, Math.min(1.4, sq)));
  const aL = pose.armL ?? [0, -0.06, 0];
  const aR = pose.armR ?? [0, 0.06, 0];
  const lL = pose.legL ?? [0, 0, 0];
  const lR = pose.legR ?? [0, 0, 0];
  const hd = pose.head ?? [0, 0, 0];

  return (
    <group position={pose.position} rotation={[0, pose.yaw ?? 0, 0]}>
      <group position={[0, 2.0, 0]} rotation={[pose.lean ?? 0, 0, pose.roll ?? 0]} scale={[invSq, sq, invSq]}>
        <group position={[0, 1.0, 0]}>
          <mesh geometry={geos.torso} castShadow receiveShadow>
            <meshStandardMaterial color={torsoColor} roughness={0.56} metalness={0.06} vertexColors />
          </mesh>
          <mesh position={[0, 0, 0.506]}>
            <planeGeometry args={[1.92, 1.92]} />
            <meshStandardMaterial
              map={torsoTexture}
              roughness={0.52}
              metalness={0.06}
              polygonOffset
              polygonOffsetFactor={-1}
              polygonOffsetUnits={-2}
            />
          </mesh>

          {/* Neck -> Head pivot */}
          <group position={[0, 1.02, 0]} rotation={[hd[0], hd[1], hd[2]]}>
            <group position={[0, 0.60, 0]}>
              <mesh geometry={geos.head} castShadow receiveShadow>
                <meshStandardMaterial color={skinColor} roughness={0.44} metalness={0.02} vertexColors />
              </mesh>

              {/* Transparent PNG anime face decal (SRGBColorSpace, crisp, zero bloom!) */}
              <mesh geometry={geos.faceArc} position={[0, -0.02, 0]}>
                <meshBasicMaterial
                  map={faces[pose.face]}
                  transparent
                  depthWrite={false}
                  polygonOffset
                  polygonOffsetFactor={-2}
                  polygonOffsetUnits={-4}
                  toneMapped={true}
                />
              </mesh>

              {/* Sharp additive 4-point HDR gold eye star glint (~8 frames pop & fade!) */}
              {eyeGlow > 0.02 && (
                <mesh position={[0.21, 0.03, 0.71]} rotation={[0, 0, eyeGlow * 0.65]}>
                  <planeGeometry args={[0.42 * (0.45 + 0.55 * eyeGlow), 0.42 * (0.45 + 0.55 * eyeGlow)]} />
                  <meshBasicMaterial
                    map={starFlareTex}
                    color={new THREE.Color('#ffd85c').multiplyScalar(2.6 * eyeGlow)}
                    toneMapped={false}
                    transparent
                    opacity={Math.min(1, eyeGlow * 1.15)}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                  />
                </mesh>
              )}

              {/* Optional GLB hair OR exact R6 hair shell + flat swept bangs */}
              {customHair ? (
                <primitive object={customHair} position={[0, 0.16, 0]} />
              ) : (
                <group position={[0, 0.15, -0.01]}>
                  <mesh geometry={geos.cap} castShadow>
                    <meshStandardMaterial color={hairColor} roughness={0.42} vertexColors />
                  </mesh>
                  {(isBaker ? geos.bakerStrips : geos.rogueStrips).map((geo, idx) => (
                    <mesh key={idx} geometry={geo} castShadow>
                      <meshStandardMaterial color={idx % 2 === 0 ? hairColor : hairAccent} roughness={0.40} vertexColors />
                    </mesh>
                  ))}
                  {/* Snug chef hat seated right onto hair cap — ZERO floating gap! */}
                  {isBaker && (
                    <group position={[0, 0.56, -0.03]} rotation={[-0.06, 0, 0.07]}>
                      <mesh geometry={geos.chefHatBrim} castShadow>
                        <meshStandardMaterial color="#e6dfd2" roughness={0.72} vertexColors />
                      </mesh>
                      <mesh geometry={geos.chefHatPuff} position={[0, 0.36, 0]} scale={[1.08, 0.72, 1.06]} castShadow>
                        <meshStandardMaterial color="#ede6d8" roughness={0.76} vertexColors />
                      </mesh>
                    </group>
                  )}
                </group>
              )}
            </group>
          </group>

          {/* Left Shoulder (-1.42 hugs torso tightly — ZERO shoulder gap!) */}
          <group position={[-1.42, 0.74, 0]} rotation={[aL[0], aL[2], aL[1]]}>
            <mesh geometry={geos.limb} position={[0, -0.72, 0]} castShadow receiveShadow>
              <meshStandardMaterial color={sleeveColor} roughness={0.54} vertexColors />
            </mesh>
            <mesh position={[0, -1.52, 0]} castShadow>
              <boxGeometry args={[0.90, 0.38, 0.90]} />
              <meshStandardMaterial color={skinColor} roughness={0.46} />
            </mesh>
            {isBaker && (
              <group position={[0, -1.62, 0.35]} rotation={[Math.PI * 0.48, 0, 0]}>
                <mesh castShadow>
                  <cylinderGeometry args={[0.16, 0.16, 1.65, 12]} />
                  <meshStandardMaterial color="#c48a4f" roughness={0.62} />
                </mesh>
                <mesh position={[0, 0.95, 0]}>
                  <cylinderGeometry args={[0.09, 0.09, 0.35, 10]} />
                  <meshStandardMaterial color="#7d5228" roughness={0.7} />
                </mesh>
                <mesh position={[0, -0.95, 0]}>
                  <cylinderGeometry args={[0.09, 0.09, 0.35, 10]} />
                  <meshStandardMaterial color="#7d5228" roughness={0.7} />
                </mesh>
              </group>
            )}
          </group>

          {/* Right Shoulder (+1.42 hugs torso tightly — ZERO shoulder gap!) */}
          <group position={[1.42, 0.74, 0]} rotation={[aR[0], aR[2], aR[1]]}>
            <mesh geometry={geos.limb} position={[0, -0.72, 0]} castShadow receiveShadow>
              <meshStandardMaterial color={sleeveColor} roughness={0.54} vertexColors />
            </mesh>
            <mesh position={[0, -1.52, 0]} castShadow>
              <boxGeometry args={[0.90, 0.38, 0.90]} />
              <meshStandardMaterial color={skinColor} roughness={0.46} />
            </mesh>
            {/* Fingertip HDR snap flash for Shot 14 ("One snap.") */}
            {isBaker && snapFlare > 0.05 && (
              <mesh position={[0, -1.78, 0.42]}>
                <sphereGeometry args={[0.24 * snapFlare, 12, 12]} />
                <meshBasicMaterial
                  color={new THREE.Color('#ffffff').multiplyScalar(3.8 * snapFlare)}
                  toneMapped={false}
                  transparent
                  opacity={0.95}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                />
              </mesh>
            )}
            {!isBaker && (
              <group position={[0, -1.64, 0.38]} rotation={[Math.PI * 0.44, 0, -0.1]}>
                <mesh position={[0, -0.24, 0]}>
                  <boxGeometry args={[0.15, 0.52, 0.15]} />
                  <meshStandardMaterial color="#231c20" roughness={0.7} />
                </mesh>
                <mesh position={[0, 0.06, 0]}>
                  <boxGeometry args={[0.48, 0.14, 0.20]} />
                  <meshStandardMaterial color="#c73242" roughness={0.36} metalness={0.3} />
                </mesh>
                <mesh geometry={geos.blade} position={[0, 0.68, 0]} castShadow>
                  <meshStandardMaterial
                    color={daggerGlow > 0.1 ? new THREE.Color('#fff2f4').multiplyScalar(1.3 + daggerGlow) : '#d4deec'}
                    roughness={0.18}
                    metalness={0.85}
                    toneMapped={daggerGlow <= 0.1}
                  />
                </mesh>
              </group>
            )}
          </group>
        </group>

        {/* Left & Right Hip pivots cleanly grounded at y = 0 */}
        <group position={[-0.49, 0, 0]} rotation={[lL[0], lL[2], lL[1]]}>
          <mesh geometry={geos.limb} position={[0, -0.99, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={pantsColor} roughness={0.62} vertexColors />
          </mesh>
          <mesh position={[0, -1.80, 0.04]} castShadow>
            <boxGeometry args={[0.98, 0.40, 1.04]} />
            <meshStandardMaterial color={shoeColor} roughness={0.66} />
          </mesh>
        </group>
        <group position={[0.49, 0, 0]} rotation={[lR[0], lR[2], lR[1]]}>
          <mesh geometry={geos.limb} position={[0, -0.99, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={pantsColor} roughness={0.62} vertexColors />
          </mesh>
          <mesh position={[0, -1.80, 0.04]} castShadow>
            <boxGeometry args={[0.98, 0.40, 1.04]} />
            <meshStandardMaterial color={shoeColor} roughness={0.66} />
          </mesh>
        </group>
      </group>
    </group>
  );
};
