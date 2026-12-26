import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { createGlowSpriteTex, createContactShadowTex, createWoodPBR } from '../../../rick_edison/threejs/src/textures.js';

const W = 1080;
const H = 1920;

const canvas = document.getElementById('gl-canvas');
const ui = {
  tagL: document.getElementById('tag-l'),
  tagR: document.getElementById('tag-r'),
  cctv: document.getElementById('cctv-hud'),
  doll: document.getElementById('doll-hud'),
  jar: document.getElementById('jar-hud'),
  pop: document.getElementById('pop-hud'),
  cap: document.getElementById('caption-text'),
};

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const camera = new THREE.PerspectiveCamera(42, W / H, 0.2, 120);

const glowWarm = createGlowSpriteTex('255,220,130');
const glowCyan = createGlowSpriteTex('100,235,255');
const glowRed = createGlowSpriteTex('255,80,70');
const shadowTex = createContactShadowTex();

// Post-process multi-mode finish shader!
// 0 = Pop-up Sketchbook (warm paper grain)
// 1 = Cutaway Dollhouse (Wes Anderson cozy film grade)
// 2 = World in a Jar (subtle cool-dark museum vignette + crisp bloom)
// 3 = Mini-World CCTV (barrel fish-eye warp + IR green night-vision + sensor noise!)
// 4 = Board-Game God View (real TILT-SHIFT toy blur top & bottom!)
// 5 = Shadow-Box Theater (rich velvet contrast + subtle projector flicker grain)
const FinishShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(W, H) },
    uMode: { value: 0 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uMode;
    varying vec2 vUv;

    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }

    void main() {
      vec2 uv = vUv;
      vec2 c = uv - 0.5;
      float r2 = dot(c, c);

      if (uMode > 2.5 && uMode < 3.5) {
        // MODE 3: CCTV barrel fisheye warp + IR night vision!
        float k = 0.26;
        vec2 wuv = 0.5 + c * (1.0 + k * r2 * 2.4);
        if (wuv.x < 0.0 || wuv.x > 1.0 || wuv.y < 0.0 || wuv.y > 1.0) {
          gl_FragColor = vec4(0.0, 0.02, 0.01, 1.0);
          return;
        }
        vec3 col = texture2D(tDiffuse, wuv).rgb;
        float redPop = smoothstep(0.28, 0.58, col.r - max(col.g, col.b));
        float lum = dot(col, vec3(0.299, 0.587, 0.114));
        vec3 nv = vec3(lum * 0.42, lum * 1.12, lum * 0.68);
        col = mix(nv, vec3(col.r * 1.15, col.g * 0.25, col.b * 0.22), redPop * 0.85);
        col += (hash(wuv * uResolution) - 0.5) * 0.065;
        col *= mix(0.55, 1.0, smoothstep(0.95, 0.20, r2 * 2.2));
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        return;
      }

      if (uMode > 3.5 && uMode < 4.5) {
        // MODE 4: Board-Game God View — real Tilt-Shift toy blur top & bottom!
        float focusDist = abs(uv.y - 0.50);
        float blurAmt = smoothstep(0.18, 0.48, focusDist) * 0.0085;
        vec3 col = vec3(0.0);
        float total = 0.0;
        for (int x = -2; x <= 2; x++) {
          for (int y = -2; y <= 2; y++) {
            float wt = 1.0 / (1.0 + float(x*x + y*y) * 0.45);
            col += texture2D(tDiffuse, clamp(uv + vec2(float(x), float(y)) * blurAmt, 0.0, 1.0)).rgb * wt;
            total += wt;
          }
        }
        col /= total;
        col = mix(col, col * col * (3.0 - 2.0 * col), 0.14);
        col *= mix(0.84, 1.0, smoothstep(1.0, 0.26, r2 * 2.0));
        gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
        return;
      }

      vec3 col = texture2D(tDiffuse, uv).rgb;
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      if (uMode < 0.5) {
        // Pop-up sketchbook warm paper fiber grain
        col *= mix(vec3(0.97, 0.96, 0.95), vec3(1.04, 1.01, 0.94), smoothstep(0.2, 0.85, lum));
        col += (hash(uv * uResolution * 0.7) - 0.5) * 0.025;
      } else if (uMode < 1.5) {
        // Cutaway dollhouse Wes Anderson warm Kodak tint
        col *= mix(vec3(0.95, 0.97, 1.03), vec3(1.06, 1.00, 0.90), smoothstep(0.18, 0.84, lum));
        vec3 c01 = clamp(col, 0.0, 1.0);
        col = mix(c01, c01 * c01 * (3.0 - 2.0 * c01), 0.16);
        col += (hash(uv * uResolution) - 0.5) * 0.016;
      } else if (uMode < 2.5) {
        // World in a Jar moody velvet vignette
        vec3 c01 = clamp(col, 0.0, 1.0);
        col = mix(c01, c01 * c01 * (3.0 - 2.0 * c01), 0.20);
        col += (hash(uv * uResolution) - 0.5) * 0.014;
      } else {
        // Shadow-box theater crisp dramatic glow
        vec3 c01 = clamp(col, 0.0, 1.0);
        col = mix(c01, c01 * c01 * (3.0 - 2.0 * c01), 0.24);
        col += (hash(uv * uResolution * 0.8) - 0.5) * 0.022;
      }
      col *= mix(0.70, 1.0, smoothstep(0.98, 0.22, r2 * 2.0));
      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

function setCap(words, hlIdx, hlCls) {
  ui.cap.className = 'cap-clean';
  ui.cap.innerHTML = '';
  words.forEach((w, i) => {
    const s = document.createElement('span');
    s.textContent = w;
    if (i === hlIdx) s.className = hlCls;
    ui.cap.appendChild(s);
  });
}

/** Crisp reusable mini stickman thief (or sleeping guard!) for brand-new heist scene */
function makeHeistStickman(opts = {}) {
  const {
    shirt = 0x262930,
    headCol = 0xf4e4cd,
    mask = true,
    silhouette = false,
    beanie = true,
    sleeping = false,
    scale = 1.0,
    outlineCol = 0x181412,
  } = opts;
  const g = new THREE.Group();
  const outlineMat = new THREE.MeshBasicMaterial({ color: outlineCol, side: THREE.BackSide });
  const bodyMat = silhouette
    ? new THREE.MeshBasicMaterial({ color: 0x0c0b0e })
    : new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.78 });
  const skinMat = silhouette
    ? new THREE.MeshBasicMaterial({ color: 0x0c0b0e })
    : new THREE.MeshStandardMaterial({ color: headCol, roughness: 0.74 });
  const limbMat = new THREE.MeshStandardMaterial({ color: silhouette ? 0x0c0b0e : 0x1b1817, roughness: 0.7 });

  const addOut = (m, th = 1.07) => {
    if (silhouette) return;
    const o = new THREE.Mesh(m.geometry, outlineMat);
    o.scale.setScalar(th);
    m.add(o);
  };

  // Torso
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.65, 8, 18), bodyMat);
  torso.position.y = 1.45;
  torso.castShadow = true;
  addOut(torso, 1.07);
  g.add(torso);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.56, 24, 18), skinMat);
  head.scale.set(1.04, 0.96, 0.88);
  head.position.y = 2.52;
  head.castShadow = true;
  addOut(head, 1.06);
  g.add(head);

  // Bandit mask + cute determined eyes!
  if (mask && !silhouette) {
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.59, 0.59, 0.24, 24, 1, false, -0.78, 1.56),
      new THREE.MeshStandardMaterial({ color: 0x1b181a, roughness: 0.8 })
    );
    band.position.set(0, 2.54, 0.01);
    band.rotation.y = Math.PI * 0.5;
    g.add(band);
  }
  if (!sleeping) {
    const eyeCol = silhouette ? 0xfff5d4 : 0xffffff;
    const eyeMat = new THREE.MeshBasicMaterial({ color: eyeCol });
    for (const sx of [-0.17, 0.17]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(silhouette ? 0.085 : 0.075, 10, 8), eyeMat);
      e.position.set(sx, 2.54, 0.49);
      g.add(e);
      if (!silhouette) {
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), new THREE.MeshBasicMaterial({ color: 0x121010 }));
        p.position.set(sx + 0.015, 2.54, 0.545);
        g.add(p);
      }
    }
  } else {
    // Sleeping dash eyes
    const barMat = new THREE.MeshBasicMaterial({ color: 0x1a1514 });
    for (const sx of [-0.17, 0.17]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.04), barMat);
      b.position.set(sx, 2.52, 0.50);
      g.add(b);
    }
  }

  // Beanie hat
  if (beanie) {
    const hatMat = silhouette ? bodyMat : new THREE.MeshStandardMaterial({ color: shirt === 0x262930 ? 0xc8372d : 0x22384f, roughness: 0.85 });
    const hat = new THREE.Mesh(new THREE.SphereGeometry(0.57, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.48), hatMat);
    hat.position.set(0, 2.60, -0.02);
    hat.rotation.x = -0.18;
    addOut(hat, 1.06);
    g.add(hat);
  }

  // Tiptoe stick legs & sneaky arms (tightly attached at shoulders & hips!)
  const lLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 1.05, 8), limbMat);
  lLeg.position.set(-0.18, 0.52, -0.06); lLeg.rotation.x = 0.22;
  const rLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.048, 1.05, 8), limbMat);
  rLeg.position.set(0.18, 0.56, 0.16); rLeg.rotation.x = -0.32;
  const lArmP = new THREE.Group(); lArmP.position.set(-0.36, 1.78, 0.02);
  lArmP.rotation.set(-0.32, 0, -0.58);
  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 1.02, 8), limbMat);
  lArm.position.y = -0.48; lArmP.add(lArm);
  const rArmP = new THREE.Group(); rArmP.position.set(0.36, 1.78, 0.06);
  rArmP.rotation.set(-0.55, 0, 0.68);
  const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.044, 1.02, 8), limbMat);
  rArm.position.y = -0.48; rArmP.add(rArm);
  g.add(lLeg, rLeg, lArmP, rArmP);
  g.scale.setScalar(scale);
  return g;
}

