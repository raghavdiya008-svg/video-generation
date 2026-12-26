/**
 * Outline-Free Stylized 3D Golden-Hour Street-Diner World (Three.js WebGL).
 * Zero black outlines on ANY 3D object, building, window, plank, railing, curb, prop, or plant!
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  createBoardwalkPBR,
  createAsphaltPBR,
  createTerracottaBrickPBR,
  createConcretePBR,
  createVolumetricCloudTex,
  createChalkboardTex,
  createWovenUmbrellaPBR,
  createBrushedChromePBR,
  createStuccoPBR,
  createTerracottaClayPBR,
  createPaintedWoodPBR,
  createContactAOTex,
  createGlowTex,
} from './textures_pbr.js';

function addContactAO(parent, aoTex, rx, rz, y = 0.006, opacity = 0.52) {
  const ao = new THREE.Mesh(
    new THREE.PlaneGeometry(rx, rz),
    new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity, depthWrite: false })
  );
  ao.rotation.x = -Math.PI / 2;
  ao.position.y = y;
  parent.add(ao);
}

function buildSculptedCafeTable(metalMat, topMat, aoTex, addProps = false) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.06, 20), metalMat);
  base.position.y = 0.03; g.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.92, 12), metalMat);
  stem.position.y = 0.49; stem.castShadow = true; g.add(stem);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.07, 24), topMat);
  top.position.y = 0.96; top.castShadow = true; top.receiveShadow = true; g.add(top);
  // Subtle chrome rim band around table edge
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.018, 10, 28), metalMat);
  rim.rotation.x = Math.PI / 2; rim.position.y = 0.96; g.add(rim);
  if (addProps) {
    // Miniature ceramic coffee mug + saucer + napkin holder
    const cer = new THREE.MeshPhysicalMaterial({ color: 0xf4ead8, roughness: 0.25, clearcoat: 0.65, envMapIntensity: 0.8 });
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.02, 14), cer);
    saucer.position.set(0.16, 1.005, 0.08); g.add(saucer);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.052, 0.11, 14), cer);
    cup.position.set(0.16, 1.06, 0.08); cup.castShadow = true; g.add(cup);
    const nap = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.13, 0.05, 2, 0.015), metalMat);
    nap.position.set(-0.14, 1.06, -0.06); nap.rotation.y = 0.4; nap.castShadow = true; g.add(nap);
  }
  addContactAO(g, aoTex, 0.96, 0.96, 0.008, 0.48);
  return g;
}

function buildSculptedCafeChair(metalMat, woodMat, aoTex) {
  const g = new THREE.Group();
  const seat = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.06, 0.52, 2, 0.02), woodMat);
  seat.position.y = 0.56; seat.castShadow = true; seat.receiveShadow = true; g.add(seat);
  const legGeo = new THREE.CylinderGeometry(0.025, 0.022, 0.56, 8);
  for (const [lx, lz] of [[-0.22, -0.20], [0.22, -0.20], [-0.22, 0.20], [0.22, 0.20]]) {
    const leg = new THREE.Mesh(legGeo, metalMat);
    leg.position.set(lx, 0.28, lz); leg.castShadow = true; g.add(leg);
  }
  const backPostGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.62, 8);
  for (const lx of [-0.22, 0.22]) {
    const bp = new THREE.Mesh(backPostGeo, metalMat);
    bp.position.set(lx, 0.87, -0.22); bp.rotation.x = -0.08; g.add(bp);
  }
  const slat = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.16, 0.05, 2, 0.02), woodMat);
  slat.position.set(0, 1.02, -0.24); slat.castShadow = true; g.add(slat);
  addContactAO(g, aoTex, 0.82, 0.78, 0.008, 0.42);
  return g;
}

/** Multi-leaf sculpted terracotta potted plant (wheel-thrown clay PBR + contact AO!) */
function buildTerracottaPlant(scale = 1.0, clayPBR, aoTex) {
  const g = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ ...clayPBR, roughness: 0.90, envMapIntensity: 0.42 });
  const rimMat = new THREE.MeshStandardMaterial({ ...clayPBR, color: 0xffe4d0, roughness: 0.82, envMapIntensity: 0.48 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.30, 0.62, 22), potMat);
  pot.position.y = 0.31; pot.castShadow = true; pot.receiveShadow = true; g.add(pot);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.44, 0.14, 22), rimMat);
  rim.position.y = 0.58; rim.castShadow = true; g.add(rim);
  const soil = new THREE.Mesh(new THREE.CircleGeometry(0.38, 16), new THREE.MeshStandardMaterial({ color: 0x452d1d, roughness: 0.95 }));
  soil.rotation.x = -Math.PI / 2; soil.position.y = 0.62; g.add(soil);

  // Curved tapered botanical leaf shape with subtle waxy clearcoat sheen
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.24, 0.28, 0.0, 0.72);
  leafShape.quadraticCurveTo(-0.24, 0.28, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 8);
  const greens = [0x4c8a47, 0x5da054, 0x3d7339, 0x6eb562, 0x528f4d];

  for (let i = 0; i < 11; i++) {
    const ring = i < 6 ? 0 : 1;
    const a = (i / (ring ? 5 : 6)) * Math.PI * 2 + ring * 0.45;
    const mat = new THREE.MeshPhysicalMaterial({ color: greens[i % greens.length], roughness: 0.58, clearcoat: 0.22, clearcoatRoughness: 0.52, side: THREE.DoubleSide });
    const leaf = new THREE.Mesh(leafGeo, mat);
    leaf.position.set(Math.cos(a) * (ring ? 0.06 : 0.14), 0.60, Math.sin(a) * (ring ? 0.06 : 0.14));
    leaf.rotation.order = 'YXZ';
    leaf.rotation.y = -a + Math.PI / 2;
    leaf.rotation.x = ring ? 0.36 : 0.72;
    leaf.scale.setScalar(ring ? 0.88 : 1.04);
    leaf.castShadow = true;
    g.add(leaf);
  }
  addContactAO(g, aoTex, 0.92, 0.92, 0.008, 0.52);
  g.scale.setScalar(scale);
  return g;
}

