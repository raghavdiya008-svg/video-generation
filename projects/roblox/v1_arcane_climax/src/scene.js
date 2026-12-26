import * as THREE from 'three';
import { createGroundTextures, createTentTexture } from './textures.js';

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function loadTex(url) {
  const loader = new THREE.TextureLoader();
  const t = loader.load(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Twilight gradient sky dome + glowing moon + subtle stars */
function buildSkyDome() {
  const skyGeo = new THREE.SphereGeometry(140, 28, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x1b2d47) },
      midColor: { value: new THREE.Color(0x3a5675) },
      horizonColor: { value: new THREE.Color(0x55738c) },
    },
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorld;
      void main() {
        float h = clamp(normalize(vWorld).y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
        col = mix(col, topColor, smoothstep(0.28, 0.85, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const dome = new THREE.Mesh(skyGeo, skyMat);

  // Crisp glowing full moon high-right (visible in rush shot just like reference!)
  const moonGroup = new THREE.Group();
  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(7.2, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xf4f7ff })
  );
  moon.position.set(16, 36, -68);
  moonGroup.add(moon);

  // Subtle stars
  const rng = seededRand(101);
  const starPos = [];
  for (let i = 0; i < 180; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = rng() * Math.PI * 0.42;
    const r = 118;
    starPos.push(
      Math.sin(phi) * Math.cos(theta) * r,
      Math.cos(phi) * r + 8,
      Math.sin(phi) * Math.sin(theta) * r
    );
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xdce9ff, size: 0.75, transparent: true, opacity: 0.75 }));
  moonGroup.add(stars);

  const g = new THREE.Group();
  g.add(dome, moonGroup);
  return g;
}

/** Iconic blue-and-white striped medieval tent with gold trim & pennant flag */
function buildTent(tentTex, scale = 1.0) {
  const g = new THREE.Group();
  const tentMat = new THREE.MeshStandardMaterial({ map: tentTex, roughness: 0.75, metalness: 0.04, side: THREE.DoubleSide });
  const darkIn = new THREE.MeshBasicMaterial({ color: 0x10131e });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xd5a94e, roughness: 0.35, metalness: 0.65 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x24458a, roughness: 0.65 });

  // Cylindrical tent wall (open door cutout effect via dark interior plane)
  const baseWall = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 4.6, 12, 1, true), tentMat);
  baseWall.position.y = 2.3;
  baseWall.castShadow = true;
  baseWall.receiveShadow = true;
  g.add(baseWall);

  // Inner dark shadow flap facing +Z so the doorway reads crisp!
  const doorShadow = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.6, 0.3), darkIn);
  doorShadow.position.set(0, 1.8, 4.05);
  g.add(doorShadow);
  // White doorway curtains flanking door
  const flapMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d6, roughness: 0.78 });
  const leftFlap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.8, 0.25), flapMat);
  leftFlap.position.set(-1.35, 1.9, 4.18);
  leftFlap.rotation.z = 0.08;
  const rightFlap = new THREE.Mesh(new THREE.BoxGeometry(0.95, 3.8, 0.25), flapMat);
  rightFlap.position.set(1.35, 1.9, 4.18);
  rightFlap.rotation.z = -0.08;
  g.add(leftFlap, rightFlap);

  // Striped conical roof
  const roof = new THREE.Mesh(new THREE.ConeGeometry(4.9, 4.6, 12, 1, true), tentMat);
  roof.position.y = 6.75;
  roof.castShadow = true;
  g.add(roof);

  // Gold rim ring & finial ball
  const rim = new THREE.Mesh(new THREE.TorusGeometry(4.78, 0.14, 8, 24), goldMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 4.62;
  g.add(rim);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), goldMat);
  finial.position.y = 9.15;
  g.add(finial);

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.6, 8), goldMat);
  pole.position.y = 9.9;
  g.add(pole);

  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.85), blueMat);
  flag.material.side = THREE.DoubleSide;
  flag.position.set(0.85, 10.2, 0);
  g.add(flag);

  g.scale.setScalar(scale);
  return { group: g, flag };
}

