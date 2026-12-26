import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import {
  createRugPBR,
  createWoodPBR,
  createWallPBR,
  createContactShadowTex,
  createPortraitTexture,
  createGlowSpriteTex,
  createStickmanFaces,
  createRoomEnvMap,
} from '../../../rick_edison/threejs/src/textures.js';
import { createStickman } from '../../../rick_edison/threejs/src/characters.js';

const W = 1080;
const H = 1920;

const canvas = document.getElementById('gl-canvas');
const ui = {
  tagLeft: document.getElementById('tag-left'),
  tagRight: document.getElementById('tag-right'),
  bpHud: document.getElementById('bp-hud'),
  noirHud: document.getElementById('noir-hud'),
  cap: document.getElementById('caption-text'),
};

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const camera = new THREE.PerspectiveCamera(44, W / H, 0.2, 120);

// Shared post-process finish shader supporting:
// mode 0 = Desk-Lamp Folio (warm paper fiber grain + split-tone + soft vignette)
// mode 1 = Blueprint X-Ray (cool crisp contrast + subtle cyan glow lift + scan grain)
// mode 2 = Noir Comic Cutout (GLSL halftone dot shadows + hard ink contrast + crimson pop!)
const StyleFinishShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(W, H) },
    uMode: { value: 0 },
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
    uniform vec2 uResolution;
    uniform float uMode;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float r2 = dot(centered, centered);
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));

      if (uMode < 0.5) {
        // ===== STYLE 1: DESK-LAMP FOLIO =====
        vec2 px = 1.0 / uResolution;
        vec3 blur = (
          texture2D(tDiffuse, vUv + vec2(px.x, 0.0)).rgb +
          texture2D(tDiffuse, vUv - vec2(px.x, 0.0)).rgb +
          texture2D(tDiffuse, vUv + vec2(0.0, px.y)).rgb +
          texture2D(tDiffuse, vUv - vec2(0.0, px.y)).rgb
        ) * 0.25;
        col = mix(col, col + (col - blur) * 0.35, 0.42);
        col *= mix(vec3(0.93, 0.98, 1.04), vec3(1.05, 1.00, 0.91), smoothstep(0.18, 0.82, luma));
        vec3 c01 = clamp(col, 0.0, 1.0);
        col = mix(c01, c01 * c01 * (3.0 - 2.0 * c01), 0.22);
        // Subtle warm paper-fiber grain
        float paper = (hash(vUv * uResolution * 0.75) - 0.5) * 0.024 +
                      (hash(vec2(vUv.x * 160.0, vUv.y * 8.0)) - 0.5) * 0.008;
        col += paper * (0.55 + 0.45 * (1.0 - luma));
        col *= mix(0.72, 1.0, smoothstep(0.96, 0.20, r2 * 2.1));

      } else if (uMode < 1.5) {
        // ===== STYLE 2: BLUEPRINT X-RAY =====
        col *= mix(vec3(0.86, 0.96, 1.08), vec3(0.98, 1.02, 1.06), smoothstep(0.20, 0.85, luma));
        vec3 c01 = clamp(col, 0.0, 1.0);
        col = mix(c01, c01 * c01 * (3.0 - 2.0 * c01), 0.18);
        // Subtle edge CA for crisp diagnostic lens optics
        vec2 caOff = centered * 0.0014;
        col.r = mix(col.r, texture2D(tDiffuse, vUv + caOff).r, 0.45);
        col.b = mix(col.b, texture2D(tDiffuse, vUv - caOff).b, 0.45);
        float g = (hash(vUv * uResolution) - 0.5) * 0.014;
        col += g;
        col *= mix(0.68, 1.0, smoothstep(0.98, 0.24, r2 * 2.0));

      } else {
        // ===== STYLE 3: NOIR COMIC CUTOUT (GLSL Halftone Dots in Shadows!) =====
        vec2 px = vUv * uResolution;
        float angle = 0.62;
        mat2 rot = mat2(cos(angle), -sin(angle), sin(angle), cos(angle));
        vec2 cell = fract((rot * px) / 11.0) - 0.5;
        float dist = length(cell);
        float shadowAmt = 1.0 - smoothstep(0.06, 0.56, luma);
        float dotRadius = shadowAmt * 0.38;
        float ht = dist < dotRadius ? 0.58 : 1.0;

        // Preserve screaming crimson accents untouched while giving shadows crisp pulp halftone!
        float redness = col.r - max(col.g, col.b);
        float isAccent = smoothstep(0.18, 0.40, redness);
        vec3 c01 = clamp(col, 0.0, 1.0);
        // Punchy graphic contrast curve
        vec3 graded = mix(c01, smoothstep(0.04, 0.94, c01), 0.42);
        // Slightly desaturate non-accent surfaces for signature Sin-City cream/ink look
        float gl = dot(graded, vec3(0.299, 0.587, 0.114));
        vec3 noirBase = mix(vec3(gl) * vec3(1.02, 0.99, 0.93), graded, 0.28);
        noirBase *= mix(1.0, ht, shadowAmt * 0.85);
        col = mix(noirBase, graded * vec3(1.18, 0.95, 0.92), isAccent);
        col += (hash(px) - 0.5) * 0.022;
        col *= mix(0.74, 1.0, smoothstep(0.98, 0.22, r2 * 2.0));
      }

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

