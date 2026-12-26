import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { drawBaristaV2, drawRunnerV2 } from './draw_chars_v2.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('gl-canvas');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xf2d3a6, 0.0075);

const camera = new THREE.PerspectiveCamera(45, W / H, 0.2, 180);
camera.position.set(0.55, 2.85, 11.2);
camera.lookAt(-0.15, 2.25, -2.2);

const texLoader = new THREE.TextureLoader();
const gltfLoader = new GLTFLoader();
const rgbeLoader = new RGBELoader();

function loadPBR(id, repeat = [1, 1], colorTint = 0xffffff) {
  const mk = (file, isColor) => {
    const t = texLoader.load(`./assets/tex/${id}/${file}`);
    t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = 8;
    return t;
  };
  return new THREE.MeshStandardMaterial({
    color: colorTint,
    map: mk('diffuse.jpg', true),
    normalMap: mk('nor_gl.jpg', false),
    roughnessMap: mk('rough.jpg', false),
    roughness: 1.0,
  });
}

function makeGlowTex(rgb = '255,228,155') {
  const s = 256, c = document.createElement('canvas'); c.width = s; c.height = s;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
  g.addColorStop(0, `rgba(${rgb},1)`);
  g.addColorStop(0.32, `rgba(${rgb},0.48)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function makeCloudTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  const puffs = [[120, 178, 66], [208, 134, 92], [308, 126, 98], [396, 170, 64], [250, 186, 86]];
  ctx.fillStyle = '#e7cfab';
  for (const [x, y, r] of puffs) { ctx.beginPath(); ctx.arc(x, y + 12, r, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#fff5e0';
  for (const [x, y, r] of puffs) { ctx.beginPath(); ctx.arc(x - 6, y - 8, r * 0.9, 0, Math.PI * 2); ctx.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Load a real Poly Haven .gltf model, auto-normalize height & ground bottom flush to floorY! */
function loadGLTF(id, targetHeight, pos, ry = 0) {
  return new Promise((resolve) => {
    const path = `./assets/models/${id}/${id}_1k.gltf`;
    gltfLoader.load(
      path,
      (gltf) => {
        const root = gltf.scene;
        // Scale to requested real-world height
        const box0 = new THREE.Box3().setFromObject(root);
        const h0 = Math.max(0.01, box0.max.y - box0.min.y);
        const sc = targetHeight / h0;
        root.scale.setScalar(sc);
        root.updateMatrixWorld(true);
        const box1 = new THREE.Box3().setFromObject(root);
        root.position.set(pos[0], pos[1] - box1.min.y, pos[2]);
        root.rotation.y = ry;
        root.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true;
            o.receiveShadow = true;
          }
        });
        scene.add(root);
        resolve(root);
      },
      undefined,
      () => resolve(null)
    );
  });
}

// ====== 1. BRIGHT GOLDEN-HOUR SKY & SUNLIGHT ======
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { uSunDir: { value: new THREE.Vector3(0.45, 0.24, -1.0).normalize() } },
  vertexShader: `varying vec3 vDir; void main(){ vDir=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    uniform vec3 uSunDir; varying vec3 vDir;
    void main() {
      float h = clamp(vDir.y, 0.0, 1.0);
      vec3 zenith = vec3(0.06, 0.42, 0.65);
      vec3 mid = vec3(0.24, 0.68, 0.78);
      vec3 horizon = vec3(1.0, 0.85, 0.56);
      vec3 col = mix(horizon, mid, smoothstep(0.03, 0.30, h));
      col = mix(col, zenith, smoothstep(0.24, 0.78, h));
      float s = max(dot(normalize(vDir), uSunDir), 0.0);
      col += vec3(1.0, 0.88, 0.58) * pow(s, 14.0) * 0.58;
      col += vec3(1.0, 0.96, 0.82) * pow(s, 92.0) * 0.65;
      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(105, 32, 20), skyMat));

const cloudTex = makeCloudTex();
for (const [cx, cy, cz, sx, sy] of [[-13, 16, -46, 18, 9], [14, 15, -52, 24, 11], [0, 23, -58, 22, 10]]) {
  const cl = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.92, depthWrite: false, fog: false }));
  cl.position.set(cx, cy, cz); cl.scale.set(sx, sy, 1); scene.add(cl);
}