/** Shared glowing golden museum diamond on pedestal */
function makeDiamondPedestal(opts = {}) {
  const { pedCol = 0xede5d4, gemCol = 0xffcf4a, glass = true, scale = 1.0 } = opts;
  const g = new THREE.Group();
  const ped = new THREE.Mesh(
    new RoundedBoxGeometry(1.18, 1.45, 1.18, 2, 0.05),
    new THREE.MeshStandardMaterial({ color: pedCol, roughness: 0.72 })
  );
  ped.position.y = 0.725; ped.castShadow = true; ped.receiveShadow = true; g.add(ped);
  const cushion = new THREE.Mesh(
    new RoundedBoxGeometry(0.86, 0.14, 0.86, 2, 0.04),
    new THREE.MeshStandardMaterial({ color: 0x8a1e26, roughness: 0.9 })
  );
  cushion.position.y = 1.50; g.add(cushion);

  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.42, 0),
    new THREE.MeshStandardMaterial({
      color: gemCol,
      emissive: gemCol,
      emissiveIntensity: 0.65,
      metalness: 0.55,
      roughness: 0.12,
    })
  );
  gem.scale.set(0.88, 1.25, 0.88);
  gem.position.y = 2.08;
  g.add(gem);

  if (glass) {
    const caseMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 1.26, 1.06),
      new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.24, roughness: 0.08, metalness: 0.1, clearcoat: 1.0 })
    );
    caseMesh.position.y = 2.15;
    g.add(caseMesh);
  }
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowWarm, color: gemCol, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  sp.position.y = 2.08; sp.scale.set(2.2, 2.2, 1); g.add(sp);
  g.scale.setScalar(scale);
  return g;
}