function makeContactShadow(shadowTex, rx, rz, opacity = 0.65) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rx * 2, rz * 2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.032;
  return m;
}

function buildChair(woodMat, bevel = 0.04) {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new RoundedBoxGeometry(1.88, 0.17, 1.68, 3, bevel), woodMat);
  seat.position.y = 1.65; seat.castShadow = true; seat.receiveShadow = true; g.add(seat);
  const legGeo = new RoundedBoxGeometry(0.15, 1.65, 0.15, 2, 0.03);
  for (const [lx, lz] of [[-0.78, -0.68], [0.78, -0.68], [-0.78, 0.68], [0.78, 0.68]]) {
    const leg = new THREE.Mesh(legGeo, woodMat);
    leg.position.set(lx, 0.825, lz); leg.castShadow = true; g.add(leg);
  }
  const barGeo = new RoundedBoxGeometry(1.56, 0.10, 0.10, 2, 0.02);
  const barF = new THREE.Mesh(barGeo, woodMat); barF.position.set(0, 0.62, 0.68);
  const barB = barF.clone(); barB.position.z = -0.68; g.add(barF, barB);
  const postGeo = new RoundedBoxGeometry(0.15, 2.38, 0.15, 2, 0.03);
  for (const lx of [-0.78, 0.78]) {
    const post = new THREE.Mesh(postGeo, woodMat);
    post.position.set(lx, 2.86, -0.68); post.castShadow = true; g.add(post);
  }
  const slatGeo = new RoundedBoxGeometry(1.56, 0.19, 0.10, 2, 0.025);
  for (const sy of [2.45, 3.05, 3.65]) {
    const slat = new THREE.Mesh(slatGeo, woodMat);
    slat.position.set(0, sy, -0.68); slat.castShadow = true; g.add(slat);
  }
  return g;
}

function buildPlate(color = 0xe8eaef, metalness = 0.45, roughness = 0.28) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, metalness, roughness, side: THREE.DoubleSide });
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.56, 0.14, 28, 1, true), mat);
  rim.position.y = 0.07; g.add(rim);
  const base = new THREE.Mesh(new THREE.CircleGeometry(0.56, 28), mat);
  base.rotation.x = -Math.PI / 2; base.position.y = 0.02; base.receiveShadow = true; g.add(base);
  const edge = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.035, 8, 28), mat);
  edge.rotation.x = Math.PI / 2; edge.position.y = 0.14; g.add(edge);
  return g;
}

function buildStool(woodMat) {
  const g = new THREE.Group();
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.16, 22), woodMat);
  top.position.y = 1.92; top.castShadow = true; top.receiveShadow = true; g.add(top);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 2.0, 8), woodMat);
    leg.position.set(Math.cos(a) * 0.44, 0.96, Math.sin(a) * 0.44);
    leg.rotation.z = Math.cos(a) * 0.12; leg.rotation.x = -Math.sin(a) * 0.12;
    g.add(leg);
  }
  return g;
}

function createDraftingGridTex() {
  const s = 512;
  const c = document.createElement('canvas'); c.width = s; c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0d1624'; ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = 'rgba(72, 178, 232, 0.14)'; ctx.lineWidth = 2;
  for (let i = 0; i <= s; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(s, i); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(92, 224, 255, 0.42)'; ctx.lineWidth = 3;
  for (let i = 0; i <= s; i += 128) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, s); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(s, i); ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(8, 8);
  return t;
}