// Soft golden sun shafts tucked strictly behind rooftops (NEVER washing characters!)
const glowTex = makeGlowTex('255,228,150');
const sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffe296, transparent: true, opacity: 0.46, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
sunHalo.position.set(11.5, 9.2, -32); sunHalo.scale.set(22, 22, 1); scene.add(sunHalo);

// Golden-hour sun angled cleanly past the townhouse so boardwalk & asphalt glow honey-gold + LONG diagonal shadows!
scene.add(new THREE.HemisphereLight(0x90e0ee, 0xc78f4e, 0.72));
const sun = new THREE.DirectionalLight(0xffd28a, 2.55);
sun.position.set(12.5, 10.2, 2.2);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 2; sun.shadow.camera.far = 52;
sun.shadow.camera.left = -15; sun.shadow.camera.right = 15;
sun.shadow.camera.top = 15; sun.shadow.camera.bottom = -10;
sun.shadow.bias = -0.00045; sun.shadow.radius = 2.4;
scene.add(sun);

const skyBounce = new THREE.DirectionalLight(0xaadce8, 0.38);
skyBounce.position.set(-7, 7, 12); scene.add(skyBounce);

// Soft golden sun-ray fan peeking strictly from the rooftop SKY GAP (behind the brick building!)
const rayGroup = new THREE.Group();
const rayMat = new THREE.MeshBasicMaterial({
  color: 0xffeaa2,
  transparent: true,
  opacity: 0.055,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
  fog: false,
  side: THREE.DoubleSide,
});
for (const [rx, ang, w] of [[-1.6, 0.45, 2.2], [-0.8, 0.62, 2.6], [0.0, 0.78, 1.8]]) {
  const ray = new THREE.Mesh(new THREE.PlaneGeometry(w, 18), rayMat);
  ray.position.set(rx, 9.6, -18.5);
  ray.rotation.z = ang;
  rayGroup.add(ray);
}
scene.add(rayGroup);

// ====== 2. REAL POLY HAVEN PBR SURFACES (Honey-Gold Boardwalk, Gritty Asphalt, Aged Brick!) ======
const asphaltMat = loadPBR('asphalt_02', [5, 5], 0xc9bfb2);
const street = new THREE.Mesh(new THREE.PlaneGeometry(52, 42), asphaltMat);
street.rotation.x = -Math.PI / 2; street.receiveShadow = true; scene.add(street);

const curb = new THREE.Mesh(new RoundedBoxGeometry(30, 0.34, 4.6, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0xcabfaf, roughness: 0.86 }));
curb.position.set(-4.2, 0.17, -6.4); curb.receiveShadow = true; scene.add(curb);

// FOREGROUND WEATHERED WOODEN BOARDWALK using REAL Poly Haven weathered_planks PBR!
const plankMat = loadPBR('weathered_planks', [1.4, 2.2], 0xf0be82);
const deckGroup = new THREE.Group();
const deckTop = new THREE.Mesh(new RoundedBoxGeometry(10.8, 0.22, 12.2, 2, 0.03), plankMat);
deckTop.position.set(1.8, 0.11, 2.2); deckTop.receiveShadow = true; deckTop.castShadow = true;
deckGroup.add(deckTop);
// Subtle beveled edge fascia trim
const trim = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.26, 12.2, 2, 0.03), new THREE.MeshStandardMaterial({ color: 0x7a4c26, roughness: 0.78 }));
trim.position.set(-3.65, 0.11, 2.2); deckGroup.add(trim);
deckGroup.position.set(3.35, 0, 1.4);
deckGroup.rotation.y = 0.54;
scene.add(deckGroup);

// Metal café guardrail casting crisp diagonal shadows across real weathered wood planks!
const railMat = new THREE.MeshStandardMaterial({ color: 0x737678, metalness: 0.72, roughness: 0.32 });
const railG = new THREE.Group();
railG.position.set(2.95, 0.22, -0.4);
railG.rotation.y = 0.54;
const topR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 8.2, 12), railMat);
topR.rotation.x = Math.PI / 2; topR.position.set(0, 1.55, 0); topR.castShadow = true; railG.add(topR);
const botR = topR.clone(); botR.position.y = 0.26; railG.add(botR);
for (let z = -3.9; z <= 3.9; z += 0.48) {
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.55, 8), railMat);
  post.position.set(0, 0.78, z); post.castShadow = true; railG.add(post);
}
scene.add(railG);