function buildPineTree(height = 14, colorHex = 0x2d4a36) {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b382b, roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.86, flatShading: true });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.55, height * 0.42, 7), trunkMat);
  trunk.position.y = height * 0.21;
  trunk.castShadow = true;
  g.add(trunk);

  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const r = (1.0 - t * 0.68) * (height * 0.26);
    const h = height * 0.26;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), leafMat);
    cone.position.y = height * 0.28 + t * height * 0.58;
    cone.rotation.y = i * 0.5;
    cone.castShadow = true;
    g.add(cone);
  }
  return g;
}

function buildLeafyTree(scale = 1.0, seed = 1) {
  const rng = seededRand(seed);
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x523f31, roughness: 0.92 });
  const leafColors = [0x3b633c, 0x477344, 0x315435, 0x527d4a];
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.68, 6.2, 8), trunkMat);
  trunk.position.y = 3.1;
  trunk.castShadow = true;
  g.add(trunk);

  for (let i = 0; i < 6; i++) {
    const col = leafColors[i % leafColors.length];
    const m = new THREE.Mesh(
      new THREE.DodecahedronGeometry(2.1 + rng() * 0.9, 1),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.88, flatShading: true })
    );
    m.position.set(
      (rng() - 0.5) * 3.4,
      6.4 + rng() * 2.4,
      (rng() - 0.5) * 3.0
    );
    m.scale.set(1.1, 0.88, 1.0);
    g.add(m);
  }
  g.scale.setScalar(scale);
  return g;
}

function buildLanternPost(height = 7.5) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x4a3425, roughness: 0.9 });
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.38, height, 0.38), wood);
  post.position.y = height / 2;
  post.castShadow = true;
  g.add(post);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 0.24), wood);
  arm.position.set(0.65, height - 0.35, 0);
  g.add(arm);

  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.82, 0.62),
    new THREE.MeshBasicMaterial({ color: 0xffc66e })
  );
  lamp.position.set(1.25, height - 0.95, 0);
  g.add(lamp);

  const light = new THREE.PointLight(0xffa94d, 18, 18, 1.8);
  light.position.copy(lamp.position);
  g.add(light);

  return g;
}

function buildBanner() {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x3b2d26, roughness: 0.85 });
  const cloth = new THREE.MeshStandardMaterial({ color: 0x26294b, roughness: 0.78, side: THREE.DoubleSide });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd4aa4e, roughness: 0.4, metalness: 0.6 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 9.8, 8), wood);
  pole.position.y = 4.9;
  g.add(pole);
  const cross = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.2, 8), gold);
  cross.rotation.z = Math.PI / 2;
  cross.position.y = 9.0;
  g.add(cross);
  const clothMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 4.4), cloth);
  clothMesh.position.set(0, 6.75, 0.1);
  g.add(clothMesh);
  const trim = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.25), gold);
  trim.position.set(0, 4.7, 0.12);
  g.add(trim);
  return g;
}