function createBlindGoboTex() {
  const w = 512, h = 512;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#121721'; ctx.fillRect(0, 0, w, h);
  // Dramatic angled Venetian-blind warm cream light slashes!
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(-0.34);
  for (let y = -460; y < 460; y += 72) {
    ctx.fillStyle = 'rgba(240, 229, 204, 0.34)';
    ctx.fillRect(-460, y, 920, 32);
  }
  ctx.restore();
  // Diagonal crimson crime-scene accent slash behind subject
  ctx.fillStyle = 'rgba(224, 60, 47, 0.85)';
  ctx.beginPath();
  ctx.moveTo(0, h * 0.62);
  ctx.lineTo(w, h * 0.38);
  ctx.lineTo(w, h * 0.45);
  ctx.lineTo(0, h * 0.69);
  ctx.closePath();
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function setCaption(words, activeIdx, cssClass) {
  ui.cap.className = cssClass;
  ui.cap.innerHTML = '';
  words.forEach((w, i) => {
    const s = document.createElement('span');
    s.textContent = w;
    if (i === activeIdx) s.className = 'hl';
    ui.cap.appendChild(s);
  });
}

const faces = createStickmanFaces();
const glowWarm = createGlowSpriteTex('255,220,145');
const glowCyan = createGlowSpriteTex('90,225,255');
const shadowTex = createContactShadowTex();

const envMap = createRoomEnvMap(renderer);

// Build 3 completely distinct Three.js scenes so each style shines!
function buildScene1_Folio() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x131a16);
  scene.environment = envMap;
  scene.environmentIntensity = 0.85;

  const hemi = new THREE.HemisphereLight(0xf6e3c2, 0x262f34, 0.68);
  const key = new THREE.DirectionalLight(0xffdfb0, 0.58);
  key.position.set(3.5, 8.5, 11.5);
  scene.add(hemi, key);

  const woodPBR = createWoodPBR('#785334', '#4a301a', [1, 1], 0);
  const woodMat = new THREE.MeshStandardMaterial({ map: woodPBR.map, normalMap: woodPBR.normalMap, normalScale: new THREE.Vector2(0.85, 0.85), roughnessMap: woodPBR.roughnessMap, roughness: 1.0, metalness: 0.05 });
  const floorPBR = createWoodPBR('#3c291b', '#1c120c', [4, 4], 6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(32, 32), new THREE.MeshStandardMaterial({ map: floorPBR.map, normalMap: floorPBR.normalMap, normalScale: new THREE.Vector2(1.1, 1.1), roughnessMap: floorPBR.roughnessMap, roughness: 1.0 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const rugPBR = createRugPBR();
  const rug = new THREE.Mesh(new THREE.CircleGeometry(4.4, 56), new THREE.MeshStandardMaterial({ map: rugPBR.map, normalMap: rugPBR.normalMap, normalScale: new THREE.Vector2(0.95, 0.95), roughnessMap: rugPBR.roughnessMap, roughness: 1.0 }));
  rug.rotation.x = -Math.PI / 2; rug.position.y = 0.02; rug.receiveShadow = true; scene.add(rug);

  const wallPBR = createWallPBR('#26362d', '#19241e');
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(32, 16), new THREE.MeshStandardMaterial({ map: wallPBR.map, normalMap: wallPBR.normalMap, roughnessMap: wallPBR.roughnessMap, roughness: 1.0 }));
  backWall.position.set(0, 8, -7.2); backWall.receiveShadow = true; scene.add(backWall);

  const rail = new THREE.Mesh(new RoundedBoxGeometry(32, 0.22, 0.24, 2, 0.04), woodMat);
  rail.position.set(0, 5.12, -7.12); scene.add(rail);

  // Brass corner shadow-box framing bars for unmistakable miniature diorama vibe!
  const pFrame = new THREE.Group();
  const frameBox = new THREE.Mesh(new RoundedBoxGeometry(2.15, 2.65, 0.18, 2, 0.03), new THREE.MeshStandardMaterial({ color: 0x453220, roughness: 0.55 }));
  const frameArt = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 2.26), new THREE.MeshBasicMaterial({ map: createPortraitTexture() }));
  frameArt.position.z = 0.098; pFrame.add(frameBox, frameArt); pFrame.position.set(3.15, 5.4, -7.05); scene.add(pFrame);

  scene.add(buildChair(woodMat));
  scene.add(makeContactShadow(shadowTex, 1.35, 1.25, 0.68));
  const stoolL = buildStool(woodMat); stoolL.position.set(-2.95, 0, -0.4); scene.add(stoolL);
  const stoolR = buildStool(woodMat); stoolR.position.set(2.95, 0, -0.4); scene.add(stoolR);
  const nb = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.13, 0.72, 2, 0.025), new THREE.MeshStandardMaterial({ color: 0xa63a2a, roughness: 0.7 }));
  nb.position.set(-2.95, 2.06, -0.4); nb.rotation.y = 0.3; nb.castShadow = true; scene.add(nb);

  const plateL = buildPlate(); plateL.position.set(-1.12, 0.02, 1.38); scene.add(plateL);
  const plateR = buildPlate(); plateR.position.set(1.12, 0.02, 1.38); scene.add(plateR);

  // Hanging Edison bulb + volumetric cones + SpotLight
  const bulbG = new THREE.Group(); bulbG.position.set(0, 7.65, -0.85);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 4.2, 8), new THREE.MeshBasicMaterial({ color: 0x1a1715 }));
  cord.position.y = 2.1; bulbG.add(cord);
  const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.30, 14), new THREE.MeshStandardMaterial({ color: 0x5c462c, metalness: 0.8, roughness: 0.28 }));
  bulbG.add(sock);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 14), new THREE.MeshBasicMaterial({ color: 0xfff4c6 }));
  bulb.scale.set(0.9, 1.18, 0.9); bulb.position.y = -0.28; bulbG.add(bulb);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowWarm, color: 0xffd27a, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  halo.position.y = -0.28; halo.scale.set(3.8, 3.8, 1); bulbG.add(halo);
  for (const [rad, h, a, ep] of [[2.6, 8.8, 0.09, 2.8], [5.5, 10.6, 0.05, 2.1]]) {
    const cm = new THREE.Mesh(
      new THREE.ConeGeometry(rad, h, 36, 1, true),
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        uniforms: { color: { value: new THREE.Color(0xffcc6e) }, uA: { value: a }, uP: { value: ep } },
        vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.0); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
        fragmentShader: `uniform vec3 color; uniform float uA; uniform float uP; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float fy=smoothstep(0.0,0.85,vUv.y); float e=pow(abs(dot(vN,vV)),uP); gl_FragColor=vec4(color, pow(fy,1.65)*e*uA); }`,
      })
    );
    cm.position.y = -h * 0.5 - 0.16; bulbG.add(cm);
  }
  const spot = new THREE.SpotLight(0xffd288, 38, 28, 0.90, 0.92, 1.35);
  spot.position.set(0, -0.35, 1.55); spot.target.position.set(0, -8.5, 0.65);
  spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.00045; spot.shadow.radius = 3.0;
  bulbG.add(spot, spot.target); scene.add(bulbG);

  // Soft dust motes
  const dp = [];
  for (let i = 0; i < 120; i++) {
    const r = Math.sqrt(Math.random()) * 4.2, a = Math.random() * Math.PI * 2;
    dp.push(Math.cos(a) * r, 0.9 + Math.random() * 6.5, Math.sin(a) * r * 0.85);
  }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
  scene.add(new THREE.Points(dg, new THREE.PointsMaterial({ map: glowWarm, color: 0xffe4aa, size: 0.22, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false })));

  // Hero stickman seated holding chrome balls
  const hero = createStickman('hero', faces);
  hero.sitPose(); hero.setFace('smug'); hero.headPivot.rotation.z = -0.05;
  scene.add(hero.root);
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xe6eaf0, metalness: 0.96, roughness: 0.10 });
  const bl = new THREE.Mesh(new THREE.SphereGeometry(0.42, 32, 24), steelMat);
  const br = bl.clone(); bl.castShadow = br.castShadow = true;
  bl.position.copy(hero.getHandWorldPos(-1)).add(new THREE.Vector3(0, -0.22, 0.08));
  br.position.copy(hero.getHandWorldPos(1)).add(new THREE.Vector3(0, -0.22, 0.08));
  scene.add(bl, br);

  return scene;
}

