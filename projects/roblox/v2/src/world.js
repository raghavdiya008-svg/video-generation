import * as THREE from 'three';
import {
  NOINK, D, TAU, rng, paint, shaded, block, tube, ball, plastic, glowing, add, group,
} from './kit.js';

/** Crisp procedural textures with deterministic rng() + baked shading */
export function makeTextures() {
  const r = rng(707);

  // Ground: rich mossy forest dirt w/ pebbles & bump
  const groundMap = paint(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#6f523f';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = r() * w;
      const y = r() * h;
      const rad = 28 + r() * 96;
      const gr = ctx.createRadialGradient(x, y, 2, x, y, rad);
      const p = r();
      const col = p < 0.45 ? '76,54,39' : p < 0.78 ? '138,105,76' : '64,92,52';
      gr.addColorStop(0, `rgba(${col},0.42)`);
      gr.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(x, y, rad, 0, TAU);
      ctx.fill();
    }
    for (let i = 0; i < 1100; i++) {
      const x = r() * w;
      const y = r() * h;
      const rr = 1.2 + r() * 3.4;
      ctx.fillStyle = r() > 0.5 ? 'rgba(46,32,24,0.48)' : 'rgba(170,138,108,0.34)';
      ctx.beginPath();
      ctx.ellipse(x, y, rr * 1.4, rr, r() * Math.PI, 0, TAU);
      ctx.fill();
    }
  }, [6, 6]);

  const groundBump = paint(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const v = r() > 0.5 ? 215 : 42;
      ctx.fillStyle = `rgba(${v},${v},${v},0.22)`;
      ctx.beginPath();
      ctx.arc(r() * w, r() * h, 4 + r() * 14, 0, TAU);
      ctx.fill();
    }
  }, [6, 6]);
  groundBump.colorSpace = THREE.NoColorSpace;

  // Striped medieval tent fabric w/ scalloped gold trim & subtle cloth folds
  const tentMap = paint(1024, 512, (ctx, w, h) => {
    const stripes = 12;
    const sw = w / stripes;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#24468c' : '#ece6dc';
      ctx.fillRect(i * sw, 0, sw + 1, h);
      const gr = ctx.createLinearGradient(i * sw, 0, (i + 1) * sw, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0.22)');
      gr.addColorStop(0.5, 'rgba(255,255,255,0.08)');
      gr.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = gr;
      ctx.fillRect(i * sw, 0, sw, h);
    }
    ctx.fillStyle = '#d9ac4f';
    ctx.fillRect(0, h - 46, w, 46);
    ctx.fillStyle = '#9b7024';
    ctx.fillRect(0, h - 12, w, 12);
    // Scallop arches
    ctx.fillStyle = '#e5bd66';
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      ctx.arc((i + 0.5) * (w / 24), h - 46, 16, 0, Math.PI, true);
      ctx.fill();
    }
  });

  // Hero Victorian double-breasted coat (crisp inked lapels, waistcoat, gold buttons)
  const heroCoat = paint(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#4c403c';
    ctx.fillRect(0, 0, w, h);
    const gr = ctx.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, 'rgba(0,0,0,0.24)');
    gr.addColorStop(0.5, 'rgba(255,245,232,0.08)');
    gr.addColorStop(1, 'rgba(0,0,0,0.24)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
    // White ruffled cravat
    ctx.fillStyle = '#f2ece4';
    ctx.beginPath();
    ctx.moveTo(w * 0.33, 0); ctx.lineTo(w * 0.67, 0);
    ctx.lineTo(w * 0.56, h * 0.44); ctx.lineTo(w * 0.44, h * 0.44);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#c5baad'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.04); ctx.lineTo(w * 0.5, h * 0.42);
    ctx.moveTo(w * 0.41, h * 0.08); ctx.lineTo(w * 0.46, h * 0.36);
    ctx.moveTo(w * 0.59, h * 0.08); ctx.lineTo(w * 0.54, h * 0.36);
    ctx.stroke();
    // Waistcoat
    ctx.fillStyle = '#444854';
    ctx.beginPath();
    ctx.moveTo(w * 0.28, h * 0.26); ctx.lineTo(w * 0.44, h * 0.42);
    ctx.lineTo(w * 0.56, h * 0.42); ctx.lineTo(w * 0.72, h * 0.26);
    ctx.lineTo(w * 0.69, h * 0.96); ctx.lineTo(w * 0.31, h * 0.96);
    ctx.closePath(); ctx.fill();
    // Lapels
    ctx.fillStyle = '#272122';
    ctx.beginPath(); ctx.moveTo(w * 0.10, 0); ctx.lineTo(w * 0.36, 0); ctx.lineTo(w * 0.43, h * 0.54); ctx.lineTo(w * 0.30, h); ctx.lineTo(w * 0.05, h); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(w * 0.90, 0); ctx.lineTo(w * 0.64, 0); ctx.lineTo(w * 0.57, h * 0.54); ctx.lineTo(w * 0.70, h); ctx.lineTo(w * 0.95, h); ctx.closePath(); ctx.fill();
    // Gold trim + ink edge
    ctx.strokeStyle = '#d7a94f'; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(w * 0.36, 0); ctx.lineTo(w * 0.43, h * 0.54); ctx.lineTo(w * 0.30, h);
    ctx.moveTo(w * 0.64, 0); ctx.lineTo(w * 0.57, h * 0.54); ctx.lineTo(w * 0.70, h);
    ctx.stroke();
    // Double-breasted buttons
    for (const by of [0.56, 0.71, 0.85]) {
      for (const bx of [0.39, 0.61]) {
        ctx.fillStyle = '#ecc56c';
        ctx.beginPath(); ctx.arc(w * bx, h * by, 9, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#5f4318'; ctx.lineWidth = 2.5; ctx.stroke();
      }
    }
    // Cross strap
    ctx.strokeStyle = '#6f523b'; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(w * 0.06, h * 0.05); ctx.lineTo(w * 0.30, h * 0.42); ctx.stroke();
  });

  // Assassin dark layered leather tunic w/ crimson scarf & buckles
  const assnTunic = paint(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2c2934';
    ctx.fillRect(0, 0, w, h);
    const gr = ctx.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, 'rgba(0,0,0,0.28)');
    gr.addColorStop(0.5, 'rgba(190,210,255,0.08)');
    gr.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, w, h);
    // Subtle dark armor chest plates
    ctx.fillStyle = '#3a3646';
    ctx.beginPath(); ctx.roundRect(w * 0.14, h * 0.16, w * 0.72, h * 0.34, 22); ctx.fill();
    ctx.strokeStyle = '#191720'; ctx.lineWidth = 6; ctx.stroke();
    // Diagonal silver zipper / strap
    ctx.strokeStyle = '#a0a8bd'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(w * 0.22, h * 0.06); ctx.lineTo(w * 0.78, h * 0.90); ctx.stroke();
    // Crimson collar sash
    ctx.fillStyle = '#a82838';
    ctx.beginPath(); ctx.moveTo(w * 0.18, 0); ctx.lineTo(w * 0.82, 0); ctx.lineTo(w * 0.68, h * 0.20); ctx.lineTo(w * 0.32, h * 0.20); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#5a121b'; ctx.lineWidth = 4; ctx.stroke();
    // Twin buckle straps
    ctx.fillStyle = '#1d1a22';
    ctx.fillRect(w * 0.10, h * 0.58, w * 0.80, 26);
    ctx.fillRect(w * 0.10, h * 0.72, w * 0.80, 24);
    ctx.strokeStyle = '#9aa4b8'; ctx.lineWidth = 5;
    ctx.strokeRect(w * 0.44, h * 0.57, w * 0.12, 32);
    ctx.strokeRect(w * 0.36, h * 0.71, w * 0.10, 28);
  });

  return { groundMap, groundBump, tentMap, heroCoat, assnTunic };
}

