import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { drawBaristaCanvas, drawRunnerCanvas } from './draw_chars.js';

function createGlowSpriteTex(rgb = '255,236,178') {
  const s = 256; const c = document.createElement('canvas'); c.width = s; c.height = s;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s / 2);
  g.addColorStop(0, `rgba(${rgb},1)`);
  g.addColorStop(0.28, `rgba(${rgb},0.55)`);
  g.addColorStop(0.7, `rgba(${rgb},0.12)`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createWoodPBR(base = '#be8446', dark = '#724621', repeat = [2, 1]) {
  const w = 512, h = 512;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 80; i++) {
    const y = (i / 80) * h;
    ctx.strokeStyle = i % 3 === 0 ? dark : 'rgba(255,230,185,0.14)';
    ctx.lineWidth = 2 + Math.random() * 5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(w * 0.33, y + (Math.random() - 0.5) * 14, w * 0.66, y + (Math.random() - 0.5) * 14, w, y);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]);
  return { map: t, normalMap: null, roughnessMap: null };
}

const W = 1080, H = 1920;
const canvas = document.getElementById('gl-canvas');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.94;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
// Warm golden atmospheric haze melting distant buildings softly into sunlight!
scene.fog = new THREE.FogExp2(0xeecba0, 0.0115);

const camera = new THREE.PerspectiveCamera(44, W / H, 0.2, 160);
camera.position.set(1.25, 3.25, 11.4);
camera.lookAt(-0.15, 2.65, -2.5);

// ====== 1. GOLDEN-HOUR SKY DOME (Teal-cyan zenith -> warm sunlit peach horizon!) ======
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  uniforms: {
    uSunDir: { value: new THREE.Vector3(0.45, 0.22, -1.0).normalize() },
  },
  vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `
    uniform vec3 uSunDir;
    varying vec3 vDir;
    void main() {
      float h = clamp(vDir.y, 0.0, 1.0);
      vec3 zenith = vec3(0.05, 0.34, 0.56);
      vec3 mid = vec3(0.18, 0.60, 0.72);
      vec3 horizon = vec3(0.99, 0.80, 0.50);
      vec3 col = mix(horizon, mid, smoothstep(0.04, 0.32, h));
      col = mix(col, zenith, smoothstep(0.26, 0.76, h));
      float sunAmt = max(dot(normalize(vDir), uSunDir), 0.0);
      col += vec3(1.0, 0.86, 0.55) * pow(sunAmt, 16.0) * 0.62;
      col += vec3(1.0, 0.96, 0.82) * pow(sunAmt, 110.0) * 0.72;
      gl_FragColor = vec4(col, 1.0);
    }
  `,
});
scene.add(new THREE.Mesh(new THREE.SphereGeometry(95, 32, 20), skyMat));

// Fluffy sunlit painted cumulus clouds!
function makeCloudTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 256);
  const puffs = [
    [130, 175, 68], [210, 140, 88], [305, 130, 96], [390, 168, 66], [250, 185, 86],
  ];
  // Warm cream sunlit top + soft blue-peach underside shadow
  ctx.fillStyle = '#ead8bc';
  for (const [x, y, r] of puffs) { ctx.beginPath(); ctx.arc(x, y + 10, r, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#fff6e4';
  for (const [x, y, r] of puffs) { ctx.beginPath(); ctx.arc(x - 6, y - 6, r * 0.92, 0, Math.PI * 2); ctx.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const cloudTex = makeCloudTex();
for (const [cx, cy, cz, sx, sy] of [
  [-12, 16.5, -42, 16, 8], [13, 14.5, -48, 22, 10], [-2, 22, -55, 20, 9],
]) {
  const cl = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: 0.94, depthWrite: false, fog: false }));
  cl.position.set(cx, cy, cz); cl.scale.set(sx, sy, 1); scene.add(cl);
}

// Golden sun halo sprite tucked cleanly behind the brick townhouses!
const glowWarm = createGlowSpriteTex('255,228,155');
const sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowWarm, color: 0xffde8a, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
sunGlow.position.set(13.5, 9.8, -42); sunGlow.scale.set(20, 20, 1); scene.add(sunGlow);