/** Wooden A-frame chalkboard menu sign near far diner corner */
function buildAFrameSign(woodMat, aoTex) {
  const g = new THREE.Group();
  const boardMat = new THREE.MeshStandardMaterial({ map: createChalkboardTex(), roughness: 0.88 });
  for (const side of [-1, 1]) {
    const panel = new THREE.Group();
    const frame = new THREE.Mesh(new RoundedBoxGeometry(0.82, 1.18, 0.06, 2, 0.02), woodMat);
    frame.castShadow = true; panel.add(frame);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.00), boardMat);
    face.position.z = 0.032; panel.add(face);
    panel.position.set(0, 0.56, side * 0.16);
    panel.rotation.x = side * 0.22;
    if (side < 0) panel.rotation.y = Math.PI;
    g.add(panel);
  }
  addContactAO(g, aoTex, 1.05, 0.78, 0.008, 0.45);
  return g;
}

export function buildWorld3D(scene) {
  const glowWarm = createGlowTex('255,232,165');
  const glowTeal = createGlowTex('95,235,245');
  const aoTex = createContactAOTex();
  const chromePBR = createBrushedChromePBR([2.4, 1.0], [234, 226, 212]);
  const stuccoCreamPBR = createStuccoPBR([2.6, 1.8], [224, 210, 186], 162);
  const stuccoTrimPBR = createStuccoPBR([2.0, 1.2], [238, 226, 204], 150);
  const clayPBR = createTerracottaClayPBR([190, 108, 66]);
  const chairWoodPBR = createPaintedWoodPBR([158, 102, 58], [1, 1]);
  const deckLipWoodPBR = createPaintedWoodPBR([128, 82, 42], [2.4, 0.5]);
  const umbPBR = createWovenUmbrellaPBR();

  // ====== 1. GOLDEN-HOUR SKY DOME (Rich Turquoise-Teal -> Hazy Cream-Gold!) ======
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.32, 0.24, -1.0).normalize() },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      varying vec3 vDir;
      void main() {
        float h = clamp(vDir.y, 0.0, 1.0);
        // Rich vivid turquoise-blue upper sky (#268BA3) grading smoothly down into warm golden cream-amber!
        vec3 zenith = vec3(0.03, 0.34, 0.52);
        vec3 mid    = vec3(0.09, 0.51, 0.64);  // vivid #268BA3 feel post-ACES
        vec3 horiz  = vec3(0.98, 0.84, 0.50);
        vec3 col = mix(horiz, mid, smoothstep(0.03, 0.21, h));
        col = mix(col, zenith, smoothstep(0.20, 0.44, h));
        float sunAmt = max(dot(normalize(vDir), uSunDir), 0.0);
        col += vec3(1.0, 0.86, 0.50) * pow(sunAmt, 22.0) * 0.48;
        col += vec3(1.0, 0.94, 0.76) * pow(sunAmt, 96.0) * 0.55;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(115, 36, 22), skyMat));

  // Soft layered volumetric clouds (bright sunlit tops, cool blue-grey undersides!)
  const cloudTex = createVolumetricCloudTex();
  const clouds = [];
  for (const [cx, cy, cz, sx, sy, op] of [
    [-12.5, 16.5, -46, 22, 11, 0.95],
    [13.8, 13.8, -50, 26, 13, 0.92],
    [-1.5, 22.8, -56, 18, 9, 0.72],
  ]) {
    const cl = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudTex, transparent: true, opacity: op, depthWrite: false, fog: false }));
    cl.position.set(cx, cy, cz); cl.scale.set(sx, sy, 1);
    scene.add(cl); clouds.push(cl);
  }

  // Soft radial golden glow behind building gap (ZERO clipped vertical white strip!) + 4 wide soft god-ray beams!
  const sunPos = new THREE.Vector3(5.2, 8.0, -36);
  const sunCore = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowWarm, color: 0xffe49c, transparent: true, opacity: 0.46, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  sunCore.position.copy(sunPos); sunCore.scale.set(26, 26, 1); scene.add(sunCore);

  const godRays = new THREE.Group();
  const rayMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uColor: { value: new THREE.Color(0xffe7a4) } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: `
      uniform vec3 uColor; varying vec2 vUv;
      void main() {
        float edge = sin(vUv.x * 3.14159);
        float len = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.16, vUv.y);
        gl_FragColor = vec4(uColor, pow(edge, 2.3) * len * 0.058);
      }
    `,
  });
  // Soft wide low-opacity diagonal rays radiating down-left from behind upper-right building gap ACROSS diner roof & behind characters
  for (const [ang, w, l, rz] of [
    [-0.78, 3.6, 22, -6.5],
    [-0.56, 4.4, 24, -4.8],
    [-0.36, 4.0, 22, -3.5],
    [-0.16, 3.2, 20, -2.8],
  ]) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(w, l), rayMat);
    r.position.set(3.4 - Math.sin(ang) * 5.2, 6.9 - Math.cos(ang) * 4.4, rz);
    r.rotation.z = ang;
    r.renderOrder = 2;
    godRays.add(r);
  }
  scene.add(godRays);

  // ====== 2. ASPHALT (Smooth sunlit fine-grain + warm grazing sheen!), CURB & WOOD DECK ======
  const asphaltMat = new THREE.MeshStandardMaterial({
    ...createAsphaltPBR([5, 4]),
    normalScale: new THREE.Vector2(0.32, 0.32),
    roughness: 0.92,
    metalness: 0.04,
  });
  const street = new THREE.Mesh(new THREE.PlaneGeometry(54, 42), asphaltMat);
  street.rotation.x = -Math.PI / 2; street.receiveShadow = true; scene.add(street);

  // Sidewalk pushed back slightly so a WIDE open asphalt lane sits cleanly between curb & boardwalk!
  const concreteMat = new THREE.MeshStandardMaterial({ ...createConcretePBR([4, 2]), roughness: 1.0 });
  const sidewalk = new THREE.Mesh(new RoundedBoxGeometry(30, 0.30, 5.2, 2, 0.04), concreteMat);
  sidewalk.position.set(-4.2, 0.15, -7.8); sidewalk.receiveShadow = true; scene.add(sidewalk);
  const curbLip = new THREE.Mesh(new RoundedBoxGeometry(30, 0.34, 0.42, 2, 0.06), new THREE.MeshStandardMaterial({ color: 0xd0c4b0, roughness: 0.86 }));
  curbLip.position.set(-4.2, 0.17, -5.15); curbLip.receiveShadow = true; curbLip.castShadow = true; scene.add(curbLip);

  // Foreground weathered wooden boardwalk deck — REAL INDIVIDUAL BEVELED PLANKS over dark sub-deck (top EXACTLY y=0.220!)
  const boardPBR = createBoardwalkPBR([1.8, 2.4], 6);
  const deckMat = new THREE.MeshPhysicalMaterial({
    map: boardPBR.map,
    normalMap: boardPBR.normalMap,
    normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: boardPBR.roughnessMap,
    roughness: 0.78,
    metalness: 0.06,
    clearcoat: 0.24,
    clearcoatRoughness: 0.42,
    envMapIntensity: 0.68,
  });
  const deckGroup = new THREE.Group();
  const subDeck = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.185, 14.0), new THREE.MeshStandardMaterial({ color: 0x3b2615, roughness: 0.95 }));
  subDeck.position.set(2.1, 0.0925, 1.5);
  subDeck.receiveShadow = true; subDeck.castShadow = true;
  deckGroup.add(subDeck);

  // 11 WIDE GOLDEN-HONEY beveled oak planks (matches target reference scale & rich amber sunlight!)
  const singlePlankPBR = createBoardwalkPBR([1.5, 0.42], 1);
  const plankMat = new THREE.MeshPhysicalMaterial({
    map: singlePlankPBR.map,
    normalMap: singlePlankPBR.normalMap,
    normalScale: new THREE.Vector2(1.20, 1.20),
    roughnessMap: singlePlankPBR.roughnessMap,
    color: 0xf0be78,
    roughness: 0.56,
    metalness: 0.06,
    clearcoat: 0.36,
    clearcoatRoughness: 0.32,
    envMapIntensity: 0.28,
  });
  const plankW = 9.0, plankGap = 0.042, plankCount = 11, pitch = 14.0 / plankCount;
  const plankGeo = new RoundedBoxGeometry(plankW, 0.056, pitch - plankGap, 2, 0.018);
  const plankIM = new THREE.InstancedMesh(plankGeo, plankMat, plankCount);
  plankIM.receiveShadow = true;
  plankIM.castShadow = false;
  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();
  for (let i = 0; i < plankCount; i++) {
    const z = -5.5 + (i + 0.5) * pitch;
    dummy.position.set(2.1, 0.220 - 0.028, z); // top face EXACTLY y = 0.220!
    dummy.updateMatrix();
    plankIM.setMatrixAt(i, dummy.matrix);
    // Subtle natural plank-to-plank golden-honey variation
    const tone = 0.90 + ((i * 53) % 13) / 13 * 0.18;
    tmpCol.setRGB(tone, tone * 0.95, tone * 0.86);
    plankIM.setColorAt(i, tmpCol);
  }
  plankIM.instanceMatrix.needsUpdate = true;
  if (plankIM.instanceColor) plankIM.instanceColor.needsUpdate = true;
  deckGroup.add(plankIM);

  const deckEdge = new THREE.Mesh(
    new RoundedBoxGeometry(0.30, 0.25, 14.0, 2, 0.04),
    new THREE.MeshPhysicalMaterial({ ...deckLipWoodPBR, roughness: 0.68, clearcoat: 0.16, envMapIntensity: 0.55 })
  );
  deckEdge.position.set(-2.42, 0.12, 1.5); deckEdge.receiveShadow = true;
  deckGroup.add(deckEdge);
  deckGroup.position.set(2.35, 0, 2.0);
  deckGroup.rotation.y = -0.44;
  scene.add(deckGroup);

  // Boardwalk metal pipe guardrail strictly BEHIND the barista casting CRISP PARALLEL DIAGONAL slat shadows onto planks!
  const railMat = new THREE.MeshPhysicalMaterial({ color: 0x565d63, metalness: 0.84, roughness: 0.26, clearcoat: 0.35, envMapIntensity: 0.78 });
  const railG = new THREE.Group();
  railG.position.set(2.85, 0.22, -1.05);
  railG.rotation.y = -0.44;
  const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 7.8, 14), railMat);
  topRail.rotation.x = Math.PI / 2; topRail.position.set(0, 1.48, -0.7); topRail.castShadow = true; railG.add(topRail);
  const botRail = topRail.clone(); botRail.position.y = 0.28; railG.add(botRail);
  for (let z = -4.5; z <= 3.1; z += 0.42) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.48, 10), railMat);
    post.position.set(0, 0.74, z); post.castShadow = true; railG.add(post);
  }
  scene.add(railG);

  // ====== 3. EXTRUDED BEVELED TERRACOTTA BRICK TOWNHOUSES (no outlines, recessed windows!) ======
  // Mild canvas blur (1.5px) on distant brick facades so foreground characters pop cleanly!
  const brickFarMat = new THREE.MeshStandardMaterial({ ...createTerracottaBrickPBR([2.0, 2.8], [198, 134, 92], 1.5), roughness: 0.92, envMapIntensity: 0.22 });
  const brickNearMat = new THREE.MeshStandardMaterial({ ...createTerracottaBrickPBR([2.2, 3.2], [186, 110, 72], 1.5), roughness: 0.88, envMapIntensity: 0.22 });
  const trimStone = new THREE.MeshStandardMaterial({ ...stuccoTrimPBR, roughness: 0.88, envMapIntensity: 0.42 });
  // Deep glossy dark brick window interiors catching REAL sunset HDRI sky reflections!
  const winGlass = new THREE.MeshPhysicalMaterial({ color: 0x0f1c26, roughness: 0.05, metalness: 0.88, clearcoat: 0.95, clearcoatRoughness: 0.05, envMapIntensity: 1.35 });
  const ironMat = new THREE.MeshPhysicalMaterial({ color: 0x3b3e42, metalness: 0.82, roughness: 0.32, envMapIntensity: 0.85 });

  function buildTownhouse(w, h, d, bMat, px, pz, ry, fireEscape = false) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.12), bMat);
    body.position.y = h / 2; body.receiveShadow = true; body.castShadow = false; // never block foreground sun!
    g.add(body);
    // Beveled cornice roof bands + rooftop parapet cap
    const corn1 = new THREE.Mesh(new RoundedBoxGeometry(w + 0.58, 0.55, d + 0.58, 2, 0.08), trimStone);
    corn1.position.y = h + 0.22; g.add(corn1);
    const corn2 = new THREE.Mesh(new RoundedBoxGeometry(w + 0.34, 0.28, d + 0.34, 2, 0.05), trimStone);
    corn2.position.y = h - 0.14; g.add(corn2);
    const cap = new THREE.Mesh(new RoundedBoxGeometry(w + 0.72, 0.16, d + 0.72, 2, 0.04), trimStone);
    cap.position.y = h + 0.54; g.add(cap);
    // Corner downspout drainpipe
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, h, 8), ironMat);
    pipe.position.set(-w / 2 + 0.14, h / 2, d / 2 + 0.10); g.add(pipe);

    // Recessed window bays with stone sills, surrounds, lintel hoods & mullions
    for (let row = 0; row < 2; row++) {
      for (const col of [-1, 1]) {
        const wy = h - 2.35 - row * 3.05;
        const wx = col * (w * 0.24);
        const surround = new THREE.Mesh(new RoundedBoxGeometry(1.36, 1.94, 0.14, 2, 0.04), trimStone);
        surround.position.set(wx, wy, d / 2 + 0.02); g.add(surround);
        const lintel = new THREE.Mesh(new RoundedBoxGeometry(1.62, 0.24, 0.30, 2, 0.04), trimStone);
        lintel.position.set(wx, wy + 1.04, d / 2 + 0.10); g.add(lintel);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.54, 0.08), winGlass);
        glass.position.set(wx, wy, d / 2 + 0.09); g.add(glass);
        const muntinH = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.08, 0.10), trimStone);
        muntinH.position.set(wx, wy + 0.06, d / 2 + 0.12); g.add(muntinH);
        const muntinV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.54, 0.10), trimStone);
        muntinV.position.set(wx, wy, d / 2 + 0.12); g.add(muntinV);
        const sill = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.20, 0.36, 2, 0.04), trimStone);
        sill.position.set(wx, wy - 1.00, d / 2 + 0.14); g.add(sill);
      }
    }
    if (fireEscape) {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 0.08, 0.92), ironMat);
      deck.position.set(-0.2, h - 6.35, d / 2 + 0.46); g.add(deck);
      const topB = new THREE.Mesh(new THREE.BoxGeometry(w * 0.68, 0.07, 0.07), ironMat);
      topB.position.set(-0.2, h - 5.42, d / 2 + 0.88); g.add(topB);
      for (let i = -5; i <= 5; i++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.94, 0.04), ironMat);
        b.position.set(-0.2 + i * 0.42, h - 5.88, d / 2 + 0.88); g.add(b);
      }
      // Subtle rooftop/wall AC unit micro-detail on right brick townhouse
      const acBox = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.62, 0.58, 2, 0.04), new THREE.MeshStandardMaterial({ ...chromePBR, color: 0xc2bcb0, roughness: 0.72 }));
      acBox.position.set(-1.75, h - 5.15, d / 2 + 0.32); g.add(acBox);
      const acVent = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.04), new THREE.MeshStandardMaterial({ color: 0x3a3e40, roughness: 0.85 }));
      acVent.position.set(-1.75, h - 5.15, d / 2 + 0.61); g.add(acVent);
    }
    g.position.set(px, 0, pz); g.rotation.y = ry;
    return g;
  }
  scene.add(buildTownhouse(6.8, 10.2, 5.4, brickFarMat, 1.85, -19.5, -0.18, false));
  scene.add(buildTownhouse(7.4, 12.2, 5.6, brickNearMat, 9.2, -15.6, -0.58, true));

  // ====== 4. RETRO ART-DECO DINER (Angled deeper for stronger leading-line alley + chunky ribbed neon fin!) ======
  const diner = new THREE.Group();
  diner.position.set(-4.85, 0.30, -10.75);
  diner.rotation.y = 0.54;

  const chromeMat = new THREE.MeshPhysicalMaterial({ ...chromePBR, metalness: 0.88, roughness: 0.24, clearcoat: 0.45, clearcoatRoughness: 0.16, envMapIntensity: 1.05 });
  const creamWall = new THREE.MeshStandardMaterial({ ...stuccoCreamPBR, roughness: 0.86, envMapIntensity: 0.18 });
  const tealNeon = new THREE.MeshStandardMaterial({ color: 0x45c8cf, emissive: 0x22aab5, emissiveIntensity: 1.65, roughness: 0.18 });
  const amberNeon = new THREE.MeshStandardMaterial({ color: 0xffb35c, emissive: 0xee8a32, emissiveIntensity: 1.45, roughness: 0.20 });
  const glassAmber = new THREE.MeshPhysicalMaterial({ color: 0x6b4728, emissive: 0xc27c2a, emissiveIntensity: 0.38, roughness: 0.10, metalness: 0.38, clearcoat: 0.85, clearcoatRoughness: 0.08, envMapIntensity: 1.1 });

  const dBase = new THREE.Mesh(new RoundedBoxGeometry(11.4, 3.85, 4.4, 3, 0.18), creamWall);
  dBase.position.y = 1.92; dBase.castShadow = true; dBase.receiveShadow = true; diner.add(dBase);
  // Cozy recessed amber diner window with wooden booth backs, counter bar & menu board (zero floating rects!)
  const dWin = new THREE.Mesh(new THREE.BoxGeometry(10.0, 1.88, 0.10), glassAmber);
  dWin.position.set(0, 2.06, 2.18); diner.add(dWin);
  // Continuous warm counter strip, red retro stools, booth backs & tiny condiment bottles inside diner window
  const dCounter = new THREE.Mesh(new RoundedBoxGeometry(9.8, 0.44, 0.26, 2, 0.04), new THREE.MeshStandardMaterial({ color: 0x5c3824, roughness: 0.65 }));
  dCounter.position.set(0, 1.34, 2.24); diner.add(dCounter);
  const stoolRed = new THREE.MeshPhysicalMaterial({ color: 0xb83c32, roughness: 0.34, clearcoat: 0.55 });
  const condRed = new THREE.MeshStandardMaterial({ color: 0xc23c2c, roughness: 0.45 });
  const condYel = new THREE.MeshStandardMaterial({ color: 0xe2b43c, roughness: 0.45 });
  for (const sx of [-3.8, -2.5, -0.6, 0.6, 2.5, 3.8]) {
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 0.14, 14), stoolRed);
    cushion.position.set(sx, 1.56, 2.22); diner.add(cushion);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.45, 8), chromeMat);
    pole.position.set(sx, 1.32, 2.22); diner.add(pole);
  }
  for (const cx of [-1.5, 1.5]) {
    const ketchup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.18, 10), condRed);
    ketchup.position.set(cx, 1.65, 2.24); diner.add(ketchup);
    const mustard = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.16, 10), condYel);
    mustard.position.set(cx + 0.12, 1.64, 2.24); diner.add(mustard);
  }
  const dMenuBack = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.30, 0.08), new THREE.MeshStandardMaterial({ color: 0x34261d, roughness: 0.85 }));
  dMenuBack.position.set(0, 2.78, 2.21); diner.add(dMenuBack);
  // Rounded hanging warm-glow pendant dome lamps (zero glowing sticks!)
  for (const bx of [-3.4, -1.1, 1.2, 3.5]) {
    const shade = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), new THREE.MeshStandardMaterial({ color: 0xd9a25c, roughness: 0.38, metalness: 0.4 }));
    shade.position.set(bx, 2.52, 2.28); diner.add(shade);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff5cc }));
    bulb.position.set(bx, 2.46, 2.28); diner.add(bulb);
    const lampHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowWarm, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false }));
    lampHalo.position.set(bx, 2.44, 2.34); lampHalo.scale.set(1.3, 1.3, 1); diner.add(lampHalo);
  }
  for (let x = -4.2; x <= 4.2; x += 2.1) {
    const mul = new THREE.Mesh(new RoundedBoxGeometry(0.16, 1.98, 0.22, 2, 0.03), chromeMat);
    mul.position.set(x, 2.08, 2.26); diner.add(mul);
  }
  // Ribbed beveled chrome/cream fascia overhang
  const fascia = new THREE.Mesh(new RoundedBoxGeometry(11.8, 0.92, 5.2, 3, 0.20), chromeMat);
  fascia.position.set(0, 3.96, 0.55); fascia.castShadow = true; diner.add(fascia);
  const ribTop = new THREE.Mesh(new RoundedBoxGeometry(12.0, 0.16, 5.3, 2, 0.06), chromeMat);
  ribTop.position.set(0, 4.38, 0.55); diner.add(ribTop);
  const bandT = new THREE.Mesh(new RoundedBoxGeometry(11.95, 0.18, 0.22, 2, 0.05), tealNeon);
  bandT.position.set(0, 3.74, 3.12); diner.add(bandT);
  const bandA = new THREE.Mesh(new RoundedBoxGeometry(11.95, 0.16, 0.22, 2, 0.05), amberNeon);
  bandA.position.set(0, 4.02, 3.12); diner.add(bandA);
  for (let x = -4.2; x <= 4.2; x += 2.1) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff5d0 }));
    bulb.position.set(x, 3.46, 2.65); diner.add(bulb);
  }
  const dinerGlowL = new THREE.PointLight(0xffb85c, 13, 12, 1.5); dinerGlowL.position.set(-2.2, 2.6, 3.8); diner.add(dinerGlowL);
  const dinerGlowR = new THREE.PointLight(0xffb85c, 13, 12, 1.5); dinerGlowR.position.set(2.2, 2.6, 3.8); diner.add(dinerGlowR);

  // CHUNKY ART-DECO VERTICAL RIBBED NEON ROOFTOP FIN (turquoise shell + cream rib + warm coral/amber glowing trim!)
  const finG = new THREE.Group();
  finG.position.set(0.65, 4.42, 0.45);
  const finShellMat = new THREE.MeshPhysicalMaterial({ color: 0x4cc7cf, metalness: 0.35, roughness: 0.24, clearcoat: 0.75, clearcoatRoughness: 0.12 });
  const finOuter = new THREE.Mesh(new RoundedBoxGeometry(2.15, 1.95, 1.45, 4, 0.55), finShellMat);
  finOuter.position.y = 0.88; finOuter.castShadow = true; finG.add(finOuter);
  const finMidCream = new THREE.Mesh(new RoundedBoxGeometry(1.58, 2.25, 1.62, 4, 0.48), chromeMat);
  finMidCream.position.y = 1.00; finG.add(finMidCream);
  const finCore = new THREE.Mesh(new RoundedBoxGeometry(0.95, 2.48, 1.78, 4, 0.36), finShellMat);
  finCore.position.y = 1.08; finG.add(finCore);
  // Glowing cyan & warm coral-amber neon edge bands hugging the ribbed fin
  for (const fx of [-1.06, 1.06]) {
    const tTube = new THREE.Mesh(new RoundedBoxGeometry(0.11, 1.78, 1.56, 2, 0.04), tealNeon);
    tTube.position.set(fx, 0.86, 0); finG.add(tTube);
  }
  for (const fx of [-0.52, 0.52]) {
    const aTube = new THREE.Mesh(new RoundedBoxGeometry(0.10, 2.15, 1.84, 2, 0.04), amberNeon);
    aTube.position.set(fx, 1.02, 0); finG.add(aTube);
  }
  const neonHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTeal, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false }));
  neonHalo.position.set(0, 1.15, 0.18); neonHalo.scale.set(5.4, 4.4, 1); finG.add(neonHalo);
  diner.add(finG);

  // Reality-glitch eerie GREEN TOWER landmark that snaps in briefly at t=19.50-19.86s!
  const greenTower = new THREE.Group();
  greenTower.position.set(0.65, 4.42, 0.45);
  const gMat = new THREE.MeshBasicMaterial({ color: 0x26ff82 });
  const gBody = new THREE.Mesh(new RoundedBoxGeometry(1.15, 4.4, 1.15, 3, 0.2), new THREE.MeshStandardMaterial({ color: 0x165e3a, emissive: 0x19d46e, emissiveIntensity: 1.8 }));
  gBody.position.y = 2.1; greenTower.add(gBody);
  const gSpire = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.0, 8), gMat);
  gSpire.position.y = 5.2; greenTower.add(gSpire);
  greenTower.visible = false;
  diner.add(greenTower);
  scene.add(diner);

  // Diner outdoor sculpted café tables/chairs, multi-leaf plants, A-frame chalkboard & patio railing (ALL seated flush at y=0.30!)
  const chairWood = new THREE.MeshPhysicalMaterial({ ...chairWoodPBR, roughness: 0.68, clearcoat: 0.18, envMapIntensity: 0.52 });
  const tblTop = new THREE.MeshPhysicalMaterial({ ...stuccoTrimPBR, color: 0xf4ead8, roughness: 0.38, clearcoat: 0.42, clearcoatRoughness: 0.25, envMapIntensity: 0.72 });

  const pt1 = buildTerracottaPlant(1.05, clayPBR, aoTex); pt1.position.set(-4.35, 0.30, -6.05); scene.add(pt1);
  const pt2 = buildTerracottaPlant(0.78, clayPBR, aoTex); pt2.position.set(0.28, 0.30, -6.65); scene.add(pt2);
  const pt3 = buildTerracottaPlant(0.92, clayPBR, aoTex); pt3.position.set(3.25, 0.22, -2.05); scene.add(pt3);

  const tbl1 = buildSculptedCafeTable(railMat, tblTop, aoTex, true); tbl1.position.set(-3.35, 0.30, -6.65); scene.add(tbl1);
  const ch1 = buildSculptedCafeChair(railMat, chairWood, aoTex); ch1.position.set(-4.05, 0.30, -6.55); ch1.rotation.y = 1.1; scene.add(ch1);
  const ch2 = buildSculptedCafeChair(railMat, chairWood, aoTex); ch2.position.set(-2.65, 0.30, -6.75); ch2.rotation.y = -1.6; scene.add(ch2);

  const tbl2 = buildSculptedCafeTable(railMat, tblTop, aoTex, true); tbl2.position.set(-0.25, 0.30, -7.05); scene.add(tbl2);
  const ch3 = buildSculptedCafeChair(railMat, chairWood, aoTex); ch3.position.set(-0.85, 0.30, -6.95); ch3.rotation.y = 1.2; scene.add(ch3);

  const aSign = buildAFrameSign(chairWood, aoTex); aSign.position.set(1.22, 0.30, -6.55); aSign.rotation.y = -0.35; scene.add(aSign);

  const dRail = new THREE.Group();
  const drTop = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 3.6, 10), railMat);
  drTop.rotation.z = Math.PI / 2; drTop.position.y = 1.05; dRail.add(drTop);
  for (const rx of [-1.7, -0.55, 0.55, 1.7]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.05, 8), railMat);
    p.position.set(rx, 0.525, 0); dRail.add(p);
  }
  dRail.position.set(-2.45, 0.30, -5.45); dRail.rotation.y = 0.02;
  scene.add(dRail);

  // Overhead sagging utility wires extending COMPLETELY PAST left & right viewport edges!
  const wireMat = new THREE.MeshBasicMaterial({ color: 0x453a30 });
  for (const wy of [8.2, 8.6]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-18, wy + 1.2, -14),
      new THREE.Vector3(-4, wy - 0.55, -13.5),
      new THREE.Vector3(6, wy - 0.85, -13),
      new THREE.Vector3(18, wy + 0.9, -12),
    ]);
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.028, 6, false), wireMat));
  }

  // Clean curved cream-and-tan striped scalloped café umbrella higher up in the right corner!
  const umbG = new THREE.Group();
  const umbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 5.2, 10), new THREE.MeshStandardMaterial({ color: 0x5e4028, roughness: 0.72 }));
  umbPole.position.y = 2.6; umbG.add(umbPole);
  const domePts = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    domePts.push(new THREE.Vector2(t * 2.45, 0.88 * Math.cos(t * Math.PI * 0.48)));
  }
  const umbMat = new THREE.MeshPhysicalMaterial({
    ...umbPBR,
    color: 0xe6d2b6,
    roughness: 0.90,
    sheen: 0.45,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0xffe9c2),
    envMapIntensity: 0.22,
    side: THREE.DoubleSide,
  });
  const umbCap = new THREE.Mesh(new THREE.LatheGeometry(domePts, 24), umbMat);
  umbCap.position.y = 4.65; umbCap.castShadow = false; umbG.add(umbCap);
  const valence = new THREE.Mesh(new THREE.CylinderGeometry(2.44, 2.46, 0.22, 24, 1, true), umbMat);
  valence.position.y = 4.58; umbG.add(valence);
  umbG.position.set(4.15, 0.22, -0.25); scene.add(umbG);

  const rightTable = buildSculptedCafeTable(railMat, tblTop, aoTex, true);
  rightTable.position.set(3.45, 0.22, 1.48); scene.add(rightTable);
  const rightChair = buildSculptedCafeChair(railMat, chairWood, aoTex);
  rightChair.position.set(2.85, 0.22, 0.82); rightChair.rotation.y = -1.15; scene.add(rightChair);

  // ====== 5. PARTICLE SYSTEMS: Drifting Golden Sunlit Dust Motes + Kinetic Runner Kick-Up Dust ======
  const moteCount = 110;
  const motePos = new Float32Array(moteCount * 3);
  const moteBase = [];
  for (let i = 0; i < moteCount; i++) {
    const s = (n) => Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
    const r = (n) => s(n) - Math.floor(s(n));
    const x = -5.2 + r(1) * 10.6;
    const y = 0.8 + r(2) * 7.2;
    const z = -9.5 + r(3) * 14.0;
    motePos[i * 3] = x; motePos[i * 3 + 1] = y; motePos[i * 3 + 2] = z;
    moteBase.push([x, y, z, r(4) * Math.PI * 2]);
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({
    map: glowWarm,
    color: 0xffefc0,
    size: 0.17,
    transparent: true,
    opacity: 0.50,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const dustMotes = new THREE.Points(moteGeo, moteMat);
  dustMotes.renderOrder = 3;
  scene.add(dustMotes);

  // Subtle soft kinetic dust puffs kicking up behind the runner's trailing shoe on the asphalt
  const puffMat = new THREE.SpriteMaterial({ map: glowWarm, color: 0xe6d2b0, transparent: true, opacity: 0.28, depthWrite: false, fog: false });
  const runDust = [];
  for (const [px, py, pz, sc] of [
    [-2.72, 0.36, 1.52, 0.56],
    [-2.94, 0.50, 1.48, 0.42],
    [-2.52, 0.26, 1.56, 0.36],
  ]) {
    const sp = new THREE.Sprite(puffMat);
    sp.position.set(px, py, pz); sp.scale.set(sc, sc * 0.72, 1);
    scene.add(sp); runDust.push(sp);
  }

  // Giant growing falling piano shadow decal across boardwalk & asphalt (Hook 0-3s & Loop 37-37.6s!)
  const pShCv = document.createElement('canvas');
  pShCv.width = 512; pShCv.height = 512;
  const pCtx = pShCv.getContext('2d');
  pCtx.filter = 'blur(12px)';
  pCtx.fillStyle = 'rgba(12, 16, 22, 0.92)';
  pCtx.beginPath();
  pCtx.roundRect(70, 120, 372, 230, 52);
  pCtx.fill();
  pCtx.beginPath();
  pCtx.moveTo(70, 180); pCtx.lineTo(190, 62); pCtx.lineTo(442, 165); pCtx.closePath();
  pCtx.fill();
  const pShTex = new THREE.CanvasTexture(pShCv);
  const pianoShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 5.8),
    new THREE.MeshBasicMaterial({ map: pShTex, transparent: true, opacity: 0.0, depthWrite: false, fog: false })
  );
  pianoShadow.rotation.x = -Math.PI / 2;
  pianoShadow.position.set(0.35, 0.245, 2.35);
  pianoShadow.renderOrder = 2;
  scene.add(pianoShadow);

  return { clouds, godRays, diner, sunCore, dustMotes, moteBase, runDust, neonHalo, tealNeon, amberNeon, finG, greenTower, skyMat, pianoShadow };
}
