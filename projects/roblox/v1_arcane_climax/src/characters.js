import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  createHeroCoatTexture,
  createHeroLegTexture,
  createHeroSleeveTexture,
  createAssassinTunicTexture,
  createAssassinLegTexture,
  createAssassinSleeveTexture,
} from './textures.js';

function makeRobloxHeadGeo() {
  // Iconic Roblox smooth rounded cylinder head (r=0.61, h=1.18)
  const pts = [];
  const r = 0.61;
  const h = 0.59;
  const b = 0.16;
  pts.push(new THREE.Vector2(0.001, -h));
  pts.push(new THREE.Vector2(r - b, -h));
  for (let i = 0; i <= 6; i++) {
    const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, -h + b + Math.sin(a) * b));
  }
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, h - b + Math.sin(a) * b));
  }
  pts.push(new THREE.Vector2(0.001, h));
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

/** Tapered curved anime hair spike built along a CatmullRom path */
function makeSpikeMesh(length, baseW, curveAmt, mat, flatZ = 0.55) {
  const geo = new THREE.ConeGeometry(baseW, length, 6, 6);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i) + length / 2; // pivot at base
    let z = pos.getZ(i) * flatZ;
    const t = Math.max(0, y / length);
    z += curveAmt * t * t;
    // Slight ridge taper for crisp anime silhouette
    x *= 1.0 - 0.12 * Math.sin(t * Math.PI);
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  return m;
}

function buildHeroHair() {
  const g = new THREE.Group();
  const matDark = new THREE.MeshStandardMaterial({
    color: 0x201c22,
    roughness: 0.42,
    metalness: 0.08,
  });
  const matTip = new THREE.MeshStandardMaterial({
    color: 0x2f2a33,
    roughness: 0.36,
    metalness: 0.12,
  });

  // Crown hugging upper forehead cleanly (full anime silhouette without covering brows!)
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.68, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.48), matDark);
  cap.position.set(0, 0.25, -0.05);
  cap.rotation.x = -0.14;
  cap.scale.set(1.05, 0.99, 1.08);
  cap.castShadow = true;
  g.add(cap);

  // Back fullness shell behind head only (never covers front face!)
  const backCap = new THREE.Mesh(new THREE.SphereGeometry(0.65, 16, 12), matDark);
  backCap.position.set(0, 0.02, -0.26);
  backCap.scale.set(1.02, 0.84, 0.82);
  g.add(backCap);

  // Iconic parted anime curtain bangs strictly framing forehead edges & temples!
  const bangSpecs = [
    [-0.30, 0.56, 0.42, 0.58, 0.17, 0.18,  0.14, 0.36,  2.60],
    [-0.48, 0.44, 0.30, 0.70, 0.19, 0.16,  0.04, 0.70,  2.52],
    [-0.60, 0.26, 0.12, 0.68, 0.19, 0.12, -0.02, 1.02,  2.62],
    [ 0.30, 0.56, 0.42, 0.58, 0.17, 0.18,  0.14,-0.36, -2.60],
    [ 0.48, 0.44, 0.30, 0.70, 0.19, 0.16,  0.04,-0.70, -2.52],
    [ 0.60, 0.26, 0.12, 0.68, 0.19, 0.12, -0.02,-1.02, -2.62],
    // Subtle center part locks dipping softly over top brow line
    [-0.14, 0.62, 0.48, 0.42, 0.13, 0.15,  0.24, 0.18,  2.78],
    [ 0.14, 0.62, 0.48, 0.42, 0.13, 0.15,  0.24,-0.18, -2.78],
  ];
  for (const [x, y, z, len, w, curve, rx, ry, rz] of bangSpecs) {
    const sp = makeSpikeMesh(len, w, curve, matTip, 0.45);
    sp.position.set(x, y, z);
    sp.rotation.set(rx, ry, rz);
    g.add(sp);
  }

  // Side volume + back neck locks
  for (let i = 0; i < 12; i++) {
    const a = (i / 11) * Math.PI * 1.1 - Math.PI * 0.55;
    const sp = makeSpikeMesh(0.64 + (i % 2) * 0.10, 0.22, 0.14, matDark, 0.5);
    sp.position.set(Math.sin(a) * 0.58, 0.26, -Math.cos(a) * 0.58);
    sp.rotation.set(-0.20, -a, Math.PI + Math.sin(a) * 0.15);
    g.add(sp);
  }
  // Smooth rounded crown fluff curving gently back (no protruding horns!)
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const sp = makeSpikeMesh(0.46, 0.22, 0.26, matDark, 0.46);
    sp.position.set(Math.cos(a) * 0.24, 0.68, Math.sin(a) * 0.18 - 0.10);
    sp.rotation.set(-0.65 - Math.abs(Math.cos(a)) * 0.2, a * 0.25, Math.cos(a) * 0.35);
    g.add(sp);
  }
  return g;
}