// ====== 3. RETRO ART-DECO CHROME & TEAL DINER (richer glow + chrome trim!) ======
const diner = new THREE.Group();
diner.position.set(-4.8, 0.32, -8.8);
diner.rotation.y = 0.46;

const chromeMat = new THREE.MeshStandardMaterial({ color: 0xc2b8a6, metalness: 0.72, roughness: 0.30 });
const tealNeon = new THREE.MeshStandardMaterial({ color: 0x2eaab2, emissive: 0x166d73, emissiveIntensity: 0.28, roughness: 0.28 });
const coralNeon = new THREE.MeshStandardMaterial({ color: 0xd96e57, emissive: 0x8f3a29, emissiveIntensity: 0.25, roughness: 0.30 });
const glassWarm = new THREE.MeshStandardMaterial({ color: 0x996e3c, emissive: 0x8f5d24, emissiveIntensity: 0.16, roughness: 0.22, metalness: 0.18 });

const dBody = new THREE.Mesh(new RoundedBoxGeometry(11.2, 3.85, 4.4, 2, 0.12), new THREE.MeshStandardMaterial({ color: 0x9c8e7a, roughness: 0.65 }));
dBody.position.y = 1.92; dBody.castShadow = true; dBody.receiveShadow = true; diner.add(dBody);
const dWin = new THREE.Mesh(new THREE.BoxGeometry(9.8, 1.85, 0.12), glassWarm);
dWin.position.set(0, 2.08, 2.2); diner.add(dWin);
// Painted retro diner interior booth & hanging lamp texture for rich window depth!
for (const bx of [-3.1, -1.0, 1.1, 3.2]) {
  const lampCord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.55, 6), new THREE.MeshBasicMaterial({ color: 0x2e231c }));
  lampCord.position.set(bx, 2.75, 2.28); diner.add(lampCord);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.18, 12), new THREE.MeshBasicMaterial({ color: 0xffe4ad }));
  shade.position.set(bx, 2.48, 2.28); diner.add(shade);
  const boothBack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 0.08), new THREE.MeshBasicMaterial({ color: 0x6c4330 }));
  boothBack.position.set(bx, 1.50, 2.27); diner.add(boothBack);
}
for (let x = -4.2; x <= 4.2; x += 2.1) {
  const mul = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.95, 0.24), chromeMat);
  mul.position.set(x, 2.08, 2.22); diner.add(mul);
}
const roof = new THREE.Mesh(new RoundedBoxGeometry(11.8, 0.96, 5.4, 2, 0.16), chromeMat);
roof.position.set(0, 3.98, 0.55); roof.castShadow = true; diner.add(roof);
const stripeT = new THREE.Mesh(new THREE.BoxGeometry(11.9, 0.22, 0.18), tealNeon); stripeT.position.set(0, 3.74, 3.22); diner.add(stripeT);
const stripeC = new THREE.Mesh(new THREE.BoxGeometry(11.9, 0.18, 0.18), coralNeon); stripeC.position.set(0, 4.04, 3.22); diner.add(stripeC);
for (let x = -4.2; x <= 4.2; x += 2.1) {
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff2c2 }));
  bulb.position.set(x, 3.44, 2.75); diner.add(bulb);
}
// Art-Deco vertical rounded fin crown
const finTeal = new THREE.Mesh(new RoundedBoxGeometry(1.6, 2.2, 4.3, 3, 0.55), tealNeon); finTeal.position.set(0.8, 4.98, 0.2); diner.add(finTeal);
const finWhite = new THREE.Mesh(new RoundedBoxGeometry(0.55, 2.45, 4.5, 3, 0.25), chromeMat); finWhite.position.set(0.8, 5.10, 0.2); diner.add(finWhite);
const finCoral = new THREE.Mesh(new RoundedBoxGeometry(0.45, 2.05, 4.2, 3, 0.22), coralNeon); finCoral.position.set(1.55, 4.95, 0.2); diner.add(finCoral);
scene.add(diner);

