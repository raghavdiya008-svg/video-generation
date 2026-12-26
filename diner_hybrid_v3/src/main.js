/**
 * Diner Hybrid V3 — Main Entrypoint
 * - Stylized outline-free 3D sunlit world + real PCF silhouette shadows from flat 2D cutouts
 * - Shallow depth-of-field radial/vertical soft background shader + optical UnrealBloomPass
 * - Clean animation hooks exposed at window.__SCENE_HOOKS__
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { buildWorld3D } from './world_3d.js';
import { drawBaristaCutout, drawCoffeeSteamVFX, drawRunnerCutout } from './characters_2d.js';

const W = 1080, H = 1920;
const canvas = document.getElementById('gl-canvas');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // modern non-deprecated shadow map!

const scene = new THREE.Scene();
// Subtle warm-blue atmospheric FogExp2 softening distant brick so sharp #2B1F1A characters pop forward
scene.fog = new THREE.FogExp2(0xe2e4df, 0.0110);

const camera = new THREE.PerspectiveCamera(45, W / H, 0.2, 180);
// Slightly lower & pitched up with full right-edge breathing room for barista's head!
camera.position.set(0.75, 2.08, 12.1);
camera.lookAt(-0.10, 2.34, -3.5);

// ====== GOLDEN-HOUR LIGHTING (Balanced with subtle HDRI IBL so shadows stay deep & glossy!) ======
const hemi = new THREE.HemisphereLight(0x74cde0, 0xb87e42, 0.50);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffcf7e, 2.75);
sun.position.set(1.15, 4.35, -5.55);
sun.target.position.set(0, 0, 0);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1.0;
sun.shadow.camera.far = 28;
sun.shadow.camera.left = -8.0;
sun.shadow.camera.right = 8.0;
sun.shadow.camera.top = 8.0;
sun.shadow.camera.bottom = -9.0;
sun.shadow.bias = -0.00035;
sun.shadow.normalBias = 0.015;
sun.shadow.radius = 2.0;
scene.add(sun, sun.target);

// Gentle cool-sky bounce from camera front so 3D wood grain & brick never go muddy black
const fill = new THREE.DirectionalLight(0xaee0ea, 0.45);
fill.position.set(-7, 6, 12);
scene.add(fill);

// Subtle warm sunset HDRI image-based lighting (chrome, glass, railing & beveled wood catch real sky reflections!)
const pmrem = new THREE.PMREMGenerator(renderer);
let envReady = false;
const markReady = () => {
  if (envReady) return;
  envReady = true;
  update(0);
  window.__READY__ = true;
};

new RGBELoader().load(
  '../diner_v2_real_assets/assets/hdri/belfast_sunset_puresky_1k.hdr',
  (hdr) => {
    const envRT = pmrem.fromEquirectangular(hdr);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.14;
    hdr.dispose();
    pmrem.dispose();
    markReady();
  },
  undefined,
  () => markReady()
);

// Build outline-free 3D world
const world = buildWorld3D(scene);

// ====== STRICTLY FLAT 2D INK-OUTLINED CHARACTER CUTOUTS (Zero 3D shading, real silhouette shadows!) ======
function makeFlatCutoutPlane(cv, worldW, worldH, pos) {
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    alphaTest: 0.05, // smooth antialiased visible cutout edges!
    fog: false,
    toneMapped: false,
    side: THREE.DoubleSide,
    shadowSide: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(worldW, worldH), mat);
  mesh.position.set(...pos);
  mesh.castShadow = true;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: tex,
    alphaTest: 0.5, // crisp accurate silhouette shadow matching character alpha!
  });
  return { mesh, tex, mat };
}

// Character 1: Deadpan Barista — shoe bottoms EXACTLY flush on deckTopY = 0.220 (was 0.173!), strictly IN FRONT of railing!
const baristaGroup = new THREE.Group();
const bHeight = 4.18, bWidth = bHeight * (1280 / 1780);
const baristaCutout = makeFlatCutoutPlane(drawBaristaCutout(), bWidth, bHeight, [0, 2.148, 0]);
baristaGroup.add(baristaCutout.mesh);
baristaGroup.position.set(1.36, 0, 3.05);
scene.add(baristaGroup);

// Separate soft wispy coffee steam VFX curving gently LEFT off mug rim — ZERO lines over face!
const steamTex = new THREE.CanvasTexture(drawCoffeeSteamVFX());
steamTex.colorSpace = THREE.SRGBColorSpace;
const steamMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.92, 0.92),
  new THREE.MeshBasicMaterial({ map: steamTex, transparent: true, opacity: 0.78, fog: false, depthWrite: false })
);
steamMesh.position.set(0.74, 2.32, 3.11);
scene.add(steamMesh);

// Character 2: Panicking Blue-Cap nudged forward toward lower OPEN asphalt edge (less patio railing overlap!)
const runnerGroup = new THREE.Group();
const rHeight = 3.50, rWidth = rHeight * (1280 / 1320);
const runnerCanvas = drawRunnerCutout();
const runnerCutout = makeFlatCutoutPlane(runnerCanvas, rWidth, rHeight, [0, 1.46, 0]);
runnerCutout.mesh.rotation.z = -0.05; // energetic mid-air lean!
runnerCutout.mesh.castShadow = false; // prevent double shadow beneath crisp solid fallback silhouette
runnerGroup.add(runnerCutout.mesh);

// Solid single-tone silhouette canvas (uniform dark shadow fill, zero internal eye/ink variance!)
const rShCv = document.createElement('canvas');
rShCv.width = runnerCanvas.width;
rShCv.height = runnerCanvas.height;
const rShCtx = rShCv.getContext('2d');
rShCtx.filter = 'blur(3px)'; // matches soft PCF deck shadow edge quality!
rShCtx.drawImage(runnerCanvas, 0, 0);
rShCtx.filter = 'none';
rShCtx.globalCompositeOperation = 'source-in';
rShCtx.fillStyle = '#0e171f';
rShCtx.fillRect(0, 0, rShCv.width, rShCv.height);
const runnerShadowTex = new THREE.CanvasTexture(rShCv);
runnerShadowTex.colorSpace = THREE.SRGBColorSpace;

// Fallback grounded blue-cap silhouette shadow flat on OPEN grey asphalt (matches barista's shadow weight & angle!)
const runnerShadowMat = new THREE.MeshBasicMaterial({
  map: runnerShadowTex,
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
  fog: false,
  side: THREE.DoubleSide,
});
const runnerShadow = new THREE.Mesh(new THREE.PlaneGeometry(rWidth * 0.88, rHeight * 0.82), runnerShadowMat);
runnerShadow.rotation.x = Math.PI / 2;   // orient head forward (+Z) toward viewer, matching barista's shadow sweep!
runnerShadow.rotation.z = -0.34;         // angle down-left parallel to barista's real deck shadow & railing slats
runnerShadow.position.set(-0.56, 0.015, -0.52);
runnerShadow.renderOrder = 1;
runnerGroup.add(runnerShadow);

runnerGroup.position.set(-1.26, 0, 1.58);
scene.add(runnerGroup);

// ====== POST-PROCESSING: Optical Bloom + Subtle Shallow DoF Blur on Upper Sky/Far Zone + Warm Cinema Grade ======
const GoldenDoFFinishShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(W, H) },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    varying vec2 vUv;
    void main() {
      // Gentle shallow DoF softness strictly on distant upper sky & far buildings (y > 0.70), keeping characters razor sharp!
      float farMask = smoothstep(0.70, 0.96, vUv.y);
      vec2 px = (1.0 / uResolution) * (farMask * 1.5);
      vec3 col = texture2D(tDiffuse, vUv).rgb * 0.40;
      col += texture2D(tDiffuse, vUv + vec2( px.x, 0.0)).rgb * 0.15;
      col += texture2D(tDiffuse, vUv + vec2(-px.x, 0.0)).rgb * 0.15;
      col += texture2D(tDiffuse, vUv + vec2(0.0,  px.y)).rgb * 0.15;
      col += texture2D(tDiffuse, vUv + vec2(0.0, -px.y)).rgb * 0.15;
      // Subtle warm highlights / cool shadows harmonization (preserves crisp flat white characters!)
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col *= mix(vec3(0.96, 0.98, 1.02), vec3(1.03, 1.00, 0.94), smoothstep(0.15, 0.78, lum));
      vec2 c = vUv - 0.5;
      col *= mix(0.84, 1.0, smoothstep(0.98, 0.24, dot(c, c) * 2.1));
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
composer.setSize(W, H);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), 0.11, 0.40, 1.48));
composer.addPass(new OutputPass());
composer.addPass(new ShaderPass(GoldenDoFFinishShader));

// ====== CLEAN ANIMATION HOOKS FOR LIVE CAMERA PUSH / EXPRESSION SWAPS / STEAM DRIFT / NEON HUM ======
let lastEyeState = '0_0';
function update(t = 0) {
  // Subtle cinematic camera push-in & gentle parallax drift when animating (t == 0 keeps hero frame exact!)
  const push = Math.min(1, t / 4.0);
  camera.position.set(
    0.75 - Math.sin(push * Math.PI * 0.5) * 0.32,
    2.08 + Math.sin(t * 0.6) * 0.04,
    12.1 - push * 1.15
  );
  camera.lookAt(-0.10 - push * 0.08, 2.34, -3.5);

  steamMesh.position.y = 2.32 + Math.sin(t * 2.2) * 0.06;
  steamMesh.rotation.z = Math.sin(t * 1.6) * 0.07;

  // Barista natural blink + glance toward the panicking runner mid-clip
  const blink = (t > 1.75 && t < 1.90) || (t > 3.25 && t < 3.40) ? 1 : 0;
  const eyeOffset = t > 0.7 && t < 2.8 ? -16 : 0;
  const eyeKey = `${blink}_${eyeOffset}`;
  if (eyeKey !== lastEyeState) {
    lastEyeState = eyeKey;
    const cv = drawBaristaCutout({ blink, eyeOffset });
    baristaCutout.tex.image = cv;
    baristaCutout.tex.needsUpdate = true;
  }

  // Runner energetic mid-air panic bounce & shadow breathing
  if (t > 0) {
    runnerCutout.mesh.position.y = 1.46 + Math.sin(t * 13.0) * 0.09;
    runnerCutout.mesh.rotation.z = -0.05 + Math.sin(t * 11.0) * 0.04;
    runnerShadow.scale.setScalar(1.0 - Math.sin(t * 13.0) * 0.04);
    world.runDust.forEach((sp, i) => {
      const cyc = (t * 2.4 + i * 0.33) % 1;
      sp.position.x = -2.55 - cyc * 0.65;
      sp.position.y = 0.24 + cyc * 0.38;
      sp.material.opacity = 0.30 * (1.0 - cyc);
    });
  }

  // Gentle neon hum & cloud/dust mote drift
  if (world.neonHalo) {
    const hum = 0.94 + Math.sin(t * 18.0) * 0.04 + Math.sin(t * 7.3) * 0.02;
    world.neonHalo.material.opacity = 0.36 * hum;
    world.tealNeon.emissiveIntensity = 1.65 * hum;
    world.amberNeon.emissiveIntensity = 1.45 * hum;
  }
  world.clouds.forEach((cl, i) => { cl.position.x += Math.sin(t * 0.15 + i) * 0.002; });
  if (world.dustMotes) {
    const attr = world.dustMotes.geometry.attributes.position;
    for (let i = 0; i < world.moteBase.length; i++) {
      const [bx, by, bz, ph] = world.moteBase[i];
      attr.setXYZ(i, bx + Math.sin(t * 0.55 + ph) * 0.18, by + Math.cos(t * 0.42 + ph) * 0.14, bz);
    }
    attr.needsUpdate = true;
  }
  composer.render();
}

window.__SCENE_HOOKS__ = {
  scene,
  camera,
  baristaGroup,
  runnerGroup,
  steamMesh,
  sun,
  swapBaristaFrame(opts) {
    const cv = drawBaristaCutout(opts);
    baristaCutout.tex.image = cv;
    baristaCutout.tex.needsUpdate = true;
  },
  update,
};

window.__READY__ = false;
setTimeout(markReady, 4000); // fallback if HDRI ever stalls