// ====== 2. BRIGHT GOLDEN-HOUR LIGHTING (crisp warm key + cool sky shadows!) ======
scene.add(new THREE.HemisphereLight(0x7fd4e6, 0x9f6b3c, 0.82));
const sun = new THREE.DirectionalLight(0xffd28a, 2.85);
sun.position.set(13, 10.5, -8); // strong golden backlight + crisp long diagonal forward shadows!
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 2; sun.shadow.camera.far = 48;
sun.shadow.camera.left = -14; sun.shadow.camera.right = 14;
sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -10;
sun.shadow.bias = -0.0005; sun.shadow.radius = 2.5;
scene.add(sun);

// Gentle sky bounce from front so boardwalk & diner read crisp (never muddy!)
const bounce = new THREE.DirectionalLight(0xaadce8, 0.52);
bounce.position.set(-6, 6, 12); scene.add(bounce);

// ====== 3. PROCEDURAL TEXTURES (Brick, Asphalt, Retro Diner Chrome, Boardwalk Planks!) ======
function makeAsphaltTex() {
  const s = 512; const c = document.createElement('canvas'); c.width = s; c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5a554e'; ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 16000; i++) {
    const v = 60 + Math.random() * 88;
    ctx.fillStyle = `rgba(${v},${v - 4},${v - 8},0.28)`;
    ctx.fillRect(Math.random() * s, Math.random() * s, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 5);
  return t;
}

function makeBrickTex(base = '#c4835b', mortar = '#d9cab2') {
  const s = 512; const c = document.createElement('canvas'); c.width = s; c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = mortar; ctx.fillRect(0, 0, s, s);
  const rows = 12, cols = 6, bh = s / rows, bw = s / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let col = -1; col <= cols; col++) {
      const shade = 0.86 + Math.random() * 0.24;
      const hx = parseInt(base.slice(1), 16);
      const R = Math.min(255, Math.round(((hx >> 16) & 255) * shade));
      const G = Math.min(255, Math.round(((hx >> 8) & 255) * shade));
      const B = Math.min(255, Math.round((hx & 255) * shade));
      ctx.fillStyle = `rgb(${R},${G},${B})`;
      ctx.fillRect(col * bw + off + 3, r * bh + 3, bw - 6, bh - 6);
    }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 3);
  return t;
}

// Asphalt street + concrete sidewalk curb
const street = new THREE.Mesh(new THREE.PlaneGeometry(46, 36), new THREE.MeshStandardMaterial({ map: makeAsphaltTex(), roughness: 0.92 }));
street.rotation.x = -Math.PI / 2; street.receiveShadow = true; scene.add(street);

const curb = new THREE.Mesh(new RoundedBoxGeometry(26, 0.34, 4.2, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0xbcb3a6, roughness: 0.88 }));
curb.position.set(-4.5, 0.17, -6.2); curb.receiveShadow = true; scene.add(curb);

// FOREGROUND WEATHERED WOODEN BOARDWALK DECK angled diagonally just like reference!
const plankPBR = createWoodPBR('#b5773c', '#5e3717', [2, 1], 0);
const plankMat = new THREE.MeshStandardMaterial({ map: plankPBR.map, roughness: 0.78 });
const deckGroup = new THREE.Group();
for (let i = 0; i < 16; i++) {
  const plank = new THREE.Mesh(new RoundedBoxGeometry(10.5, 0.18, 0.56, 2, 0.03), plankMat);
  plank.position.set(1.6, 0.10, -2.2 + i * 0.60);
  plank.receiveShadow = true; plank.castShadow = true;
  deckGroup.add(plank);
}
deckGroup.position.set(3.2, 0, 2.2);
deckGroup.rotation.y = 0.56;
scene.add(deckGroup);

// Metal cafe guardrail along right boardwalk casting LONG diagonal golden shadows!
const railMat = new THREE.MeshStandardMaterial({ color: 0x767876, metalness: 0.65, roughness: 0.35 });
const railG = new THREE.Group();
railG.position.set(2.95, 0.18, -0.4);
railG.rotation.y = 0.56;
const topR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 7.6, 12), railMat);
topR.rotation.x = Math.PI / 2; topR.position.set(0, 1.55, 0); topR.castShadow = true; railG.add(topR);
const botR = topR.clone(); botR.position.y = 0.25; railG.add(botR);
for (let z = -3.6; z <= 3.6; z += 0.48) {
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.55, 8), railMat);
  post.position.set(0, 0.78, z); post.castShadow = true; railG.add(post);
}
scene.add(railG);