function createRuledPaperTex() {
  const w = 1024, h = 1024;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f3ead4'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(72, 132, 196, 0.42)'; ctx.lineWidth = 3;
  for (let y = 64; y < h; y += 52) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  // Red margin line
  ctx.strokeStyle = 'rgba(205, 68, 56, 0.58)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(140, 0); ctx.lineTo(140, h); ctx.stroke();
  // Spiral binder holes along left edge
  ctx.fillStyle = '#332822';
  for (let y = 60; y < h; y += 72) {
    ctx.beginPath(); ctx.arc(42, y, 16, 0, Math.PI * 2); ctx.fill();
  }
  // Hand-drawn ink sketch floor crosshatch around center
  ctx.strokeStyle = 'rgba(30, 24, 20, 0.25)'; ctx.lineWidth = 3;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath(); ctx.moveTo(320 + i * 24, 520); ctx.lineTo(300 + i * 24, 720); ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function createPaperArchTex() {
  const w = 512, h = 512;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e7dcc4'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#241c18'; ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  // Hand-drawn museum arch lines
  ctx.fillStyle = '#2c2930';
  ctx.beginPath(); ctx.arc(w / 2, h * 0.55, 138, Math.PI, 0, false); ctx.lineTo(w / 2 + 138, h - 10); ctx.lineTo(w / 2 - 138, h - 10); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#f3ead4'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(w / 2, h * 0.55, 118, Math.PI, 0, false); ctx.stroke();
  // Little paper cross-hatch texture
  ctx.strokeStyle = 'rgba(30,24,20,0.16)'; ctx.lineWidth = 3;
  for (let x = 28; x < w - 28; x += 30) {
    ctx.beginPath(); ctx.moveTo(x, 22); ctx.lineTo(x - 10, 96); ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// =========================================================================
// 1. POP-UP SKETCHBOOK (3D folded paper cutouts popping out of a notebook!)
// =========================================================================
function build1_PopupSketchbook() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x211914);
  scene.add(new THREE.HemisphereLight(0xfff1d6, 0x3b2c22, 0.78));
  const lamp = new THREE.SpotLight(0xffdfb0, 56, 32, 0.85, 0.65, 1.15);
  lamp.position.set(-3.2, 11.0, 7.5); lamp.target.position.set(0, 1.0, 0);
  lamp.castShadow = true; lamp.shadow.mapSize.set(2048, 2048); lamp.shadow.bias = -0.0004;
  scene.add(lamp, lamp.target);

  // Dark walnut desk underneath notebook
  const deskPBR = createWoodPBR('#3d281a', '#1e120a', [3, 3], 5);
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), new THREE.MeshStandardMaterial({ map: deskPBR.map, normalMap: deskPBR.normalMap, roughnessMap: deskPBR.roughnessMap, roughness: 1.0 }));
  desk.rotation.x = -Math.PI / 2; desk.position.y = -0.22; desk.receiveShadow = true; scene.add(desk);

  // Open cream spiral-bound ruled notebook base!
  const cover = new THREE.Mesh(new RoundedBoxGeometry(9.6, 0.24, 10.6, 2, 0.05), new THREE.MeshStandardMaterial({ color: 0x3a2d28, roughness: 0.9 }));
  cover.position.y = -0.10; cover.castShadow = true; cover.receiveShadow = true; scene.add(cover);
  const page = new THREE.Mesh(new RoundedBoxGeometry(8.9, 0.14, 9.9, 2, 0.03), new THREE.MeshStandardMaterial({ map: createRuledPaperTex(), roughness: 0.92 }));
  page.position.y = 0.04; page.receiveShadow = true; scene.add(page);

  // Metal spiral rings along left edge
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 0.9, roughness: 0.2 });
  for (let z = -4.2; z <= 4.2; z += 0.72) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 8, 20), ringMat);
    r.position.set(-4.48, 0.12, z); r.rotation.y = 0.15; scene.add(r);
  }

  // Folded-up pop-up museum arch card (visible cardboard edge + hinged fold tab!)
  const archCard = new THREE.Mesh(
    new THREE.BoxGeometry(4.6, 4.4, 0.12),
    [
      new THREE.MeshStandardMaterial({ color: 0xd2c4a6 }), new THREE.MeshStandardMaterial({ color: 0xd2c4a6 }),
      new THREE.MeshStandardMaterial({ color: 0xd2c4a6 }), new THREE.MeshStandardMaterial({ color: 0xd2c4a6 }),
      new THREE.MeshStandardMaterial({ map: createPaperArchTex(), roughness: 0.9 }),
      new THREE.MeshStandardMaterial({ color: 0xdfd1b4 }),
    ]
  );
  archCard.position.set(0.6, 2.25, -1.6); archCard.rotation.x = -0.06; archCard.castShadow = true; archCard.receiveShadow = true;
  scene.add(archCard);
  // Fold tab base strip glued to ruled paper
  const tab = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.03, 0.65), new THREE.MeshStandardMaterial({ color: 0xd8c9a8 }));
  tab.position.set(0.6, 0.13, -1.25); scene.add(tab);

  // Pop-up wooden pencil resting diagonally on foreground page
  const pencil = new THREE.Group();
  const pBody = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 4.4, 6), new THREE.MeshStandardMaterial({ color: 0xe6b43c, roughness: 0.6 }));
  pBody.rotation.z = Math.PI / 2; pencil.add(pBody);
  const pTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.45, 12), new THREE.MeshStandardMaterial({ color: 0xe6cfa8 }));
  pTip.rotation.z = -Math.PI / 2; pTip.position.x = 2.42; pencil.add(pTip);
  const pLead = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 10), new THREE.MeshBasicMaterial({ color: 0x1e1a18 }));
  pLead.rotation.z = -Math.PI / 2; pLead.position.x = 2.60; pencil.add(pLead);
  pencil.position.set(-0.8, 0.24, 3.1); pencil.rotation.y = 0.26; pencil.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  scene.add(pencil);

  // Paper laser strips stretching cleanly across arch
  const laserMat = new THREE.MeshBasicMaterial({ color: 0xd9382c });
  for (const ly of [1.25, 2.05]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.06, 0.06), laserMat);
    l.position.set(0.6, ly, -0.35); scene.add(l);
  }

  // Pedestal + diamond + paper-cutout thief sneaking up right from the ruled paper!
  const ped = makeDiamondPedestal({ pedCol: 0xede2ca, gemCol: 0xf5b82e, glass: true, scale: 0.88 });
  ped.position.set(1.55, 0.11, 0.35); scene.add(ped);

  const thief = makeHeistStickman({ shirt: 0x2a313c, headCol: 0xf4e8d2, mask: true, beanie: true, scale: 0.92, outlineCol: 0x1d1612 });
  thief.position.set(-1.35, 0.11, 0.65); thief.rotation.y = 0.65; scene.add(thief);

  return scene;
}

