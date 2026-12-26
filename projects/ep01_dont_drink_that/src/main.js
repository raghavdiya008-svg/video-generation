/**
 * Episode 1 ("Don't Drink That") — Full Rigged 2D-in-3D Animation Engine
 * - Locked golden-hour 3D world from diner_hybrid_v3 (HDRI IBL 0.14, 11 wide beveled oak planks, Art-Deco neon fin)
 * - True per-frame procedural rigged Pip & Moe animation + RMS lip-sync from uploaded ElevenLabs audio
 * - Flashback comic cards (piano/bus/goose), Reality glitch (green tower!), Macro Polaroid & Mug-Turn inserts
 * - Piano shadow surge, Red-Cap sprint loop, Hook banner & word-highlighted viral captions!
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { buildWorld3D } from './world_3d.js';
import {
  drawMoe,
  drawPip,
  buildSilhouetteFrom,
  drawFlashbackCard,
  drawPolaroidInsert,
  drawMugTurnInsert,
} from './characters_rig.js';
import { DURATION, drawHookBanner, drawCaptions } from './timeline.js';

const W = 1080, H = 1920;
const glCanvas = document.getElementById('gl-canvas');
const fxCanvas = document.getElementById('fx-canvas');
const fx = fxCanvas.getContext('2d');

const renderer = new THREE.WebGLRenderer({
  canvas: glCanvas,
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
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xe2e4df, 0.0110);

const camera = new THREE.PerspectiveCamera(45, W / H, 0.2, 180);
camera.position.set(0.75, 2.08, 12.1);
camera.lookAt(-0.10, 2.34, -3.5);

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

const fill = new THREE.DirectionalLight(0xaee0ea, 0.45);
fill.position.set(-7, 6, 12);
scene.add(fill);

const world = buildWorld3D(scene);

// Live rigged 2D Canvas textures for Moe, Pip & Pip's solid silhouette shadow
const moeCv = document.createElement('canvas'); moeCv.width = 1280; moeCv.height = 1780;
const moeCtx = moeCv.getContext('2d');
const moeTex = new THREE.CanvasTexture(moeCv); moeTex.colorSpace = THREE.SRGBColorSpace; moeTex.anisotropy = 8;

const pipCv = document.createElement('canvas'); pipCv.width = 1280; pipCv.height = 1320;
const pipCtx = pipCv.getContext('2d');
const pipTex = new THREE.CanvasTexture(pipCv); pipTex.colorSpace = THREE.SRGBColorSpace; pipTex.anisotropy = 8;

const pipShCv = document.createElement('canvas'); pipShCv.width = 320; pipShCv.height = 330;
const pipShTex = new THREE.CanvasTexture(pipShCv); pipShTex.colorSpace = THREE.SRGBColorSpace;

// Moe cutout (real PCF silhouette shadow across the 11 beveled golden boardwalk planks!)
const moeGroup = new THREE.Group();
const bHeight = 4.18, bWidth = bHeight * (1280 / 1780);
const moeMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(bWidth, bHeight),
  new THREE.MeshBasicMaterial({ map: moeTex, transparent: true, alphaTest: 0.05, fog: false, toneMapped: false, side: THREE.DoubleSide, shadowSide: THREE.DoubleSide })
);
moeMesh.position.set(0, 2.148, 0);
moeMesh.castShadow = true;
moeMesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: moeTex, alphaTest: 0.5 });
moeGroup.add(moeMesh);
moeGroup.position.set(1.36, 0, 3.05);
scene.add(moeGroup);

// Separate soft drifting coffee steam VFX curving LEFT off Moe's mug
const steamCv = document.createElement('canvas'); steamCv.width = 512; steamCv.height = 512;
const steamCtx = steamCv.getContext('2d');
const steamTex = new THREE.CanvasTexture(steamCv); steamTex.colorSpace = THREE.SRGBColorSpace;
const steamMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(0.95, 0.95),
  new THREE.MeshBasicMaterial({ map: steamTex, transparent: true, opacity: 0.78, fog: false, depthWrite: false })
);
steamMesh.position.set(0.74, 2.32, 3.11);
scene.add(steamMesh);

function drawSteamFrame(t) {
  steamCtx.clearRect(0, 0, 512, 512);
  steamCtx.lineCap = 'round';
  const sw = Math.sin(t * 2.4) * 38;
  const wisp = (x0, x1, w, a) => {
    const g = steamCtx.createLinearGradient(x0, 440, x1, 60);
    g.addColorStop(0, `rgba(255,252,244,${a})`);
    g.addColorStop(0.55, `rgba(255,250,238,${a * 0.55})`);
    g.addColorStop(1, 'rgba(255,250,238,0)');
    steamCtx.strokeStyle = g; steamCtx.lineWidth = w;
    steamCtx.beginPath();
    steamCtx.moveTo(x0, 440);
    steamCtx.bezierCurveTo(x0 - 110 + sw, 320, x1 + 60 - sw * 0.6, 195, x1, 65);
    steamCtx.stroke();
  };
  wisp(330, 72 + sw * 0.4, 34, 0.56);
  wisp(370, 148 - sw * 0.3, 22, 0.42);
  steamTex.needsUpdate = true;
}

// Pip cutout + solid #0e171f blurred source-in fallback shadow on OPEN grey asphalt
const pipGroup = new THREE.Group();
const rHeight = 3.50, rWidth = rHeight * (1280 / 1320);
const pipMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(rWidth, rHeight),
  new THREE.MeshBasicMaterial({ map: pipTex, transparent: true, alphaTest: 0.05, fog: false, toneMapped: false, side: THREE.DoubleSide })
);
pipMesh.position.set(0, 1.46, 0);
pipGroup.add(pipMesh);

const pipShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(rWidth * 0.88, rHeight * 0.82),
  new THREE.MeshBasicMaterial({ map: pipShTex, transparent: true, opacity: 0.55, depthWrite: false, fog: false, side: THREE.DoubleSide })
);
pipShadow.rotation.x = Math.PI / 2;
pipShadow.rotation.z = -0.34;
pipShadow.position.set(-0.56, 0.015, -0.52);
pipShadow.renderOrder = 1;
pipGroup.add(pipShadow);

pipGroup.position.set(-1.26, 0, 1.58);
scene.add(pipGroup);

// Post-processing pipeline (exact locked golden-hour look)
const GoldenDoFFinishShader = {
  uniforms: { tDiffuse: { value: null }, uResolution: { value: new THREE.Vector2(W, H) }, uGlitch: { value: 0.0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 uResolution; uniform float uGlitch; varying vec2 vUv;
    void main() {
      float farMask = smoothstep(0.70, 0.96, vUv.y);
      vec2 px = (1.0 / uResolution) * (farMask * 1.5);
      vec2 uv = vUv;
      if (uGlitch > 0.01) {
        uv.x += sin(uv.y * 90.0 + uGlitch * 20.0) * 0.022 * uGlitch;
      }
      vec3 col = texture2D(tDiffuse, uv).rgb * 0.40;
      col += texture2D(tDiffuse, uv + vec2( px.x, 0.0)).rgb * 0.15;
      col += texture2D(tDiffuse, uv + vec2(-px.x, 0.0)).rgb * 0.15;
      col += texture2D(tDiffuse, uv + vec2(0.0,  px.y)).rgb * 0.15;
      col += texture2D(tDiffuse, uv + vec2(0.0, -px.y)).rgb * 0.15;
      if (uGlitch > 0.01) {
        col.g += 0.22 * uGlitch;
        col.r *= (1.0 - 0.35 * uGlitch);
      }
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
const finishPass = new ShaderPass(GoldenDoFFinishShader);
composer.addPass(finishPass);

// Load lip-sync envelope JSON + HDRI environment
let envData = { fps: 24, pip: [0], moe: [0] };
let envLoaded = false, hdrLoaded = false;

function tryReady() {
  if (envLoaded && hdrLoaded) {
    renderAt(0);
    window.__READY__ = true;
  }
}

fetch('./audio/envelope.json')
  .then(r => r.json())
  .then(d => { envData = d; envLoaded = true; tryReady(); })
  .catch(() => { envLoaded = true; tryReady(); });

const pmrem = new THREE.PMREMGenerator(renderer);
new RGBELoader().load(
  '../../diner_v2_real_assets/assets/hdri/belfast_sunset_puresky_1k.hdr',
  (hdr) => {
    const envRT = pmrem.fromEquirectangular(hdr);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.14;
    hdr.dispose(); pmrem.dispose();
    hdrLoaded = true; tryReady();
  },
  undefined,
  () => { hdrLoaded = true; tryReady(); }
);
setTimeout(() => { envLoaded = true; hdrLoaded = true; tryReady(); }, 5000);

function getAmp(arr, t) {
  const f = Math.min(arr.length - 1, Math.max(0, Math.round(t * envData.fps)));
  return arr[f] || 0;
}

function easeOut(x) { return 1 - (1 - x) * (1 - x); }
function clamp01(x) { return Math.min(1, Math.max(0, x)); }

function renderAt(t = 0) {
  const pipAmp = getAmp(envData.pip, t);
  const moeAmp = getAmp(envData.moe, t);

  // ====== 1. DEFAULT STATES ======
  let camPos = [0.75, 2.08, 12.1];
  let camLook = [-0.10, 2.34, -3.5];

  let moeP = {
    mouthOpen: moeAmp,
    blink: 0,
    eyeX: 0,
    eyeY: 0,
    browTilt: 0,
    mugLift: 0,
    breathe: t * 1.9,
    armPose: 'hold',
    sigh: 0,
  };
  let pipP = {
    capColor: '#2B7AD4', capHi: '#5CA8F4', capDark: '#1E589E',
    pose: 'stand', phase: t, mouthOpen: pipAmp, emotion: 'panic',
    blink: 0, squashX: 1, squashY: 1, sweatPhase: t, capLift: 0,
  };
  let pipX = -1.26, pipZ = 1.58, pipY = 1.46;
  let shOpacity = 0.55, shScale = 1.0;
  let pianoShOp = 0.0, pianoShScale = 0.6;
  let glitch = 0.0;

  // Natural timed blinks
  if ((t > 3.2 && t < 3.35) || (t > 14.9 && t < 15.05) || (t > 22.8 && t < 22.95) || (t > 33.4 && t < 33.55)) moeP.blink = 1;
  if ((t > 16.0 && t < 16.14) || (t > 24.4 && t < 24.54)) pipP.blink = 1;

  // ====== 2. SCENE CHOREOGRAPHY ======
  if (t < 3.70) {
    // HOOK: Pip flies through air at Moe, cup at Moe's lips, piano shadow grows!
    const p = clamp01(t / 1.45);
    pipP.pose = 'fly'; pipP.emotion = 'panic'; pipP.capLift = 0.35 + Math.sin(t * 22) * 0.12;
    pipX = -1.92 + easeOut(p) * 0.80;
    pipY = 2.02 + Math.sin(t * 16) * 0.10;
    shOpacity = 0.42; shScale = 0.85;
    moeP.mugLift = 0.92;
    moeP.eyeX = 4; // NOT even looking at Pip!
    pianoShOp = 0.16 + clamp01(t / 2.8) * 0.46;
    pianoShScale = 0.55 + clamp01(t / 2.8) * 0.72;
    camPos = [0.75 - p * 0.18, 2.08, 12.1 - p * 0.45];
  } else if (t < 5.38) {
    // FREEZE in mid-air -> Moe answers deadpan -> comic DROP!
    moeP.mugLift = 0.86;
    moeP.eyeX = 4;
    pianoShOp = Math.max(0, 0.58 - (t - 3.70) * 0.6);
    pianoShScale = 1.25;
    if (t < 4.92) {
      pipP.pose = 'panic'; pipP.emotion = 'confused'; pipP.phase = 0.25; // frozen hang!
      pipX = -1.20; pipY = 2.08; shOpacity = 0.36; shScale = 0.80;
    } else {
      const dp = clamp01((t - 4.92) / 0.36);
      pipP.pose = 'panic'; pipP.emotion = 'confused'; pipP.capLift = 0.75 * (1 - dp * 0.4);
      pipX = -1.20; pipY = 2.08 - dp * dp * 0.82;
      shOpacity = 0.36 + dp * 0.22; shScale = 0.80 + dp * 0.22;
    }
    camPos = [0.57, 2.08, 11.65];
  } else if (t < 6.72) {
    // Landing squash -> "...This time?"
    const imp = clamp01((t - 5.28) / 0.28);
    pipP.pose = 'stand'; pipP.emotion = 'confused';
    pipP.squashX = imp < 1 ? 1.18 - imp * 0.18 : 1.0;
    pipP.squashY = imp < 1 ? 0.82 + imp * 0.18 : 1.0;
    pipY = 1.26; pipX = -1.20;
    moeP.mugLift = 0.70;
    camPos = [0.42, 2.05, 11.35];
  } else if (t < 11.20) {
    // "Piano? Bus? (sigh) Please not the goose."
    pipP.pose = 'stand'; pipP.emotion = 'confused'; pipY = 1.26; pipX = -1.20;
    moeP.mugLift = 0.32;
    if (t > 8.95 && t < 9.55) { moeP.sigh = 0.85; moeP.browTilt = 0.08; moeP.blink = 1; }
    camPos = [0.52, 2.08, 11.6];
  } else if (t < 13.60) {
    // Shocked Pip: "You REMEMBER?"
    pipP.pose = 'shock'; pipP.emotion = 'shock'; pipY = 1.32; pipX = -1.20; pipP.capLift = 0.25;
    moeP.mugLift = 0.22;
    camPos = [-0.05, 2.02, 10.6]; camLook = [-0.55, 2.15, -1.5];
  } else if (t < 15.20) {
    // Tight deadpan Moe: "All forty-seven."
    pipP.pose = 'shock'; pipP.emotion = 'shock'; pipY = 1.30; pipX = -1.20;
    moeP.mugLift = 0.18; moeP.eyeX = -10;
    camPos = [1.05, 2.38, 9.65]; camLook = [1.15, 2.52, 2.0];
  } else if (t < 18.00) {
    // "I've... only seen eleven." + Silence: Moe FINALLY looks straight at Pip!
    pipP.pose = 'stand'; pipP.emotion = 'confused'; pipY = 1.26; pipX = -1.20;
    moeP.mugLift = 0.15;
    moeP.eyeX = t > 17.25 ? -20 : -8;
    moeP.browTilt = t > 17.25 ? 0.07 : 0;
    camPos = [0.68, 2.12, 11.55];
  } else if (t < 21.30) {
    // "Every time you save me... you lose something." + REALITY GLITCH (green tower!)
    pipP.pose = 'stand'; pipP.emotion = 'nervous'; pipY = 1.26; pipX = -1.20;
    moeP.eyeX = -20; moeP.browTilt = 0.08; moeP.mugLift = 0.12;
    if (t >= 19.48 && t <= 19.86) glitch = Math.sin(((t - 19.48) / 0.38) * Math.PI);
    camPos = [0.56, 2.10, 11.25];
  } else if (t < 24.25) {
    // "Lose what? (nervous laugh) I'm fine!"
    pipP.pose = 'stand'; pipP.emotion = 'panic'; pipY = 1.28; pipX = -1.20;
    moeP.eyeX = -20; moeP.mugLift = 0.08;
    if (t > 23.75) moeP.armPose = 'photo';
    camPos = [0.35, 2.08, 11.05];
  } else if (t < 26.32) {
    // Moe holds up Polaroid photo -> "...Who's that?"
    pipP.pose = 'stand'; pipP.emotion = 'confused'; pipY = 1.26; pipX = -1.20;
    moeP.armPose = 'photo'; moeP.eyeX = -20;
    camPos = [0.65, 2.10, 11.2];
  } else if (t < 28.02) {
    // "Your sister." — DEAD SILENCE, Pip's face goes COMPLETELY BLANK!
    pipP.pose = 'blank'; pipP.emotion = 'blank'; pipY = 1.26; pipX = -1.20;
    moeP.armPose = 'photo'; moeP.eyeX = -18; moeP.browTilt = 0.10;
    camPos = [0.22, 2.02, 10.72]; camLook = [-0.45, 2.10, 0.2];
  } else if (t < 33.90) {
    // "Save me, you forget more. Let me drink... you get one thing back."
    pipP.pose = 'blank'; pipP.emotion = 'blank'; pipY = 1.26; pipX = -1.20;
    moeP.eyeX = -18; moeP.browTilt = 0.08;
    moeP.mugLift = t > 30.6 ? clamp01((t - 30.6) / 2.2) * 0.45 : 0.08;
    camPos = [0.62 - (t - 28.0) * 0.05, 2.12, 11.2 - (t - 28.0) * 0.12];
  } else if (t < 35.30) {
    // "Says who?"
    pipP.pose = 'stand'; pipP.emotion = 'shock'; pipY = 1.28; pipX = -1.20;
    moeP.eyeX = -18; moeP.mugLift = 0.42;
    camPos = [0.12, 2.02, 10.55]; camLook = [-0.45, 2.08, 0.5];
  } else if (t < 37.55) {
    // Macro Mug-Turn Insert ("LET HIM DRINK.") + "Says you." + Piano shadow returns!
    pipP.pose = 'blank'; pipP.emotion = 'blank'; pipY = 1.26; pipX = -1.20;
    moeP.mugLift = 0.52 + clamp01((t - 36.6) / 0.9) * 0.42;
    moeP.eyeX = -16;
    pianoShOp = clamp01((t - 36.9) / 0.65) * 0.65;
    pianoShScale = 0.6 + clamp01((t - 36.9) / 0.65) * 0.85;
  } else {
    // LOOP: Hard cut -> RED-CAP Pip sprints fiercely across asphalt screaming "DON'T DRINK THAT!"
    const lp = clamp01((t - 37.55) / 1.45);
    pipP.capColor = '#D93A32'; pipP.capHi = '#F76C65'; pipP.capDark = '#9B1F19';
    pipP.pose = 'sprint'; pipP.emotion = 'panic'; pipP.capLift = 0.25;
    pipX = -2.02 + easeOut(lp) * 0.96;
    pipZ = 1.58; pipY = 1.48;
    moeP.mugLift = 0.94; moeP.eyeX = 4;
    pianoShOp = 0.52; pianoShScale = 1.25;
    camPos = [0.75 - lp * 0.22, 2.08, 12.1 - lp * 0.55];
  }

  // Apply 3D transforms & glitch tower swap
  camera.position.set(...camPos);
  camera.lookAt(...camLook);
  pipGroup.position.set(pipX, 0, pipZ);
  pipMesh.position.y = pipY;
  pipShadow.material.opacity = shOpacity;
  pipShadow.scale.setScalar(shScale);

  world.pianoShadow.material.opacity = pianoShOp;
  world.pianoShadow.scale.setScalar(pianoShScale);
  world.finG.visible = glitch < 0.15;
  world.greenTower.visible = glitch >= 0.15;
  finishPass.uniforms.uGlitch.value = glitch;

  // Update character canvases + solid #0e171f Pip silhouette
  drawMoe(moeCtx, moeP); moeTex.needsUpdate = true;
  drawPip(pipCtx, pipP); pipTex.needsUpdate = true;
  buildSilhouetteFrom(pipCv, pipShCv); pipShTex.needsUpdate = true;

  // Skip heavy 3D WebGL render on the 3 fully-opaque 2D comic flashback cards (massive speedup, zero visual change!)
  const inOpaqueCard = (t >= 6.76 && t < 7.52) || (t >= 7.82 && t < 8.58) || (t >= 9.95 && t < 10.75);
  if (!inOpaqueCard) {
    // Update steam, dust motes, neon hum & run dust
    drawSteamFrame(t);
    steamMesh.position.set(0.74 + moeP.mugLift * 0.15, 2.32 + moeP.mugLift * 0.65 + Math.sin(t * 2) * 0.05, 3.11);
    if (world.neonHalo) {
      const hum = 0.94 + Math.sin(t * 18.0) * 0.04 + Math.sin(t * 7.3) * 0.02;
      world.neonHalo.material.opacity = 0.36 * hum;
      world.tealNeon.emissiveIntensity = 1.65 * hum;
      world.amberNeon.emissiveIntensity = 1.45 * hum;
    }
    if (world.dustMotes) {
      const attr = world.dustMotes.geometry.attributes.position;
      for (let i = 0; i < world.moteBase.length; i++) {
        const [bx, by, bz, ph] = world.moteBase[i];
        attr.setXYZ(i, bx + Math.sin(t * 0.55 + ph) * 0.18, by + Math.cos(t * 0.42 + ph) * 0.14, bz);
      }
      attr.needsUpdate = true;
    }
    world.runDust.forEach((sp, i) => {
      const show = pipP.pose === 'sprint' || pipP.pose === 'fly';
      const cyc = (t * 2.6 + i * 0.33) % 1;
      sp.position.set(pipX - 0.85 - cyc * 0.75, 0.24 + cyc * 0.38, pipZ - 0.05);
      sp.material.opacity = show ? 0.34 * (1 - cyc) : 0;
    });

    // Render 3D WebGL frame
    composer.render();
  }

  // ====== 3. 2D FX OVERLAY LAYER (Flashbacks, Polaroid, Macro Mug, Glitch Lines, Banner, Captions) ======
  fx.clearRect(0, 0, W, H);

  if (t >= 6.76 && t < 7.52) drawFlashbackCard(fx, 'piano', clamp01((t - 6.76) / 0.76));
  else if (t >= 7.82 && t < 8.58) drawFlashbackCard(fx, 'bus', clamp01((t - 7.82) / 0.76));
  else if (t >= 9.95 && t < 10.75) drawFlashbackCard(fx, 'goose', clamp01((t - 9.95) / 0.80));
  else if (t >= 24.22 && t < 26.25) {
    const slide = easeOut(clamp01((t - 24.22) / 0.28));
    drawPolaroidInsert(fx, 1, slide);
  } else if (t >= 35.30 && t < 37.45) {
    const rot = easeOut(clamp01((t - 35.30) / 0.55));
    const fade = t < 37.15 ? 1 : clamp01((37.45 - t) / 0.30);
    drawMugTurnInsert(fx, rot, fade, t);
  }

  // Glitch static bars on reality flicker
  if (glitch > 0.08) {
    fx.fillStyle = `rgba(55, 255, 130, ${glitch * 0.24})`;
    for (let y = 0; y < H; y += 44) {
      if (Math.sin(y * 0.3 + t * 50) > 0.1) fx.fillRect(0, y, W, 14);
    }
  }

  // Hard flash cut right into Red-Cap Loop!
  if (t >= 37.48 && t < 37.68) {
    fx.fillStyle = `rgba(255,250,238,${(1 - (t - 37.48) / 0.20) * 0.92})`;
    fx.fillRect(0, 0, W, H);
  }

  // First-frame hook text & crisp word-highlighted captions
  drawHookBanner(fx, t);
  drawCaptions(fx, t);
}

window.__EP01__ = { renderAt, duration: DURATION };
window.__READY__ = false;