function buildScene2_Blueprint() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1422);
  scene.fog = new THREE.FogExp2(0x0b1422, 0.042);

  scene.add(new THREE.HemisphereLight(0x88e4ff, 0x0b192b, 0.85));
  const rim = new THREE.DirectionalLight(0x66dcff, 1.45);
  rim.position.set(-5, 9, 8); scene.add(rim);
  const warm = new THREE.PointLight(0xff9c38, 16, 16, 1.6);
  warm.position.set(1.6, 4.4, 2.2); scene.add(warm);

  // Blueprint drafting grid floor + vertical backdrop grid
  const gridTex = createDraftingGridTex();
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), new THREE.MeshStandardMaterial({ map: gridTex, roughness: 0.45, metalness: 0.35 }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const backGrid = new THREE.Mesh(new THREE.PlaneGeometry(28, 22), new THREE.MeshBasicMaterial({ map: gridTex, transparent: true, opacity: 0.52 }));
  backGrid.position.set(0, 7.2, -6.5); scene.add(backGrid);

  // Glowing diagnostic circular platform & rotating telemetry rings
  const ringMatCyan = new THREE.MeshBasicMaterial({ color: 0x4ce0ff, transparent: true, opacity: 0.82 });
  const ringMatAmb = new THREE.MeshBasicMaterial({ color: 0xff9c38, transparent: true, opacity: 0.72 });
  for (const [rad, y, mat] of [[2.2, 0.05, ringMatCyan], [3.1, 0.05, ringMatCyan], [3.8, 0.04, ringMatAmb]]) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.032, 8, 64), mat);
    r.rotation.x = Math.PI / 2; r.position.y = y; scene.add(r);
  }
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(3.15, 0.028, 8, 64), ringMatCyan);
  haloRing.position.set(0, 3.6, -2.2); scene.add(haloRing);
  const haloInner = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.02, 8, 64), new THREE.MeshBasicMaterial({ color: 0x4ce0ff, transparent: true, opacity: 0.38 }));
  haloInner.position.set(0, 3.6, -2.2); scene.add(haloInner);

  // Translucent glass lab chair wireframe-lite
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x1a3856, transparent: true, opacity: 0.48, roughness: 0.2, metalness: 0.4 });
  scene.add(buildChair(chairMat, 0.03));

  // Diagnostic plates + glowing ripple rings
  const pMat = new THREE.MeshStandardMaterial({ color: 0x204766, emissive: 0x0e3d59, emissiveIntensity: 0.7, roughness: 0.25, metalness: 0.75 });
  const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.62, 0.10, 32), pMat);
  pL.position.set(-1.12, 0.05, 1.38); scene.add(pL);
  const pR = pL.clone(); pR.position.x = 1.12; scene.add(pR);
  const scanRing = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.032, 8, 48), ringMatCyan);
  scanRing.rotation.x = Math.PI / 2; scanRing.position.set(-1.12, 0.14, 1.38); scene.add(scanRing);

  // Glowing cyan floating data particles
  const dp = [];
  for (let i = 0; i < 110; i++) {
    dp.push((Math.random() - 0.5) * 9.5, 0.5 + Math.random() * 8.0, (Math.random() - 0.5) * 6.0);
  }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
  scene.add(new THREE.Points(dg, new THREE.PointsMaterial({ map: glowCyan, color: 0x6ce8ff, size: 0.18, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false })));

  // Hero in full X-RAY mode, 3/4 side profile showing glowing brain + amber sleep switch + nerve curve!
  const hero = createStickman('hero', faces);
  hero.sitPose();
  hero.setXray(true, 0.42);
  hero.root.rotation.y = -0.58;
  // Bright glowing amber nerve pulse override
  hero.nerveTube.material.color.setHex(0xffad52);
  scene.add(hero.root);

  // Hovering translucent wireframe steel balls
  const steelHolo = new THREE.MeshStandardMaterial({ color: 0x8ceeff, emissive: 0x1a7aa8, emissiveIntensity: 0.65, metalness: 0.85, roughness: 0.15 });
  const bl = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 22), steelHolo);
  const br = bl.clone();
  bl.position.copy(hero.getHandWorldPos(-1)).add(new THREE.Vector3(0, -0.22, 0));
  br.position.copy(hero.getHandWorldPos(1)).add(new THREE.Vector3(0, -0.22, 0));
  scene.add(bl, br);

  // Glowing horizontal cyan laser scan bar slicing softly behind torso
  const bar = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.08), new THREE.MeshBasicMaterial({ color: 0x7df0ff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending }));
  bar.position.set(0, 3.35, 0.9); scene.add(bar);

  return scene;
}