// =========================================================================
// 2. CUTAWAY DOLLHOUSE (Wes Anderson sliced 3-room miniature box!)
// =========================================================================
function build2_CutawayDollhouse() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x161a22);
  scene.add(new THREE.HemisphereLight(0xffedd4, 0x212936, 0.85));
  const front = new THREE.DirectionalLight(0xffe9c8, 0.92);
  front.position.set(2, 6, 14); front.castShadow = true; front.shadow.mapSize.set(2048, 2048); scene.add(front);

  const boxW = 7.4, boxH = 8.4, boxD = 3.2;
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x3b261b, roughness: 0.78 });

  // Outer thick cutaway wooden cross-section frame
  const wallT = 0.32;
  const back = new THREE.Mesh(new THREE.BoxGeometry(boxW, boxH, 0.2), frameMat); back.position.set(0, 4.2, -boxD / 2); scene.add(back);
  const top = new THREE.Mesh(new THREE.BoxGeometry(boxW + wallT * 2, wallT, boxD + 0.1), frameMat); top.position.set(0, boxH + wallT / 2, 0); scene.add(top);
  const bot = new THREE.Mesh(new THREE.BoxGeometry(boxW + wallT * 2, wallT, boxD + 0.1), frameMat); bot.position.set(0, -wallT / 2, 0); scene.add(bot);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(wallT, boxH, boxD + 0.1), frameMat); sideL.position.set(-boxW / 2 - wallT / 2, boxH / 2, 0); scene.add(sideL);
  const sideR = sideL.clone(); sideR.position.x = boxW / 2 + wallT / 2; scene.add(sideR);
  // Horizontal floor divider + lower room wall divider
  const midFloor = new THREE.Mesh(new THREE.BoxGeometry(boxW, 0.26, boxD), frameMat); midFloor.position.set(0, 4.2, 0); scene.add(midFloor);
  const midWall = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.2, boxD), frameMat); midWall.position.set(1.2, 2.1, 0); scene.add(midWall);

  // FL 2: MUSEUM GALLERY (Wes Anderson velvet plum!)
  const galBack = new THREE.Mesh(new THREE.PlaneGeometry(boxW, 4.0), new THREE.MeshStandardMaterial({ color: 0x5c2e46, roughness: 0.88 }));
  galBack.position.set(0, 6.3, -boxD / 2 + 0.12); scene.add(galBack);
  const galLight = new THREE.PointLight(0xffd288, 22, 10, 1.4); galLight.position.set(0.8, 7.6, 0.4); scene.add(galLight);
  const galPed = makeDiamondPedestal({ pedCol: 0xf4ead8, gemCol: 0xffd048, glass: true, scale: 0.78 });
  galPed.position.set(1.3, 4.33, -0.1); scene.add(galPed);
  // Red lasers slicing across upper gallery
  for (const [ly, rz] of [[5.3, 0.22], [6.1, -0.18]]) {
    const lz = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.045, 0.045), new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    lz.position.set(0, ly, 0.25); lz.rotation.z = rz; scene.add(lz);
  }
  const thief = makeHeistStickman({ shirt: 0x262930, mask: true, beanie: true, scale: 0.78 });
  thief.position.set(-1.6, 4.33, 0.1); thief.rotation.y = 0.7; scene.add(thief);

  // FL 1 LEFT: SECURITY ROOM (Muted teal-slate + glowing CCTV monitors + sleeping guard!)
  const secBack = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.0), new THREE.MeshStandardMaterial({ color: 0x23474f, roughness: 0.85 }));
  secBack.position.set(-1.3, 2.05, -boxD / 2 + 0.12); scene.add(secBack);
  const secLight = new THREE.PointLight(0x6ee8d8, 16, 8, 1.4); secLight.position.set(-1.6, 3.2, 0.6); scene.add(secLight);
  // Desk + glowing screens
  const desk = new THREE.Mesh(new RoundedBoxGeometry(2.5, 0.18, 1.1, 2, 0.03), new THREE.MeshStandardMaterial({ color: 0x5c4028 }));
  desk.position.set(-1.5, 1.15, -0.6); scene.add(desk);
  for (const sx of [-2.1, -1.25]) {
    const scr = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.08), new THREE.MeshBasicMaterial({ color: sx < -1.6 ? 0x55ffc2 : 0x5ce2ff }));
    scr.position.set(sx, 1.65, -0.88); scene.add(scr);
  }
  const guard = makeHeistStickman({ shirt: 0x355c7d, mask: false, beanie: true, sleeping: true, scale: 0.74 });
  guard.position.set(-1.35, 0.02, 0.15); guard.rotation.z = -0.18; scene.add(guard);

  // FL 1 RIGHT: ESCAPE ALLEY (Warm mustard brick + hanging rope + glowing exit!)
  const escBack = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.0), new THREE.MeshStandardMaterial({ color: 0x9c6838, roughness: 0.9 }));
  escBack.position.set(2.52, 2.05, -boxD / 2 + 0.12); scene.add(escBack);
  const exitDoor = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.25, 0.14), new THREE.MeshStandardMaterial({ color: 0x2c4b3c }));
  exitDoor.position.set(2.52, 1.15, -boxD / 2 + 0.18); scene.add(exitDoor);
  const exitSign = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.08), new THREE.MeshBasicMaterial({ color: 0x4dff9e }));
  exitSign.position.set(2.52, 2.68, -boxD / 2 + 0.22); scene.add(exitSign);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.8, 8), new THREE.MeshStandardMaterial({ color: 0xdec48c }));
  rope.position.set(2.05, 2.25, 0.3); scene.add(rope);

  return scene;
}

