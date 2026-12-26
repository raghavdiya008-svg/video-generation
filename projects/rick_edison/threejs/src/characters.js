import * as THREE from 'three';
import { createHairTexture, createClayBumpTex } from './textures.js';

/** Normal-extruded dark cartoon ink outline — stays uniform even on stretched capsules/spheres! */
function addInkOutline(mesh, thickness = 0.042, color = 0x1d1714) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uThickness: { value: thickness },
    },
    vertexShader: `
      uniform float uThickness;
      void main() {
        vec3 extruded = position + normalize(normal) * uThickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
  });
  const outline = new THREE.Mesh(mesh.geometry, mat);
  outline.renderOrder = -1;
  mesh.add(outline);
  return outline;
}

/** Add soft painted-clay Fresnel rim glow & warm shadow lift to a MeshStandardMaterial */
function applyPaintedClay(mat, rimColorHex = 0xffe4b8, rimPower = 2.8, rimStrength = 0.28) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = { value: new THREE.Color(rimColorHex) };
    shader.uniforms.uRimPower = { value: rimPower };
    shader.uniforms.uRimStrength = { value: rimStrength };
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform vec3 uRimColor;
         uniform float uRimPower;
         uniform float uRimStrength;`
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 viewDirClay = normalize(vViewPosition);
         float ndvClay = clamp(dot(normalize(normal), viewDirClay), 0.0, 1.0);
         float rimClay = pow(1.0 - ndvClay, uRimPower) * uRimStrength;
         gl_FragColor.rgb += uRimColor * rimClay;
         #include <dithering_fragment>`
      );
  };
  mat.customProgramCacheKey = () => `painted-clay-${rimColorHex}-${rimPower}-${rimStrength}`;
  return mat;
}

/** Build a sculpted pink stylized brain inside the X-ray head! */
function buildBrain() {
  const g = new THREE.Group();
  const brainMat = new THREE.MeshStandardMaterial({
    color: 0xf498ae,
    emissive: 0x993550,
    emissiveIntensity: 0.48,
    roughness: 0.42,
  });
  // Two rounded hemispheres with bumpy gyri lobes
  for (const sx of [-0.22, 0.22]) {
    const hemi = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), brainMat);
    hemi.scale.set(0.85, 0.78, 1.05);
    hemi.position.set(sx, 0, 0);
    g.add(hemi);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 1.4 - Math.PI * 0.2;
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), brainMat);
      lobe.position.set(sx * 1.15, Math.sin(a) * 0.20, Math.cos(a) * 0.24);
      g.add(lobe);
    }
  }
  // Tiny glowing white "sleep switch" box right at brainstem
  const switchBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.26, 0.14),
    new THREE.MeshBasicMaterial({ color: 0xfff8e6 })
  );
  switchBox.position.set(0.28, -0.24, 0.12);
  g.add(switchBox);

  // Subtle dark slit inside switch
  const slit = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.12, 0.16),
    new THREE.MeshBasicMaterial({ color: 0x261e1c })
  );
  slit.position.copy(switchBox.position);
  g.add(slit);

  return g;
}