// ====== 4. RETRO ART-DECO CHROME & TEAL AMERICAN DINER (left-midground!) ======
const diner = new THREE.Group();
diner.position.set(-4.6, 0.32, -8.8);
diner.rotation.y = 0.48;

const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe6e0d2, metalness: 0.62, roughness: 0.24 });
const tealNeon = new THREE.MeshStandardMaterial({ color: 0x45c8cf, emissive: 0x229aa3, emissiveIntensity: 0.55, roughness: 0.25 });
const coralNeon = new THREE.MeshStandardMaterial({ color: 0xee856e, emissive: 0xcc5c46, emissiveIntensity: 0.45, roughness: 0.3 });
const glassWarm = new THREE.MeshStandardMaterial({ color: 0xffe4ad, emissive: 0xd99c4e, emissiveIntensity: 0.52, roughness: 0.18 });

// Lower diner base wall + fluted chrome fascia roof
const dBody = new THREE.Mesh(new RoundedBoxGeometry(10.8, 3.8, 4.2, 2, 0.12), new THREE.MeshStandardMaterial({ color: 0xdfd3be, roughness: 0.55 }));
dBody.position.y = 1.9; dBody.castShadow = true; dBody.receiveShadow = true; diner.add(dBody);
const dWin = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.8, 0.12), glassWarm);
dWin.position.set(0, 2.05, 2.1); diner.add(dWin);
// Window mullions
for (let x = -4.2; x <= 4.2; x += 2.1) {
  const mul = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.9, 0.22), chromeMat);
  mul.position.set(x, 2.05, 2.12); diner.add(mul);
}
// Awning overhang with teal + coral neon racing stripes!
const roof = new THREE.Mesh(new RoundedBoxGeometry(11.4, 0.95, 5.2, 2, 0.16), chromeMat);
roof.position.set(0, 3.95, 0.5); roof.castShadow = true; diner.add(roof);
const stripeT = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.22, 0.18), tealNeon);
stripeT.position.set(0, 3.72, 3.08); diner.add(stripeT);
const stripeC = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.18, 0.18), coralNeon);
stripeC.position.set(0, 4.02, 3.08); diner.add(stripeC);
// Warm soffit recessed bulbs under awning
for (let x = -4.2; x <= 4.2; x += 2.1) {
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff2c2 }));
  bulb.position.set(x, 3.44, 2.55); diner.add(bulb);
}
// Iconic vertical Art-Deco rounded fin crown on roof!
const finTeal = new THREE.Mesh(new RoundedBoxGeometry(1.6, 2.1, 4.2, 3, 0.55), tealNeon);
finTeal.position.set(0.8, 4.95, 0.2); diner.add(finTeal);
const finWhite = new THREE.Mesh(new RoundedBoxGeometry(0.55, 2.35, 4.4, 3, 0.25), chromeMat);
finWhite.position.set(0.8, 5.05, 0.2); diner.add(finWhite);
const finCoral = new THREE.Mesh(new RoundedBoxGeometry(0.45, 2.0, 4.1, 3, 0.22), coralNeon);
finCoral.position.set(1.55, 4.9, 0.2); diner.add(finCoral);

scene.add(diner);

