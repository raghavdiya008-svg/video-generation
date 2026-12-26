import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createStickmanFaces, createRoomEnvMap } from './textures.js';
import { createStickman } from './characters.js';
import { buildAllSets } from './scenes.js';
import { applyTimeline, getCaption, DURATION } from './timeline.js';

/** Custom cinematic film-finish pass: subtle painterly sharpen, warm/cool split-tone, edge CA, vignette & organic grain. */
const CinemaFinishShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(1080, 1920) },
    uGrain: { value: 0.018 },
    uCA: { value: 0.00055 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform vec2 uResolution;
    uniform float uGrain;
    uniform float uCA;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float r2 = dot(centered, centered);
      vec2 caOff = centered * uCA * (1.0 + r2 * 4.5);

      // Edge-only micro chromatic aberration
      float cr = texture2D(tDiffuse, vUv + caOff).r;
      vec4 base = texture2D(tDiffuse, vUv);
      float cb = texture2D(tDiffuse, vUv - caOff).b;
      vec3 col = vec3(cr, base.g, cb);

      // Gentle unsharp micro-contrast for crisp painterly brushwork & ink outlines
      vec2 px = 1.0 / uResolution;
      vec3 blur = (
        texture2D(tDiffuse, vUv + vec2(px.x, 0.0)).rgb +
        texture2D(tDiffuse, vUv - vec2(px.x, 0.0)).rgb +
        texture2D(tDiffuse, vUv + vec2(0.0, px.y)).rgb +
        texture2D(tDiffuse, vUv - vec2(0.0, px.y)).rgb
      ) * 0.25;
      col = mix(col, col + (col - blur) * 0.35, 0.42);

      // Warm highlights / cool teal shadows cinematic split-toning
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 shadowTint = vec3(0.92, 0.98, 1.05);
      vec3 highTint = vec3(1.04, 1.00, 0.93);
      col *= mix(shadowTint, highTint, smoothstep(0.18, 0.82, luma));

      // Safe display-space S-curve contrast (runs AFTER OutputPass so HDR highlights NEVER invert!)
      vec3 c01 = clamp(col, 0.0, 1.0);
      col = mix(c01, c01 * c01 * (3.0 - 2.0 * c01), 0.20);

      // Soft cinema vignette
      float vig = smoothstep(0.95, 0.22, r2 * 2.1);
      col *= mix(0.76, 1.0, vig);

      // Animated organic film grain (kills dark wall banding!)
      float g = hash(vUv * uResolution + fract(uTime * 13.7) * 100.0) - 0.5;
      col += g * uGrain * (0.45 + 0.55 * (1.0 - luma));

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), base.a);
    }
  `,
};

const WIDTH = 1080;
const HEIGHT = 1920;

const canvas = document.getElementById('gl-canvas');
const ui = {
  scanline: document.getElementById('scanline-overlay'),
  depthHud: document.getElementById('depth-hud'),
  hypnaTitle: document.getElementById('hypna-title'),
  menloTitle: document.getElementById('menlo-title'),
  flash: document.getElementById('flash-layer'),
  captionText: document.getElementById('caption-text'),
};

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(1);
renderer.setSize(WIDTH, HEIGHT, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x131a16);
// Procedural room environment map makes chrome steel balls genuinely reflect the Edison bulb & room!
scene.environment = createRoomEnvMap(renderer);
scene.environmentIntensity = 0.88;

// Cool-vs-warm contrast lighting: warm cozy front fill + crisp bulb key for rich skin tones!
const hemi = new THREE.HemisphereLight(0xf6e3c2, 0x262f34, 0.68);
scene.add(hemi);
const key = new THREE.DirectionalLight(0xffdfb0, 0.62);
key.position.set(3.5, 8.5, 11.5);
scene.add(key);
const lights = { hemi, key };

const camera = new THREE.PerspectiveCamera(44, WIDTH / HEIGHT, 0.2, 120);

const sets = buildAllSets(scene);
const faces = createStickmanFaces();
const hero = createStickman('hero', faces);
const edison = createStickman('edison', faces);
scene.add(hero.root);
scene.add(edison.root);

// Subtle HDR bloom solely for Edison bulb, X-ray nerves, sound rings & hypnagogia eyes!
const rt = new THREE.WebGLRenderTarget(WIDTH, HEIGHT, { type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
composer.setSize(WIDTH, HEIGHT);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(WIDTH, HEIGHT), 0.14, 0.34, 1.35));
composer.addPass(new OutputPass());
const cinemaPass = new ShaderPass(CinemaFinishShader);
composer.addPass(cinemaPass);

let lastCapKey = '';
let wordSpans = [];

function renderFrame(t) {
  applyTimeline(t, hero, edison, sets, camera, ui, lights);
  cinemaPass.uniforms.uTime.value = t;
  const cap = getCaption(t);
  if (cap.text !== lastCapKey) {
    lastCapKey = cap.text;
    ui.captionText.innerHTML = '';
    wordSpans = cap.words.map((w) => {
      const s = document.createElement('span');
      s.className = 'cap-word';
      s.textContent = w;
      ui.captionText.appendChild(s);
      return s;
    });
  }
  wordSpans.forEach((el, idx) => {
    el.classList.toggle('active', idx === cap.activeIdx);
  });
  ui.captionText.style.transform = `scale(${cap.scale.toFixed(3)})`;
  composer.render();
}

window.__DURATION__ = DURATION;
window.__READY__ = false;
window.__renderAtTime = (t) => {
  renderFrame(t);
  return true;
};

setTimeout(() => {
  renderFrame(0.4);
  window.__READY__ = true;
}, 400);

const params = new URLSearchParams(window.location.search);
if (params.get('capture') !== '1') {
  const hud = document.getElementById('hud-preview');
  hud.style.display = 'block';
  const start = performance.now();
  const loop = (now) => {
    const t = ((now - start) / 1000) % DURATION;
    renderFrame(t);
    hud.textContent = `Rick's Clips Three.js — ${t.toFixed(2)}s / ${DURATION.toFixed(1)}s`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
