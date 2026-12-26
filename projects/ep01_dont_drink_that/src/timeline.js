/**
 * Episode 1 ("Don't Drink That") Exact Audio-Synced Shot Timeline & Word-Level Captions
 * Audio duration: 39.28s (exact ElevenLabs upload timestamps)
 */
export const DURATION = 39.28;

export const CAPTIONS = [
  { start: 0.78, end: 2.75, speaker: 'PIP', text: "DON'T! That sip kills you!" },
  { start: 3.74, end: 4.88, speaker: 'MOE', text: 'Which way this time?' },
  { start: 5.42, end: 6.32, speaker: 'PIP', text: '…This time?' },
  { start: 6.72, end: 7.56, speaker: 'MOE', text: 'Piano?' },
  { start: 7.80, end: 8.58, speaker: 'MOE', text: 'Bus?' },
  { start: 9.48, end: 10.95, speaker: 'MOE', text: 'Please not the goose.' },
  { start: 11.96, end: 13.18, speaker: 'PIP', text: 'You REMEMBER?' },
  { start: 13.64, end: 14.95, speaker: 'MOE', text: 'All forty-seven.' },
  { start: 15.38, end: 17.48, speaker: 'PIP', text: "I've… only seen eleven." },
  { start: 17.96, end: 19.48, speaker: 'MOE', text: 'Every time you save me…' },
  { start: 19.96, end: 21.02, speaker: 'MOE', text: 'you lose something.' },
  { start: 21.48, end: 22.52, speaker: 'PIP', text: 'Lose what?' },
  { start: 23.10, end: 24.16, speaker: 'PIP', text: "I'm fine!" },
  { start: 24.74, end: 25.56, speaker: 'PIP', text: '…Who’s that?' },
  { start: 26.30, end: 27.36, speaker: 'MOE', text: 'Your sister.' },
  { start: 27.96, end: 30.02, speaker: 'MOE', text: 'Save me, you forget more.' },
  { start: 30.52, end: 31.42, speaker: 'MOE', text: 'Let me drink…' },
  { start: 31.72, end: 33.12, speaker: 'MOE', text: 'you get one thing back.' },
  { start: 34.08, end: 35.24, speaker: 'PIP', text: 'Says who?' },
  { start: 35.96, end: 37.05, speaker: 'MOE', text: 'Says you.' },
  { start: 37.62, end: 38.75, speaker: 'PIP', text: "DON'T DRINK THAT!" },
];

export function drawHookBanner(ctx, t) {
  if (t > 2.85) return;
  const fade = t < 2.35 ? 1 : Math.max(0, 1 - (t - 2.35) / 0.50);
  const pop = t < 0.18 ? 0.85 + 0.15 * Math.sin((t / 0.18) * Math.PI * 0.5) : 1;
  ctx.save();
  ctx.globalAlpha = fade;
  ctx.translate(540, 210);
  ctx.scale(pop, pop);

  ctx.fillStyle = 'rgba(22, 18, 15, 0.86)';
  ctx.strokeStyle = '#FFD166';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(-410, -72, 820, 144, 24); ctx.fill(); ctx.stroke();

  ctx.font = '900 78px Impact, "Arial Black", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.strokeStyle = '#2B1F1A'; ctx.lineWidth = 12;
  ctx.strokeText("HE'S DIED 47 TIMES", 0, 4);
  ctx.fillStyle = '#FFD166';
  ctx.fillText("HE'S DIED 47 TIMES", 0, 4);
  ctx.restore();
}

export function drawCaptions(ctx, t) {
  const cap = CAPTIONS.find(c => t >= c.start && t <= c.end);
  if (!cap) return;
  const words = cap.text.split(' ');
  const prog = Math.min(1, Math.max(0, (t - cap.start) / (cap.end - cap.start)));
  const activeIdx = Math.min(words.length - 1, Math.floor(prog * words.length));
  const accent = cap.speaker === 'PIP' ? '#63C2FF' : '#FFD166';

  ctx.save();
  ctx.font = '900 72px "Arial Black", Impact, sans-serif';
  ctx.textBaseline = 'middle';
  const yBase = 1605;

  // Measure lines (wrap at 900px)
  const lines = [];
  let cur = [];
  let curW = 0;
  for (let i = 0; i < words.length; i++) {
    const ww = ctx.measureText(words[i] + ' ').width;
    if (curW + ww > 880 && cur.length) {
      lines.push(cur); cur = []; curW = 0;
    }
    cur.push({ w: words[i], idx: i, width: ww });
    curW += ww;
  }
  if (cur.length) lines.push(cur);

  // Subtle dark pill backdrop for maximum mobile readability
  const boxH = lines.length * 88 + 38;
  const maxLineW = Math.max(...lines.map(l => l.reduce((a, b) => a + b.width, 0)));
  ctx.fillStyle = 'rgba(20, 15, 12, 0.56)';
  ctx.beginPath(); ctx.roundRect(540 - maxLineW / 2 - 34, yBase - boxH / 2, maxLineW + 68, boxH, 24); ctx.fill();

  const startY = yBase - ((lines.length - 1) * 88) / 2;
  lines.forEach((line, li) => {
    const totalW = line.reduce((a, b) => a + b.width, 0);
    let x = 540 - totalW / 2;
    const ly = startY + li * 88;
    for (const item of line) {
      const isActive = item.idx === activeIdx;
      const isSpoken = item.idx <= activeIdx;
      ctx.save();
      ctx.translate(x + item.width / 2, ly);
      const sc = isActive ? 1.09 : 1.0;
      ctx.scale(sc, sc);
      ctx.textAlign = 'center';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#2B1F1A';
      ctx.lineWidth = 16;
      ctx.strokeText(item.w, 0, 0);
      ctx.fillStyle = isActive ? accent : (isSpoken ? '#FFFFFF' : 'rgba(255,255,255,0.68)');
      ctx.fillText(item.w, 0, 0);
      ctx.restore();
      x += item.width;
    }
  });
  ctx.restore();
}