// ====== 5. SUN-DRENCHED BRICK TOWNHOUSES (mid-background!) ======
const brickTex1 = makeBrickTex('#ca8e62', '#e0d2ba');
const brickTex2 = makeBrickTex('#bc835e', '#d9cab2');
function buildTownhouse(w, h, d, tex, px, pz, ry = 0) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
  body.position.y = h / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);
  // Roof cornice trim
  const cornice = new THREE.Mesh(new RoundedBoxGeometry(w + 0.5, 0.65, d + 0.5, 2, 0.08), new THREE.MeshStandardMaterial({ color: 0xdcccb4, roughness: 0.78 }));
  cornice.position.y = h + 0.22; g.add(cornice);
  // Recessed sunlit windows
  const winMat = new THREE.MeshStandardMaterial({ color: 0xffe4b8, roughness: 0.35, metalness: 0.2 });
  for (let row = 0; row < 2; row++) {
    for (let col = -1; col <= 1; col += 2) {
      const wf = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.75, 0.16), new THREE.MeshStandardMaterial({ color: 0xe6dac5 }));
      wf.position.set(col * (w * 0.24), h - 2.2 - row * 2.9, d / 2 + 0.02); g.add(wf);
      const wp = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.48, 0.18), winMat);
      wp.position.copy(wf.position); g.add(wp);
    }
  }
  g.position.set(px, 0, pz); g.rotation.y = ry;
  return g;
}
scene.add(buildTownhouse(6.8, 10.6, 5.5, brickTex1, 2.2, -16.8, -0.25));
scene.add(buildTownhouse(7.4, 12.2, 5.5, brickTex2, 9.8, -14.8, -0.68));

// Potted plants & patio umbrella for rich lived-in charm!
function buildPlant(x, y, z) {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.32, 0.65, 16), new THREE.MeshStandardMaterial({ color: 0x9f5938, roughness: 0.85 }));
  pot.position.y = 0.32; pot.castShadow = true; g.add(pot);
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x528246, roughness: 0.78 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), leafMat);
    lf.scale.set(0.65, 1.45, 0.35);
    lf.position.set(Math.cos(a) * 0.22, 0.78, Math.sin(a) * 0.22);
    lf.rotation.set(Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45);
    lf.castShadow = true; g.add(lf);
  }
  g.position.set(x, y, z); return g;
}
scene.add(buildPlant(-4.35, 0.34, -4.4));
scene.add(buildPlant(3.6, 0.2, -2.5));

// Patio umbrella right behind Barista!
const umb = new THREE.Group();
const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 4.6, 10), new THREE.MeshStandardMaterial({ color: 0x61442c }));
pole.position.y = 2.3; umb.add(pole);
const canopy = new THREE.Mesh(new THREE.ConeGeometry(2.6, 0.95, 8), new THREE.MeshStandardMaterial({ color: 0xf4e4c1, roughness: 0.88 }));
canopy.position.y = 4.65; canopy.castShadow = true; umb.add(canopy);
umb.position.set(3.8, 0.2, 0.2); scene.add(umb);

// ====== 6. POWER LINES overhead (tiny golden-hour filmic detail!) ======
const wireMat = new THREE.MeshBasicMaterial({ color: 0x453b31 });
for (const wy of [8.2, 8.6]) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-4, wy, -14), new THREE.Vector3(3.5, wy - 0.85, -13), new THREE.Vector3(11, wy + 0.3, -12),
  ]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.03, 6, false), wireMat));
}

// ====== 7. LIVE 2D-CANVAS PURE-WHITE STICKMEN CASTING REAL 3D SHADOWS! ======
function addCharacterBillboard(drawFn, worldW, worldH, pos, shadowCast = true) {
  const cv = drawFn();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.45, // Crisp edges + REAL diagonal golden-hour cast shadow!
    fog: false,      // NEVER wash out pure-white inked comic characters in haze!
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldH), mat);
  mesh.position.set(...pos);
  mesh.castShadow = shadowCast;
  // Crisp silhouette shadow material matching alpha cutout!
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: tex,
    alphaTest: 0.45,
  });
  scene.add(mesh);
  return mesh;
}

// Deadpan Barista standing RIGHT ON the sunlit foreground wooden boardwalk!
addCharacterBillboard(drawBaristaCanvas, 2.85, 4.12, [1.55, 2.22, 2.9]);

// Panicking Runner sprinting MID-AIR across the street left of him!
addCharacterBillboard(drawRunnerCanvas, 3.15, 3.45, [-1.45, 2.45, -1.65]);

// Subtle warm sunlit Bloom (high threshold so ONLY sun/bulbs glow — NEVER character heads!)
const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.10, 0.45, 1.48));
composer.addPass(new OutputPass());

window.__READY__ = false;
setTimeout(() => {
  composer.render();
  window.__READY__ = true;
}, 350);