function loadTex(url) {
  const t = new THREE.TextureLoader().load(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Sky dome on NOINK layer so it never triggers ink outlines */
function buildSky() {
  const skyGeo = new THREE.SphereGeometry(145, 28, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x162844) },
      midColor: { value: new THREE.Color(0x314f73) },
      horizonColor: { value: new THREE.Color(0x527494) },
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
      uniform vec3 topColor, midColor, horizonColor;
      varying vec3 vWorld;
      void main() {
        float h = clamp(normalize(vWorld).y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.28, h));
        col = mix(col, topColor, smoothstep(0.28, 0.86, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const g = new THREE.Group();
  const dome = new THREE.Mesh(skyGeo, skyMat);
  dome.layers.set(NOINK);
  g.add(dome);

  // HDR-boosted glowing moon (triggers soft bloom halo!)
  const moon = new THREE.Mesh(new THREE.SphereGeometry(7.2, 24, 24), glowing('#f2f6ff', 1.45));
  moon.position.set(17, 36, -70);
  moon.layers.set(NOINK);
  g.add(moon);

  const r = rng(108);
  const pts = [];
  for (let i = 0; i < 190; i++) {
    const th = r() * TAU;
    const ph = r() * Math.PI * 0.42;
    const rad = 118;
    pts.push(Math.sin(ph) * Math.cos(th) * rad, Math.cos(ph) * rad + 8, Math.sin(ph) * Math.sin(th) * rad);
  }
  const sGeo = new THREE.BufferGeometry();
  sGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const stars = new THREE.Points(sGeo, new THREE.PointsMaterial({ color: 0xe6f0ff, size: 0.72, transparent: true, opacity: 0.8 }));
  stars.layers.set(NOINK);
  g.add(stars);
  return g;
}

function buildTent(tentMap, scale = 1.0) {
  const g = new THREE.Group();
  const tentMat = plastic('#ffffff', { map: tentMap, rough: 0.72, side: THREE.DoubleSide, vertexColors: true });
  const wallGeo = shaded(new THREE.CylinderGeometry(4.2, 4.45, 4.6, 16, 1, true), 0.24);
  const wall = add(g, wallGeo, tentMat, 0, 2.3, 0);
  wall.castShadow = true;

  // Interior shadow opening cleanly recessed (never blocks characters outside!)
  add(g, block(2.0, 3.5, 0.25, { r: 0.05 }), '#0f131f', 0, 1.75, 4.02);
  add(g, block(0.95, 3.7, 0.22, { r: 0.08 }), '#e8e2d8', -1.38, 1.85, 4.18, 0, 0, 5);
  add(g, block(0.95, 3.7, 0.22, { r: 0.08 }), '#e8e2d8', 1.38, 1.85, 4.18, 0, 0, -5);

  const roofGeo = shaded(new THREE.ConeGeometry(4.95, 4.65, 16, 1, true), 0.20);
  add(g, roofGeo, tentMat, 0, 6.75, 0);

  const gold = plastic('#d8ac4e', { rough: 0.30, metal: 0.72 });
  const rim = new THREE.Mesh(shaded(new THREE.TorusGeometry(4.82, 0.16, 10, 28), 0.14), gold);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 4.60;
  g.add(rim);
  add(g, ball(0.30), gold, 0, 9.15, 0);
  add(g, tube(0.09, 1.65), gold, 0, 9.92, 0);

  const flag = add(g, block(1.75, 0.85, 0.08, { r: 0.03 }), '#24478e', 0.88, 10.22, 0);
  g.scale.setScalar(scale);
  return { group: g, flag };
}

function buildPineTree(height = 15, col = '#2a4a36') {
  const g = new THREE.Group();
  add(g, tube(0.56, height * 0.42, { top: 0.34, seg: 8 }), '#4d392b', 0, height * 0.21, 0);
  const tiers = 5;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const rad = (1.0 - t * 0.66) * (height * 0.27);
    const h = height * 0.29;
    const cone = shaded(new THREE.ConeGeometry(rad, h, 9), 0.28);
    add(g, cone, plastic(col, { rough: 0.82 }), 0, height * 0.28 + t * height * 0.56, 0, 0, i * 28, 0);
  }
  return g;
}

function buildLeafyTree(scale = 1.0, seed = 1) {
  const r = rng(seed);
  const g = new THREE.Group();
  add(g, tube(0.68, 6.2, { top: 0.42, seg: 9 }), '#533e2f', 0, 3.1, 0);
  const cols = ['#38643c', '#457644', '#2e5435', '#51814a'];
  for (let i = 0; i < 6; i++) {
    const s = 2.0 + r() * 0.85;
    add(
      g,
      ball(s, { segW: 12, segH: 10, shade: 0.28 }),
      plastic(cols[i % cols.length], { rough: 0.82 }),
      (r() - 0.5) * 3.4,
      6.4 + r() * 2.3,
      (r() - 0.5) * 2.9
    );
  }
  g.scale.setScalar(scale);
  return g;
}

function buildLantern(height = 7.6) {
  const g = new THREE.Group();
  add(g, block(0.42, height, 0.42, { r: 0.08 }), '#4c3526', 0, height / 2, 0);
  add(g, block(1.55, 0.26, 0.26, { r: 0.06 }), '#4c3526', 0.65, height - 0.35, 0);
  add(g, block(0.64, 0.84, 0.64, { r: 0.10 }), glowing('#ffd076', 1.75), 1.25, height - 0.96, 0, 0, 0, 0, NOINK);
  const pt = new THREE.PointLight(0xffb45c, 24, 22, 1.7);
  pt.position.set(1.25, height - 0.96, 0);
  g.add(pt);
  return g;
}

function buildBanner() {
  const g = new THREE.Group();
  add(g, tube(0.11, 9.8, { top: 0.09 }), '#3d2d25', 0, 4.9, 0);
  add(g, tube(0.08, 2.25), plastic('#d9ae4e', { rough: 0.3, metal: 0.72 }), 0, 9.0, 0, 0, 0, 90);
  add(g, block(1.72, 4.45, 0.10, { r: 0.04 }), '#252950', 0, 6.72, 0.10);
  add(g, block(1.74, 0.26, 0.12, { r: 0.03 }), plastic('#d9ae4e', { rough: 0.3, metal: 0.72 }), 0, 4.65, 0.12);
  return g;
}

function makeCircle(texMain, texInner, size, tintHex, coreHex) {
  const g = new THREE.Group();
  const cMain = new THREE.Color(tintHex).multiplyScalar(1.32); // HDR bloom trigger!
  const mOuter = new THREE.MeshBasicMaterial({
    map: texMain, color: cMain, transparent: true, opacity: 0.95,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const outer = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mOuter);
  outer.layers.set(NOINK);
  g.add(outer);

  const mInner = new THREE.MeshBasicMaterial({
    map: texInner, color: new THREE.Color(0xffffff).multiplyScalar(1.25), transparent: true, opacity: 0.72,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(size * 0.68, size * 0.68), mInner);
  inner.position.z = 0.04;
  inner.layers.set(NOINK);
  g.add(inner);

  const coreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(coreHex).multiplyScalar(1.65), transparent: true, opacity: 0.0,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const core = new THREE.Mesh(new THREE.SphereGeometry(size * 0.10, 10, 10), coreMat);
  core.position.z = 0.08;
  core.layers.set(NOINK);
  g.add(core);

  return { group: g, outer, inner, core, outerMat: mOuter, innerMat: mInner, coreMat };
}

function buildTornado() {
  const g = new THREE.Group();
  const colors = [0x88fff6, 0x5ae2ff, 0xa8fff8, 0x3ec8ff, 0xd8ffff, 0x76f2ff];
  for (let i = 0; i < 6; i++) {
    const pts = [];
    const phase = (i / 6) * TAU;
    const turns = 2.6 + (i % 2) * 0.5;
    for (let k = 0; k <= 44; k++) {
      const t = k / 44;
      const y = t * 11.6;
      const rad = 1.65 + t * 3.8 + Math.sin(t * 9 + i) * 0.25;
      const a = phase + t * TAU * turns;
      pts.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad));
    }
    const mesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.11 + (i % 2) * 0.04, 6, false),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(colors[i]).multiplyScalar(1.45),
        transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    mesh.layers.set(NOINK);
    g.add(mesh);
  }
  const haze = new THREE.Mesh(
    new THREE.CylinderGeometry(5.1, 1.5, 11.2, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0x3ed5ff, transparent: true, opacity: 0.10,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    })
  );
  haze.position.y = 5.6;
  haze.layers.set(NOINK);
  g.add(haze);
  g.visible = false;
  return { group: g };
}

