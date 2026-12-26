import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createFaceDecals } from './textures.js';
import { createR6Character } from './characters.js';
import { buildWorld } from './scene.js';
import { applyTimeline, getActiveCaption, DURATION } from './timeline.js';

const WIDTH = 1080;
const HEIGHT = 1920;

const canvas = document.getElementById('gl-canvas');
const captionText = document.getElementById('caption-text');
const flashEl = document.getElementById('flash-layer');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(1);
renderer.setSize(WIDTH, HEIGHT, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(44, WIDTH / HEIGHT, 0.2, 220);

const world = buildWorld(scene);
const faceDecals = createFaceDecals();
const hero = createR6Character('hero', faceDecals);
const assn = createR6Character('assassin', faceDecals);
scene.add(hero.root);
scene.add(assn.root);

// Post-processing composer (HalfFloat HDR buffer + soft UnrealBloom + cinematic lift/saturation grade + OutputPass)
const rt = new THREE.WebGLRenderTarget(WIDTH, HEIGHT, { type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
composer.setSize(WIDTH, HEIGHT);
composer.addPass(new RenderPass(scene, camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(WIDTH, HEIGHT),
  0.24, // strength: crisp magical halo WITHOUT blowing out white hair or faces!
  0.42, // radius
  0.90  // threshold
);
composer.addPass(bloomPass);

// Crisp subtle color grade & radial twilight lift matching reference
const gradePass = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null },
    saturation: { value: 1.08 },
    contrast: { value: 1.06 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float saturation;
    uniform float contrast;
    varying vec2 vUv;
    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec3 col = texel.rgb;
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, saturation);
      col = (col - 0.18) * contrast + 0.18;
      gl_FragColor = vec4(max(col, vec3(0.0)), texel.a);
    }
  `,
});
composer.addPass(gradePass);
composer.addPass(new OutputPass());

function renderFrame(t) {
  applyTimeline(t, hero, assn, world, camera, flashEl);
  const cap = getActiveCaption(t);
  captionText.textContent = cap.word;
  captionText.style.transform = `scale(${cap.scale.toFixed(3)})`;
  composer.render();
}

// Deterministic frame-export API for Playwright!
window.__DURATION__ = DURATION;
window.__READY__ = false;
window.__renderAtTime = (t) => {
  renderFrame(t);
  return true;
};

// Wait for textures to finish decoding before declaring ready
const mgr = THREE.DefaultLoadingManager;
const readyCheck = () => {
  renderFrame(0.85);
  window.__READY__ = true;
};
setTimeout(readyCheck, 650);
mgr.onLoad = () => {
  renderFrame(0.85);
  window.__READY__ = true;
};

// Interactive playback mode when opened directly in browser (not ?capture=1)
const params = new URLSearchParams(window.location.search);
if (params.get('capture') !== '1') {
  const hud = document.getElementById('hud-preview');
  hud.style.display = 'block';
  let start = performance.now();
  const loop = (now) => {
    const t = ((now - start) / 1000) % DURATION;
    renderFrame(t);
    hud.textContent = `Three.js Preview — ${t.toFixed(2)}s / ${DURATION.toFixed(1)}s`;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