/** Build a single dual-ring glowing magic circle unit (outer + inner counter-rotating!) */
function createMagicCircleUnit(texMain, texInner, size, tintHex, coreHex) {
  const g = new THREE.Group();
  const mOuter = new THREE.MeshBasicMaterial({
    map: texMain,
    color: tintHex,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mOuter);
  g.add(outer);

  const mInner = new THREE.MeshBasicMaterial({
    map: texInner,
    color: 0xffffff,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.68, size * 0.68), mInner);
  inner.position.z = 0.04;
  g.add(inner);

  // Bright core energy glow dot (for the 16-circle array reveal!)
  const coreGeo = new THREE.SphereGeometry(size * 0.10, 10, 10);
  const coreMat = new THREE.MeshBasicMaterial({
    color: coreHex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.position.z = 0.08;
  g.add(core);

  return { group: g, outer, inner, core, outerMat: mOuter, innerMat: mInner, coreMat };
}

/** Helical cyan tornado vortex ribbons matching 18.8s reference frame */
function buildTornadoVortex() {
  const g = new THREE.Group();
  const ribbons = [];
  const colors = [0x88fff6, 0x5ae2ff, 0xa8fff8, 0x3ec8ff, 0xd8ffff, 0x76f2ff];
  for (let i = 0; i < 6; i++) {
    const pts = [];
    const phase = (i / 6) * Math.PI * 2;
    const turns = 2.6 + (i % 2) * 0.5;
    for (let k = 0; k <= 44; k++) {
      const t = k / 44;
      const y = t * 11.5;
      const r = 1.65 + t * 3.8 + Math.sin(t * 9 + i) * 0.25;
      const a = phase + t * Math.PI * 2 * turns;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 64, 0.10 + (i % 2) * 0.04, 6, false),
      new THREE.MeshBasicMaterial({
        color: colors[i],
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    g.add(tube);
    ribbons.push(tube);
  }
  // Soft inner swirling cone haze
  const haze = new THREE.Mesh(
    new THREE.CylinderGeometry(5.1, 1.5, 11.2, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x3ed5ff,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  haze.position.y = 5.6;
  g.add(haze);
  g.visible = false;
  return { group: g, ribbons };
}

/** Jagged violet-white lightning bolt from overhead magic circle */
function buildLightningBolt() {
  const g = new THREE.Group();
  const makeBolt = (offset, radius, color, opacity) => {
    const pts = [];
    const steps = 12;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = (i === 0 || i === steps) ? 0 : Math.sin(i * 4.7 + offset) * 0.85;
      const z = (i === 0 || i === steps) ? 0 : Math.cos(i * 3.3 + offset) * 0.55;
      pts.push(new THREE.Vector3(x, (1 - t) * 14.0, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, radius, 6, false),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
  };
  g.add(makeBolt(0.0, 0.24, 0xffffff, 0.98));
  g.add(makeBolt(0.0, 0.58, 0xc77dff, 0.65));
  g.add(makeBolt(2.1, 0.14, 0xe0aaff, 0.85));
  g.add(makeBolt(4.3, 0.12, 0xb86bff, 0.72));
  g.visible = false;
  return g;
}

/** Low-poly jagged rocky earth pillar cluster matching 18.0s frame */
function buildEarthPillar() {
  const g = new THREE.Group();
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x9b795d, roughness: 0.92, flatShading: true });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x6e533e, roughness: 0.95, flatShading: true });
  const specs = [
    [0.0, 0.0, 1.35, 1.65, 7.2],
    [-1.15, 0.55, 0.85, 1.05, 6.4],
    [1.15, 0.50, 0.82, 1.08, 6.1],
    [-0.70, -1.05, 0.88, 1.12, 6.7],
    [0.75, -1.0, 0.78, 1.0, 5.8],
    [-1.65, -0.35, 0.65, 0.85, 4.9],
    [1.65, -0.35, 0.68, 0.90, 5.2],
    [0.05, 1.15, 0.75, 0.98, 5.6],
  ];
  specs.forEach(([x, z, rt, rb, h], i) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 5), i % 2 === 0 ? rockMat : darkMat);
    col.position.set(x, h / 2 - 0.5, z);
    col.rotation.set(z * 0.06, i * 0.7, -x * 0.06);
    col.castShadow = true;
    g.add(col);
  });
  // Small ejected stone debris at rim
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const ch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42 + (i % 3) * 0.14, 0), rockMat);
    ch.position.set(Math.cos(a) * 2.5, 0.35 + (i % 3) * 0.5, Math.sin(a) * 2.5);
    ch.rotation.set(i, i * 1.4, 0.5);
    g.add(ch);
  }
  g.visible = false;
  return g;
}