function buildAssassinHair() {
  const g = new THREE.Group();
  const matMain = new THREE.MeshStandardMaterial({
    color: 0xf4f7ff,
    roughness: 0.50,
    metalness: 0.02,
    emissive: 0x3b4d70,
    emissiveIntensity: 0.08,
  });
  const matCool = new THREE.MeshStandardMaterial({
    color: 0xdbe5f5,
    roughness: 0.52,
    metalness: 0.04,
    emissive: 0x3b5480,
    emissiveIntensity: 0.10,
  });

  // Crown sphere lowered slightly for full fluffy anime hairline (still clear of eyes!)
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.68, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.46), matMain);
  cap.position.set(0, 0.26, -0.05);
  cap.rotation.x = -0.16;
  cap.scale.set(1.06, 0.96, 1.08);
  cap.castShadow = true;
  g.add(cap);

  // Wild fluffy silver-white anime bursts fanning outward/upward above forehead!
  const ringCounts = [
    { n: 16, r: 0.56, y: 0.50, len: 0.64, w: 0.22, tilt: 1.05 },
    { n: 14, r: 0.42, y: 0.66, len: 0.72, w: 0.24, tilt: 0.78 },
    { n: 10, r: 0.20, y: 0.76, len: 0.62, w: 0.22, tilt: 0.52 },
  ];
  let idx = 0;
  for (const rc of ringCounts) {
    for (let i = 0; i < rc.n; i++) {
      const a = (i / rc.n) * Math.PI * 2 + rc.y * 1.4;
      // Keep front spikes slightly shorter/swept outward so eyes never get shadowed!
      const isFront = Math.cos(a) > 0.55;
      const jitter = ((idx * 37) % 10) * 0.022 - 0.10;
      const mat = idx % 3 === 0 ? matCool : matMain;
      const sp = makeSpikeMesh((isFront ? rc.len * 0.78 : rc.len) + jitter, rc.w, 0.24, mat, 0.45);
      sp.position.set(Math.sin(a) * rc.r, rc.y + (isFront ? 0.08 : 0), Math.cos(a) * rc.r - 0.06);
      sp.rotation.order = 'YXZ';
      sp.rotation.y = a;
      sp.rotation.x = isFront ? rc.tilt + 0.12 : rc.tilt + jitter * 0.6;
      g.add(sp);
      idx++;
    }
  }
  // Sharp light forehead wisps framing brows cleanly without hiding eyes
  for (const [x, rz, len] of [[-0.48, 2.42, 0.56], [-0.26, 2.66, 0.42], [0.00, 3.00, 0.36], [0.26, -2.66, 0.42], [0.48, -2.42, 0.56]]) {
    const sp = makeSpikeMesh(len, 0.17, 0.16, matMain, 0.45);
    sp.position.set(x, 0.56, 0.48);
    sp.rotation.set(0.20, 0, rz);
    g.add(sp);
  }
  return g;
}

function buildDagger() {
  const g = new THREE.Group();
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xd0d8e4, roughness: 0.22, metalness: 0.85 });
  const guardMat = new THREE.MeshStandardMaterial({ color: 0xd93836, roughness: 0.35, metalness: 0.25 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x262121, roughness: 0.72 });

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.16), gripMat);
  grip.position.y = -0.22;
  g.add(grip);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.20), guardMat);
  guard.position.y = 0.08;
  g.add(guard);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.20, 1.05, 0.07), bladeMat);
  blade.position.y = 0.66;
  blade.castShadow = true;
  g.add(blade);

  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 4), bladeMat);
  tip.rotation.y = Math.PI / 4;
  tip.scale.set(1.0, 1.0, 0.38);
  tip.position.y = 1.36;
  g.add(tip);

  return g;
}