// =========================================================================
// 3. WORLD IN A JAR (Sealed glass bell-jar museum specimen!)
// =========================================================================
function build3_WorldInAJar() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c0e14);
  scene.add(new THREE.HemisphereLight(0xf6e6c8, 0x161b26, 0.55));
  const key = new THREE.SpotLight(0xffdf9e, 55, 26, 0.72, 0.65, 1.3);
  key.position.set(-2.5, 10.5, 8.0); key.target.position.set(0, 2.8, 0);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); scene.add(key, key.target);
  const rim = new THREE.PointLight(0x6bd8ff, 26, 16, 1.4);
  rim.position.set(4.5, 5.2, -2.5); scene.add(rim);

  // Dark walnut circular pedestal base
  const woodBase = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 0.85, 48), new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.45, metalness: 0.12 }));
  woodBase.position.y = -0.35; woodBase.receiveShadow = true; scene.add(woodBase);
  const brassRim = new THREE.Mesh(new THREE.TorusGeometry(3.05, 0.09, 12, 64), new THREE.MeshStandardMaterial({ color: 0xdca94c, metalness: 0.85, roughness: 0.25 }));
  brassRim.rotation.x = Math.PI / 2; brassRim.position.y = 0.08; scene.add(brassRim);

  // Miniature museum checkerboard floor inside jar
  const innerFloor = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.85, 0.16, 48), new THREE.MeshStandardMaterial({ color: 0x2a2433, roughness: 0.72 }));
  innerFloor.position.y = 0.12; innerFloor.receiveShadow = true; scene.add(innerFloor);

  // Inside diorama props: glowing diamond pedestal + tiptoeing thief + red lasers!
  const ped = makeDiamondPedestal({ pedCol: 0xede5d4, gemCol: 0xffd048, glass: false, scale: 0.86 });
  ped.position.set(0.85, 0.20, -0.25); scene.add(ped);
  const thief = makeHeistStickman({ shirt: 0x272a32, mask: true, beanie: true, scale: 0.88 });
  thief.position.set(-1.1, 0.20, 0.35); thief.rotation.y = 0.82; scene.add(thief);

  // Tiny trapped glowing firefly dust specks floating inside jar!
  const dp = [];
  for (let i = 0; i < 65; i++) {
    const r = Math.random() * 2.2, a = Math.random() * Math.PI * 2;
    dp.push(Math.cos(a) * r, 0.8 + Math.random() * 3.8, Math.sin(a) * r);
  }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.Float32BufferAttribute(dp, 3));
  scene.add(new THREE.Points(dg, new THREE.PointsMaterial({ map: glowWarm, color: 0xffe094, size: 0.22, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false })));

  // Glass cloche dome + cylinder + top glass knob!
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdff4ff, transparent: true, opacity: 0.22, roughness: 0.06, metalness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.04, side: THREE.DoubleSide, depthWrite: false,
  });
  const glassCyl = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 3.0, 4.15, 48, 1, true), glassMat);
  glassCyl.position.y = 2.15; scene.add(glassCyl);
  const glassDome = new THREE.Mesh(new THREE.SphereGeometry(3.0, 48, 24, 0, Math.PI * 2, 0, Math.PI * 0.5), glassMat);
  glassDome.position.y = 4.22; scene.add(glassDome);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 18), new THREE.MeshStandardMaterial({ color: 0xd8a84e, metalness: 0.86, roughness: 0.22 }));
  knob.position.y = 7.38; scene.add(knob);

  // Curved white studio reflection highlight strip on glass (reads unmistakably as real curved glass!)
  const specStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 4.0),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  specStrip.position.set(-2.05, 2.7, 2.25); specStrip.rotation.y = -0.68; scene.add(specStrip);
  const specStrip2 = new THREE.Mesh(
    new THREE.PlaneGeometry(0.14, 3.4),
    new THREE.MeshBasicMaterial({ color: 0x9ce8ff, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  specStrip2.position.set(2.15, 2.5, 2.12); specStrip2.rotation.y = 0.72; scene.add(specStrip2);

  return scene;
}

// =========================================================================
// 4. MINI-WORLD CCTV (High-angle leaked security cam + IR + red lasers!)
// =========================================================================
function build4_CCTV() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0b1612);
  scene.add(new THREE.HemisphereLight(0xc2ffd8, 0x0a1c14, 0.78));
  const fluor = new THREE.SpotLight(0xd8ffe6, 48, 28, 0.92, 0.5, 1.2);
  fluor.position.set(0, 11.5, 2.5); fluor.target.position.set(0, 0, -0.5);
  fluor.castShadow = true; fluor.shadow.mapSize.set(2048, 2048); scene.add(fluor, fluor.target);

  // Checkered tile gallery floor
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    ctx.fillStyle = (x + y) % 2 === 0 ? '#5c6662' : '#353e3a';
    ctx.fillRect(x * 64, y * 64, 64, 64);
  }
  const tileTex = new THREE.CanvasTexture(c); tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping; tileTex.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.45 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), new THREE.MeshStandardMaterial({ color: 0x3b4742, roughness: 0.85 }));
  wall.position.set(0, 6.5, -5.0); wall.receiveShadow = true; scene.add(wall);

  // Red security laser web slicing diagonally
  const lMat = new THREE.MeshBasicMaterial({ color: 0xff2b20 });
  for (const [y, rz, z] of [[1.4, 0.28, 0.4], [2.2, -0.22, 0.8], [3.0, 0.14, -0.4]]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.055, 0.055), lMat);
    beam.position.set(0, y, z); beam.rotation.z = rz; scene.add(beam);
  }

  const ped = makeDiamondPedestal({ pedCol: 0x9fa8a4, gemCol: 0xffe880, glass: true, scale: 1.0 });
  ped.position.set(1.65, 0, -0.8); scene.add(ped);

  // Thief looking straight UP at the hidden CCTV camera!
  const thief = makeHeistStickman({ shirt: 0x1c2420, headCol: 0xe6f0ea, mask: true, beanie: true, scale: 1.05 });
  thief.position.set(-1.35, 0, 0.55); thief.rotation.y = 0.28; thief.rotation.x = -0.14;
  scene.add(thief);

  return scene;
}