// ====== 4. REAL POLY HAVEN BRICK TOWNHOUSES! ======
const brickMat1 = loadPBR('brick_wall_001', [2.2, 3.2], 0xd2a882);
const brickMat2 = loadPBR('brick_wall_001', [2.4, 3.6], 0xc09676);
function buildTownhouse(w, h, d, mat, px, pz, ry = 0) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  body.position.y = h / 2; body.castShadow = false; body.receiveShadow = true; g.add(body);
  const cornice = new THREE.Mesh(new RoundedBoxGeometry(w + 0.55, 0.68, d + 0.55, 2, 0.08), new THREE.MeshStandardMaterial({ color: 0xbfb09a, roughness: 0.78 }));
  cornice.position.y = h + 0.24; g.add(cornice);
  const winMat = new THREE.MeshStandardMaterial({ color: 0x627a88, roughness: 0.18, metalness: 0.45 });
  for (let row = 0; row < 2; row++) {
    for (let col = -1; col <= 1; col += 2) {
      const wf = new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.80, 0.18), new THREE.MeshStandardMaterial({ color: 0xe6dac5 }));
      wf.position.set(col * (w * 0.24), h - 2.3 - row * 3.0, d / 2 + 0.02); g.add(wf);
      const wp = new THREE.Mesh(new THREE.BoxGeometry(0.94, 1.50, 0.20), winMat);
      wp.position.copy(wf.position); g.add(wp);
      // Window cross muntins for architectural realism
      const mH = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.08, 0.22), new THREE.MeshStandardMaterial({ color: 0xe6dac5 }));
      mH.position.copy(wf.position); g.add(mH);
      const sill = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.18, 0.34, 2, 0.03), new THREE.MeshStandardMaterial({ color: 0xd2c2aa }));
      sill.position.set(wf.position.x, wf.position.y - 0.96, d / 2 + 0.10); g.add(sill);
    }
  }
  // Wrought-iron fire escape balcony across lower windows!
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x26292e, metalness: 0.72, roughness: 0.42 });
  const feFloor = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.10, 0.95), ironMat);
  feFloor.position.set(0, h - 6.32, d / 2 + 0.48); feFloor.castShadow = true; g.add(feFloor);
  const feTop = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.07, 0.07), ironMat);
  feTop.position.set(0, h - 5.42, d / 2 + 0.92); g.add(feTop);
  for (let bx = -w * 0.34; bx <= w * 0.34; bx += 0.42) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.92, 0.04), ironMat);
    bar.position.set(bx, h - 5.87, d / 2 + 0.92); g.add(bar);
  }
  g.position.set(px, 0, pz); g.rotation.y = ry;
  return g;
}
scene.add(buildTownhouse(7.0, 10.8, 5.6, brickMat1, 2.2, -16.8, -0.25));
scene.add(buildTownhouse(7.6, 12.6, 5.6, brickMat2, 10.0, -14.8, -0.68));

// Power lines overhead
const wireMat = new THREE.MeshBasicMaterial({ color: 0x3b3128 });
for (const wy of [8.2, 8.6]) {
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-4, wy, -14), new THREE.Vector3(3.5, wy - 0.85, -13), new THREE.Vector3(11, wy + 0.3, -12)]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.028, 6, false), wireMat));
}

// Cream & teal café umbrella awning framed nicely right beside Barista!
const umb = new THREE.Group();
const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 4.8, 10), new THREE.MeshStandardMaterial({ color: 0x5c3e26 }));
pole.position.y = 2.4; umb.add(pole);
const uTexC = document.createElement('canvas'); uTexC.width = 256; uTexC.height = 64;
const uCtx = uTexC.getContext('2d');
for (let i = 0; i < 8; i++) {
  uCtx.fillStyle = i % 2 === 0 ? '#f4e8ce' : '#c98842';
  uCtx.fillRect(i * 32, 0, 32, 64);
}
const uTex = new THREE.CanvasTexture(uTexC); uTex.colorSpace = THREE.SRGBColorSpace;
const canopy = new THREE.Mesh(new THREE.ConeGeometry(2.6, 0.95, 8), new THREE.MeshStandardMaterial({ map: uTex, roughness: 0.85 }));
canopy.position.y = 4.65; canopy.castShadow = false; umb.add(canopy);
umb.position.set(3.45, 0.22, 0.35); scene.add(umb);