/** Build the complete 3D Forest Camp scene + all magic VFX */
export function buildWorld(scene) {
  // Twilight fog & atmosphere
  scene.background = new THREE.Color(0x283c57);
  scene.fog = new THREE.FogExp2(0x3a4f66, 0.0175);

  const sky = buildSkyDome();
  scene.add(sky);

  // Load alpha-transparent staged VFX textures
  const texGold = loadTex('./assets/tex/circle_gold.png');
  const texCyan = loadTex('./assets/tex/circle_cyan.png');
  const texViolet = loadTex('./assets/tex/circle_violet.png');
  const texOrig = loadTex('./assets/tex/circle_orig.png');
  const texCrack = loadTex('./assets/tex/ground_crack_orange.png');
  const texSparkle = loadTex('./assets/tex/sparkle.png');

  // Ground plane
  const groundTex = createGroundTextures();
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(140, 140),
    new THREE.MeshStandardMaterial({
      map: groundTex.map,
      bumpMap: groundTex.bumpMap,
      bumpScale: 0.28,
      roughness: 0.92,
      metalness: 0.02,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Camp lighting rig (threejs-lighting rules — clean balanced twilight readability!)
  const hemi = new THREE.HemisphereLight(0xaacaf2, 0x6b5845, 1.48);
  scene.add(hemi);

  const moonKey = new THREE.DirectionalLight(0xf2f7ff, 1.65);
  moonKey.position.set(16, 26, 20);
  moonKey.castShadow = true;
  moonKey.shadow.mapSize.set(1024, 1024);
  moonKey.shadow.radius = 2.5;
  moonKey.shadow.camera.left = -26;
  moonKey.shadow.camera.right = 26;
  moonKey.shadow.camera.top = 26;
  moonKey.shadow.camera.bottom = -26;
  moonKey.shadow.camera.near = 2;
  moonKey.shadow.camera.far = 75;
  moonKey.shadow.normalBias = 0.04;
  moonKey.shadow.bias = -0.0002;
  scene.add(moonKey);

  // Soft front fill so dark leather/coat textures pop clearly instead of turning black!
  const frontFill = new THREE.DirectionalLight(0xeef3ff, 0.95);
  frontFill.position.set(-4, 9, 26);
  scene.add(frontFill);

  // Subtle cool rim fill from back-left
  const rimLight = new THREE.DirectionalLight(0x7caee8, 0.65);
  rimLight.position.set(-18, 12, -16);
  scene.add(rimLight);

  // Dynamic spell flash light (moves/tints with active magic circles!)
  const spellLight = new THREE.PointLight(0xffd27a, 0, 32, 1.6);
  spellLight.position.set(0, 5, 1);
  scene.add(spellLight);

  // 3 iconic blue-and-white striped circus tents behind/side of camp!
  const tentTex = createTentTexture();
  const flags = [];
  const tentPlacements = [
    { pos: [-11.5, 0, -14.5], rot: 0.35, s: 1.05 },
    { pos: [10.8, 0, -16.8], rot: -0.45, s: 1.15 },
    { pos: [-2.8, 0, -24.5], rot: 0.12, s: 0.92 },
  ];
  const tents = [];
  for (const tp of tentPlacements) {
    const t = buildTent(tentTex, tp.s);
    t.group.position.set(...tp.pos);
    t.group.rotation.y = tp.rot;
    scene.add(t.group);
    flags.push(t.flag);
    tents.push(t.group);
  }

  // Dedicated "crash tent" angled cleanly for Shot 10 (flying into tent!)
  const crashTent = buildTent(tentTex, 1.08);
  crashTent.group.position.set(-16.5, 0, 2.5);
  crashTent.group.rotation.y = 1.45;
  scene.add(crashTent.group);
  flags.push(crashTent.flag);

  // Tall camp banners flanking hero zone
  const b1 = buildBanner(); b1.position.set(-6.8, 0, -7.2); scene.add(b1);
  const b2 = buildBanner(); b2.position.set(6.8, 0, -7.2); scene.add(b2);

  // Warm lantern posts
  const lp1 = buildLanternPost(7.8); lp1.position.set(-8.5, 0, -2.5); scene.add(lp1);
  const lp2 = buildLanternPost(7.6); lp2.position.set(9.2, 0, -4.0); lp2.rotation.y = Math.PI; scene.add(lp2);

  // Fallen logs on dirt (seen in foreground of tent crash & ground slam!)
  const logMat = new THREE.MeshStandardMaterial({ color: 0x5c3e2b, roughness: 0.92 });
  const endMat = new THREE.MeshStandardMaterial({ color: 0xa97e57, roughness: 0.88 });
  const addLog = (x, z, ry, len = 5.4, r = 0.45) => {
    const lg = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.06, len, 10), [logMat, endMat, endMat]);
    lg.rotation.z = Math.PI / 2;
    lg.rotation.y = ry;
    lg.position.set(x, r * 0.82, z);
    lg.castShadow = true;
    lg.receiveShadow = true;
    scene.add(lg);
  };
  addLog(-11.2, 6.2, 0.35, 5.2, 0.42);
  addLog(5.8, 3.6, -0.5, 4.2, 0.38);

  // Discarded broken blue/silver staff pieces lying near hero feet (exact reference detail!)
  const staffBlue = new THREE.MeshStandardMaterial({ color: 0x3b6cb8, roughness: 0.35, metalness: 0.4 });
  for (const [x, z, ry, len] of [[-1.6, 2.2, 0.3, 1.8], [2.4, 1.8, -0.4, 1.5], [-0.5, 3.2, 1.2, 1.3]]) {
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, len, 8), staffBlue);
    rod.rotation.z = Math.PI / 2;
    rod.rotation.y = ry;
    rod.position.set(x, 0.10, z);
    scene.add(rod);
  }

  // Dense layered pine + leafy forest framing the entire background
  const rng = seededRand(42);
  for (let i = 0; i < 42; i++) {
    const angle = (i / 42) * Math.PI * 2;
    const dist = 20 + rng() * 28;
    const x = Math.cos(angle) * dist;
    const z = Math.sin(angle) * dist;
    if (z > 10 && Math.abs(x) < 12) continue; // keep camera corridor open!
    if (i % 3 === 0) {
      const col = [0x2a4534, 0x32523d, 0x22382c][i % 3];
      const p = buildPineTree(14 + rng() * 14, col);
      p.position.set(x, 0, z);
      scene.add(p);
    } else {
      const l = buildLeafyTree(0.9 + rng() * 0.75, i * 17 + 5);
      l.position.set(x, 0, z);
      scene.add(l);
    }
  }
  // Closer framing bushes + blue camp flowers
  const flowerMat = new THREE.MeshBasicMaterial({ color: 0x8cc2ff });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x395e3a, roughness: 0.9, flatShading: true });
  for (let i = 0; i < 28; i++) {
    const x = (rng() - 0.5) * 28;
    const z = -6 - rng() * 12;
    const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + rng() * 0.14, 0), flowerMat);
    fl.position.set(x, 0.25, z);
    scene.add(fl);
    if (i % 3 === 0) {
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + rng() * 0.6, 1), bushMat);
      b.position.set(x * 1.15, 0.35, z - 2);
      scene.add(b);
    }
  }

  // ===== VFX ARSENAL =====

  // 1) Orange Ground-Crack Mandala (Shot 1 ground slam!)
  const groundCrack = new THREE.Mesh(
    new THREE.PlaneGeometry(11.5, 11.5),
    new THREE.MeshBasicMaterial({
      map: texCrack,
      color: 0xff8c3a,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  groundCrack.rotation.x = -Math.PI / 2;
  groundCrack.position.set(0, 0.04, 0.5);
  scene.add(groundCrack);

  // 2) Floor golden/cyan rune ring (blast launch / lightning / vortex!)
  const floorRune = new THREE.Mesh(
    new THREE.PlaneGeometry(9.2, 9.2),
    new THREE.MeshBasicMaterial({
      map: texGold,
      color: 0xffd070,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  floorRune.rotation.x = -Math.PI / 2;
  floorRune.position.set(0, 0.06, 0);
  scene.add(floorRune);

  // 3) Flying low-poly dirt/rock chunks around slam (22 bouncing rocks!)
  const rockChunks = [];
  const rockGeo = new THREE.DodecahedronGeometry(0.45, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x7b6352, roughness: 0.92, flatShading: true });
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + rng() * 0.25;
    const mesh = new THREE.Mesh(rockGeo, rockMat);
    const sc = 0.55 + rng() * 1.1;
    mesh.scale.set(sc, sc * (0.7 + rng() * 0.5), sc * 0.9);
    mesh.visible = false;
    scene.add(mesh);
    rockChunks.push({
      mesh,
      angle: a,
      speed: 2.2 + rng() * 3.8,
      vy: 4.5 + rng() * 4.5,
      rotSpeed: new THREE.Vector3(rng() * 5, rng() * 5, rng() * 5),
    });
  }

  // 4) 16-Circle Symmetrical Arcane Array (4x4!) + Orbiting Blue Crystal Shards!
  const arrayGroup = new THREE.Group();
  const circles16 = [];
  const shards16 = [];
  const texList = [texGold, texCyan, texViolet, texOrig];
  const colorList = [0xffcf78, 0x78e6ff, 0xd096ff, 0xffd890];
  const coreList = [0xffe7a8, 0x9ef0ff, 0xe8c4ff, 0xfff0c0];
  const shardGeo = new THREE.BoxGeometry(0.28, 0.72, 0.28);
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0x80d0ff,
    emissive: 0x3b9eff,
    emissiveIntensity: 0.95,
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.9,
  });

  // 4x4 overlapping glowing wall of 16 circles behind hero!
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const idx = row * 4 + col;
      const x = (col - 1.5) * 3.10;
      const y = 4.2 + row * 2.95;
      const z = -3.8 - Math.abs(col - 1.5) * 0.45;
      const ci = createMagicCircleUnit(
        texList[idx % 4],
        texList[(idx + 1) % 4],
        4.35,
        colorList[idx % 4],
        coreList[idx % 4]
      );
      ci.outerMat.opacity = 0.85;
      ci.innerMat.opacity = 0.52;
      ci.group.position.set(x, y, z);
      arrayGroup.add(ci.group);
      circles16.push({ ...ci, idx, row, col });

      // Floating blue crystal staff shard in front of each magic circle!
      const sh = new THREE.Mesh(shardGeo, shardMat);
      sh.position.set(x, y, z + 0.55);
      arrayGroup.add(sh);
      shards16.push(sh);
    }
  }
  arrayGroup.visible = false;
  scene.add(arrayGroup);

  // 5) Hero Shield Barrier Circle (3 overlapping circles!)
  const barrierGroup = new THREE.Group();
  const barrierMain = createMagicCircleUnit(texGold, texCyan, 5.4, 0xffd27a, 0xffffff);
  const barrierSub1 = createMagicCircleUnit(texCyan, texGold, 3.8, 0x82eaff, 0xffffff);
  barrierSub1.group.position.set(-2.2, 1.5, -0.4);
  const barrierSub2 = createMagicCircleUnit(texViolet, texGold, 3.6, 0xc8a4ff, 0xffffff);
  barrierSub2.group.position.set(2.3, 1.2, -0.5);
  barrierGroup.add(barrierMain.group, barrierSub1.group, barrierSub2.group);
  barrierGroup.visible = false;
  scene.add(barrierGroup);

  // 6) Surprise Back Magic Circle (Shot 8/9!)
  const surpriseCircle = createMagicCircleUnit(texGold, texCyan, 5.2, 0xffcb6e, 0x99eeff);
  surpriseCircle.group.visible = false;
  scene.add(surpriseCircle.group);

  // 7) Overhead Storm Circle + Jagged Violet Lightning Bolt
  const overheadCircle = createMagicCircleUnit(texCyan, texViolet, 6.2, 0x8cc8ff, 0xe8d0ff);
  overheadCircle.group.rotation.x = Math.PI / 2;
  overheadCircle.group.position.set(0, 14.0, 0);
  overheadCircle.group.visible = false;
  scene.add(overheadCircle.group);

  const lightningBolt = buildLightningBolt();
  scene.add(lightningBolt);

  // 8) Earth Pillar Eruption
  const earthPillar = buildEarthPillar();
  scene.add(earthPillar);

  // 9) Cyan Spiral Tornado Vortex
  const tornado = buildTornadoVortex();
  scene.add(tornado.group);

  // 10) Golden Explosion Sphere (climax final frame!)
  const blastSphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 24, 18),
    new THREE.MeshBasicMaterial({
      color: 0xffd270,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  scene.add(blastSphere);

  // 11) Red Speed-Dash Motion Lines (15.0s reference frame!)
  const dashLines = new THREE.Group();
  const dashMat = new THREE.MeshBasicMaterial({
    color: 0xff6262,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  for (let i = 0; i < 8; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(16, 0.08 + (i % 2) * 0.05, 0.08), dashMat);
    line.position.set(0, 1.2 + i * 0.62, 1.8 - (i % 3) * 1.4);
    line.rotation.z = ((i % 2 === 0 ? 1 : -1) * 0.06);
    dashLines.add(line);
  }
  dashLines.visible = false;
  scene.add(dashLines);

  // 12) Twinkle 4-point sparkle burst pool (uses staged sparkle.jpg!)
  const sparkles = [];
  for (let i = 0; i < 18; i++) {
    const sm = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: texSparkle,
        color: i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xffe49e : 0x99ecff,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    sm.visible = false;
    scene.add(sm);
    sparkles.push(sm);
  }

  return {
    flags,
    spellLight,
    groundCrack,
    floorRune,
    rockChunks,
    arrayGroup,
    circles16,
    shards16,
    barrierGroup,
    barrierMain,
    barrierSub1,
    barrierSub2,
    surpriseCircle,
    overheadCircle,
    lightningBolt,
    earthPillar,
    tornado,
    blastSphere,
    dashLines,
    sparkles,
  };
}