function buildLightning() {
  const g = new THREE.Group();
  const makeBolt = (off, radius, hex, op) => {
    const pts = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const x = i === 0 || i === 12 ? 0 : Math.sin(i * 4.7 + off) * 0.85;
      const z = i === 0 || i === 12 ? 0 : Math.cos(i * 3.3 + off) * 0.55;
      pts.push(new THREE.Vector3(x, (1 - t) * 14.0, z));
    }
    const m = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, radius, 6, false),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(hex).multiplyScalar(1.85),
        transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    m.layers.set(NOINK);
    return m;
  };
  g.add(makeBolt(0, 0.24, 0xffffff, 0.98), makeBolt(0, 0.58, 0xc77dff, 0.65), makeBolt(2.1, 0.14, 0xe0aaff, 0.85), makeBolt(4.3, 0.12, 0xb86bff, 0.72));
  g.visible = false;
  return g;
}

function buildEarthPillar() {
  const g = new THREE.Group();
  const rockA = plastic('#9e7c5f', { rough: 0.90 });
  const rockB = plastic('#6d523e', { rough: 0.94 });
  const specs = [
    [0, 0, 1.35, 1.65, 7.2], [-1.15, 0.55, 0.85, 1.05, 6.4], [1.15, 0.50, 0.82, 1.08, 6.1],
    [-0.70, -1.05, 0.88, 1.12, 6.7], [0.75, -1.0, 0.78, 1.0, 5.8], [-1.65, -0.35, 0.65, 0.85, 4.9],
    [1.65, -0.35, 0.68, 0.90, 5.2], [0.05, 1.15, 0.75, 0.98, 5.6],
  ];
  specs.forEach(([x, z, rt, rb, h], i) => {
    add(g, tube(rb, h, { top: rt, seg: 6, shade: 0.28 }), i % 2 === 0 ? rockA : rockB, x, h / 2 - 0.5, z, z * 3, i * 40, -x * 3);
  });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    add(g, ball(0.45 + (i % 3) * 0.14, { segW: 6, segH: 5, shade: 0.26 }), rockA, Math.cos(a) * 2.5, 0.4 + (i % 3) * 0.45, Math.sin(a) * 2.5);
  }
  g.visible = false;
  return g;
}