// =========================================================================
// 5. BOARD-GAME GOD VIEW (Isometric tilt-shift Monument Valley pawns!)
// =========================================================================
function build5_Boardgame() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x162436);
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x203552, 0.92));
  const sun = new THREE.DirectionalLight(0xffeed0, 1.35);
  sun.position.set(8, 16, 10); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); scene.add(sun);

  // Chunky beveled isometric tile maze!
  const tileGeo = new RoundedBoxGeometry(1.78, 0.72, 1.78, 3, 0.14);
  const pathCols = [0x3d5a80, 0x456990, 0x5c80a6];
  const layout = [
    [-2, 2, 0], [-2, 1, 0], [-1, 1, 0], [0, 1, 1], [1, 1, 0],
    [1, 0, 0], [1, -1, 0], [1, -2, 2], [0, -2, 0], [-1, -2, 0],
    [2, -1, 3], [2, 0, 3],
  ];
  for (const [gx, gz, kind] of layout) {
    const col = kind === 1 ? 0xf5b82e : kind === 2 ? 0xe05a47 : kind === 3 ? 0x2d445c : pathCols[Math.abs(gx + gz) % pathCols.length];
    const h = kind === 2 ? 0.55 : kind === 1 ? 0.18 : 0.0;
    const t = new THREE.Mesh(tileGeo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.62, metalness: 0.05 }));
    t.position.set(gx * 1.88, h, gz * 1.88);
    t.castShadow = true; t.receiveShadow = true; scene.add(t);
  }

  // Painted wooden thief pawn (turned pedestal base + stickman!)
  const pawnBase = (col) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.68, 0.24, 24), new THREE.MeshStandardMaterial({ color: col, roughness: 0.35, metalness: 0.1 }));
    m.castShadow = true; return m;
  };
  const bThief = pawnBase(0x28303d); bThief.position.set(0, 0.66, 1.88); scene.add(bThief);
  const thief = makeHeistStickman({ shirt: 0x262930, mask: true, beanie: true, scale: 0.68 });
  thief.position.set(0, 0.78, 1.88); thief.rotation.y = 0.85; scene.add(thief);

  // Red Guard pawn + translucent geometric vision cone!
  const bGuard = pawnBase(0xe04f3e); bGuard.position.set(-1.88, 0.48, -3.76); scene.add(bGuard);
  const guard = makeHeistStickman({ shirt: 0xd9483b, mask: false, beanie: true, scale: 0.68 });
  guard.position.set(-1.88, 0.60, -3.76); guard.rotation.y = 0.0; scene.add(guard);
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(1.7, 3.2, 3),
    new THREE.MeshBasicMaterial({ color: 0xff5e4d, transparent: true, opacity: 0.26, depthWrite: false })
  );
  cone.rotation.x = Math.PI / 2; cone.scale.set(1.0, 1.0, 0.06);
  cone.position.set(-1.88, 0.44, -2.0); scene.add(cone);

  // Target golden diamond pedestal on elevated red/gold goal tile!
  const ped = makeDiamondPedestal({ pedCol: 0xf4ead4, gemCol: 0xffd24c, glass: false, scale: 0.68 });
  ped.position.set(1.88, 0.90, -3.76); scene.add(ped);

  return scene;
}

