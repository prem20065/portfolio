// The split portrait: the cartoon on one side, the same picture rebuilt from code on the other. Drag the line, or use the arrow keys.
const source = `const prem = { base: 'Chennai', builds: ['websites', 'apps', 'ai agents'] }; async function start(idea) { const plan = await talk(idea); return build(plan).then(test).then(ship); } class Agent: def listen(self, voice): text = self.hear(voice); return self.answer(text) model.fit(X_train, y_train) @app.route('/predict') def predict(): return jsonify(model.predict(rows)) <main class="hero"><h1>hello</h1></main> .face { clip-path: inset(0 50% 0 0); display: grid } SELECT name, risk FROM queue ORDER BY score DESC; while (curious) { learn(); } `;
const W = 900, H = 862, CW = 5.4, CH = 8;                                     // one character's cell, in a 900 x 862 frame, the portrait's own shape
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

const stops = [[96, 24, 92], [206, 44, 74], [255, 96, 40], [255, 160, 70], [255, 226, 160]];
const ramp = (t) => { const p = Math.max(0, Math.min(0.999, t)) * 4, i = Math.floor(p); return stops[i].map((v, n) => v + (stops[i + 1][n] - v) * (p - i)); };

export async function face(header, say) {
  const pic = header.querySelector('#toon'), cv = header.querySelector('#codeface'), split = header.querySelector('#split'), g = cv.getContext('2d');
  // ---- the split ----
  let s = 50, drag = false;
  const set = (v) => { s = Math.min(94, Math.max(6, v)); header.style.setProperty('--s', s + '%'); split.setAttribute('aria-valuenow', Math.round(s)); };
  const at = (e) => { const r = header.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
  split.addEventListener('pointerdown', (e) => { drag = true; split.setPointerCapture(e.pointerId); header.classList.add('drag'); e.preventDefault(); });
  split.addEventListener('pointermove', (e) => { if (drag) at(e); });
  const end = () => { if (!drag) return; drag = false; header.classList.remove('drag'); say(s > 60 ? 'toon' : s < 40 ? 'code' : 'half'); };
  split.addEventListener('pointerup', end); split.addEventListener('pointercancel', end);
  split.addEventListener('keydown', (e) => { const d = { ArrowLeft: -4, ArrowRight: 4 }[e.key]; if (d) { set(s + d); e.preventDefault(); } });
  // ---- both halves lean a little towards the pointer ----
  if (!still) header.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { header.style.setProperty('--lx', `${((e.clientX / innerWidth) - 0.5) * 16}px`); } });
  // ---- the code half ----
  await Promise.race([document.fonts?.load('700 20px "Overpass Mono"').catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
  await pic.decode();
  const cols = Math.floor(W / CW), rows = Math.floor(H / CH), tmp = document.createElement('canvas'); tmp.width = cols * 4; tmp.height = rows * 4;
  const q = tmp.getContext('2d', { willReadFrequently: true }); q.drawImage(pic, 0, 0, tmp.width, tmp.height); const d = q.getImageData(0, 0, tmp.width, tmp.height).data;
  const chars = source.replace(/\s+/g, '·'), cells = [];
  for (let y = 0, n = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let r = 0, gr = 0, b = 0, a = 0; for (let i = 0; i < 16; i++) { const o = ((y * 4 + (i >> 2)) * tmp.width + x * 4 + (i & 3)) * 4, k = d[o + 3] / 255; r += d[o] * k; gr += d[o + 1] * k; b += d[o + 2] * k; a += k; }
    if (a < 7) continue; r /= a; gr /= a; b /= a; const l = 0.3 * r + 0.59 * gr + 0.11 * b, warm = r - b;
    // recolour by light and shadow so the features read: skin runs from plum through orange to cream, hair and shirt turn violet
    const c = warm > 34 && l > 36 ? ramp((l - 36) / 140) : l < 110 ? [62 + l * 1.5, 38 + l * 1.4, 118 + l * 1.3] : [250, 246, 255];
    const rgb = (f, z) => `rgb(${c.map((v, i) => Math.min(255, Math.round(v * f + z[i]))).join()})`;
    cells.push({ x, y, c: rgb(1.1, [14, 14, 14]), bg: rgb(0.56, [10, 2, 14]), n: n++, l });
  }
  let k = 1;
  const put = (c, lit) => { g.fillStyle = c.bg; g.fillRect(c.x * CW, c.y * CH, CW + 0.4, CH + 0.4); g.fillStyle = lit ? '#fbf8ff' : c.c; g.fillText(chars[c.n % chars.length], c.x * CW, c.y * CH); };
  const draw = () => {
    const w = cv.clientWidth; if (!w) return; k = (w / W) * Math.min(2, devicePixelRatio || 1); cv.width = Math.round(W * k); cv.height = Math.round(H * k);
    g.setTransform(k, 0, 0, k, 0, 0); g.font = '700 9px "Overpass Mono",ui-monospace,monospace'; g.textBaseline = 'top'; for (const c of cells) put(c);
  };
  draw(); new ResizeObserver(draw).observe(cv);
  // ---- a few characters keep being retyped ----
  if (!still) { let lit = [], seen = true; new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe(header);
    const redo = (c, on) => { put(c, on); };
    setInterval(() => { if (!seen || document.hidden || document.body.classList.contains('game')) return; lit.forEach((c) => redo(c)); const i = Math.floor(Math.random() * cells.length); lit = cells.slice(i, i + 14); lit.forEach((c) => { c.n += 1 + Math.floor(Math.random() * 40); redo(c, true); }); }, 90); }
}
