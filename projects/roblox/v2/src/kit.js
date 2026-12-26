import * as THREE from 'three';

/**
 * Pure-code Roblox-style 3D kit (Upgrades #1, #2, #3, #4, #8):
 * - #1 Baked bottom-darkening vertex AO on every mesh (`shaded()`)
 * - #2 Profiled rounded blocks (`block()`) + elbow pivots + 2-bone SkinnedMesh legs
 * - #3 Sculpted polar `hairCap()` + CatmullRom swept ribbon hair locks (`hairRibbon()`)
 * - #4 640x360 crisp ink Canvas2D faces wrapped on curved CylinderGeometry arc
 * - #8 Hermite `track()`, `back()` overshoot, `wobble()` spring, volume-preserving squash/stretch,
 *      automatic foot-to-floor grounding in `pose()`, and crisp SVG captions
 */

export const W = 1080;
export const H = 1920;
export const D = Math.PI / 180;
export const TAU = Math.PI * 2;
export const NOINK = 1; // Layer for sky, VFX, magic circles, particles (excluded from world ink pass)

// ------------------------------------------------------------ deterministic math & easing
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => {
  const t = clamp((x - a) / Math.max(1e-6, b - a));
  return t * t * (3 - 2 * t);
};
export const easeOut = (x) => 1 - (1 - clamp(x)) ** 3;
export const easeIn = (x) => clamp(x) ** 2.4;
export const back = (x) => {
  const u = clamp(x) - 1;
  return 1 + 2.9 * u ** 3 + 1.9 * u ** 2;
};
export const wobble = (a, f = 22, d = 6) => (a > 0 ? Math.exp(-d * a) * Math.sin(f * a) : 0);

export function rng(seed) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6D2B79F5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Cubic Hermite spline through [[time, valueOrArray], ...] keys */
export function track(t, keys) {
  const n = keys.length;
  const arr = Array.isArray(keys[0][1]);
  const V = (i) => (arr ? keys[i][1] : [keys[i][1]]);
  let out;
  if (t <= keys[0][0]) out = V(0).slice();
  else if (t >= keys[n - 1][0]) out = V(n - 1).slice();
  else {
    let i = 0;
    while (i < n - 2 && t > keys[i + 1][0]) i++;
    const h = Math.max(1e-6, keys[i + 1][0] - keys[i][0]);
    const s = (t - keys[i][0]) / h;
    const s2 = s * s;
    const s3 = s2 * s;
    const slope = (j, c) =>
      j <= 0 || j >= n - 1
        ? 0
        : (V(j + 1)[c] - V(j - 1)[c]) / Math.max(1e-6, keys[j + 1][0] - keys[j - 1][0]);
    out = V(i).map(
      (a, c) =>
        (2 * s3 - 3 * s2 + 1) * a +
        (s3 - 2 * s2 + s) * h * slope(i, c) +
        (3 * s2 - 2 * s3) * V(i + 1)[c] +
        (s3 - s2) * h * slope(i + 1, c)
    );
  }
  return arr ? out : out[0];
}

// ------------------------------------------------------------ #1 baked vertex AO & #2 profiled rounded blocks
const _cache = new Map();
export function once(key, fn) {
  if (!_cache.has(key)) _cache.set(key, fn());
  return _cache.get(key);
}