/** Build a classic articulated Roblox R6 rig with chamfered RoundedBoxGeometry + swappable face decals */
export function createR6Character(role, faceDecals) {
  const isHero = role === 'hero';
  const root = new THREE.Group();
  const body = new THREE.Group(); // hip/root offset so y=0 is bottom of feet!
  body.position.y = 3.0;
  root.add(body);

  const skinColor = isHero ? 0xedd3c0 : 0xefd8c7;
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.55, metalness: 0.02 });

  const torsoTex = isHero ? createHeroCoatTexture() : createAssassinTunicTexture();
  const legTex = isHero ? createHeroLegTexture() : createAssassinLegTexture();
  const sleeveTex = isHero ? createHeroSleeveTexture() : createAssassinSleeveTexture();

  const torsoBase = new THREE.MeshStandardMaterial({ color: isHero ? 0x4b3f3b : 0x322e36, roughness: 0.68, metalness: 0.08 });
  const torsoFront = new THREE.MeshStandardMaterial({ map: torsoTex, roughness: 0.60, metalness: 0.10 });
  const torsoMats = [torsoBase, torsoBase, torsoBase, torsoBase, torsoFront, torsoBase];

  const legBase = new THREE.MeshStandardMaterial({ color: isHero ? 0x363030 : 0x2b2930, roughness: 0.72 });
  const legFront = new THREE.MeshStandardMaterial({ map: legTex, roughness: 0.62, metalness: 0.08 });
  const legMats = [legBase, legBase, legBase, legBase, legFront, legBase];

  const armBase = new THREE.MeshStandardMaterial({ color: isHero ? 0x4b3f3b : 0x343138, roughness: 0.66 });
  const armFront = new THREE.MeshStandardMaterial({ map: sleeveTex, roughness: 0.60, metalness: 0.10 });
  const armMats = [armFront, armFront, armBase, skinMat, armFront, armFront];

  // Torso (center at y=0 in body space -> feet at -3.0, neck top at +1.0)
  const torsoGeo = new RoundedBoxGeometry(2.0, 2.0, 1.0, 3, 0.06);
  const torso = new THREE.Mesh(torsoGeo, torsoMats);
  torso.castShadow = true;
  torso.receiveShadow = true;
  body.add(torso);

  // Subtle flat front plane decal so the crisp outfit artwork never stretches on RoundedBox corners
  const frontPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 1.94), torsoFront);
  frontPlane.position.set(0, 0, 0.506);
  body.add(frontPlane);

  // Neck + Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.02, 0);
  body.add(headPivot);

  const headMesh = new THREE.Mesh(makeRobloxHeadGeo(), skinMat);
  headMesh.position.y = 0.58;
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headPivot.add(headMesh);

  // Curved cylindrical face decal plane right in front of the Roblox head
  const faceMat = new THREE.MeshBasicMaterial({
    map: isHero ? faceDecals.hero_calm : faceDecals.assn_shock_line,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.02,
  });
  const faceGeo = new THREE.CylinderGeometry(0.618, 0.618, 0.94, 24, 1, true, -0.82, 1.64);
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.set(0, 0.50, 0);
  headPivot.add(faceMesh);

  // 3D sculpted anime hair
  const hair = isHero ? buildHeroHair() : buildAssassinHair();
  hair.position.set(0, 0.58, 0);
  headPivot.add(hair);

  // Arms (pivoted cleanly at shoulders!)
  const armGeo = new RoundedBoxGeometry(1.0, 2.0, 1.0, 3, 0.06);
  const rightArmPivot = new THREE.Group(); // character's right = -X facing camera
  rightArmPivot.position.set(-1.5, 0.85, 0);
  const rightArm = new THREE.Mesh(armGeo, armMats);
  rightArm.position.y = -0.85;
  rightArm.castShadow = true;
  rightArmPivot.add(rightArm);
  body.add(rightArmPivot);

  const leftArmPivot = new THREE.Group(); // character's left = +X facing camera
  leftArmPivot.position.set(1.5, 0.85, 0);
  const leftArm = new THREE.Mesh(armGeo, armMats);
  leftArm.position.y = -0.85;
  leftArm.castShadow = true;
  leftArmPivot.add(leftArm);
  body.add(leftArmPivot);

  // Give assassin his iconic red-hilted dagger in left hand (+X side facing camera!)
  let dagger = null;
  if (!isHero) {
    dagger = buildDagger();
    dagger.position.set(0, -1.78, 0.34);
    dagger.rotation.set(Math.PI * 0.42, 0, -0.15);
    leftArmPivot.add(dagger);
  }

  // Legs (pivoted cleanly at hips!)
  const legGeo = new RoundedBoxGeometry(0.98, 2.0, 0.98, 3, 0.05);
  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(-0.5, -1.0, 0);
  const rightLeg = new THREE.Mesh(legGeo, legMats);
  rightLeg.position.y = -1.0;
  rightLeg.castShadow = true;
  rightLegPivot.add(rightLeg);
  body.add(rightLegPivot);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(0.5, -1.0, 0);
  const leftLeg = new THREE.Mesh(legGeo, legMats);
  leftLeg.position.y = -1.0;
  leftLeg.castShadow = true;
  leftLegPivot.add(leftLeg);
  body.add(leftLegPivot);

  function setFace(key) {
    const tex = faceDecals[key];
    if (tex && faceMat.map !== tex) {
      faceMat.map = tex;
      faceMat.needsUpdate = true;
    }
  }

  function resetPose() {
    body.position.set(0, 3.0, 0);
    body.rotation.set(0, 0, 0);
    headPivot.rotation.set(0, 0, 0);
    rightArmPivot.rotation.set(0, 0, 0);
    leftArmPivot.rotation.set(0, 0, 0);
    rightLegPivot.rotation.set(0, 0, 0);
    leftLegPivot.rotation.set(0, 0, 0);
  }

  return {
    root, body, headPivot, rightArmPivot, leftArmPivot, rightLegPivot, leftLegPivot, dagger,
    setFace, resetPose,
  };
}