// ====== 5. UPGRADED V2 LIVE 2D-INK STICKMEN + SEPARATE SILKY STEAM LAYER ======
const baristaPack = drawBaristaV2();
const bTex = new THREE.CanvasTexture(baristaPack.body); bTex.colorSpace = THREE.SRGBColorSpace; bTex.anisotropy = 8;
const bMat = new THREE.MeshBasicMaterial({ map: bTex, transparent: true, alphaTest: 0.45, fog: false, toneMapped: false, side: THREE.DoubleSide });
const bMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.68, 3.87), bMat);
bMesh.position.set(1.08, 2.15, 2.95);
bMesh.castShadow = true;
bMesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: bTex, alphaTest: 0.45 });
scene.add(bMesh);

// Separate soft transparent coffee steam layer right above the mug (NO alphaTest hard clipping!)
const stTex = new THREE.CanvasTexture(baristaPack.steam); stTex.colorSpace = THREE.SRGBColorSpace;
const stMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.75, 0.75),
  new THREE.MeshBasicMaterial({ map: stTex, transparent: true, opacity: 0.85, fog: false, depthWrite: false })
);
stMesh.position.set(0.86, 2.00, 3.01);
scene.add(stMesh);

const rTex = new THREE.CanvasTexture(drawRunnerV2()); rTex.colorSpace = THREE.SRGBColorSpace; rTex.anisotropy = 8;
const rMat = new THREE.MeshBasicMaterial({ map: rTex, transparent: true, alphaTest: 0.45, fog: false, toneMapped: false, side: THREE.DoubleSide });
const rMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 3.34), rMat);
rMesh.position.set(-1.35, 2.38, -1.65);
rMesh.castShadow = true;
rMesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: rTex, alphaTest: 0.45 });
scene.add(rMesh);

// Ultra-clean bloom (only true HDR sun peaks — ZERO milky glow over dark ink outlines!)
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.05, 0.35, 3.2));
composer.addPass(new OutputPass());

// ====== 6. LOAD ALL REAL CC0 HDRI + 7 SCULPTED POLY HAVEN .GLTF PROPS! ======
async function initAssetsAndRender() {
  // Load real golden-hour HDRI for authentic sky reflections & warm bounce!
  await new Promise((resolve) => {
    rgbeLoader.load('./assets/hdri/belfast_sunset_puresky_1k.hdr', (hdr) => {
      const pmrem = new THREE.PMREMGenerator(renderer);
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      scene.environment = pmrem.fromEquirectangular(hdr).texture;
      scene.environmentIntensity = 0.28;
      hdr.dispose(); pmrem.dispose();
      resolve();
    }, undefined, () => resolve());
  });

  // Cleanly spaced real photoscanned CC0 café/street props — zero overlap!
  await Promise.all([
    loadGLTF('street_lamp_01', 5.20, [-3.65, 0.34, -5.05], 0.0),
    loadGLTF('potted_plant_01', 1.42, [-2.75, 0.34, -4.35], 0.4),
    loadGLTF('metal_trash_can', 1.12, [-1.75, 0.34, -5.10], 0.2),
    loadGLTF('GreenChair_01', 1.25, [-0.65, 0.34, -5.20], 0.55),
    loadGLTF('planter_box_01', 0.92, [0.75, 0.34, -5.35], 0.46),
    loadGLTF('potted_plant_02', 1.35, [2.75, 0.22, -1.75], -0.6),
    loadGLTF('GreenChair_01', 1.25, [2.35, 0.22, 0.45], -1.05),
    loadGLTF('WoodenTable_01', 1.05, [3.05, 0.22, 1.35], 0.54),
  ]);

  // Wait brief tick for texture uploads then render final frame
  await new Promise((r) => setTimeout(r, 400));
  composer.render();
  window.__READY__ = true;
}

window.__READY__ = false;
initAssetsAndRender();