/** Bake soft vertical ambient occlusion (darker near bottom) into vertex colors */
export function shaded(geo, k = 0.16, tintBottom = null) {
  geo.computeBoundingBox();
  const { min, max } = geo.boundingBox;
  const p = geo.attributes.position;
  const c = new Float32Array(p.count * 3);
  const span = Math.max(1e-6, max.y - min.y);
  const tr = tintBottom ? tintBottom[0] : 1.0;
  const tg = tintBottom ? tintBottom[1] : 1.0;
  const tb = tintBottom ? tintBottom[2] : 1.0;
  for (let i = 0; i < p.count; i++) {
    const v = clamp((p.getY(i) - min.y) / span);
    const f = (1 - v) ** 1.45;
    const s = 1 - k * f;
    c[i * 3] = s * lerp(1, tr, f);
    c[i * 3 + 1] = s * lerp(1, tg, f);
    c[i * 3 + 2] = s * lerp(1, tb, f);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return geo;
}

/**
 * Profiled rounded block with optional height flare profile (`prof`), bending rings (`seg`),
 * vertical pivot shift (`y0`), and baked vertex AO (`shade`).
 */
export function block(w, h, d, o = {}) {
  const key = 'blk:' + w + ',' + h + ',' + d + ':' + JSON.stringify(o);
  return once(key, () => {
    const {
      r = 0.12,
      n = 4,
      prof = [[0, 0], [1, 0]],
      shade = 0.16,
      seg = 1,
      y0 = 0,
      tintBottom = null,
    } = o;
    const R = Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002);
    const lv = [];
    const grow = (v) => {
      let i = 0;
      while (i < prof.length - 2 && v > prof[i + 1][0]) i++;
      const [a, x] = prof[i];
      const [b, y] = prof[i + 1];
      return lerp(x, y, clamp((v - a) / Math.max(1e-6, b - a)));
    };
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * (Math.PI / 2);
      lv.push([-h / 2 + R * (1 - Math.cos(a)), R * (1 - Math.sin(a)), grow(0)]);
    }
    const vs = new Set(prof.map((p) => p[0]));
    for (let i = 1; i < seg; i++) vs.add(i / seg);
    for (const v of [...vs].sort((a, b) => a - b)) {
      if (v > 0.001 && v < 0.999) {
        lv.push([lerp(-h / 2 + R, h / 2 - R, v), 0, grow(v)]);
      }
    }
    for (let i = n; i >= 0; i--) {
      const a = (i / n) * (Math.PI / 2);
      lv.push([h / 2 - R * (1 - Math.cos(a)), R * (1 - Math.sin(a)), grow(1)]);
    }

    const pos = [];
    const uv = [];
    const idx = [];
    const hx = w / 2 - R;
    const hz = d / 2 - R;
    const M = 4 * (n + 1);
    const ring = [];
    for (let q = 0; q < 4; q++) {
      const sx = q === 0 || q === 3 ? 1 : -1;
      const sz = q < 2 ? 1 : -1;
      for (let j = 0; j <= n; j++) {
        const a = (q * Math.PI) / 2 + (j / n) * (Math.PI / 2);
        ring.push([sx * hx, sz * hz, Math.sin(a), Math.cos(a)]);
      }
    }
    // Close seam vertex
    ring.push(ring[0]);

    for (let li = 0; li < lv.length; li++) {
      const [yy, ins, gr] = lv[li];
      const rad = Math.max(0.002, R - ins + gr);
      const v = clamp((yy + h / 2) / Math.max(1e-6, h));
      for (let ri = 0; ri <= M; ri++) {
        const [cx, cz, sa, ca] = ring[ri];
        pos.push(cx + sa * rad, yy + y0, cz + ca * rad);
        uv.push(ri / M, v);
      }
    }
    const stride = M + 1;
    for (let li = 0; li < lv.length - 1; li++) {
      for (let ri = 0; ri < M; ri++) {
        const a = li * stride + ri;
        const b = a + 1;
        const c = a + stride;
        const e = c + 1;
        idx.push(a, c, b, b, c, e);
      }
    }
    // Top & bottom caps
    const botCenterIdx = pos.length / 3;
    pos.push(0, lv[0][0] + y0, 0);
    uv.push(0.5, 0);
    for (let ri = 0; ri < M; ri++) idx.push(botCenterIdx, ri, ri + 1);

    const topRingStart = (lv.length - 1) * stride;
    const topCenterIdx = pos.length / 3;
    pos.push(0, lv[lv.length - 1][0] + y0, 0);
    uv.push(0.5, 1);
    for (let ri = 0; ri < M; ri++) idx.push(topCenterIdx, topRingStart + ri + 1, topRingStart + ri);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return shaded(geo, shade, tintBottom);
  });
}

export const ball = (r, o = {}) =>
  once('sph:' + r + JSON.stringify(o), () =>
    shaded(new THREE.SphereGeometry(r, o.segW ?? 24, o.segH ?? 18), o.shade ?? 0.15)
  );

export const tube = (r, h, o = {}) =>
  once('tub:' + r + ',' + h + JSON.stringify(o), () =>
    shaded(new THREE.CylinderGeometry(o.top ?? r, r, h, o.seg ?? 16), o.shade ?? 0.14)
  );

export const lathe = (key, pts, seg = 36, shade = 0.15) =>
  once('lat:' + key, () =>
    shaded(
      new THREE.LatheGeometry(
        pts.map((p) => new THREE.Vector2(p[0], p[1])),
        seg
      ),
      shade
    )
  );

export function plastic(color, o = {}) {
  const key = `pl:${color}:${o.map?.uuid || ''}:${o.rough ?? 0.50}:${o.metal ?? 0}:${o.emissive ?? 0}:${o.emInt ?? 0}:${o.side ?? 0}`;
  return once(key, () => {
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: o.rough ?? 0.50,
      metalness: o.metal ?? 0.0,
      vertexColors: o.vertexColors !== false,
      map: o.map || null,
      bumpMap: o.bumpMap || null,
      bumpScale: o.bumpScale ?? 0.06,
      flatShading: !!o.flat,
      side: o.side ?? THREE.FrontSide,
    });
    if (o.emissive !== undefined) {
      mat.emissive = new THREE.Color(o.emissive);
      mat.emissiveIntensity = o.emInt ?? 0.25;
    }
    return mat;
  });
}

export function glowing(color, intensity = 1.6) {
  return once(`gl:${color}:${intensity}`, () => {
    const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity) });
    return m;
  });
}