/** Build the signature Rick's Clips 3D Stickman (Hero or Thomas Edison!) */
export function createStickman(role, faceDecals) {
  const isEdison = role === 'edison';
  const root = new THREE.Group();
  const body = new THREE.Group(); // torso/hips pivot
  body.position.set(0, 3.05, 0);
  root.add(body);

  // Warm cream head material (soft matte painted-clay look with Fresnel rim!)
  const clayBump = createClayBumpTex();
  const headMat = applyPaintedClay(
    new THREE.MeshStandardMaterial({
      color: 0xf4e4cd,
      roughness: 0.76,
      metalness: 0.01,
      normalMap: clayBump,
      normalScale: new THREE.Vector2(0.18, 0.18),
    }),
    0xffe6bd,
    2.6,
    0.26
  );
  const shirtColor = isEdison ? 0x2a2726 : 0x386ca4;
  const torsoMat = applyPaintedClay(
    new THREE.MeshStandardMaterial({
      color: shirtColor,
      roughness: 0.80,
      metalness: 0.01,
      normalMap: clayBump,
      normalScale: new THREE.Vector2(0.10, 0.10),
    }),
    isEdison ? 0xffd79e : 0xa8d4ff,
    2.5,
    0.18
  );
  const limbMat = new THREE.MeshStandardMaterial({
    color: 0x241e1b,
    roughness: 0.68,
  });

  // Translucent cyan X-ray mode materials (for Scene 2!)
  const xrayMat = new THREE.MeshBasicMaterial({
    color: 0x4cc7ff,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const xrayLimbMat = new THREE.MeshBasicMaterial({
    color: 0x76dcff,
    transparent: true,
    opacity: 0.68,
  });

  // Rounded pill torso (clean NPR shading: casts shadow onto chair/floor, no ugly chin self-shadow seam!)
  const torsoGeo = new THREE.CapsuleGeometry(0.68, 1.05, 12, 24);
  const torso = new THREE.Mesh(torsoGeo, torsoMat);
  torso.scale.set(1.06, 1.0, 0.76);
  torso.castShadow = true;
  torso.receiveShadow = false;
  const torsoOutline = addInkOutline(torso, 0.044);
  body.add(torso);

  // Edison white shirt collar + dark bow tie + vest buttons
  if (isEdison) {
    const collar = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.56, 3),
      new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.7 })
    );
    collar.rotation.x = Math.PI;
    collar.position.set(0, 0.72, 0.49);
    collar.scale.set(1.1, 1.0, 0.25);
    body.add(collar);
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.10), new THREE.MeshStandardMaterial({ color: 0x1b1716 }));
    bow.position.set(0, 0.90, 0.53);
    body.add(bow);
    for (const by of [0.22, -0.08, -0.38]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), new THREE.MeshStandardMaterial({ color: 0xcfa958, metalness: 0.5, roughness: 0.35 }));
      btn.position.set(0, by, 0.52);
      body.add(btn);
    }
  }

  // Head pivot
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.15, 0);
  body.add(headPivot);

  const headGeo = new THREE.SphereGeometry(1.0, 36, 26);
  const headMesh = new THREE.Mesh(headGeo, headMat);
  headMesh.scale.set(1.06, 0.98, 0.86);
  headMesh.position.y = 0.82;
  headMesh.castShadow = true;
  headMesh.receiveShadow = false;
  const headOutline = addInkOutline(headMesh, 0.044);
  headPivot.add(headMesh);

  // Clean painted hair cap + seamless swept fringe (no bumpy dark internal seams!)
  const hairTex = isEdison
    ? createHairTexture('#b0a698', '#736a5d', '#dfd6c8')
    : createHairTexture('#5b3c27', '#352216', '#8a6040');
  const hairMat = applyPaintedClay(
    new THREE.MeshStandardMaterial({
      map: hairTex,
      roughness: 0.78,
      metalness: 0.01,
      normalMap: clayBump,
      normalScale: new THREE.Vector2(0.14, 0.14),
    }),
    isEdison ? 0xffe9c2 : 0xd49b6a,
    3.0,
    0.16
  );
  const hairGroup = new THREE.Group();
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(1.045, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.455),
    hairMat
  );
  hairCap.scale.set(1.062, 0.992, 0.885);
  hairCap.position.set(0, 0.84, -0.015);
  hairCap.rotation.x = -0.14;
  addInkOutline(hairCap, 0.040);
  hairGroup.add(hairCap);

  // Subtle side-temple ears/sideburns for Edison only — clean seamless silhouette!
  if (isEdison) {
    const tuftGeo = new THREE.SphereGeometry(0.32, 16, 12);
    for (const sx of [-1, 1]) {
      const sb = new THREE.Mesh(tuftGeo, hairMat);
      sb.position.set(sx * 0.96, 1.02, 0.10);
      sb.scale.set(0.45, 0.72, 0.58);
      hairGroup.add(sb);
    }
  }
  headPivot.add(hairGroup);

  // Face decal plane sitting cleanly in front of the cream head
  const faceMat = new THREE.MeshBasicMaterial({
    map: isEdison ? faceDecals.sleep_closed : faceDecals.sleep_closed,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.02,
  });
  const faceGeo = new THREE.SphereGeometry(1.016, 28, 20, -0.62, 1.24, Math.PI * 0.30, Math.PI * 0.44);
  // Flip mapping cleanly so face faces +Z
  faceGeo.rotateY(Math.PI * 0.5);
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  // Actually simpler & 100% undistorted: slightly curved PlaneGeometry facing +Z!
  const cleanFace = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 1.48), faceMat);
  cleanFace.position.set(0, 0.76, 0.87);
  headPivot.add(cleanFace);

  // Subtle matte cream-skin eyelid flaps for natural auto-blinks on open-eye expressions
  const lidMat = new THREE.MeshBasicMaterial({ color: 0xf4e4cd });
  const lidL = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.22), lidMat);
  const lidR = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.22), lidMat);
  lidL.position.set(-0.22, 0.79, 0.878);
  lidR.position.set(0.22, 0.79, 0.878);
  lidL.scale.y = 0;
  lidR.scale.y = 0;
  headPivot.add(lidL, lidR);
  let currentFaceKey = 'sleep_closed';

  // Sculpted pink brain + glowing nerve spine (hidden unless X-ray mode!)
  const brain = buildBrain();
  brain.position.set(0, 0.96, 0.02);
  brain.visible = false;
  headPivot.add(brain);

  const nerveCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.24, 0.70, 0.08),
    new THREE.Vector3(0.16, 0.02, 0.04),
    new THREE.Vector3(-0.08, -0.78, 0.04),
    new THREE.Vector3(-0.42, -1.45, 0.38),
  ]);
  const nerveMat = new THREE.MeshBasicMaterial({
    color: 0xffe696,
    transparent: true,
    opacity: 0.92,
  });
  const nerveTube = new THREE.Mesh(new THREE.TubeGeometry(nerveCurve, 32, 0.075, 8, false), nerveMat);
  nerveTube.visible = false;
  body.add(nerveTube);

  const pulseDot = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  pulseDot.visible = false;
  body.add(pulseDot);

  // Articulated Stick Limbs (thin smooth tubes with rounded hand/foot balls!)
  const armGeo = new THREE.CylinderGeometry(0.068, 0.068, 1.85, 10);
  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.68, 0.56, 0);
    const upper = new THREE.Mesh(armGeo, limbMat);
    upper.position.y = -0.92;
    upper.castShadow = true;
    pivot.add(upper);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), limbMat);
    hand.position.y = -1.86;
    pivot.add(hand);
    return { pivot, mesh: upper, hand };
  };
  const rightArm = makeArm(-1); // character right = -X
  const leftArm = makeArm(1);   // character left = +X
  body.add(rightArm.pivot, leftArm.pivot);

  // Articulated seated/standing Stick Legs (hip -> knee -> foot!)
  const thighGeo = new THREE.CylinderGeometry(0.075, 0.075, 1.25, 10);
  const shinGeo = new THREE.CylinderGeometry(0.070, 0.068, 1.45, 10);
  const makeLeg = (side) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.34, -0.92, 0);
    const thigh = new THREE.Mesh(thighGeo, limbMat);
    thigh.position.y = -0.62;
    thigh.castShadow = true;
    hip.add(thigh);
    const knee = new THREE.Group();
    knee.position.set(0, -1.25, 0);
    const shin = new THREE.Mesh(shinGeo, limbMat);
    shin.position.y = -0.72;
    shin.castShadow = true;
    knee.add(shin);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), limbMat);
    foot.scale.set(1.0, 0.65, 1.65);
    foot.position.set(0, -1.44, 0.12);
    knee.add(foot);
    hip.add(knee);
    return { hip, knee, thigh, shin, foot };
  };
  const rightLeg = makeLeg(-1);
  const leftLeg = makeLeg(1);
  body.add(rightLeg.hip, leftLeg.hip);

  // Helpers
  function setFace(key) {
    currentFaceKey = key;
    if (faceDecals[key] && faceMat.map !== faceDecals[key]) {
      faceMat.map = faceDecals[key];
      faceMat.needsUpdate = true;
    }
  }

  function setBlink(amount) {
    const canBlink = ['focused', 'smug', 'grumpy', 'big_grin'].includes(currentFaceKey);
    const a = canBlink ? Math.max(0, Math.min(1, amount)) : 0;
    lidL.scale.y = a;
    lidR.scale.y = a;
    lidL.visible = a > 0.02;
    lidR.visible = a > 0.02;
  }

  function setXray(on, pulseT = -1) {
    if (on) {
      headMesh.material = xrayMat;
      torso.material = xrayMat;
      hairGroup.visible = false;
      headOutline.visible = false;
      torsoOutline.visible = false;
      cleanFace.visible = false;
      lidL.visible = false;
      lidR.visible = false;
      brain.visible = true;
      nerveTube.visible = true;
      [rightArm.mesh, rightArm.hand, leftArm.mesh, leftArm.hand, rightLeg.thigh, rightLeg.shin, rightLeg.foot, leftLeg.thigh, leftLeg.shin, leftLeg.foot].forEach((m) => {
        m.material = xrayLimbMat;
      });
      if (pulseT >= 0 && pulseT <= 1) {
        pulseDot.visible = true;
        pulseDot.position.copy(nerveCurve.getPoint(Math.max(0, Math.min(1, pulseT))));
      } else {
        pulseDot.visible = false;
      }
    } else {
      headMesh.material = headMat;
      torso.material = torsoMat;
      hairGroup.visible = true;
      headOutline.visible = true;
      torsoOutline.visible = true;
      cleanFace.visible = true;
      brain.visible = false;
      nerveTube.visible = false;
      pulseDot.visible = false;
      [rightArm.mesh, rightArm.hand, leftArm.mesh, leftArm.hand, rightLeg.thigh, rightLeg.shin, rightLeg.foot, leftLeg.thigh, leftLeg.shin, leftLeg.foot].forEach((m) => {
        m.material = limbMat;
      });
    }
  }

  function sitPose() {
    body.position.set(0, 2.75, 0);
    body.rotation.set(0, 0, 0);
    headPivot.rotation.set(0, 0, 0);
    // Arms angled slightly down holding balls above floor plates
    rightArm.pivot.rotation.set(-0.32, 0, -0.44);
    leftArm.pivot.rotation.set(-0.32, 0, 0.44);
    // Seated knees bent 90 deg forward
    rightLeg.hip.rotation.set(-1.38, 0, -0.10);
    rightLeg.knee.rotation.set(1.38, 0, 0);
    leftLeg.hip.rotation.set(-1.38, 0, 0.10);
    leftLeg.knee.rotation.set(1.38, 0, 0);
  }

  function getHandWorldPos(side, target = new THREE.Vector3()) {
    const h = side < 0 ? rightArm.hand : leftArm.hand;
    h.updateWorldMatrix(true, false);
    return h.getWorldPosition(target);
  }

  return {
    root, body, headPivot, rightArm, leftArm, rightLeg, leftLeg,
    brain, nerveTube, pulseDot, setFace, setBlink, setXray, sitPose, getHandWorldPos,
  };
}
