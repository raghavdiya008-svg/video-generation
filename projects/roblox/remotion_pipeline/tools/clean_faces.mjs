/**
 * Convert raw white-background anime face PNGs in public/assets/faces_raw/*.png
 * into true transparent decals in public/assets/faces/*.png using edge/corner BFS
 * flood-fill (preserving internal eye sclera & teeth 100% opaque!) + 1px soft feathering.
 *
 * Also writes out/faces_alpha_proof.png (composited on warm skin #ffdcc2 and dark navy #1b2234)
 * so you can inspect every single pixel for white-box artifacts or leaked sclera!
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

import { fileURLToPath } from 'node:url';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const RAW_DIR = path.join(ROOT, 'public', 'assets', 'faces_raw');
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'faces');
const PROOF_PATH = path.join(ROOT, 'out', 'faces_alpha_proof.png');

fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(path.dirname(PROOF_PATH), { recursive: true });

// Tolerance from #ffffff for outer background flood-fill (25-35 range requested)
const WHITE_TOL = 32;

// Optional normalized eye-sclera barrier ellipses [cx, cy, rx, ry] for faces whose outer eye
// corners intentionally leave artistic ink gaps (prevents BFS from leaking into white sclera!).
// Note: coordinates are fractions [0..1] of image width/height.
const SCLERA_GUARDS = {
  // Checked visually directly on each uploaded raw face PNG
  deadpan: [
    [0.295, 0.465, 0.095, 0.048],
    [0.705, 0.465, 0.095, 0.048],
  ],
  smirk: [
    [0.300, 0.435, 0.105, 0.046],
    [0.705, 0.415, 0.105, 0.046],
  ],
  calm_smile: [
    [0.295, 0.462, 0.095, 0.046],
    [0.705, 0.462, 0.095, 0.046],
  ],
  shocked: [
    [0.325, 0.440, 0.090, 0.088],
    [0.675, 0.440, 0.090, 0.088],
  ],
  cocky_grin: [
    [0.285, 0.422, 0.105, 0.068],
    [0.715, 0.422, 0.105, 0.068],
  ],
  wincing: [], // closed > < eyes, closed teeth outline!
};

function isNearWhite(r, g, b, tol = WHITE_TOL) {
  return 255 - r <= tol && 255 - g <= tol && 255 - b <= tol;
}

function insideGuard(x, y, w, h, guards) {
  const nx = x / w;
  const ny = y / h;
  for (const [cx, cy, rx, ry] of guards) {
    const dx = (nx - cx) / rx;
    const dy = (ny - cy) / ry;
    if (dx * dx + dy * dy <= 1.0) return true;
  }
  return false;
}

async function processFace(fileName) {
  const base = path.basename(fileName, '.png');
  const srcPath = path.join(RAW_DIR, fileName);
  const dstPath = path.join(OUT_DIR, fileName);

  const { data, info } = await sharp(srcPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = info.width;
  const h = info.height;
  const ch = info.channels; // 4
  const total = w * h;
  const guards = SCLERA_GUARDS[base] ?? [];

  // Mask of background pixels identified by edge/corner BFS flood-fill
  const isBg = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const tryPush = (idx) => {
    if (isBg[idx]) return;
    const x = idx % w;
    const y = (idx - x) / w;
    if (insideGuard(x, y, w, h, guards)) return;
    const p = idx * ch;
    if (isNearWhite(data[p], data[p + 1], data[p + 2])) {
      isBg[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  // Seed BFS from all 4 outer image borders
  for (let x = 0; x < w; x++) {
    tryPush(x);
    tryPush((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    tryPush(y * w);
    tryPush(y * w + (w - 1));
  }

  // 4-connected BFS flood fill
  while (qHead < qTail) {
    const idx = queue[qHead++];
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) tryPush(idx - 1);
    if (x < w - 1) tryPush(idx + 1);
    if (y > 0) tryPush(idx - w);
    if (y < h - 1) tryPush(idx + w);
  }

  // Second pass: soft 1px feathering & de-fringing + strip tiny bottom-right sparkle watermark
  const out = Buffer.from(data);
  let cleared = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const p = idx * ch;
      if (x > w * 0.78 && y > h * 0.80) {
        out[p + 3] = 0;
        continue;
      }
      if (isBg[idx]) {
        out[p + 3] = 0;
        cleared++;
      } else {
        // Count how many 4-neighbors are background
        let bgN = 0;
        if (x > 0 && isBg[idx - 1]) bgN++;
        if (x < w - 1 && isBg[idx + 1]) bgN++;
        if (y > 0 && isBg[idx - w]) bgN++;
        if (y < h - 1 && isBg[idx + w]) bgN++;
        if (bgN > 0) {
          const r = out[p];
          const g = out[p + 1];
          const b = out[p + 2];
          const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          // Feather near-white anti-aliased fringe pixels cleanly into alpha!
          if (lum > 140) {
            const fade = Math.max(0, Math.min(1, (255 - lum) / 115));
            out[p + 3] = Math.round(out[p + 3] * fade * 0.85);
            // Slightly darken fringe RGB to prevent bright white halo on warm skin
            out[p] = Math.round(r * 0.65);
            out[p + 1] = Math.round(g * 0.65);
            out[p + 2] = Math.round(b * 0.65);
          } else {
            // Solid dark ink edge gets gentle 1px softness only at diagonal corners
            out[p + 3] = Math.round(out[p + 3] * (bgN >= 3 ? 0.88 : 1.0));
          }
        }
      }
    }
  }

  await sharp(out, { raw: { width: w, height: h, channels: 4 } }).png().toFile(dstPath);
  const pct = ((cleared / total) * 100).toFixed(1);
  console.log(`  [OK] ${fileName}: ${w}x${h}, cleared ${pct}% outer bg`);
  return { base, fileName, dstPath };
}

async function buildProofSheet(results) {
  const tw = 280;
  const th = 280;
  const cols = results.length;
  const sheetW = cols * tw;
  const sheetH = th * 2; // Top row: warm skin #ffdcc2 | Bottom row: dark slate #1b2234

  const bgBuf = await sharp({
    create: { width: sheetW, height: sheetH, channels: 4, background: { r: 255, g: 220, b: 194, alpha: 1 } },
  })
    .composite([
      {
        input: await sharp({
          create: { width: sheetW, height: th, channels: 4, background: { r: 27, g: 34, b: 52, alpha: 1 } },
        })
          .png()
          .toBuffer(),
        top: th,
        left: 0,
      },
    ])
    .png()
    .toBuffer();

  const layers = [];
  for (let i = 0; i < results.length; i++) {
    const thumb = await sharp(results[i].dstPath).resize(tw, th, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).toBuffer();
    layers.push({ input: thumb, left: i * tw, top: 0 });
    layers.push({ input: thumb, left: i * tw, top: th });
  }

  await sharp(bgBuf).composite(layers).png().toFile(PROOF_PATH);
  console.log(`Saved proof sheet -> ${PROOF_PATH}`);
}

const files = fs.readdirSync(RAW_DIR).filter((f) => f.toLowerCase().endsWith('.png')).sort();
console.log(`Processing ${files.length} raw face PNGs...`);
const results = [];
for (const f of files) results.push(await processFace(f));
await buildProofSheet(results);

// Update public/assets/manifest.json automatically!
const manifestPath = path.join(ROOT, 'public', 'assets', 'manifest.json');
const existing = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { hair: [], faces: [] };
existing.faces = results.map((r) => r.base);
fs.writeFileSync(manifestPath, JSON.stringify(existing, null, 2) + '\n');
console.log(`Updated ${manifestPath} -> faces: [${existing.faces.join(', ')}]`);