// =========================================================================
// 6. SHADOW-BOX THEATER (Backlit silhouette + velvet curtains + stained glass!)
// =========================================================================
function build6_ShadowboxTheater() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c070a);

  // Warm backlit woven linen projection screen glowing brightly behind silhouettes!
  const sc = document.createElement('canvas'); sc.width = 512; sc.height = 768;
  const ctx = sc.getContext('2d');
  const g = ctx.createRadialGradient(256, 360, 20, 256, 360, 420);
  g.addColorStop(0.0, '#fff2c2');
  g.addColorStop(0.28, '#f0a642');
  g.addColorStop(0.65, '#6e283b');
  g.addColorStop(1.0, '#160914');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 768);
  // Subtle stained-glass gothic arch tracery painted right onto backdrop!
  ctx.strokeStyle = 'rgba(22, 10, 18, 0.42)'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.arc(256, 330, 195, Math.PI, 0, false); ctx.lineTo(451, 768); ctx.lineTo(61, 768); ctx.closePath(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(256, 135); ctx.lineTo(256, 768); ctx.stroke();
  const scrTex = new THREE.CanvasTexture(sc); scrTex.colorSpace = THREE.SRGBColorSpace;
  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 16.5), new THREE.MeshBasicMaterial({ map: scrTex }));
  backdrop.position.set(0, 5.2, -3.2); scene.add(backdrop);

  // Stage dark wood plank floor
  const stageFloor = new THREE.Mesh(new THREE.PlaneGeometry(24, 14), new THREE.MeshStandardMaterial({ color: 0x160c0f, roughness: 0.9 }));
  stageFloor.rotation.x = -Math.PI / 2; scene.add(stageFloor);

  // Draped crimson velvet curtains framing left, right, and scalloped top valence!
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0x7d1624, roughness: 0.92 });
  scene.add(new THREE.HemisphereLight(0xffcf88, 0x1c0810, 0.55));
  const frontRim = new THREE.DirectionalLight(0xffa45c, 0.65); frontRim.position.set(0, 5, 12); scene.add(frontRim);

  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const fold = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.66, 14.5, 16), velvetMat);
      fold.position.set(side * (2.62 + i * 0.56), 6.2, 1.2 - i * 0.14);
      scene.add(fold);
    }
  }
  const valance = new THREE.Mesh(new RoundedBoxGeometry(9.6, 2.6, 0.9, 3, 0.25), velvetMat);
  valance.position.set(0, 8.6, 1.3); scene.add(valance);

  // Crisp BLACK silhouette thief + glowing white pinhole eyes leaping toward glowing stained-glass diamond!
  const thief = makeHeistStickman({ silhouette: true, beanie: true, scale: 1.15 });
  thief.position.set(-1.35, 0.25, -0.5); thief.rotation.y = 0.62; thief.rotation.z = -0.14;
  scene.add(thief);

  const ped = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.9, 1.1), new THREE.MeshBasicMaterial({ color: 0x0a0709 }));
  ped.position.set(1.35, 0.95, -0.5); scene.add(ped);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.52, 0), new THREE.MeshBasicMaterial({ color: 0x4ce8ff }));
  gem.scale.set(0.9, 1.28, 0.9); gem.position.set(1.35, 2.55, -0.5); scene.add(gem);
  const gHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowCyan, color: 0x4ce8ff, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false }));
  gHalo.position.set(1.35, 2.55, -0.4); gHalo.scale.set(3.2, 3.2, 1); scene.add(gHalo);

  return scene;
}

const scenes = {
  popup: build1_PopupSketchbook(),
  dollhouse: build2_CutawayDollhouse(),
  jar: build3_WorldInAJar(),
  cctv: build4_CCTV(),
  boardgame: build5_Boardgame(),
  theater: build6_ShadowboxTheater(),
};

const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType });
const composer = new EffectComposer(renderer, rt);
composer.setSize(W, H);
const renderPass = new RenderPass(scenes.popup, camera);
const bloomPass = new UnrealBloomPass(new THREE.Vector2(W, H), 0.16, 0.36, 1.2);
const outputPass = new OutputPass();
const finishPass = new ShaderPass(FinishShader);
composer.addPass(renderPass);
composer.addPass(bloomPass);
composer.addPass(outputPass);
composer.addPass(finishPass);

