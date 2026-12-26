import * as THREE from 'three';

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTex(canvas, isColor = true, repeat = null) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  if (repeat) {
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  t.needsUpdate = true;
  return t;
}

function addNoise(ctx, w, h, alpha = 0.06, grain = 1800) {
  for (let i = 0; i < grain; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const s = 1 + Math.random() * 3.5;
    const light = Math.random() > 0.5 ? 255 : 0;
    ctx.fillStyle = `rgba(${light},${light},${light},${alpha * Math.random()})`;
    ctx.fillRect(x, y, s, s);
  }
}

export function createGroundTextures() {
  const w = 1024, h = 1024;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  // Rich earthy brown soil base
  ctx.fillStyle = '#795944';
  ctx.fillRect(0, 0, w, h);

  // Soft mottled patches of warm clay, darker mud, and muted moss
  for (let i = 0; i < 220; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = 24 + Math.random() * 95;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    const pick = Math.random();
    if (pick < 0.45) {
      g.addColorStop(0, 'rgba(92,64,46,0.42)');
      g.addColorStop(1, 'rgba(92,64,46,0)');
    } else if (pick < 0.78) {
      g.addColorStop(0, 'rgba(138,104,76,0.35)');
      g.addColorStop(1, 'rgba(138,104,76,0)');
    } else {
      g.addColorStop(0, 'rgba(72,94,54,0.38)');
      g.addColorStop(1, 'rgba(72,94,54,0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tiny pebbles & grit
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * w;
    const y = Math.random() * h;
    const r = 1 + Math.random() * 3.2;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(55,39,29,0.45)' : 'rgba(165,134,104,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.4, r, Math.random() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  addNoise(ctx, w, h, 0.08, 4500);

  // Subtle bump canvas
  const b = makeCanvas(512, 512);
  const bctx = b.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 512, 512);
  addNoise(bctx, 512, 512, 0.25, 6000);
  for (let i = 0; i < 200; i++) {
    bctx.fillStyle = Math.random() > 0.5 ? 'rgba(220,220,220,0.22)' : 'rgba(40,40,40,0.22)';
    bctx.beginPath();
    bctx.arc(Math.random() * 512, Math.random() * 512, 4 + Math.random() * 14, 0, Math.PI * 2);
    bctx.fill();
  }

  return {
    map: finalizeTex(c, true, [6, 6]),
    bumpMap: finalizeTex(b, false, [6, 6]),
  };
}

export function createTentTexture() {
  const w = 1024, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const stripes = 12;
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#27478B' : '#E7E1D7';
    ctx.fillRect(i * sw, 0, sw + 1, h);
    // Subtle fold shading inside each stripe
    const grad = ctx.createLinearGradient(i * sw, 0, (i + 1) * sw, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0.16)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.06)');
    grad.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = grad;
    ctx.fillRect(i * sw, 0, sw, h);
  }
  // Gold scalloped edge band at bottom
  ctx.fillStyle = '#D5A94E';
  ctx.fillRect(0, h - 42, w, 42);
  ctx.fillStyle = '#9D7326';
  ctx.fillRect(0, h - 10, w, 10);
  // Subtle fabric texture
  addNoise(ctx, w, h, 0.04, 2400);
  return finalizeTex(c, true);
}

export function createHeroCoatTexture() {
  const w = 512, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  // Base warm charcoal-brown Victorian coat (lifted for clean twilight readability!)
  ctx.fillStyle = '#4e423d';
  ctx.fillRect(0, 0, w, h);

  // Subtle fabric weave vertical shading
  const g = ctx.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, 'rgba(0,0,0,0.22)');
  g.addColorStop(0.5, 'rgba(255,245,230,0.06)');
  g.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Center white ruffled shirt / cravat V
  ctx.fillStyle = '#ECE6DD';
  ctx.beginPath();
  ctx.moveTo(w * 0.34, 0);
  ctx.lineTo(w * 0.66, 0);
  ctx.lineTo(w * 0.56, h * 0.44);
  ctx.lineTo(w * 0.44, h * 0.44);
  ctx.closePath();
  ctx.fill();

  // Cravat folds + shadows
  ctx.strokeStyle = '#BDB3A7';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.5, h * 0.05); ctx.lineTo(w * 0.5, h * 0.42);
  ctx.moveTo(w * 0.42, h * 0.08); ctx.lineTo(w * 0.47, h * 0.36);
  ctx.moveTo(w * 0.58, h * 0.08); ctx.lineTo(w * 0.53, h * 0.36);
  ctx.stroke();

  // Inner slate-grey waistcoat
  ctx.fillStyle = '#4B4C52';
  ctx.beginPath();
  ctx.moveTo(w * 0.29, h * 0.28);
  ctx.lineTo(w * 0.44, h * 0.42);
  ctx.lineTo(w * 0.56, h * 0.42);
  ctx.lineTo(w * 0.71, h * 0.28);
  ctx.lineTo(w * 0.68, h * 0.94);
  ctx.lineTo(w * 0.32, h * 0.94);
  ctx.closePath();
  ctx.fill();

  // Gold waistcoat trim
  ctx.strokeStyle = '#CCA052';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(w * 0.33, h * 0.28); ctx.lineTo(w * 0.36, h * 0.93);
  ctx.moveTo(w * 0.67, h * 0.28); ctx.lineTo(w * 0.64, h * 0.93);
  ctx.stroke();

  // Coat lapels left & right
  ctx.fillStyle = '#2B2423';
  ctx.beginPath();
  ctx.moveTo(w * 0.14, 0); ctx.lineTo(w * 0.36, 0); ctx.lineTo(w * 0.43, h * 0.52); ctx.lineTo(w * 0.31, h); ctx.lineTo(w * 0.08, h); ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w * 0.86, 0); ctx.lineTo(w * 0.64, 0); ctx.lineTo(w * 0.57, h * 0.52); ctx.lineTo(w * 0.69, h); ctx.lineTo(w * 0.92, h); ctx.closePath();
  ctx.fill();

  // Gold coat seam trim
  ctx.strokeStyle = '#C99B48';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.36, 0); ctx.lineTo(w * 0.43, h * 0.52); ctx.lineTo(w * 0.31, h);
  ctx.moveTo(w * 0.64, 0); ctx.lineTo(w * 0.57, h * 0.52); ctx.lineTo(w * 0.69, h);
  ctx.stroke();

  // Gold double-breasted buttons
  ctx.fillStyle = '#E5BE66';
  for (const by of [0.56, 0.70, 0.83]) {
    for (const bx of [0.39, 0.61]) {
      ctx.beginPath(); ctx.arc(w * bx, h * by, 7.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Leather belt with gold buckle
  ctx.fillStyle = '#1E1A18';
  ctx.fillRect(0, h * 0.84, w, h * 0.10);
  ctx.strokeStyle = '#DCAD52';
  ctx.lineWidth = 6;
  ctx.strokeRect(w * 0.43, h * 0.83, w * 0.14, h * 0.12);

  // Diagonal brown shoulder strap / lapel shadow
  ctx.strokeStyle = '#6A513B';
  ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(w * 0.08, h * 0.06); ctx.lineTo(w * 0.30, h * 0.42); ctx.stroke();

  addNoise(ctx, w, h, 0.05, 1600);
  return finalizeTex(c, true);
}

export function createHeroLegTexture() {
  const w = 256, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#2B2626';
  ctx.fillRect(0, 0, w, h);
  // Subtle gold trim pocket/stripe
  ctx.strokeStyle = '#C99B48';
  ctx.lineWidth = 4;
  ctx.strokeRect(26, 20, w - 52, 84);
  ctx.beginPath(); ctx.arc(w * 0.5, 58, 11, 0, Math.PI * 2); ctx.stroke();
  // Dark boots at bottom
  ctx.fillStyle = '#181515';
  ctx.fillRect(0, h * 0.66, w, h * 0.34);
  ctx.fillStyle = '#4B3A2C';
  ctx.fillRect(0, h * 0.64, w, 14);
  ctx.fillStyle = '#D4A850';
  ctx.fillRect(w * 0.38, h * 0.635, w * 0.24, 18);
  addNoise(ctx, w, h, 0.05, 900);
  return finalizeTex(c, true);
}

export function createHeroSleeveTexture() {
  const w = 256, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#38302E';
  ctx.fillRect(0, 0, w, h);
  // Fabric creases
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(20, 180); ctx.lineTo(235, 195);
  ctx.moveTo(15, 290); ctx.lineTo(240, 275);
  ctx.stroke();
  // Gold cuff + white shirt cuff
  ctx.fillStyle = '#251F1E';
  ctx.fillRect(0, h * 0.62, w, h * 0.14);
  ctx.fillStyle = '#C99B48';
  ctx.fillRect(0, h * 0.61, w, 8);
  ctx.fillStyle = '#EAE4DA';
  ctx.fillRect(0, h * 0.74, w, 18);
  // Pale Roblox hand
  ctx.fillStyle = '#EAD2BF';
  ctx.fillRect(0, h * 0.77, w, h * 0.23);
  addNoise(ctx, w, h, 0.04, 700);
  return finalizeTex(c, true);
}

export function createAssassinTunicTexture() {
  const w = 512, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  // Deep charcoal layered rogue tunic (lifted slightly so folds & straps read crisply!)
  ctx.fillStyle = '#37333b';
  ctx.fillRect(0, 0, w, h);

  // Subtle folded cloth bands across chest
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#443f48' : '#2d2a31';
    ctx.beginPath();
    ctx.moveTo(0, 60 + i * 52);
    ctx.quadraticCurveTo(w * 0.5, 95 + i * 52, w, 50 + i * 52);
    ctx.lineTo(w, 86 + i * 52);
    ctx.quadraticCurveTo(w * 0.5, 128 + i * 52, 0, 92 + i * 52);
    ctx.closePath();
    ctx.fill();
  }
  // Crimson-red stitching accent lines (iconic look from reference!)
  ctx.strokeStyle = '#b43e42';
  ctx.lineWidth = 6;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.moveTo(w * 0.14, 0); ctx.lineTo(w * 0.86, h * 0.78);
  ctx.moveTo(w * 0.08, h * 0.24); ctx.lineTo(w * 0.76, h * 0.94);
  ctx.stroke();
  ctx.setLineDash([]);

  // Heavy diagonal leather harness strap + iron ring buckle
  ctx.strokeStyle = '#5c4a46';
  ctx.lineWidth = 42;
  ctx.beginPath();
  ctx.moveTo(w * 0.06, h * 0.05); ctx.lineTo(w * 0.92, h * 0.78);
  ctx.stroke();
  ctx.strokeStyle = '#9c4545';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(w * 0.06, h * 0.01); ctx.lineTo(w * 0.92, h * 0.74);
  ctx.moveTo(w * 0.06, h * 0.09); ctx.lineTo(w * 0.92, h * 0.82);
  ctx.stroke();

  // Iron chest ring
  ctx.strokeStyle = '#8b92a1';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.arc(w * 0.5, h * 0.43, 30, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#151417';
  ctx.beginPath(); ctx.arc(w * 0.5, h * 0.43, 18, 0, Math.PI * 2); ctx.fill();

  // Waist leather sash + studs
  ctx.fillStyle = '#2E2322';
  ctx.fillRect(0, h * 0.78, w, h * 0.22);
  ctx.fillStyle = '#696C75';
  for (let x = 36; x < w - 20; x += 68) {
    ctx.beginPath(); ctx.arc(x, h * 0.89, 7, 0, Math.PI * 2); ctx.fill();
  }
  addNoise(ctx, w, h, 0.06, 1800);
  return finalizeTex(c, true);
}

export function createAssassinSleeveTexture() {
  const w = 256, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#212024';
  ctx.fillRect(0, 0, w, h);
  // Leather armguard plates with crimson edges
  ctx.fillStyle = '#312929';
  ctx.fillRect(10, 40, w - 20, 150);
  ctx.fillRect(10, 220, w - 20, 190);
  ctx.strokeStyle = '#8B2E32';
  ctx.lineWidth = 5;
  ctx.strokeRect(12, 42, w - 24, 146);
  ctx.strokeRect(12, 222, w - 24, 186);
  // Fingerless glove dark hand
  ctx.fillStyle = '#1B1A1D';
  ctx.fillRect(0, h * 0.82, w, h * 0.18);
  ctx.fillStyle = '#6A6E78';
  for (let x = 28; x < w - 20; x += 50) {
    ctx.beginPath(); ctx.arc(x, h * 0.76, 6, 0, Math.PI * 2); ctx.fill();
  }
  addNoise(ctx, w, h, 0.06, 800);
  return finalizeTex(c, true);
}

export function createAssassinLegTexture() {
  const w = 256, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1C1B1F';
  ctx.fillRect(0, 0, w, h);
  // Subtle white rune stitching & buckle wraps
  ctx.strokeStyle = 'rgba(215,215,225,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(42, 40); ctx.lineTo(100, 120); ctx.lineTo(48, 175);
  ctx.moveTo(155, 65); ctx.lineTo(205, 130);
  ctx.stroke();
  // Studs
  ctx.fillStyle = '#8A8D96';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.arc(58 + (i % 2) * 26, 260 + i * 32, 5, 0, Math.PI * 2); ctx.fill();
  }
  // Leather straps
  ctx.fillStyle = '#332928';
  ctx.fillRect(0, 210, w, 28);
  ctx.fillRect(0, 385, w, 34);
  addNoise(ctx, w, h, 0.05, 800);
  return finalizeTex(c, true);
}

/** Generate ultra-crisp 512x512 transparent anime/chibi Roblox face decals */
export function createFaceDecals() {
  const make = (drawFn) => {
    const c = makeCanvas(512, 512);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 512, 512);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    drawFn(ctx);
    return finalizeTex(c, true);
  };

  return {
    // Hero calm closed eyes (— —)
    hero_calm: make((ctx) => {
      ctx.strokeStyle = '#141214';
      ctx.lineWidth = 14;
      // Eyebrows
      ctx.beginPath();
      ctx.moveTo(132, 200); ctx.quadraticCurveTo(175, 190, 214, 198);
      ctx.moveTo(298, 198); ctx.quadraticCurveTo(337, 190, 380, 200);
      ctx.stroke();
      // Closed flat eyes
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.moveTo(138, 258); ctx.lineTo(212, 258);
      ctx.moveTo(300, 258); ctx.lineTo(374, 258);
      ctx.stroke();
      // Calm tiny mouth
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(232, 342); ctx.quadraticCurveTo(256, 344, 280, 340);
      ctx.stroke();
    }),

    // Hero smug smirk (reference 13.0s frame!)
    hero_smirk: make((ctx) => {
      ctx.strokeStyle = '#141214';
      // Confident thick slanted brows
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(126, 190); ctx.lineTo(216, 204);
      ctx.moveTo(298, 204); ctx.lineTo(386, 184);
      ctx.stroke();
      // Half-lidded dark eyes
      ctx.fillStyle = '#141214';
      ctx.beginPath(); ctx.ellipse(176, 258, 28, 17, 0.08, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(336, 258, 28, 17, -0.08, 0, Math.PI * 2); ctx.fill();
      // Sharp eyelid tops
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(136, 240); ctx.lineTo(212, 248);
      ctx.moveTo(300, 248); ctx.lineTo(376, 236);
      ctx.stroke();
      // Little cheek slash mark / glint
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(246, 286); ctx.lineTo(252, 298); ctx.stroke();
      // Wide confident side smirk
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.moveTo(216, 344); ctx.quadraticCurveTo(278, 366, 314, 318);
      ctx.stroke();
    }),

    // Assassin shocked wide eyes + line mouth (0.0s frame!)
    assn_shock_line: make((ctx) => {
      // Big round white sclera with crisp ink outline
      for (const ex of [186, 326]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#111114';
        ctx.lineWidth = 11;
        ctx.beginPath(); ctx.arc(ex, 248, 44, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Tiny startled pupil
        ctx.fillStyle = '#111114';
        ctx.beginPath(); ctx.arc(ex, 248, 9, 0, Math.PI * 2); ctx.fill();
      }
      // Subtle raised brows
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(148, 178); ctx.quadraticCurveTo(186, 166, 224, 178);
      ctx.moveTo(288, 178); ctx.quadraticCurveTo(326, 166, 364, 178);
      ctx.stroke();
      // Tight straight stunned mouth
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.moveTo(216, 348); ctx.lineTo(296, 348); ctx.stroke();
    }),

    // Assassin angry gritting teeth (ground slam / dash!)
    assn_angry: make((ctx) => {
      // Furrowed thick V brows
      ctx.strokeStyle = '#111114';
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.moveTo(126, 198); ctx.lineTo(222, 226);
      ctx.moveTo(386, 198); ctx.lineTo(290, 226);
      ctx.stroke();
      // Sharp glare eyes
      for (const ex of [182, 330]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.lineWidth = 10;
        ctx.beginPath(); ctx.ellipse(ex, 248, 30, 22, ex < 256 ? 0.2 : -0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#111114';
        ctx.beginPath(); ctx.arc(ex, 248, 10, 0, Math.PI * 2); ctx.fill();
      }
      // Gritted teeth rectangle!
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#111114';
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.roundRect(198, 314, 116, 48, 12); ctx.fill(); ctx.stroke();
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(198, 338); ctx.lineTo(314, 338);
      ctx.moveTo(232, 314); ctx.lineTo(232, 362);
      ctx.moveTo(256, 314); ctx.lineTo(256, 362);
      ctx.moveTo(280, 314); ctx.lineTo(280, 362);
      ctx.stroke();
    }),

    // Assassin crazy manic grin (dagger rush!)
    assn_crazy: make((ctx) => {
      for (const ex of [184, 328]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#111114';
        ctx.lineWidth = 10;
        ctx.beginPath(); ctx.arc(ex, 232, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#111114';
        ctx.beginPath(); ctx.arc(ex + (ex < 256 ? 4 : -4), 232, 7, 0, Math.PI * 2); ctx.fill();
        // Tiny crazy eye lines
        ctx.lineWidth = 5;
        ctx.beginPath(); ctx.arc(ex, 232, 16, 0, Math.PI * 2); ctx.stroke();
      }
      // Huge wide grinning mouth with teeth
      ctx.fillStyle = '#FFFFFF';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(182, 304);
      ctx.quadraticCurveTo(256, 314, 330, 304);
      ctx.quadraticCurveTo(324, 386, 256, 388);
      ctx.quadraticCurveTo(188, 386, 182, 304);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Vertical teeth dividers
      ctx.lineWidth = 5;
      for (const tx of [214, 240, 272, 298]) {
        ctx.beginPath(); ctx.moveTo(tx, 310); ctx.lineTo(tx, 376); ctx.stroke();
      }
    }),

    // Assassin shocked open mouth O (surprise circle / tent crash / pillar!)
    assn_shock_o: make((ctx) => {
      for (const ex of [186, 326]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#111114';
        ctx.lineWidth = 11;
        ctx.beginPath(); ctx.arc(ex, 238, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#111114';
        ctx.beginPath(); ctx.arc(ex, 238, 8, 0, Math.PI * 2); ctx.fill();
      }
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(148, 172); ctx.quadraticCurveTo(186, 152, 224, 170);
      ctx.moveTo(288, 170); ctx.quadraticCurveTo(326, 152, 364, 172);
      ctx.stroke();
      // Open screaming oval mouth with dark inside & small tongue
      ctx.fillStyle = '#1A1114';
      ctx.strokeStyle = '#111114';
      ctx.lineWidth = 10;
      ctx.beginPath(); ctx.ellipse(256, 344, 40, 50, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.roundRect(228, 300, 56, 18, 6); ctx.fill();
      ctx.fillStyle = '#D9646F';
      ctx.beginPath(); ctx.ellipse(256, 372, 24, 16, 0, 0, Math.PI * 2); ctx.fill();
    }),

    // Assassin panicked sweat drops (vortex / retreating!)
    assn_sweat: make((ctx) => {
      for (const ex of [184, 328]) {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#111114';
        ctx.lineWidth = 11;
        ctx.beginPath(); ctx.arc(ex, 238, 42, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#111114';
        ctx.beginPath(); ctx.arc(ex, 238, 7, 0, Math.PI * 2); ctx.fill();
      }
      // Wavy nervous mouth
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(192, 346);
      ctx.bezierCurveTo(214, 324, 232, 366, 256, 342);
      ctx.bezierCurveTo(280, 320, 298, 364, 320, 344);
      ctx.stroke();
      // Bright cyan anime sweat drops
      for (const [sx, sy, sc] of [[116, 236, 1.0], [398, 224, 1.15]]) {
        ctx.fillStyle = '#7CE5FF';
        ctx.strokeStyle = '#111114';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(sx, sy - 28 * sc);
        ctx.quadraticCurveTo(sx + 22 * sc, sy + 8 * sc, sx, sy + 24 * sc);
        ctx.quadraticCurveTo(sx - 22 * sc, sy + 8 * sc, sx, sy - 28 * sc);
        ctx.fill();
        ctx.stroke();
      }
    }),
  };
}