export function add(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, layer = 0) {
  const m = new THREE.Mesh(geo, typeof mat === 'string' ? plastic(mat) : mat);
  m.position.set(x, y, z);
  m.rotation.set(rx * D, ry * D, rz * D);
  m.castShadow = layer === 0;
  m.receiveShadow = layer === 0;
  m.layers.set(layer);
  parent.add(m);
  return m;
}

export function group(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  if (parent) parent.add(g);
  return g;
}

export function paint(w, h, draw, repeat = null) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

// ------------------------------------------------------------ #3 Sculpted polar hairCap + spline ribbon hair locks
export const HEAD = { r: 0.72, h: 1.24 };

/** Polar wrap-around sculpted hair cap matching head silhouette (no floating spheres!) */
export function hairCap(key, lineFn, { out = 0.085, dome = 0.36, lump = () => 0, pw = 0.72, shade = 0.22 } = {}) {
  return once('hc:' + key, () => {
    const TH = 72;
    const A = 10;
    const B = 10;
    const pos = [];
    const idx = [];
    const R = HEAD.r + out;
    const ys = HEAD.h / 2 - 0.24;
    const m = A + B + 2;
    for (let i = 0; i <= TH; i++) {
      const th = (i / TH) * TAU - Math.PI;
      const deg = th / D;
      const L = lineFn(Math.abs(deg), deg);
      const put = (r, y) => pos.push(r * Math.sin(th), y, r * Math.cos(th));
      for (let j = 0; j <= A; j++) {
        const p = (j / A) * (Math.PI / 2);
        put((R + lump(th, (j / A) * 0.5)) * Math.sin(p) ** pw, ys + dome * Math.max(0, Math.cos(p)) ** 0.84);
      }
      for (let j = 1; j <= B; j++) {
        put(R + lump(th, 0.5 + (j / B) * 0.5), lerp(ys, L, j / B));
      }
      put(HEAD.r - 0.02, L + 0.04);
    }
    for (let i = 0; i < TH; i++) {
      for (let j = 0; j < m - 1; j++) {
        const a = i * m + j;
        const c = a + m;
        idx.push(a, a + 1, c, c, a + 1, c + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return shaded(geo, shade);
  });
}

/**
 * Smooth swept curved anime hair lock with diamond-ridge cross-section along a CatmullRom spline!
 * Replaces ugly ConeGeometry spikes with true layered sculpted Marketplace-style strands.
 */
export function buildRibbonLock(points, widthFn, thicknessFn, segs = 16, shade = 0.24) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  const frames = curve.computeFrenetFrames(segs, false);
  const ringPts = 6; // raised diamond/almond profile for crisp sculpted hair highlight ridges!
  const pos = [];
  const uv = [];
  const idx = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    const w = Math.max(0.004, widthFn(t));
    const th = Math.max(0.003, thicknessFn(t));

    for (let j = 0; j <= ringPts; j++) {
      const ang = (j / ringPts) * TAU;
      const cs = Math.cos(ang);
      const sn = Math.sin(ang);
      // Slight central ridge crest on front face of each lock
      const ridge = sn > 0 ? 1.25 : 0.85;
      const ox = cs * w;
      const oy = sn * th * ridge;
      pos.push(
        pt.x + B.x * ox + N.x * oy,
        pt.y + B.y * ox + N.y * oy,
        pt.z + B.z * ox + N.z * oy
      );
      uv.push(j / ringPts, t);
    }
  }
  const stride = ringPts + 1;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < ringPts; j++) {
      const a = i * stride + j;
      const b = a + 1;
      const c = a + stride;
      const e = c + 1;
      idx.push(a, c, b, b, c, e);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return shaded(geo, shade);
}

/** Build a smooth sculpted anime lock cluster anchored to the head crown */
export function buildAnimeHair(style, matMain, matAccent) {
  const g = new THREE.Group();
  const isHero = style === 'hero';

  // Sculpted wrap-around base cap (hugs forehead & nape naturally!)
  const capGeo = hairCap(
    isHero ? 'anime_hero' : 'anime_silver',
    (a, deg) =>
      isHero
        ? a < 55
          ? 0.30 + 0.04 * Math.sin(deg * 0.14)
          : lerp(0.28, -0.44, smooth(55, 130, a))
        : a < 62
          ? 0.28 + 0.06 * Math.sin(deg * 0.16)
          : lerp(0.24, -0.52, smooth(62, 135, a)),
    {
      out: isHero ? 0.085 : 0.105,
      dome: isHero ? 0.39 : 0.44,
      lump: (th, s) => (isHero ? 0.025 * Math.sin(th * 6) * (1 - s * 0.5) : 0.038 * Math.cos(th * 7) * (1 - s * 0.4)),
    }
  );
  add(g, capGeo, matMain, 0, 0.02, -0.01);

  if (isHero) {
    // Parted curtain bangs sweeping organically along the cheekbones without hiding eyes
    const locks = [
      // Left curtain + side sweep
      [[-0.08, 0.78, 0.38], [-0.30, 0.62, 0.68], [-0.50, 0.28, 0.66], [-0.54, -0.10, 0.48]],
      [[-0.28, 0.76, 0.26], [-0.56, 0.50, 0.50], [-0.72, 0.08, 0.44], [-0.66, -0.34, 0.28]],
      [[-0.44, 0.66, 0.08], [-0.72, 0.34, 0.20], [-0.82, -0.12, 0.14], [-0.74, -0.52, 0.02]],
      // Right curtain + side sweep
      [[0.08, 0.78, 0.38], [0.30, 0.62, 0.68], [0.50, 0.28, 0.66], [0.54, -0.10, 0.48]],
      [[0.28, 0.76, 0.26], [0.56, 0.50, 0.50], [0.72, 0.08, 0.44], [0.66, -0.34, 0.28]],
      [[0.44, 0.66, 0.08], [0.72, 0.34, 0.20], [0.82, -0.12, 0.14], [0.74, -0.52, 0.02]],
      // Subtle center framing wisps
      [[-0.02, 0.80, 0.44], [-0.14, 0.64, 0.73], [-0.22, 0.40, 0.76]],
      [[0.04, 0.80, 0.44], [0.16, 0.64, 0.73], [0.22, 0.42, 0.76]],
      // Swept top crown flow
      [[-0.18, 0.82, 0.20], [-0.30, 0.94, -0.18], [-0.26, 0.72, -0.68], [-0.18, 0.20, -0.84]],
      [[0.18, 0.82, 0.20], [0.30, 0.94, -0.18], [0.26, 0.72, -0.68], [0.18, 0.20, -0.84]],
      [[0.00, 0.84, 0.18], [0.02, 0.98, -0.22], [0.00, 0.72, -0.74], [0.00, 0.16, -0.88]],
    ];
    locks.forEach((pts, i) => {
      const wide = i >= 6 && i <= 7 ? 0.11 : 0.16;
      const geo = buildRibbonLock(
        pts,
        (t) => wide * Math.sin(Math.pow(t, 0.55) * Math.PI * 0.96 + 0.08) * (1 - t * 0.35),
        (t) => 0.068 * (1 - t * 0.68),
        14
      );
      add(g, geo, i % 3 === 0 ? matAccent : matMain);
    });
    // Back layered nape locks
    for (let i = -3; i <= 3; i++) {
      const a = i * 0.36;
      const pts = [
        [Math.sin(a) * 0.44, 0.46, -Math.cos(a) * 0.62],
        [Math.sin(a) * 0.62, 0.10, -Math.cos(a) * 0.78],
        [Math.sin(a) * 0.56, -0.36, -Math.cos(a) * 0.72],
        [Math.sin(a) * 0.48, -0.68, -Math.cos(a) * 0.60],
      ];
      add(
        g,
        buildRibbonLock(
          pts,
          (t) => 0.17 * (1 - t * 0.72),
          (t) => 0.075 * (1 - t * 0.62),
          10
        ),
        i % 2 === 0 ? matMain : matAccent
      );
    }
  } else {
    // Silver-white layered wind-swept assassin hair (curved sculpted ribbons, NOT cones!)
    const ring = [
      { n: 12, r: 0.48, y: 0.56, lift: 0.34, out: 0.34 },
      { n: 9, r: 0.30, y: 0.72, lift: 0.42, out: 0.26 },
    ];
    let k = 0;
    for (const rc of ring) {
      for (let i = 0; i < rc.n; i++) {
        const a = (i / rc.n) * TAU + rc.y * 0.9;
        const isFront = Math.cos(a) > 0.52;
        const s = isFront ? 0.62 : 1.0;
        const pts = [
          [Math.sin(a) * (rc.r * 0.50), rc.y, Math.cos(a) * (rc.r * 0.50)],
          [Math.sin(a) * (rc.r + rc.out * 0.62 * s), rc.y + rc.lift * 0.46 * s, Math.cos(a) * (rc.r + rc.out * 0.62 * s)],
          [Math.sin(a + 0.16) * (rc.r + rc.out * 1.08 * s), rc.y + (isFront ? -0.10 : 0.12) * s, Math.cos(a + 0.16) * (rc.r + rc.out * 1.08 * s)],
        ];
        add(
          g,
          buildRibbonLock(
            pts,
            (t) => 0.23 * Math.sin(t * Math.PI * 0.68 + 0.35) * (1 - t * 0.72),
            (t) => 0.095 * (1 - t * 0.68),
            12
          ),
          k % 3 === 0 ? matAccent : matMain
        );
        k++;
      }
    }
    // Thick sweeping anime curtain bangs hugging forehead temples cleanly
    const bangs = [
      [[-0.18, 0.78, 0.38], [-0.46, 0.50, 0.70], [-0.66, 0.04, 0.58]],
      [[0.18, 0.78, 0.38], [0.46, 0.50, 0.70], [0.66, 0.04, 0.58]],
      [[-0.36, 0.72, 0.24], [-0.64, 0.36, 0.48], [-0.74, -0.12, 0.34]],
      [[0.36, 0.72, 0.24], [0.64, 0.36, 0.48], [0.74, -0.12, 0.34]],
      [[-0.08, 0.80, 0.42], [-0.22, 0.56, 0.76], [-0.30, 0.30, 0.76]],
      [[0.08, 0.80, 0.42], [0.22, 0.56, 0.76], [0.30, 0.30, 0.76]],
    ];
    bangs.forEach((pts, i) =>
      add(
        g,
        buildRibbonLock(
          pts,
          (t) => 0.16 * (1 - t * 0.68),
          (t) => 0.072 * (1 - t * 0.60),
          10
        ),
        i % 2 === 0 ? matMain : matAccent
      )
    );
  }
  return g;
}

// ------------------------------------------------------------ #4 High-res 640x360 curved ink faces
const INK = '#1d171c';
const FACES = {
  calm: { eyes: 'anime', brow: 12, lift: -6, mouth: 'line' },
  smile: { eyes: 'dot', brow: -4, lift: 4, mouth: 'smile' },
  smirk: { eyes: 'anime', brow: 10, lift: -2, mouth: 'smirk' },
  happy: { eyes: 'happy', brow: -8, lift: 12, mouth: 'laugh' },
  focus: { eyes: 'anime', brow: 24, lift: -16, mouth: 'line' },
  awakened: { eyes: 'glow_cyan', brow: 18, lift: -10, mouth: 'smirk' },
  shock: { eyes: 'wide', brow: -16, lift: 24, mouth: 'o' },
  scared: { eyes: 'wide', brow: -24, lift: 22, mouth: 'YELL' },
  yell: { eyes: 'anime', brow: 22, lift: -12, mouth: 'yell' },
  wince: { eyes: 'shut', brow: 18, lift: -4, mouth: 'teeth' },
  blink: { eyes: 'closed', brow: 0, lift: 0, mouth: 'line' },
};

export function faceTexture(name, o = {}) {
  const key = 'fc:' + name + JSON.stringify(o);
  return once(key, () =>
    paint(640, 360, (g) => {
      const f = FACES[name] || FACES.calm;
      const L = f.look || [0, 0];
      const browCol = o.brow || '#221c22';
      const irisCol = o.iris || '#4da6ff';
      g.lineCap = 'round';
      g.lineJoin = 'round';
      g.translate(320, 178);
      g.scale(1.06, 1.06);
      g.translate(-320, -178);

      const line = (pts, w, c = INK) => {
        g.strokeStyle = c;
        g.lineWidth = w;
        g.beginPath();
        pts.forEach((p, i) =>
          i ? (p.length > 2 ? g.quadraticCurveTo(...p) : g.lineTo(...p)) : g.moveTo(...p)
        );
        g.stroke();
      };
      const oval = (x, y, rx, ry, c, sw) => {
        g.beginPath();
        g.ellipse(x, y, rx, ry, 0, 0, TAU);
        if (c) {
          g.fillStyle = c;
          g.fill();
        }
        if (sw) {
          g.strokeStyle = INK;
          g.lineWidth = sw;
          g.stroke();
        }
      };

      if (o.blush) {
        for (const s of [-1, 1]) oval(320 + s * 176, 206, 40, 22, 'rgba(255,95,110,0.22)');
      }

      for (const s of [-1, 1]) {
        const x = 320 + s * 104 + L[0];
        const y = 148 + L[1];
        if (f.eyes === 'dot') {
          oval(x, y, 27, 41, INK);
          oval(x + 9, y - 16, 9, 13, '#fff');
          oval(x - 8, y + 17, 5, 6, 'rgba(255,255,255,0.65)');
        } else if (f.eyes === 'anime' || f.eyes === 'glow_cyan') {
          // Sleek confident Roblox anime eye with crisp sclera, iris gradient & double catchlight
          oval(x, y + 2, 42, 29, '#ffffff', 9);
          const ic = f.eyes === 'glow_cyan' ? '#4ef4ff' : irisCol;
          const id = f.eyes === 'glow_cyan' ? '#096496' : '#181a2c';
          const grad = g.createLinearGradient(x, y - 20, x, y + 24);
          grad.addColorStop(0, id);
          grad.addColorStop(0.55, ic);
          grad.addColorStop(1, f.eyes === 'glow_cyan' ? '#c8ffff' : '#8ed6ff');
          oval(x, y + 3, 23, 24, grad);
          oval(x, y + 3, 10, 12, f.eyes === 'glow_cyan' ? '#ffffff' : '#14131c');
          oval(x + 11, y - 9, 8.5, 9, '#ffffff');
          oval(x - 9, y + 12, 4.5, 5, 'rgba(255,255,255,0.85)');
          // Bold anime top lash arc
          line([[x - 46, y - 10], [x, y - 34, x + 46, y - 10]], 16, INK);
        } else if (f.eyes === 'wide') {
          oval(x, y, 44, 46, '#ffffff', 10);
          oval(x, y + 2, 13, 18, INK);
          oval(x + 10, y - 12, 7.5, 8.5, '#fff');
        } else if (f.eyes === 'happy') {
          line([[x - 36, y + 10], [x, y - 28, x + 36, y + 10]], 14, INK);
        } else if (f.eyes === 'shut') {
          line([[x - 36, y - 10], [x, y + 4, x + 36, y - 10]], 14, INK);
        } else if (f.eyes === 'closed') {
          line([[x - 36, y + 2], [x + 36, y + 2]], 13, INK);
        }

        // Fixed brow sign: positive f.brow -> fierce `\ /` inward tilt; negative -> shocked `/ \`
        const by = y - 50 - f.lift;
        const tilt = -f.brow * s * 0.48;
        line(
          [
            [x - 44, by - tilt],
            [x + 44, by + tilt],
          ],
          15,
          browCol
        );
      }

      if (f.eyes === 'wide' && (f.mouth === 'o' || f.mouth === 'YELL')) {
        // Subtle anime shock sweat drop on right temple
        g.fillStyle = '#8ee6ff';
        g.strokeStyle = INK;
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(522, 86);
        g.quadraticCurveTo(552, 138, 522, 152);
        g.quadraticCurveTo(492, 138, 522, 86);
        g.closePath();
        g.fill();
        g.stroke();
      }

      const mx = 320 + L[0] * 0.5;
      const my = 256;
      const openMouth = (w, h, y) => {
        const m = new Path2D();
        m.moveTo(mx - w, y - h * 0.55);
        m.quadraticCurveTo(mx, y - h * 0.92, mx + w, y - h * 0.55);
        m.bezierCurveTo(mx + w * 1.1, y + h * 0.6, mx + w * 0.55, y + h, mx, y + h);
        m.bezierCurveTo(mx - w * 0.55, y + h, mx - w * 1.1, y + h * 0.6, mx - w, y - h * 0.55);
        m.closePath();
        g.save();
        g.fillStyle = '#7e1422';
        g.fill(m);
        g.clip(m);
        g.fillStyle = '#ff6b78';
        g.beginPath();
        g.ellipse(mx, y + h * 0.95, w * 0.68, h * 0.58, 0, 0, TAU);
        g.fill();
        g.fillStyle = '#fff';
        g.fillRect(mx - w, y - h, w * 2, h * 0.52);
        g.restore();
        g.strokeStyle = INK;
        g.lineWidth = 10;
        g.stroke(m);
      };

      if (f.mouth === 'smile') line([[mx - 48, my - 8], [mx, my + 30, mx + 48, my - 8]], 12);
      if (f.mouth === 'smirk') line([[mx - 42, my + 8], [mx + 2, my + 12, mx + 48, my - 16]], 12);
      if (f.mouth === 'line') line([[mx - 32, my + 4], [mx + 32, my + 4]], 12);
      if (f.mouth === 'o') oval(mx, my + 8, 28, 38, '#7e1422', 10);
      if (f.mouth === 'yell') openMouth(64, 54, my - 2);
      if (f.mouth === 'YELL') openMouth(80, 74, my - 4);
      if (f.mouth === 'laugh') openMouth(78, 58, my - 2);
      if (f.mouth === 'teeth') {
        g.beginPath();
        g.roundRect(mx - 74, my - 20, 148, 34, 14);
        g.fillStyle = '#fff';
        g.fill();
        g.save();
        g.clip();
        for (let i = -2; i <= 2; i++) line([[mx + i * 28, my - 24], [mx + i * 28, my + 24]], 4, 'rgba(30,24,30,0.35)');
        g.restore();
        g.beginPath();
        g.roundRect(mx - 74, my - 20, 148, 34, 14);
        g.strokeStyle = INK;
        g.lineWidth = 10;
        g.stroke();
      }
    })
  );
}

// ------------------------------------------------------------ #2 / #8 2-Bone SkinnedMesh leg geometry + Roblox rig builder
function makeLegGeo(w) {
  return once('legGeo:' + w, () => {
    const g = block(w, 1.98, w * 1.02, { r: 0.13, seg: 8, y0: -0.99, shade: 0.18 });
    const pos = g.attributes.position;
    const si = [];
    const sw = [];
    for (let i = 0; i < pos.count; i++) {
      const k = smooth(-0.78, -1.24, pos.getY(i));
      si.push(0, 1, 0, 0);
      sw.push(1 - k, k, 0, 0);
    }
    g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
    g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
    return g;
  });
}

function makeHeadGeo() {
  const pts = [];
  const r = HEAD.r;
  const h = HEAD.h / 2;
  const b = 0.22;
  pts.push([0.001, -h], [r - b, -h]);
  for (let i = 0; i <= 6; i++) {
    const a = -Math.PI / 2 + (i / 6) * (Math.PI / 2);
    pts.push([r - b + Math.cos(a) * b, -h + b + Math.sin(a) * b]);
  }
  for (let i = 0; i <= 6; i++) {
    const a = (i / 6) * (Math.PI / 2);
    pts.push([r - b + Math.cos(a) * b, h - b + Math.sin(a) * b]);
  }
  pts.push([0.001, h]);
  return lathe('rbxHead', pts, 40, 0.14);
}

export function makeRobloxRig(spec) {
  const root = new THREE.Group();
  const K = { spec, root };
  K.tilt = group(root, 0, 2.0, 0);
  K.squash = group(K.tilt, 0, 0, 0);
  K.trunk = group(K.squash, 0, 0, 0);

  const skin = plastic(spec.skin || '#f2d8c5', { rough: 0.46 });
  const torsoMat = plastic('#ffffff', { rough: 0.56, map: spec.torsoMap || null });
  const torsoSide = plastic(spec.torsoColor || '#3c3330', { rough: 0.58 });
  const sleeveMat = plastic(spec.sleeveColor || spec.torsoColor || '#3c3330', { rough: 0.56 });
  const pantsMat = plastic(spec.pantsColor || '#26242c', { rough: 0.62 });

  // Profiled rounded torso with slight hem flare (not a stiff brick!)
  const torsoGeo = block(2.02, 2.06, 1.04, {
    r: 0.15,
    y0: 1.03,
    prof: [[0, 0.05], [0.16, 0.02], [0.85, 0], [1, -0.02]],
    shade: 0.18,
  });
  add(K.trunk, torsoGeo, spec.torsoMap ? torsoSide : torsoMat);
  if (spec.torsoMap) {
    // Crisp non-stretched front outfit panel recessed cleanly onto torso
    const fp = new THREE.Mesh(
      new THREE.PlaneGeometry(1.76, 1.82),
      new THREE.MeshStandardMaterial({
        map: spec.torsoMap,
        roughness: 0.54,
        metalness: 0.08,
        vertexColors: false,
      })
    );
    fp.position.set(0, 1.04, 0.526);
    fp.receiveShadow = true;
    K.trunk.add(fp);
  }
  if (spec.collarColor) {
    add(K.trunk, block(1.86, 0.28, 1.14, { r: 0.08 }), spec.collarColor, 0, 2.04, 0);
  }
  if (spec.beltColor) {
    add(K.trunk, block(2.08, 0.24, 1.10, { r: 0.06 }), spec.beltColor, 0, 0.24, 0);
    if (spec.buckleColor) {
      add(K.trunk, block(0.36, 0.30, 0.12, { r: 0.04 }), plastic(spec.buckleColor, { rough: 0.3, metal: 0.7 }), 0, 0.24, 0.55);
    }
  }

  // Head + curved cylindrical face wrap
  K.neck = group(K.trunk, 0, 2.04, 0);
  K.head = group(K.neck, 0, 0.62, 0);
  add(K.head, makeHeadGeo(), skin);

  K.faceMat = new THREE.MeshBasicMaterial({
    map: faceTexture(spec.defaultFace || 'calm', spec.face),
    transparent: true,
    depthWrite: false,
    alphaTest: 0.02,
  });
  const fm = new THREE.Mesh(
    new THREE.CylinderGeometry(HEAD.r + 0.005, HEAD.r + 0.005, 0.90, 32, 1, true, -62 * D, 124 * D),
    K.faceMat
  );
  fm.position.y = -0.02;
  K.head.add(fm);

  // Sculpted ribbon anime hair
  const hairMain = plastic(spec.hairColor || '#1f1b24', { rough: 0.38, metal: 0.08 });
  const hairAccent = plastic(spec.hairAccent || '#342c3c', { rough: 0.34, metal: 0.12 });
  K.hair = buildAnimeHair(spec.hairStyle || 'hero', hairMain, hairAccent);
  K.head.add(K.hair);

  // Arms with cuff flare, rounded shoulder joints & elbow pivots + 2-bone SkinnedMesh legs with sneakers
  for (const [side, x] of [['L', -1], ['R', 1]]) {
    const sh = group(K.trunk, x * 1.41, 1.76, 0);
    K['arm' + side] = sh;
    add(sh, ball(0.45, { segW: 12, segH: 10 }), sleeveMat, -x * 0.22, 0.04, 0);
    add(
      sh,
      block(0.94, 1.14, 0.98, {
        r: 0.14,
        y0: -0.26,
        prof: [[0, 0.09], [0.16, 0.11], [0.24, 0.01], [1, 0]],
        shade: 0.18,
      }),
      sleeveMat
    );
    if (spec.cuffColor) {
      add(sh, block(0.98, 0.16, 1.02, { r: 0.05 }), plastic(spec.cuffColor, { rough: 0.34, metal: 0.6 }), 0, -0.72, 0);
    }
    const el = group(sh, 0, -0.66, 0);
    K['elbow' + side] = el;
    add(el, ball(0.36, { segW: 10, segH: 8 }), skin, 0, 0.04, 0);
    add(el, block(0.80, 0.96, 0.82, { r: 0.14, y0: -0.34, shade: 0.16 }), skin);

    // 2-bone SkinnedMesh leg seated snugly inside torso hem
    const leg = group(K.tilt, x * 0.50, 0.08, 0);
    K['leg' + side] = leg;
    const hip = new THREE.Bone();
    const knee = new THREE.Bone();
    knee.position.y = -1.0;
    hip.add(knee);
    const legMesh = new THREE.SkinnedMesh(makeLegGeo(0.96), pantsMat);
    legMesh.add(hip);
    legMesh.bind(new THREE.Skeleton([hip, knee]));
    legMesh.castShadow = true;
    legMesh.receiveShadow = true;
    legMesh.frustumCulled = false;
    leg.add(legMesh);
    K['knee' + side] = knee;

    // Boot / sneaker + thick sole
    add(knee, block(1.02, 0.44, 1.12, { r: 0.11, shade: 0.2 }), spec.shoeColor || '#1e1b22', 0, -0.80, 0.06);
    add(knee, block(1.06, 0.13, 1.18, { r: 0.05, shade: 0.1 }), spec.soleColor || '#3c363e', 0, -0.96, 0.06);
  }
  return K;
}

export function setFace(K, name) {
  const tex = faceTexture(name, K.spec.face);
  if (K.faceMat.map !== tex) {
    K.faceMat.map = tex;
    K.faceMat.needsUpdate = true;
  }
}

export const REST = {
  x: 0, y: 0, z: 0, yaw: 0, tilt: 0, side: 0, lean: 0, twist: 0, roll: 0,
  sq: 1, air: false,
  armL: [0, 6, 8], armR: [0, 6, 8],
  legL: [0, 0, 0], legR: [0, 0, 0],
  head: [0, 0, 0],
  face: 'calm',
};

/** #8 Auto foot-grounding pose applier with volume-preserving squash & stretch */
export function pose(K, p) {
  const q = { ...REST, ...p };
  K.root.position.set(q.x, q.y, q.z);
  K.root.rotation.y = q.yaw * D;
  const footY = (l) =>
    -(Math.cos(l[0] * D) + Math.cos((l[0] - l[2]) * D) + 0.5 * Math.abs(Math.sin((l[0] - l[2]) * D))) *
    Math.cos(l[1] * D);
  K.tilt.position.y = q.air ? 2.0 : Math.max(0.4, -Math.min(footY(q.legL), footY(q.legR)));
  K.tilt.rotation.set(q.tilt * D, 0, q.side * D);
  const s = Math.max(0.65, Math.min(1.45, q.sq));
  K.squash.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
  K.trunk.rotation.set(q.lean * D, q.twist * D, q.roll * D);
  for (const [S, x] of [['L', -1], ['R', 1]]) {
    const a = q['arm' + S];
    const l = q['leg' + S];
    K['arm' + S].rotation.set(-a[0] * D, 0, x * a[1] * D);
    K['elbow' + S].rotation.x = -a[2] * D;
    K['leg' + S].rotation.set(-l[0] * D, 0, x * l[1] * D);
    K['knee' + S].rotation.x = l[2] * D;
  }
  K.neck.rotation.set(q.head[0] * D, q.head[1] * D, q.head[2] * D, 'YXZ');
  setFace(K, q.face);
}

export function mixPose(a, b, k) {
  const A = { ...REST, ...a };
  const B = { ...REST, ...b };
  if (k <= 0) return A;
  if (k >= 1) return B;
  const out = {};
  for (const key in A) {
    if (typeof A[key] === 'number') out[key] = lerp(A[key], B[key], k);
    else if (Array.isArray(A[key])) out[key] = A[key].map((v, i) => lerp(v, B[key][i], k));
    else out[key] = k < 0.5 ? A[key] : B[key];
  }
  return out;
}

/** Crisp SVG word caption rendered AFTER WebGL bloom/DoF so text stays razor sharp */
export function setSvgCaption(svgEl, word, { x = 540, y = 1280, size = 94, scale = 1.0, tilt = 0 } = {}) {
  if (!word) {
    svgEl.innerHTML = '';
    return;
  }
  const strokeW = Math.max(12, Math.round(size * 0.20));
  svgEl.innerHTML = `<text x="${x}" y="${y}" font-size="${size}" stroke-width="${strokeW}" transform="translate(${x},${y}) rotate(${tilt.toFixed(2)}) scale(${scale.toFixed(3)}) translate(${-x},${-y})">${word}</text>`;
}
