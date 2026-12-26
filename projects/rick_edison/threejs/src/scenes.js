import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  createRugPBR,
  createWoodPBR,
  createWallPBR,
  createCorkPBR,
  createContactShadowTex,
  createPortraitTexture,
  createLabShelfTexture,
  createIdeaCardTexture,
  drawMagnetCar,
  createDialTexture,
  createGlowSpriteTex,
  createCausticTexture,
} from './textures.js';

/** Soft radial AO contact shadow decal placed flat just above floor */
function makeContactShadow(shadowTex, rx, rz, opacity = 0.62) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rx * 2, rz * 2),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity,
      depthWrite: false,
    })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.032;
  return m;
}

/** Build a classic beveled wooden dining chair matching Rick's Clips study */
function buildWoodChair(woodMat) {
  const g = new THREE.Group();
  // Beveled seat
  const seat = new THREE.Mesh(new RoundedBoxGeometry(1.88, 0.17, 1.68, 3, 0.04), woodMat);
  seat.position.y = 1.65;
  seat.castShadow = true;
  seat.receiveShadow = true;
  g.add(seat);
  // 4 rounded legs
  const legGeo = new RoundedBoxGeometry(0.15, 1.65, 0.15, 2, 0.03);
  for (const [lx, lz] of [[-0.78, -0.68], [0.78, -0.68], [-0.78, 0.68], [0.78, 0.68]]) {
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(lx, 0.825, lz);
    leg.castShadow = true;
    leg.receiveShadow = true;
    g.add(leg);
  }
  // Crossbars
  const barGeo = new RoundedBoxGeometry(1.56, 0.10, 0.10, 2, 0.02);
  const barF = new THREE.Mesh(barGeo, woodMat);
  barF.position.set(0, 0.62, 0.68);
  const barB = barF.clone(); barB.position.z = -0.68;
  g.add(barF, barB);
  // Backrest posts & beveled slats
  const postGeo = new RoundedBoxGeometry(0.15, 2.38, 0.15, 2, 0.03);
  for (const lx of [-0.78, 0.78]) {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(lx, 2.86, -0.68);
    post.castShadow = true;
    g.add(post);
  }
  const slatGeo = new RoundedBoxGeometry(1.56, 0.19, 0.10, 2, 0.025);
  for (const sy of [2.45, 3.05, 3.65]) {
    const slat = new THREE.Mesh(slatGeo, woodMat);
    slat.position.set(0, sy, -0.68);
    slat.castShadow = true;
    g.add(slat);
  }
  return g;
}

/** Build round wooden side stool */
function buildStool(woodMat) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.16, 20), woodMat);
  top.position.y = 1.92;
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 2.0, 8), woodMat);
    leg.position.set(Math.cos(a) * 0.44, 0.96, Math.sin(a) * 0.44);
    leg.rotation.z = Math.cos(a) * 0.12;
    leg.rotation.x = -Math.sin(a) * 0.12;
    g.add(leg);
  }
  return g;
}