export function buildWorld(scene, tex) {
  scene.fog = new THREE.FogExp2(0x314a66, 0.015);
  scene.add(buildSky());

  // Staged transparent VFX PNGs
  const texGold = loadTex('../v1_arcane_climax/assets/tex/circle_gold.png');
  const texCyan = loadTex('../v1_arcane_climax/assets/tex/circle_cyan.png');
  const texViolet = loadTex('../v1_arcane_climax/assets/tex/circle_violet.png');
  const texOrig = loadTex('../v1_arcane_climax/assets/tex/circle_orig.png');
  const texCrack = loadTex('../v1_arcane_climax/assets/tex/ground_crack_orange.png');
  const texSparkle = loadTex('../v1_arcane_climax/assets/tex/sparkle.png');

  // Ground plane
  const groundMat = new THREE.MeshStandardMaterial({
    map: tex.groundMap, bumpMap: tex.groundBump, bumpScale: 0.26, roughness: 0.92, metalness: 0.02,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(150, 150), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const spellLight = new THREE.PointLight(0xffd27a, 0, 34, 1.6);
  spellLight.position.set(0, 5, 1);
  scene.add(spellLight);

  // Striped medieval tents (angled cleanly so doorways never obscure characters!)
  const flags = [];
  for (const tp of [
    { pos: [-11.5, 0, -14.8], rot: 22, s: 1.06 },
    { pos: [11.0, 0, -16.8], rot: -26, s: 1.15 },
    { pos: [-2.8, 0, -24.5], rot: 8, s: 0.94 },
    { pos: [-17.2, 0, 2.2], rot: 108, s: 1.08 }, // Shot 11-12 crash tent angled clear!
  ]) {
    const t = buildTent(tex.tentMap, tp.s);
    t.group.position.set(...tp.pos);
    t.group.rotation.y = tp.rot * D;
    scene.add(t.group);
    flags.push(t.flag);
  }

  const b1 = buildBanner(); b1.position.set(-6.8, 0, -7.2); scene.add(b1);
  const b2 = buildBanner(); b2.position.set(6.8, 0, -7.2); scene.add(b2);
  const lp1 = buildLantern(7.8); lp1.position.set(-8.6, 0, -2.5); scene.add(lp1);
  const lp2 = buildLantern(7.6); lp2.position.set(9.2, 0, -4.0); lp2.rotation.y = Math.PI; scene.add(lp2);

  // Fallen logs & broken blue staff props
  add(scene, tube(0.45, 5.2, { top: 0.42, seg: 10 }), '#5e3f2c', -11.2, 0.36, 6.2, 0, 20, 90);
  add(scene, tube(0.40, 4.2, { top: 0.38, seg: 10 }), '#5e3f2c', 5.8, 0.32, 3.6, 0, -28, 90);
  const staffMat = plastic('#3c78d8', { rough: 0.28, metal: 0.52 });
  for (const [x, z, ry, len] of [[-1.6, 2.2, 18, 1.8], [2.4, 1.8, -24, 1.5], [-0.5, 3.2, 68, 1.3]]) {
    add(scene, tube(0.09, len, { seg: 8 }), staffMat, x, 0.10, z, 0, ry, 90);
  }

  // Dense AO forest framing
  const r = rng(42);
  for (let i = 0; i < 44; i++) {
    const a = (i / 44) * TAU;
    const dist = 20 + r() * 28;
    const x = Math.cos(a) * dist;
    const z = Math.sin(a) * dist;
    if (z > 9 && Math.abs(x) < 13) continue;
    const tree = i % 3 === 0 ? buildPineTree(14 + r() * 14, ['#284836', '#31543d', '#223a2c'][i % 3]) : buildLeafyTree(0.9 + r() * 0.72, i * 17 + 5);
    tree.position.set(x, 0, z);
    scene.add(tree);
  }

  // Ambient floating firefly/dust motes on NOINK layer
  const dust = [];
  for (let i = 0; i < 24; i++) {
    const m = add(scene, ball(0.07 + r() * 0.05, { segW: 6, segH: 6 }), glowing(i % 2 === 0 ? '#a8e4ff' : '#ffe39a', 1.35), (r() - 0.5) * 20, 1.5 + r() * 8, (r() - 0.5) * 16 - 2, 0, 0, 0, NOINK);
    dust.push({ m, bx: m.position.x, by: m.position.y, bz: m.position.z, sp: 0.7 + r() * 1.1, ph: r() * TAU });
  }

  // ===== VFX ARSENAL (ALL on NOINK layer so outlines NEVER box around magic circles!) =====
  const groundCrack = new THREE.Mesh(
    new THREE.PlaneGeometry(11.8, 11.8),
    new THREE.MeshBasicMaterial({ map: texCrack, color: new THREE.Color(0xff9438).multiplyScalar(1.45), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  groundCrack.rotation.x = -Math.PI / 2; groundCrack.position.set(0, 0.05, 0.5); groundCrack.layers.set(NOINK);
  scene.add(groundCrack);

  const floorRune = new THREE.Mesh(
    new THREE.PlaneGeometry(9.4, 9.4),
    new THREE.MeshBasicMaterial({ map: texGold, color: new THREE.Color(0xffd070).multiplyScalar(1.4), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  floorRune.rotation.x = -Math.PI / 2; floorRune.position.set(0, 0.07, 0); floorRune.layers.set(NOINK);
  scene.add(floorRune);

  const rockChunks = [];
  const rockGeo = ball(0.45, { segW: 6, segH: 5, shade: 0.25 });
  const rockMat = plastic('#7c6352', { rough: 0.90 });
  for (let i = 0; i < 22; i++) {
    const m = add(scene, rockGeo, rockMat, 0, 0, 0);
    const sc = 0.55 + r() * 1.05;
    m.scale.set(sc, sc * 0.8, sc * 0.9);
    m.visible = false;
    rockChunks.push({ mesh: m, angle: (i / 22) * TAU + r() * 0.25, speed: 2.2 + r() * 3.8, vy: 4.5 + r() * 4.5, rs: [r() * 5, r() * 5, r() * 5] });
  }

  // 4x4 16-circle symmetrical wall
  const arrayGroup = group(scene);
  const circles16 = [];
  const shards16 = [];
  const tList = [texGold, texCyan, texViolet, texOrig];
  const cList = [0xffcf78, 0x78e6ff, 0xd096ff, 0xffd890];
  const coreList = [0xffe7a8, 0x9ef0ff, 0xe8c4ff, 0xfff0c0];
  const shardGeo = block(0.28, 0.72, 0.28, { r: 0.05 });
  const shardMat = glowing('#88dcff', 1.45);
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const idx = row * 4 + col;
      const x = (col - 1.5) * 3.10;
      const y = 4.2 + row * 2.95;
      const z = -3.8 - Math.abs(col - 1.5) * 0.45;
      const ci = makeCircle(tList[idx % 4], tList[(idx + 1) % 4], 4.4, cList[idx % 4], coreList[idx % 4]);
      ci.outerMat.opacity = 0.88; ci.innerMat.opacity = 0.56;
      ci.group.position.set(x, y, z);
      arrayGroup.add(ci.group);
      circles16.push({ ...ci, idx, row, col });
      const sh = add(arrayGroup, shardGeo, shardMat, x, y, z + 0.55, 0, 0, 0, NOINK);
      shards16.push(sh);
    }
  }
  arrayGroup.visible = false;

  const barrierGroup = group(scene);
  const barrierMain = makeCircle(texGold, texCyan, 5.5, 0xffd27a, 0xffffff);
  const barrierSub1 = makeCircle(texCyan, texGold, 3.8, 0x82eaff, 0xffffff); barrierSub1.group.position.set(-2.2, 1.5, -0.4);
  const barrierSub2 = makeCircle(texViolet, texGold, 3.6, 0xc8a4ff, 0xffffff); barrierSub2.group.position.set(2.3, 1.2, -0.5);
  barrierGroup.add(barrierMain.group, barrierSub1.group, barrierSub2.group);
  barrierGroup.visible = false;

  const surpriseCircle = makeCircle(texGold, texCyan, 5.3, 0xffcb6e, 0x99eeff);
  surpriseCircle.group.visible = false; scene.add(surpriseCircle.group);

  const overheadCircle = makeCircle(texCyan, texViolet, 6.4, 0x8cc8ff, 0xe8d0ff);
  overheadCircle.group.rotation.x = Math.PI / 2; overheadCircle.group.position.set(0, 14.0, 0);
  overheadCircle.group.visible = false; scene.add(overheadCircle.group);

  const lightningBolt = buildLightning(); scene.add(lightningBolt);
  const earthPillar = buildEarthPillar(); scene.add(earthPillar);
  const tornado = buildTornado(); scene.add(tornado.group);

  const blastSphere = new THREE.Mesh(
    new THREE.SphereGeometry(1.0, 28, 20),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(0xffc95e).multiplyScalar(1.65) },
        uOpacity: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vN, vV;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec3 vN, vV;
        void main() {
          float fres = pow(1.0 - max(dot(vN, vV), 0.0), 2.3);
          float alpha = uOpacity * (0.10 + 0.90 * fres);
          gl_FragColor = vec4(uColor * (0.5 + 1.1 * fres), alpha);
        }
      `,
    })
  );
  blastSphere.layers.set(NOINK); scene.add(blastSphere);

  const dashLines = group(scene);
  const dashMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff5e5e).multiplyScalar(1.5), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 8; i++) {
    const l = add(dashLines, block(16, 0.09 + (i % 2) * 0.05, 0.09, { r: 0.02 }), dashMat, 0, 1.2 + i * 0.62, 1.8 - (i % 3) * 1.4, 0, 0, i % 2 === 0 ? 3.5 : -3.5, NOINK);
    l.castShadow = false;
  }
  dashLines.visible = false;

  const sparkles = [];
  for (let i = 0; i < 18; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: texSparkle, color: new THREE.Color(i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xffe49e : 0x99ecff).multiplyScalar(1.55),
      transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    sp.visible = false; sp.layers.set(NOINK); scene.add(sp); sparkles.push(sp);
  }

  return {
    flags, dust, spellLight, groundCrack, floorRune, rockChunks,
    arrayGroup, circles16, shards16, barrierGroup, barrierMain, barrierSub1, barrierSub2,
    surpriseCircle, overheadCircle, lightningBolt, earthPillar, tornado,
    blastSphere, dashLines, sparkles,
  };
}