function buildScene3_Noir() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x10141c);

  scene.add(new THREE.HemisphereLight(0xf0e6d2, 0x101520, 0.52));
  const key = new THREE.SpotLight(0xf5ebd6, 68, 30, 0.86, 0.42, 1.2);
  key.position.set(-4.5, 9.2, 7.5);
  key.target.position.set(0.3, 2.2, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0004;
  scene.add(key, key.target);

  // Dramatic screaming Crimson rim light cutting across left shoulder!
  const crimsonRim = new THREE.PointLight(0xe03c2f, 34, 16, 1.4);
  crimsonRim.position.set(3.2, 4.8, -1.6); scene.add(crimsonRim);

  // Stark ink-navy floor with bold crimson spotlight tape strip
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(32, 32), new THREE.MeshStandardMaterial({ color: 0x181d26, roughness: 0.82 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const rugStripe = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 14), new THREE.MeshBasicMaterial({ color: 0xe03c2f }));
  rugStripe.rotation.x = -Math.PI / 2; rugStripe.position.set(0.0, 0.02, 0.5); scene.add(rugStripe);

  // Back wall with dramatic painted Venetian-blind light slashes + crimson diagonal!
  const backWall = new THREE.Mesh(new THREE.PlaneGeometry(28, 18), new THREE.MeshBasicMaterial({ map: createBlindGoboTex() }));
  backWall.position.set(0, 7.5, -5.8); scene.add(backWall);

  // Cream paper-cutout chair + stool props with hard comic dark offset!
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xece2cc, roughness: 0.88 });
  const darkInkMat = new THREE.MeshStandardMaterial({ color: 0x171c26, roughness: 0.82 });
  const chair = buildChair(creamMat, 0.02);
  scene.add(chair);
  scene.add(makeContactShadow(shadowTex, 1.5, 1.3, 0.82));

  // Cutout cork-style suspect pin card floating left behind chair!
  const card = new THREE.Mesh(new THREE.BoxGeometry(2.0, 2.5, 0.08), creamMat);
  card.position.set(-2.9, 5.1, -2.5); card.rotation.z = 0.09; scene.add(card);
  const cardSh = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 2.55), new THREE.MeshBasicMaterial({ color: 0x090c11 }));
  cardSh.position.set(-2.72, 4.92, -2.58); cardSh.rotation.z = 0.09; scene.add(cardSh);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 10), new THREE.MeshBasicMaterial({ color: 0xe03c2f }));
  pin.position.set(-2.85, 6.08, -2.38); scene.add(pin);

  // Dramatic red yarn string cutting toward hero
  const yarnCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-2.85, 6.08, -2.38),
    new THREE.Vector3(-1.2, 5.5, -1.8),
    new THREE.Vector3(0.4, 5.9, -2.2),
  ]);
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(yarnCurve, 20, 0.045, 6, false), new THREE.MeshBasicMaterial({ color: 0xe03c2f })));

  // Hero in startled reaction pose + screaming CRIMSON TIE accent!
  const hero = createStickman('hero', faces);
  hero.sitPose();
  hero.setFace('wavy_shock');
  hero.headPivot.rotation.z = 0.07;
  hero.rightArm.pivot.rotation.set(-0.65, 0, -0.78);
  hero.leftArm.pivot.rotation.set(-0.65, 0, 0.78);
  // Crimson scarf / tie right on chest
  const tie = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 4), new THREE.MeshBasicMaterial({ color: 0xe03c2f }));
  tie.rotation.x = Math.PI; tie.rotation.y = Math.PI / 4;
  tie.scale.set(0.95, 1.0, 0.25); tie.position.set(0, 0.25, 0.56);
  hero.body.add(tie);
  scene.add(hero.root);

  // Glossy black ink steel balls with crisp red plates
  const plateL = buildPlate(0xe03c2f, 0.15, 0.55); plateL.position.set(-1.12, 0.02, 1.38); scene.add(plateL);
  const plateR = buildPlate(0xe03c2f, 0.15, 0.55); plateR.position.set(1.12, 0.02, 1.38); scene.add(plateR);
  const bl = new THREE.Mesh(new THREE.SphereGeometry(0.42, 28, 22), darkInkMat);
  const br = bl.clone(); bl.castShadow = br.castShadow = true;
  bl.position.copy(hero.getHandWorldPos(-1)).add(new THREE.Vector3(0, -0.22, 0.08));
  br.position.copy(hero.getHandWorldPos(1)).add(new THREE.Vector3(0, -0.22, 0.08));
  scene.add(bl, br);

  return scene;
}

