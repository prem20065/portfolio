// The split portrait: the cartoon on one side, the same drawing rebuilt from code on the other. Drag the line, or use the arrow keys.
const source = `const prem = { base: 'Chennai', builds: ['websites', 'apps', 'ai agents'] }; async function start(idea) { const plan = await talk(idea); return build(plan).then(test).then(ship); } class Agent: def listen(self, voice): text = self.hear(voice); return self.answer(text) model.fit(X_train, y_train) @app.route('/predict') def predict(): return jsonify(model.predict(rows)) <main class="hero"><h1>hello</h1></main> .face { clip-path: inset(0 50% 0 0); display: grid } SELECT name, risk FROM queue ORDER BY score DESC; while (curious) { learn(); } `;
const CW = 6.6, CH = 10.2;                                     // one character's cell, in the drawing's 800 x 860 units
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

export async function face(header, say) {
  const svg = header.querySelector('#toon'), cv = header.querySelector('#codeface'), split = header.querySelector('#split'), g = cv.getContext('2d');
  // ---- the split ----
  let s = 50, drag = false;
  const set = (v) => { s = Math.min(94, Math.max(6, v)); header.style.setProperty('--s', s + '%'); split.setAttribute('aria-valuenow', Math.round(s)); };
  const at = (e) => { const r = header.getBoundingClientRect(); set(((e.clientX - r.left) / r.width) * 100); };
  split.addEventListener('pointerdown', (e) => { drag = true; split.setPointerCapture(e.pointerId); header.classList.add('drag'); e.preventDefault(); });
  split.addEventListener('pointermove', (e) => { if (drag) at(e); });
  const end = () => { if (!drag) return; drag = false; header.classList.remove('drag'); say(s > 60 ? 'toon' : s < 40 ? 'code' : 'half'); };
  split.addEventListener('pointerup', end); split.addEventListener('pointercancel', end);
  split.addEventListener('keydown', (e) => { const d = { ArrowLeft: -4, ArrowRight: 4 }[e.key]; if (d) { set(s + d); e.preventDefault(); } });
  // ---- eyes follow the pointer, and blink ----
  const pupils = svg.querySelectorAll('.pupil'), lids = svg.querySelectorAll('.lid');
  if (!still) {
    header.addEventListener('pointermove', (e) => { const r = svg.getBoundingClientRect(), x = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / 420)), y = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height * 0.46) / 300)); pupils.forEach((p) => p.setAttribute('transform', `translate(${x * 13} ${y * 7})`)); });
    setInterval(() => { lids.forEach((l) => { l.setAttribute('height', 48); setTimeout(() => l.setAttribute('height', 17), 130); }); }, 3800);
  }
  // ---- the code half ----
  await Promise.race([document.fonts?.load('700 20px "Overpass Mono"').catch(() => {}), new Promise((r) => setTimeout(r, 1500))]);
  const img = new Image(); img.src = 'data:image/svg+xml,' + encodeURIComponent(new XMLSerializer().serializeToString(svg)); await img.decode();
  const cols = Math.floor(800 / CW), rows = Math.floor(860 / CH), tmp = document.createElement('canvas'); tmp.width = cols * 4; tmp.height = rows * 4;
  const q = tmp.getContext('2d', { willReadFrequently: true }); q.drawImage(img, 0, 0, tmp.width, tmp.height); const d = q.getImageData(0, 0, tmp.width, tmp.height).data;
  const chars = source.replace(/\s+/g, '·'), cells = [];
  for (let y = 0, n = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    let r = 0, gr = 0, b = 0, a = 0; for (let i = 0; i < 16; i++) { const o = ((y * 4 + (i >> 2)) * tmp.width + x * 4 + (i & 3)) * 4, k = d[o + 3] / 255; r += d[o] * k; gr += d[o + 1] * k; b += d[o + 2] * k; a += k; }
    if (a < 7) continue; r /= a; gr /= a; b /= a; const l = 0.3 * r + 0.59 * gr + 0.11 * b, warm = r - b;
    // lift every colour so it still reads on the dark side: skin glows orange, hair turns lilac
    const c = warm > 120 && gr > 140 ? [215, 242, 74] : warm > 25 ? [Math.min(255, 70 + r * 1.32), 24 + gr * 1.42, 30 + b * 1.5] : l < 90 ? [70 + l * 1.7, 44 + l * 1.55, 122 + l * 1.5] : [r, gr, b];
    const rgb = (f, z) => `rgb(${c.map((v, i) => Math.min(255, Math.round(v * f + z[i]))).join()})`;
    cells.push({ x, y, c: rgb(1.06, [18, 18, 18]), bg: rgb(0.44, [20, 6, 24]), n: n++, l });
  }
  let k = 1;
  const put = (c, lit) => { g.fillStyle = c.bg; g.fillRect(c.x * CW, c.y * CH, CW + 0.4, CH + 0.4); g.fillStyle = lit ? '#fbf8ff' : c.c; g.fillText(chars[c.n % chars.length], c.x * CW, c.y * CH); };
  const draw = () => {
    const w = cv.clientWidth; if (!w) return; k = (w / 800) * Math.min(2, devicePixelRatio || 1); cv.width = Math.round(800 * k); cv.height = Math.round(860 * k);
    g.setTransform(k, 0, 0, k, 0, 0); g.font = '700 11px "Overpass Mono",ui-monospace,monospace'; g.textBaseline = 'top'; for (const c of cells) put(c);
  };
  draw(); new ResizeObserver(draw).observe(cv);
  // ---- a few characters keep being retyped ----
  if (!still) { let lit = [], seen = true; new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe(header);
    const redo = (c, on) => { put(c, on); };
    setInterval(() => { if (!seen || document.hidden || document.body.classList.contains('game')) return; lit.forEach((c) => redo(c)); const i = Math.floor(Math.random() * cells.length); lit = cells.slice(i, i + 14); lit.forEach((c) => { c.n += 1 + Math.floor(Math.random() * 40); redo(c, true); }); }, 90); }
}