function renderStyle(name) {
  ui.cctv.style.opacity = '0';
  ui.doll.style.opacity = '0';
  ui.jar.style.opacity = '0';
  ui.pop.style.opacity = '0';
  camera.rotation.z = 0;

  if (name === 'popup') {
    renderPass.scene = scenes.popup;
    bloomPass.strength = 0.12; bloomPass.threshold = 1.25;
    finishPass.uniforms.uMode.value = 0;
    camera.fov = 42; camera.position.set(-3.0, 8.8, 12.6); camera.lookAt(-0.1, 1.2, 0.0);
    ui.pop.style.opacity = '1';
    ui.tagL.textContent = '01 · POP-UP SKETCHBOOK';
    ui.tagL.style.cssText = 'background:#f3ead4;color:#241914;border:3px solid #241914;box-shadow:4px 4px 0 #241914;';
    ui.tagR.textContent = 'ORIGAMI 3D';
    ui.tagR.style.cssText = 'background:#ffe97d;color:#241914;border:3px solid #241914;';
    setCap(['He', 'folded', 'right', 'in'], 1, 'hl-gold');

  } else if (name === 'dollhouse') {
    renderPass.scene = scenes.dollhouse;
    bloomPass.strength = 0.16; bloomPass.threshold = 1.15;
    finishPass.uniforms.uMode.value = 1;
    camera.fov = 42; camera.position.set(0, 4.3, 18.2); camera.lookAt(0, 3.8, 0);
    ui.doll.style.opacity = '1';
    ui.tagL.textContent = '02 · CUTAWAY DOLLHOUSE';
    ui.tagL.style.cssText = 'background:#5c2e46;color:#f5ecd8;border:3px solid #f5ecd8;border-radius:4px;';
    ui.tagR.textContent = 'MULTI-ROOM';
    ui.tagR.style.cssText = 'background:#23474f;color:#f5ecd8;border:3px solid #f5ecd8;border-radius:4px;';
    setCap(['While', 'the', 'guard', 'slept'], 3, 'hl-gold');

  } else if (name === 'jar') {
    renderPass.scene = scenes.jar;
    bloomPass.strength = 0.22; bloomPass.threshold = 0.98;
    finishPass.uniforms.uMode.value = 2;
    camera.fov = 42; camera.position.set(0.8, 4.8, 16.4); camera.lookAt(0, 3.15, 0);
    ui.jar.style.opacity = '1';
    ui.tagL.textContent = '03 · WORLD IN A JAR';
    ui.tagL.style.cssText = 'background:#261a0e;color:#ffd966;border:2px solid #dca94c;border-radius:6px;';
    ui.tagR.textContent = 'GLASS DIORAMA';
    ui.tagR.style.cssText = 'background:rgba(20,28,38,0.75);color:#bceeff;border:1px solid rgba(188,238,255,0.45);border-radius:6px;';
    setCap(['Trapped', 'inside', 'one', 'room'], 0, 'hl-gold');

  } else if (name === 'cctv') {
    renderPass.scene = scenes.cctv;
    bloomPass.strength = 0.24; bloomPass.threshold = 0.9;
    finishPass.uniforms.uMode.value = 3;
    camera.fov = 52; camera.position.set(0.3, 6.2, 7.6); camera.lookAt(0, 1.35, -0.35);
    ui.cctv.style.opacity = '1';
    ui.tagL.textContent = '04 · MINI-WORLD CCTV';
    ui.tagL.style.cssText = 'background:#072416;color:#72ffba;border:2px solid #72ffba;font-family:Consolas,monospace;';
    ui.tagR.textContent = 'FOUND FOOTAGE';
    ui.tagR.style.cssText = 'background:rgba(255,54,46,0.22);color:#ff847d;border:2px solid #ff362e;font-family:Consolas,monospace;';
    setCap(['Nobody', 'saw', 'him', 'enter'], 2, 'hl-mint');

  } else if (name === 'boardgame') {
    renderPass.scene = scenes.boardgame;
    bloomPass.strength = 0.14; bloomPass.threshold = 1.25;
    finishPass.uniforms.uMode.value = 4;
    camera.fov = 39; camera.position.set(10.8, 11.4, 12.2); camera.lookAt(0.4, 0.35, -1.2);
    ui.tagL.textContent = '05 · BOARD-GAME VIEW';
    ui.tagL.style.cssText = 'background:#f5b82e;color:#162436;border-radius:20px;';
    ui.tagR.textContent = 'TILT-SHIFT';
    ui.tagR.style.cssText = 'background:rgba(22,36,54,0.85);color:#f5ecd8;border:2px solid #f5b82e;border-radius:20px;';
    setCap(['One', 'move', 'from', 'caught'], 3, 'hl-coral');

  } else {
    renderPass.scene = scenes.theater;
    bloomPass.strength = 0.28; bloomPass.threshold = 0.85;
    finishPass.uniforms.uMode.value = 5;
    camera.fov = 46; camera.position.set(0, 3.8, 13.8); camera.lookAt(0, 3.55, -0.6);
    ui.tagL.textContent = '06 · SHADOW-BOX STAGE';
    ui.tagL.style.cssText = 'background:#7d1624;color:#ffe6b0;border:2px solid #dca94c;border-radius:4px;';
    ui.tagR.textContent = 'SILHOUETTE';
    ui.tagR.style.cssText = 'background:#160c0f;color:#5ce8ff;border:2px solid #5ce8ff;border-radius:4px;';
    setCap(['He', 'stole', 'the', 'glow'], 3, 'hl-cyan');
  }

  camera.updateProjectionMatrix();
  composer.render();
  return true;
}

window.__renderStyle = renderStyle;
window.__READY__ = false;
setTimeout(() => { renderStyle('popup'); window.__READY__ = true; }, 350);