const scenes = {
  folio: buildScene1_Folio(),
  blueprint: buildScene2_Blueprint(),
  noir: buildScene3_Noir(),
};

const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
composer.setSize(W, H);
const renderPass = new RenderPass(scenes.folio, camera);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0.16, 0.36, 1.25);
const outputPass = new OutputPass();
const finishPass = new ShaderPass(StyleFinishShader);
composer.addPass(renderPass);
composer.addPass(bloomPass);
composer.addPass(outputPass);
composer.addPass(finishPass);

function renderStyle(name) {
  ui.bpHud.style.opacity = '0';
  ui.noirHud.style.opacity = '0';
  camera.rotation.z = 0;

  if (name === 'folio') {
    renderPass.scene = scenes.folio;
    bloomPass.strength = 0.14; bloomPass.threshold = 1.30;
    finishPass.uniforms.uMode.value = 0;
    camera.fov = 44; camera.position.set(0, 4.1, 10.6); camera.lookAt(0, 3.05, 0);
    ui.tagLeft.textContent = '01 · DESK-LAMP FOLIO';
    ui.tagLeft.style.cssText = 'background:#1a120c;color:#ffd966;border:2px solid #c99746;border-radius:6px;';
    ui.tagRight.textContent = 'WARM DIORAMA';
    ui.tagRight.style.cssText = 'background:rgba(26,18,12,0.65);color:#f2e4cc;border:1px solid rgba(242,228,204,0.35);border-radius:6px;';
    setCaption(['If', 'you', 'fall', 'asleep'], 2, 'cap-folio');

  } else if (name === 'blueprint') {
    renderPass.scene = scenes.blueprint;
    bloomPass.strength = 0.34; bloomPass.threshold = 0.72;
    finishPass.uniforms.uMode.value = 1;
    camera.fov = 44; camera.position.set(2.3, 3.7, 10.8); camera.lookAt(0, 2.75, 0.1);
    ui.bpHud.style.opacity = '1';
    ui.tagLeft.textContent = '02 · BLUEPRINT X-RAY';
    ui.tagLeft.style.cssText = 'background:rgba(10,24,42,0.82);color:#5ce8ff;border:2px solid #4ce0ff;border-radius:4px;';
    ui.tagRight.textContent = 'GLASS CUTAWAY';
    ui.tagRight.style.cssText = 'background:rgba(10,24,42,0.65);color:#ffad52;border:1px solid rgba(255,173,82,0.65);border-radius:4px;';
    setCaption(['Your', 'brain', 'hits', 'a', 'state'], 1, 'cap-blueprint');

  } else {
    renderPass.scene = scenes.noir;
    bloomPass.strength = 0.12; bloomPass.threshold = 1.25;
    finishPass.uniforms.uMode.value = 2;
    camera.fov = 45; camera.position.set(-1.1, 3.85, 10.2); camera.lookAt(0.1, 3.2, 0);
    camera.rotation.z = -0.085; // signature comic Dutch angle!
    ui.noirHud.style.opacity = '1';
    ui.tagLeft.textContent = '03 · NOIR COMIC CUTOUT';
    ui.tagLeft.style.cssText = 'background:#e03c2f;color:#ece2cc;border:3px solid #090c11;box-shadow:5px 5px 0 #090c11;';
    ui.tagRight.textContent = 'HALFTONE · 1 POP';
    ui.tagRight.style.cssText = 'background:#0d1118;color:#ece2cc;border:3px solid #ece2cc;box-shadow:5px 5px 0 #e03c2f;';
    setCaption(['HE', 'NEVER', 'TOLD', 'ANYONE'], 1, 'cap-noir');
  }

  camera.updateProjectionMatrix();
  composer.render();
  return true;
}

window.__renderStyle = renderStyle;
window.__READY__ = false;

setTimeout(() => {
  renderStyle('folio');
  window.__READY__ = true;
}, 350);