/** Hanging Edison bulb + glowing halo + dual-layer volumetric god-ray beam + shadow-casting SpotLight! */
function buildHangingBulb(glowTex, castShadows = true) {
  const g = new THREE.Group();
  const cord = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032, 0.032, 4.2, 8),
    new THREE.MeshBasicMaterial({ color: 0x1a1715 })
  );
  cord.position.y = 2.1;
  g.add(cord);

  const socket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.21, 0.30, 14),
    new THREE.MeshStandardMaterial({ color: 0x5c462c, metalness: 0.78, roughness: 0.30 })
  );
  socket.position.y = 0.0;
  g.add(socket);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 18, 14),
    new THREE.MeshBasicMaterial({ color: 0xfff2c2 })
  );
  bulb.scale.set(0.9, 1.18, 0.9);
  bulb.position.y = -0.28;
  g.add(bulb);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffd27a,
      transparent: true,
      opacity: 0.90,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.position.y = -0.28;
  halo.scale.set(3.8, 3.8, 1);
  g.add(halo);

  // Inner bright core + outer wide soft scatter cone for convincing volumetric beam
  const makeCone = (radius, height, alphaBase, edgePow) => {
    const coneGeo = new THREE.ConeGeometry(radius, height, 36, 1, true);
    const coneMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        color: { value: new THREE.Color(0xffcc6e) },
        uAlpha: { value: alphaBase },
        uEdgePow: { value: edgePow },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 color;
        uniform float uAlpha;
        uniform float uEdgePow;
        varying vec2 vUv;
        varying vec3 vN;
        varying vec3 vV;
        void main() {
          float fadeY = smoothstep(0.0, 0.85, vUv.y);
          float edge = pow(abs(dot(vN, vV)), uEdgePow);
          float alpha = pow(fadeY, 1.65) * edge * uAlpha;
          gl_FragColor = vec4(color, alpha);
        }
      `,
    });
    const m = new THREE.Mesh(coneGeo, coneMat);
    m.position.y = -height * 0.5 - 0.16;
    return m;
  };
  g.add(makeCone(2.6, 8.8, 0.085, 2.8));
  g.add(makeCone(5.6, 10.6, 0.048, 2.1));

  // Real shadow-casting overhead SpotLight positioned slightly forward so it lights character & casts crisp grounded shadows!
  const spot = new THREE.SpotLight(0xffd288, 38, 28, 0.90, 0.92, 1.35);
  spot.position.set(0, -0.35, 1.55);
  spot.target.position.set(0, -8.5, 0.65);
  if (castShadows) {
    spot.castShadow = true;
    spot.shadow.mapSize.set(2048, 2048);
    spot.shadow.camera.near = 0.8;
    spot.shadow.camera.far = 18;
    spot.shadow.bias = -0.00045;
    spot.shadow.normalBias = 0.02;
    spot.shadow.radius = 3.0;
  }
  g.add(spot, spot.target);

  // Soft warm ambient bounce near the bulb itself (no shadows)
  const pl = new THREE.PointLight(0xffc970, 8, 14, 1.8);
  pl.position.set(0, -0.5, 0.25);
  g.add(pl);

  return g;
}

/** Glossy white enamel metal plate */
function buildMetalPlate() {
  const g = new THREE.Group();
  const plateMat = new THREE.MeshStandardMaterial({
    color: 0xe6e8ed,
    roughness: 0.28,
    metalness: 0.45,
  });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.56, 0.14, 28, 1, true), plateMat);
  rim.material.side = THREE.DoubleSide;
  rim.position.y = 0.07;
  g.add(rim);
  const base = new THREE.Mesh(new THREE.CircleGeometry(0.56, 28), plateMat);
  base.rotation.x = -Math.PI / 2;
  base.position.y = 0.02;
  base.receiveShadow = true;
  g.add(base);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.035, 8, 28), plateMat);
  edge.rotation.x = Math.PI / 2;
  edge.position.y = 0.14;
  g.add(edge);
  return g;
}

/** Expanding concentric sound-wave rings on steel ball CLANG! */
function buildSoundRings() {
  const g = new THREE.Group();
  const rings = [];
  for (let i = 0; i < 4; i++) {
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(0.8 + i * 0.45, 0.04, 8, 36),
      new THREE.MeshBasicMaterial({
        color: 0xffe8b0,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    r.rotation.x = Math.PI / 2;
    g.add(r);
    rings.push(r);
  }
  return { group: g, rings };
}

/** Spiral sketchbook displaying the MAGNET CAR idea! */
function buildSketchbook() {
  const g = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 360; c.height = 420;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f2e8d4';
  ctx.fillRect(0, 0, 360, 420);
  // Subtle spiral ring holes along top
  ctx.fillStyle = '#2c2520';
  for (let x = 28; x < 340; x += 28) {
    ctx.beginPath(); ctx.arc(x, 22, 7, 0, Math.PI * 2); ctx.fill();
  }
  drawMagnetCar(ctx, 360, 420);
  ctx.fillStyle = '#a82a1e';
  ctx.font = 'bold 34px "Montserrat", "Arial Black", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('MAGNET CAR!', 180, 384);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const page = new THREE.Mesh(
    new RoundedBoxGeometry(1.48, 1.72, 0.08, 2, 0.015),
    [
      new THREE.MeshStandardMaterial({ color: 0x3a3028 }),
      new THREE.MeshStandardMaterial({ color: 0x3a3028 }),
      new THREE.MeshStandardMaterial({ color: 0x3a3028 }),
      new THREE.MeshStandardMaterial({ color: 0x3a3028 }),
      new THREE.MeshBasicMaterial({ map: tex }),
      new THREE.MeshStandardMaterial({ color: 0x3a3028 }),
    ]
  );
  g.add(page);
  g.visible = false;
  return g;
}

/** Build ALL 5 rich 3D sets cleanly into separate toggleable Groups! */
export function buildAllSets(scene) {
  const glowWarm = createGlowSpriteTex('255,220,145');
  const shadowTex = createContactShadowTex();

  // Procedural paired PBR maps (color + Sobel normalMap + roughnessMap)
  const woodPBR = createWoodPBR('#785334', '#4a301a', [1, 1], 0);
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodPBR.map,
    normalMap: woodPBR.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: woodPBR.roughnessMap,
    roughness: 1.0,
    metalness: 0.05,
  });
  const floorPBR = createWoodPBR('#3c291b', '#1c120c', [4, 4], 6);
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorPBR.map,
    normalMap: floorPBR.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: floorPBR.roughnessMap,
    roughness: 1.0,
    metalness: 0.04,
  });
  const rugPBR = createRugPBR();
  const rugMat = new THREE.MeshStandardMaterial({
    map: rugPBR.map,
    normalMap: rugPBR.normalMap,
    normalScale: new THREE.Vector2(0.95, 0.95),
    roughnessMap: rugPBR.roughnessMap,
    roughness: 1.0,
  });
  const wallPBR = createWallPBR('#26362d', '#19241e');
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallPBR.map,
    normalMap: wallPBR.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: wallPBR.roughnessMap,
    roughness: 1.0,
  });
  const corkPBR = createCorkPBR();

  // Shared hero reflective chrome steel spheres!
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xe6eaf0,
    metalness: 0.96,
    roughness: 0.10,
  });
  const ballGeo = new THREE.SphereGeometry(0.42, 32, 24);
  const ballL = new THREE.Mesh(ballGeo, steelMat);
  const ballR = new THREE.Mesh(ballGeo, steelMat);
  ballL.castShadow = true;
  ballR.castShadow = true;

  // ====== SET 1: MOODY STUDY ROOM ======
  const study = new THREE.Group();
  const sFloor = new THREE.Mesh(new THREE.PlaneGeometry(32, 32), floorMat);
  sFloor.rotation.x = -Math.PI / 2;
  sFloor.receiveShadow = true;
  study.add(sFloor);

  const rug = new THREE.Mesh(new THREE.CircleGeometry(4.4, 56), rugMat);
  rug.rotation.x = -Math.PI / 2;
  rug.position.y = 0.02;
  rug.receiveShadow = true;
  study.add(rug);

  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(32, 16), wallMat);
  backWall.position.set(0, 8, -7.2);
  backWall.receiveShadow = true;
  study.add(backWall);

  // Subtle 3D wooden wainscoting rail & baseboard catching warm overhead bounce!
  const railTrim = new THREE.Mesh(new RoundedBoxGeometry(32, 0.22, 0.24, 2, 0.04), woodMat);
  railTrim.position.set(0, 5.12, -7.12);
  railTrim.receiveShadow = true;
  const baseTrim = new THREE.Mesh(new RoundedBoxGeometry(32, 0.36, 0.24, 2, 0.04), woodMat);
  baseTrim.position.set(0, 0.18, -7.12);
  study.add(railTrim, baseTrim);

  // Framed dark silhouette portrait on right wall (beveled frame!)
  const pFrame = new THREE.Group();
  const frameBox = new THREE.Mesh(new RoundedBoxGeometry(2.15, 2.65, 0.18, 2, 0.03), new THREE.MeshStandardMaterial({ color: 0x453220, roughness: 0.58, metalness: 0.08 }));
  const frameArt = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 2.26), new THREE.MeshBasicMaterial({ map: createPortraitTexture() }));
  frameArt.position.z = 0.098;
  pFrame.add(frameBox, frameArt);
  pFrame.position.set(3.2, 5.4, -7.05);
  study.add(pFrame);

  const studyChair = buildWoodChair(woodMat);
  study.add(studyChair);
  study.add(makeContactShadow(shadowTex, 1.35, 1.25, 0.68));

  const stoolL = buildStool(woodMat); stoolL.position.set(-2.95, 0, -0.4); study.add(stoolL);
  const stoolR = buildStool(woodMat); stoolR.position.set(2.95, 0, -0.4); study.add(stoolR);
  const shSL = makeContactShadow(shadowTex, 0.85, 0.85, 0.55); shSL.position.set(-2.95, 0.03, -0.4);
  const shSR = makeContactShadow(shadowTex, 0.85, 0.85, 0.55); shSR.position.set(2.95, 0.03, -0.4);
  study.add(shSL, shSR);

  // Blue notebook resting on left stool
  const nb = new THREE.Mesh(
    new RoundedBoxGeometry(0.95, 0.13, 0.72, 2, 0.025),
    new THREE.MeshStandardMaterial({ color: 0x2c4b75, roughness: 0.68 })
  );
  nb.position.set(-2.95, 2.06, -0.4);
  nb.rotation.y = 0.3;
  nb.castShadow = true;
  study.add(nb);

  const plateL = buildMetalPlate(); plateL.position.set(-1.12, 0.02, 1.38); study.add(plateL);
  const plateR = buildMetalPlate(); plateR.position.set(1.12, 0.02, 1.38); study.add(plateR);
  const shPL = makeContactShadow(shadowTex, 0.90, 0.90, 0.58); shPL.position.set(-1.12, 0.028, 1.38);
  const shPR = makeContactShadow(shadowTex, 0.90, 0.90, 0.58); shPR.position.set(1.12, 0.028, 1.38);
  study.add(shPL, shPR);

  const studyBulb = buildHangingBulb(glowWarm, true);
  studyBulb.position.set(0, 7.65, -0.85);
  study.add(studyBulb);

  const soundRings = buildSoundRings();
  soundRings.group.position.set(0, 0.25, 1.38);
  study.add(soundRings.group);

  const sketchbook = buildSketchbook();
  study.add(sketchbook);

  // Soft glowing floating dust motes catching Edison beam!
  const dPos = [];
  for (let i = 0; i < 140; i++) {
    const r = Math.sqrt(Math.random()) * 4.4;
    const a = Math.random() * Math.PI * 2;
    dPos.push(Math.cos(a) * r, 0.8 + Math.random() * 6.8, Math.sin(a) * r * 0.85);
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.Float32BufferAttribute(dPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({
      map: glowWarm,
      color: 0xffe4aa,
      size: 0.20,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  study.add(dust);
  scene.add(study);

  // ====== SET 2: THOMAS EDISON'S MENLO PARK LAB ======
  const lab = new THREE.Group();
  const lFloor = new THREE.Mesh(new THREE.PlaneGeometry(32, 32), floorMat);
  lFloor.rotation.x = -Math.PI / 2;
  lFloor.receiveShadow = true;
  lab.add(lFloor);
  const lRug = new THREE.Mesh(
    new THREE.CircleGeometry(4.2, 56),
    new THREE.MeshStandardMaterial({
      map: rugPBR.map,
      normalMap: rugPBR.normalMap,
      normalScale: new THREE.Vector2(0.9, 0.9),
      roughnessMap: rugPBR.roughnessMap,
      color: 0xd9b38c,
      roughness: 1.0,
    })
  );
  lRug.rotation.x = -Math.PI / 2;
  lRug.position.y = 0.02;
  lRug.receiveShadow = true;
  lab.add(lRug);
  const lWall = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 14),
    new THREE.MeshStandardMaterial({ map: createLabShelfTexture(), roughness: 0.85 })
  );
  lWall.position.set(0, 6.2, -7.2);
  lab.add(lWall);
  const labChair = buildWoodChair(woodMat); lab.add(labChair);
  lab.add(makeContactShadow(shadowTex, 1.35, 1.25, 0.65));
  const lStoolL = buildStool(woodMat); lStoolL.position.set(-2.95, 0, -0.4); lab.add(lStoolL);
  const lStoolR = buildStool(woodMat); lStoolR.position.set(2.95, 0, -0.4); lab.add(lStoolR);
  // Vintage golden gramophone horn on left stool
  const gramHorn = new THREE.Mesh(
    new THREE.ConeGeometry(0.85, 1.35, 20, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xd8a84a, metalness: 0.78, roughness: 0.25, side: THREE.DoubleSide })
  );
  gramHorn.position.set(-2.8, 3.15, -0.4);
  gramHorn.rotation.set(0.5, 0.2, -0.4);
  lab.add(gramHorn);
  const labBulb = buildHangingBulb(glowWarm, true);
  labBulb.position.set(0, 7.65, -0.85);
  lab.add(labBulb);
  lab.visible = false;
  scene.add(lab);

  // ====== SET 3: UNDERWATER BRAIN-WAVE OCEAN ======
  const ocean = new THREE.Group();
  const oceanGradGeo = new THREE.PlaneGeometry(24, 34);
  const oceanGradMat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        vec3 abyss = vec3(0.03, 0.06, 0.14);
        vec3 mid = vec3(0.08, 0.26, 0.36);
        vec3 purpleBand = vec3(0.24, 0.16, 0.42);
        vec3 shallow = vec3(0.22, 0.56, 0.62);
        vec3 col = mix(abyss, mid, smoothstep(0.08, 0.52, vUv.y));
        col = mix(col, purpleBand, exp(-pow((vUv.y - 0.46) / 0.11, 2.0)) * 0.65);
        col = mix(col, shallow, smoothstep(0.62, 0.92, vUv.y));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const oBg = new THREE.Mesh(oceanGradGeo, oceanGradMat);
  oBg.position.set(0, -3.5, -5.0);
  ocean.add(oBg);

  // Depth gauge vertical ruler bar on left
  const ruler = new THREE.Mesh(
    new THREE.PlaneGeometry(0.12, 22),
    new THREE.MeshBasicMaterial({ color: 0xe6d6ad, transparent: true, opacity: 0.72 })
  );
  ruler.position.set(-4.35, -3.0, -2.5);
  ocean.add(ruler);
  for (let i = 0; i < 20; i++) {
    const tick = new THREE.Mesh(
      new THREE.PlaneGeometry(i % 4 === 0 ? 0.55 : 0.26, 0.06),
      new THREE.MeshBasicMaterial({ color: 0xe6d6ad, transparent: true, opacity: 0.72 })
    );
    tick.position.set(-4.15, 7.2 - i * 1.1, -2.5);
    ocean.add(tick);
  }

  // Animated EEG / brain wave line on right
  const wavePts = [];
  for (let i = 0; i < 90; i++) {
    wavePts.push(new THREE.Vector3(3.1, 7.2 - (i / 89) * 20.0, -2.2));
  }
  const waveGeo = new THREE.BufferGeometry().setFromPoints(wavePts);
  const brainWave = new THREE.Line(
    waveGeo,
    new THREE.LineBasicMaterial({ color: 0x8ef2ff, linewidth: 2 })
  );
  ocean.add(brainWave);

  // Floating mystery icons in the ??? band
  const floatIcons = [];
  const iconColors = [0xffcf6e, 0x76dcff, 0xff8c6b, 0xa8ffbe, 0xd8a8ff];
  for (let i = 0; i < 12; i++) {
    const ic = new THREE.Mesh(
      i % 2 === 0 ? new THREE.OctahedronGeometry(0.32, 0) : new THREE.TorusGeometry(0.24, 0.08, 8, 12),
      new THREE.MeshBasicMaterial({ color: iconColors[i % iconColors.length], transparent: true, opacity: 0.78 })
    );
    ic.position.set((Math.random() - 0.5) * 6.5, -2.8 + (Math.random() - 0.5) * 2.8, -1.8 + Math.random() * 1.2);
    ocean.add(ic);
    floatIcons.push(ic);
  }

  // Caustic overlay plane for extreme face close-up
  const causticTex = createCausticTexture();
  const causticPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(8.5, 11.5),
    new THREE.MeshBasicMaterial({
      map: causticTex,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  causticPlane.position.set(0, 3.6, 2.5);
  ocean.add(causticPlane);

  ocean.visible = false;
  scene.add(ocean);

  // ====== SET 4: CORKBOARD DETECTIVE WALL ======
  const cork = new THREE.Group();
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(22, 26),
    new THREE.MeshStandardMaterial({
      map: corkPBR.map,
      normalMap: corkPBR.normalMap,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: corkPBR.roughnessMap,
      roughness: 1.0,
    })
  );
  board.position.z = -1.2;
  cork.add(board);

  const iconFns = {
    KEY: (ctx) => {
      ctx.strokeStyle = '#221e1a'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(110, 185, 36, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(146, 185); ctx.lineTo(275, 185); ctx.lineTo(275, 222); ctx.moveTo(238, 185); ctx.lineTo(238, 214); ctx.stroke();
    },
    BOOT: (ctx) => {
      ctx.strokeStyle = '#221e1a'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(120, 110); ctx.lineTo(190, 110); ctx.lineTo(190, 215); ctx.lineTo(265, 240); ctx.lineTo(265, 285); ctx.lineTo(110, 285); ctx.closePath(); ctx.stroke();
    },
    GEAR: (ctx) => {
      ctx.strokeStyle = '#221e1a'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(180, 195, 58, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(180, 195, 24, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath(); ctx.moveTo(180 + Math.cos(a) * 58, 195 + Math.sin(a) * 58); ctx.lineTo(180 + Math.cos(a) * 80, 195 + Math.sin(a) * 80); ctx.stroke();
      }
    },
    DUCK: (ctx) => {
      ctx.strokeStyle = '#221e1a'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.ellipse(175, 230, 72, 46, 0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(215, 165, 34, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(248, 162); ctx.lineTo(286, 174); ctx.lineTo(246, 182); ctx.stroke();
    },
    MAGNET: (ctx) => {
      ctx.strokeStyle = '#cf3428'; ctx.lineWidth = 22;
      ctx.beginPath(); ctx.arc(180, 175, 58, Math.PI, 0, false); ctx.stroke();
      ctx.fillStyle = '#cf3428'; ctx.fillRect(111, 175, 22, 62); ctx.fillRect(227, 175, 22, 62);
      ctx.fillStyle = '#dedfe2'; ctx.fillRect(111, 232, 22, 22); ctx.fillRect(227, 232, 22, 22);
    },
    TRUCK: (ctx) => {
      ctx.strokeStyle = '#221e1a'; ctx.lineWidth = 9;
      ctx.fillStyle = '#4ea382';
      ctx.fillRect(88, 165, 118, 72); ctx.strokeRect(88, 165, 118, 72);
      ctx.fillRect(206, 192, 64, 45); ctx.strokeRect(206, 192, 64, 45);
      ctx.beginPath(); ctx.arc(125, 250, 22, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(235, 250, 22, 0, Math.PI * 2); ctx.stroke();
    },
    UMBRELLA: (ctx) => {
      ctx.strokeStyle = '#221e1a'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(180, 185, 82, Math.PI, 0, false); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(180, 185); ctx.lineTo(180, 278); ctx.arc(162, 278, 18, 0, Math.PI, false); ctx.stroke();
    },
    BICYCLE: (ctx) => {
      ctx.strokeStyle = '#221e1a'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.arc(110, 235, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(250, 235, 42, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(110, 235); ctx.lineTo(180, 175); ctx.lineTo(250, 235); ctx.moveTo(180, 175); ctx.lineTo(180, 235); ctx.stroke();
    },
  };

  const cardSpecs = [
    { key: 'KEY',      pos: [-2.8,  4.4, -1.0], rz: -0.06, sc: 0.95 },
    { key: 'UMBRELLA', pos: [ 3.2,  4.9, -1.0], rz:  0.07, sc: 0.92 },
    { key: 'BOOT',     pos: [ 2.6,  0.4, -1.0], rz: -0.04, sc: 0.96 },
    { key: 'DUCK',     pos: [-3.4, -0.4, -1.0], rz:  0.05, sc: 0.95 },
    { key: 'GEAR',     pos: [ 3.6, -4.1, -1.0], rz:  0.08, sc: 0.94 },
    { key: 'TRUCK',    pos: [-2.6, -4.6, -1.0], rz: -0.07, sc: 0.96 },
    { key: 'BICYCLE',  pos: [ 0.2, -5.2, -1.0], rz:  0.04, sc: 0.92 },
    { key: 'MAGNET',   pos: [ 0.0,  0.0, -0.82], rz: -0.02, sc: 1.38, hero: true },
  ];
  const pinMat = new THREE.MeshStandardMaterial({ color: 0xcc2e22, roughness: 0.3, metalness: 0.2 });
  const cards = [];
  const cardShadowMat = new THREE.MeshBasicMaterial({ color: 0x1c0f08, transparent: true, opacity: 0.34, depthWrite: false });
  for (const cs of cardSpecs) {
    const tex = cs.hero
      ? createIdeaCardTexture('MAGNET CAR', drawMagnetCar, true)
      : createIdeaCardTexture(cs.key, iconFns[cs.key], false);
    const cardSh = new THREE.Mesh(new THREE.PlaneGeometry(2.64 * cs.sc, 3.09 * cs.sc), cardShadowMat);
    cardSh.position.set(cs.pos[0] + 0.14, cs.pos[1] - 0.16, cs.pos[2] - 0.04);
    cardSh.rotation.z = cs.rz;
    cork.add(cardSh);
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.6 * cs.sc, 3.05 * cs.sc),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82 })
    );
    mesh.position.set(...cs.pos);
    mesh.rotation.z = cs.rz;
    cork.add(mesh);
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 10), pinMat);
    pin.position.set(cs.pos[0], cs.pos[1] + 1.25 * cs.sc, cs.pos[2] + 0.14);
    cork.add(pin);
    cards.push({ mesh, hero: !!cs.hero });
  }
  // Red yarn strings connecting outer cards cleanly to the TOP PIN of MAGNET CAR (never crossing the car!)
  const yarnMat = new THREE.MeshBasicMaterial({ color: 0xd13328 });
  for (const cs of cardSpecs) {
    if (cs.hero) continue;
    const p0 = new THREE.Vector3(cs.pos[0], cs.pos[1] + 1.25 * cs.sc, cs.pos[2] + 0.10);
    // Connect lower cards to bottom corners, upper cards to top pin — zero clutter over the car art!
    const p1 = cs.pos[1] < -1.0
      ? new THREE.Vector3(Math.sign(cs.pos[0]) * 1.45, -1.75, -0.86)
      : new THREE.Vector3(0, 1.72, -0.78);
    const mid = p0.clone().lerp(p1, 0.5);
    mid.y -= 0.18;
    const curve = new THREE.CatmullRomCurve3([p0, mid, p1]);
    cork.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.032, 6, false), yarnMat));
  }
  cork.visible = false;
  scene.add(cork);

  // ====== SET 5: ELEVATOR THRESHOLD ("DEEP SLEEP" GATE!) ======
  const elev = new THREE.Group();
  const mahogMat = new THREE.MeshStandardMaterial({ color: 0x4b2419, roughness: 0.85 });
  const eFloor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshStandardMaterial({ color: 0x261512, roughness: 0.9 }));
  eFloor.rotation.x = -Math.PI / 2;
  elev.add(eFloor);
  // Red carpet runner
  const carpet = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 12), new THREE.MeshStandardMaterial({ color: 0x8a2422, roughness: 0.92 }));
  carpet.rotation.x = -Math.PI / 2;
  carpet.position.set(0, 0.02, 2.0);
  elev.add(carpet);
  // Back wall with open dark elevator portal
  const wL = new THREE.Mesh(new THREE.BoxGeometry(5.5, 13, 0.8), mahogMat); wL.position.set(-5.6, 6.5, -2.5);
  const wR = new THREE.Mesh(new THREE.BoxGeometry(5.5, 13, 0.8), mahogMat); wR.position.set( 5.6, 6.5, -2.5);
  const wT = new THREE.Mesh(new THREE.BoxGeometry(17.0, 5.2, 0.8), mahogMat); wT.position.set(0, 10.6, -2.5);
  elev.add(wL, wR, wT);

  // Dark starry abyss inside shaft
  const shaftBg = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 8.8),
    new THREE.MeshBasicMaterial({ color: 0x0b1024 })
  );
  shaftBg.position.set(0, 4.4, -4.5);
  elev.add(shaftBg);

  // Golden brass folding accordion gate bars
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a84a, metalness: 0.72, roughness: 0.30 });
  const gateGroup = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 7.6, 8), brassMat);
    bar.position.set(-2.5 + i * 0.32, 3.8, -2.0);
    gateGroup.add(bar);
  }
  elev.add(gateGroup);

  // Semicircle sleep dial gauge above door!
  const dialPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 2.3),
    new THREE.MeshBasicMaterial({ map: createDialTexture(), transparent: true })
  );
  dialPlane.position.set(0, 9.2, -2.0);
  elev.add(dialPlane);
  const needlePivot = new THREE.Group();
  needlePivot.position.set(0, 8.22, -1.92);
  const needle = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.75, 0.05), new THREE.MeshBasicMaterial({ color: 0xc92c22 }));
  needle.position.y = 0.85;
  needlePivot.add(needle);
  elev.add(needlePivot);

  // Elevator warm glow flash inside shaft for HYPNAGOGIA reveal
  const shaftGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 8.0),
    new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending })
  );
  shaftGlow.position.set(0, 4.2, -3.5);
  elev.add(shaftGlow);

  const elevChair = buildWoodChair(woodMat); elev.add(elevChair);
  elev.add(makeContactShadow(shadowTex, 1.35, 1.25, 0.65));
  const ePlateL = buildMetalPlate(); ePlateL.position.set(-1.12, 0.02, 1.38); elev.add(ePlateL);
  const ePlateR = buildMetalPlate(); ePlateR.position.set( 1.12, 0.02, 1.38); elev.add(ePlateR);
  const eRings = buildSoundRings(); eRings.group.position.set(0, 0.25, 1.38); elev.add(eRings.group);

  elev.visible = false;
  scene.add(elev);

  scene.add(ballL, ballR);

  return {
    study, lab, ocean, cork, elev,
    ballL, ballR,
    studyBulb, labBulb, soundRings, sketchbook, dust,
    brainWave, floatIcons, causticPlane, causticTex,
    cards,
    needlePivot, gateGroup, shaftGlow, eRings,
  };
}
