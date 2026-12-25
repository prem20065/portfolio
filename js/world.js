// The sea, the islands, the boat and the scanned bust. No assets besides the scan and two rocks cut from the same photo.
import * as T from '../vendor/three.min.js';

const C = { ink: 0x06222b, teal: 0x0f5460, foam: 0xeef5f2, peach: 0xffc496, sun: 0xff7d4d, haze: 0xe9a98a, rock: 0x4a3f3c, rockLight: 0x7a665c, grass: 0x7da33a, sand: 0xd8b48c, wood: 0x7b4a30, glass: 0x7fd6d6 };
const TAU = Math.PI * 2;
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const small = Math.min(innerWidth, innerHeight) < 600;
const SUN = new T.Vector3(-0.34, 0.13, -1).normalize();
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Same waves on the CPU (boat) and the GPU (water)
const W = [[0.11, 0.07, 1.1, 0.26], [-0.06, 0.15, 0.9, 0.2], [0.21, -0.17, 1.7, 0.09]];
const waveAt = (x, z, t) => W.reduce((s, [a, b, w, h]) => s + Math.sin(x * a + z * b + t * w) * h, 0);

async function pixels(url) {
  const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status);
  const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const c = document.createElement('canvas'); c.width = b.width; c.height = b.height;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0);
  return { canvas: c, w: b.width, h: b.height, data: g.getImageData(0, 0, b.width, b.height).data };
}
const texOf = (c, srgb) => { const t = new T.CanvasTexture(c); t.anisotropy = 4; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
function paint(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return texOf(c, true); }

const mats = new Map();
function mat(color, o = {}) {
  const k = color + JSON.stringify(o);
  if (!mats.has(k)) mats.set(k, new T.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...o }));
  return mats.get(k);
}
const glow = (color, i = 1) => mat(color, { emissive: color, emissiveIntensity: i });
function add(p, geo, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new T.Mesh(geo, typeof m === 'number' ? mat(m) : m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); p.add(o); return o;
}
const box = (a, b, c) => new T.BoxGeometry(a, b, c);
const cyl = (a, b, h, n = 12) => new T.CylinderGeometry(a, b, h, n);
const ball = (r, d = 1) => new T.IcosahedronGeometry(r, d);

// ---------- islands ----------
function ground(r, seed) {
  const pos = [], col = [], R = 9, N = 34, c = new T.Color();
  const H = (i, a) => {
    const k = i / R, n = Math.sin(a * 3 + seed) * 0.5 + Math.sin(a * 7 + seed * 2.3) * 0.3 + Math.sin(a * 13 + seed * 5) * 0.2;
    const rad = k * r * (1.12 + n * 0.12);
    const y = k < 0.62 ? 1.9 + Math.sin(a * 5 + i * 2 + seed) * 0.1 : 1.9 - ((k - 0.62) / 0.38) ** 1.3 * 3.7 + n * 0.5 * (1 - k);
    return [Math.cos(a) * rad, y, Math.sin(a) * rad];
  };
  for (let i = 0; i < R; i++) for (let j = 0; j < N; j++) {
    const a = (j / N) * TAU, b = ((j + 1) / N) * TAU, p = H(i, a), q = H(i, b), s = H(i + 1, a), u = H(i + 1, b);
    for (const tri of [[p, q, s], [q, u, s]]) {
      const y = (tri[0][1] + tri[1][1] + tri[2][1]) / 3, k = (i + 0.5) / R;
      c.set(k < 0.6 ? C.grass : y > 0.55 ? C.rockLight : y > -0.1 ? C.rock : 0x2b2a2c).multiplyScalar(0.86 + 0.28 * Math.abs(Math.sin(i * 12.9 + j * 7.3 + seed)));
      for (const v of tri) { pos.push(...v); col.push(c.r, c.g, c.b); }
    }
  }
  const o = new T.BufferGeometry();
  o.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); o.setAttribute('color', new T.Float32BufferAttribute(col, 3)); o.computeVertexNormals();
  return new T.Mesh(o, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 }));
}
function palm(p, x, z, h = 3.6) {
  const g = new T.Group(); g.position.set(x, 1.8, z); g.rotation.y = x * 7 + z; p.add(g);
  for (let i = 0; i < 4; i++) add(g, cyl(0.13, 0.17, h / 4 + 0.05, 6), C.wood, 0.06 * i * i, h / 8 + (i * h) / 4, 0, 0, 0, -0.06 * i);
  const leaf = new T.ConeGeometry(0.32, 2, 4); leaf.scale(1, 1, 0.2); leaf.translate(0, 1, 0);
  for (let i = 0; i < 7; i++) { const l = add(g, leaf, C.grass, 0.6, h, 0); l.rotation.set(0, (i / 7) * TAU, 1.85, 'YXZ'); }
}
const build = {
  rail(g) {
    const R = 5.3, tick = [];
    add(g, new T.TorusGeometry(R - 0.28, 0.07, 5, 60), 0xb9c4c4, 0, 2.2, 0, Math.PI / 2); add(g, new T.TorusGeometry(R + 0.28, 0.07, 5, 60), 0xb9c4c4, 0, 2.2, 0, Math.PI / 2);
    for (let i = 0; i < 36; i++) { const a = (i / 36) * TAU; add(g, box(1.1, 0.1, 0.26), C.wood, Math.cos(a) * R, 2.08, Math.sin(a) * R, 0, -a); }
    const cars = [0, 1, 2, 3].map((i) => {
      const c = new T.Group(); g.add(c);
      add(c, box(0.95, 1, 1.5), i ? C.foam : C.sun, 0, 0.75); add(c, box(0.99, 0.32, 1.15), glow(C.peach, 0.5), 0, 0.92); add(c, box(0.98, 0.16, 1.52), C.ink, 0, 0.4);
      if (!i) { add(c, cyl(0.17, 0.12, 0.5, 8), C.ink, 0, 1.45, 0.4); add(c, ball(0.14), glow(0xfff0d0, 1.6), 0, 0.62, 0.8); } return c;
    });
    add(g, box(3, 1.5, 1.7), C.peach, 0, 2.6); add(g, new T.ConeGeometry(2.3, 1.1, 4), C.sun, 0, 3.9, 0, 0, Math.PI / 4).scale.z = 0.72; add(g, box(0.7, 1, 0.1), C.ink, 0, 2.4, 0.86);
    add(g, cyl(0.12, 0.14, 4.6, 8), C.foam, 2.9, 3.9, 1); const dish = add(g, new T.ConeGeometry(0.9, 0.5, 14, 1, true), mat(C.foam, { side: T.DoubleSide }), 2.9, 6.4, 1, 1);
    const lamps = [glow(C.sun, 1).clone(), glow(0x9be36a, 1).clone()]; add(g, cyl(0.08, 0.08, 2.6, 6), C.ink, -3, 3.2, 1.2); add(g, box(0.5, 1, 0.3), C.ink, -3, 4.8, 1.2); add(g, ball(0.17), lamps[0], -3, 5.05, 1.4); add(g, ball(0.17), lamps[1], -3, 4.6, 1.4);
    return (t) => { cars.forEach((c, i) => { const a = -t * 0.35 + i * 0.32; c.position.set(Math.cos(a) * R, 2.1, Math.sin(a) * R); c.rotation.y = -a + Math.PI; }); dish.rotation.z = t; const on = t % 4 < 2; lamps[0].emissiveIntensity = on ? 1.6 : 0.05; lamps[1].emissiveIntensity = on ? 0.05 : 1.6; };
  },
  canvas(g) {
    const h = new T.Group(); h.position.set(0, 3.6, 0); g.add(h); const s = mat(0x8a5638);
    add(h, new T.CapsuleGeometry(0.85, 0.9, 4, 10), s, 0, 0, 0).scale.z = 0.55; add(h, cyl(0.62, 0.7, 1.4, 10), C.ink, 0, -1.4); add(h, cyl(0.74, 0.74, 0.3, 10), C.foam, 0, -0.85);
    add(h, new T.CapsuleGeometry(0.23, 1.7, 4, 8), s, -0.5, 1.65, 0);
    for (const x of [-0.02, 0.4, 0.76]) add(h, new T.CapsuleGeometry(0.23, 0.5, 4, 8), s, x, 0.8, 0.32, 1.1);
    add(h, new T.CapsuleGeometry(0.22, 0.7, 4, 8), s, -0.75, 0.2, 0.42, 0.5, 0, -0.9);
    const tip = add(h, ball(0.24, 2), glow(0xfff0d0, 2), -0.5, 2.9, 0);
    const pts = [...Array(9)].map((_, i) => { const a = i * 0.85; return new T.Vector3(-0.5 + Math.sin(a) * (0.6 + i * 0.42), 6.5 + i * 0.55 + Math.cos(a) * 0.5 - (i === 0 ? 0.6 : 0), Math.cos(a) * (0.4 + i * 0.3)); });
    const ribbons = [C.sun, C.peach, C.glass].map((c, i) => { const geo = new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => p.clone().add(new T.Vector3(i * 0.42 - 0.42, i * 0.3, i * 0.25)))), 130, 0.17, 7); const m = add(g, geo, mat(c, { emissive: c, emissiveIntensity: 0.55, flatShading: false })); return m.geometry; });
    for (let i = 0; i < 4; i++) add(g, cyl(0.6, 0.6, 0.3, 16), [C.sun, C.peach, C.glass, C.foam][i], -3.6 + i * 2.2, 2.05, 3.6);
    return (t) => { ribbons.forEach((r) => { const n = r.index.count, k = still ? 1 : clamp((t * 0.22) % 1.5, 0, 1); r.setDrawRange(0, Math.floor((n * k) / 42) * 42); }); h.rotation.z = Math.sin(t * 1.4) * 0.09; tip.scale.setScalar(1 + Math.sin(t * 5) * 0.15); };
  },
  gravity(g) {
    const p = new T.Group(); p.position.y = 7; g.add(p);
    add(p, ball(1.9, 3), mat(C.sun, { flatShading: false })); add(p, ball(1.94, 1), new T.MeshBasicMaterial({ color: C.peach, wireframe: true, transparent: true, opacity: 0.35 }));
    const ring = add(p, new T.RingGeometry(2.6, 3.7, 60), mat(C.peach, { side: T.DoubleSide, transparent: true, opacity: 0.85 }), 0, 0, 0, 1.25, 0.2); const ring2 = add(p, new T.RingGeometry(3.9, 4.1, 60), mat(C.foam, { side: T.DoubleSide }), 0, 0, 0, 1.25, 0.2);
    // task card, notebook and timer in orbit
    const card = new T.Group(), note = new T.Group(), clock = new T.Group(); p.add(card, note, clock);
    add(card, box(1.5, 1.1, 0.12), C.foam); for (let i = 0; i < 3; i++) { add(card, box(0.16, 0.16, 0.05), C.sun, -0.52, 0.3 - i * 0.3, 0.08); add(card, box(0.8, 0.09, 0.05), C.ink, 0.12, 0.3 - i * 0.3, 0.08); }
    add(note, box(1, 1.3, 0.25), C.teal); add(note, box(0.18, 1.34, 0.28), C.foam, -0.35);
    add(clock, cyl(0.65, 0.65, 0.2, 24), C.foam, 0, 0, 0, Math.PI / 2); const hand = add(clock, box(0.08, 0.5, 0.06), C.sun, 0, 0.18, 0.14);
    add(g, cyl(1.5, 2, 0.5, 8), C.foam, 0, 2.05); const beam = add(g, cyl(0.6, 1.3, 3.2, 20, 1), new T.MeshBasicMaterial({ color: C.peach, transparent: true, opacity: 0.22, depthWrite: false }), 0, 3.7);
    return (t) => { p.position.y = 7.2 + Math.sin(t) * 0.25; ring.rotation.z = ring2.rotation.z = t * 0.2; [card, note, clock].forEach((o, i) => { const a = t * 0.5 + (i * TAU) / 3; o.position.set(Math.cos(a) * 4.9, Math.sin(a) * 1.4, Math.sin(a) * 4.4); }); hand.parent.children[1].rotation.z = -t; hand.position.set(Math.sin(t) * 0.2, Math.cos(t) * 0.2, 0.14); beam.material.opacity = 0.2 + Math.sin(t * 2) * 0.05; };
  },
  recipe(g) {
    const pr = [[0.2, 0], [1.5, 0.12], [2.6, 0.9], [3.1, 1.9], [3.2, 2.1], [2.95, 2.05], [2.4, 1.05], [0.1, 0.5]].map((v) => new T.Vector2(...v));
    add(g, new T.LatheGeometry(pr, 30), mat(C.foam, { side: T.DoubleSide, flatShading: false }), 0, 2.3); add(g, new T.TorusGeometry(2.96, 0.13, 6, 40), C.sun, 0, 4.05, 0, Math.PI / 2); add(g, cyl(2.75, 2.75, 0.1, 30), 0xe2893f, 0, 3.95); add(g, cyl(1.4, 1.7, 0.5, 14), C.wood, 0, 2.1);
    const f = []; const put = (fn, i) => { const o = new T.Group(); fn(o); g.add(o); f.push(o); o.userData.a = (i / 6) * TAU; };
    put((o) => { add(o, ball(0.6, 2), 0xe04a32); add(o, new T.ConeGeometry(0.3, 0.2, 5), C.grass, 0, 0.6); }, 0);
    put((o) => { add(o, new T.ConeGeometry(0.33, 1.6, 8), 0xf08a34, 0, 0, 0, Math.PI); add(o, new T.ConeGeometry(0.25, 0.6, 5), C.grass, 0, 1); }, 1);
    put((o) => { add(o, new T.SphereGeometry(0.55, 14, 10), mat(0xfff3df, { flatShading: false })).scale.y = 1.25; }, 2);
    put((o) => { add(o, cyl(0.2, 0.26, 0.6, 8), 0xe9d9bf); add(o, new T.SphereGeometry(0.6, 12, 6, 0, TAU, 0, Math.PI / 2), 0xb98a64, 0, 0.2); }, 3);
    put((o) => { for (let i = 0; i < 4; i++) add(o, ball(0.36, 1), C.grass, Math.sin(i * 1.6) * 0.35, 0.4, Math.cos(i * 1.6) * 0.35); add(o, cyl(0.17, 0.2, 0.7, 7), 0xb7c97a); }, 4);
    put((o) => { add(o, box(0.95, 0.6, 0.8), 0xffce52); add(o, ball(0.14), 0xe0a52c, 0.3, 0.2, 0.4); }, 5);
    const spoon = new T.Group(); g.add(spoon); add(spoon, cyl(0.12, 0.15, 4.4, 8), C.wood, 0, 2.2); spoon.position.set(1.2, 3.7, 0); spoon.rotation.z = -0.5;
    return (t) => { f.forEach((o, i) => { const a = o.userData.a + t * 0.45; o.position.set(Math.cos(a) * 2.7, 6.3 + Math.sin(t * 1.3 + i * 1.7) * 0.7, Math.sin(a) * 2.7); o.rotation.set(Math.sin(t + i) * 0.3, t * 0.6 + i, 0.2); }); spoon.rotation.y = t * 0.8; };
  },
  cricket(g) {
    add(g, box(2.1, 0.12, 9), 0xd9bd8a, -2.6, 2.02);
    for (const x of [-0.42, 0, 0.42]) add(g, cyl(0.1, 0.1, 2.5, 8), C.peach, -2.6 + x, 3.25, -2.6);
    for (const x of [-0.21, 0.21]) add(g, cyl(0.06, 0.06, 0.42, 6), C.sun, -2.6 + x, 4.54, -2.6, 0, 0, Math.PI / 2);
    const h = [1.3, 1.9, 1.6, 2.5, 2.2, 3.1, 2.8, 3.7, 4.5]; // illustrative shape, not match data
    const at = (i) => new T.Vector3(0.3 + (i % 9) * 0.68, 0, 2.6 - i * 0.62);
    const bars = h.map((v, i) => { const p = at(i), b = add(g, box(0.52, 1, 0.52), i > 6 ? mat(C.sun, { transparent: true, opacity: 0.72 }) : mat(C.glass), p.x, 0, p.z); b.userData.h = v; return b; });
    const curve = new T.CatmullRomCurve3(h.map((v, i) => at(i).setY(2.6 + v))); add(g, new T.TubeGeometry(curve, 60, 0.07, 6), glow(C.foam, 0.5));
    const b = add(g, ball(0.32, 2), mat(0xb92f22, { flatShading: false })); add(b, new T.TorusGeometry(0.325, 0.03, 5, 24), C.foam);
    for (const [x, z] of [[-5.2, -3.6], [4.6, -4.4]]) { add(g, cyl(0.12, 0.2, 6, 6), C.foam, x, 4.4, z); const l = add(g, box(1.9, 1.1, 0.2), C.ink, x, 7.6, z, 0, x < 0 ? 0.6 : -0.6); for (let i = 0; i < 6; i++) add(l, ball(0.17), glow(0xfff0d0, 1.6), -0.6 + (i % 3) * 0.6, i < 3 ? 0.25 : -0.25, 0.14); }
    return (t) => { bars.forEach((o, i) => { const k = o.userData.h * (1 + Math.sin(t * 1.5 - i * 0.6) * 0.04); o.scale.y = k; o.position.y = 1.9 + k / 2; }); const u = (t * 0.16) % 1; curve.getPoint(u, b.position); b.position.y += 0.4 + Math.abs(Math.sin(u * 28)) * 0.9; b.rotation.x = t * 5; };
  },
  mail(g) {
    add(g, cyl(0.22, 0.28, 2.4, 8), C.wood, 0, 3); const bx = new T.Group(); bx.position.set(0, 4.9, 0); g.add(bx);
    add(bx, box(2.2, 1.4, 3.2), C.sun); add(bx, cyl(1.1, 1.1, 3.2, 18, 1), C.sun, 0, 0.7, 0, Math.PI / 2); add(bx, box(1.7, 1.5, 0.08), C.ink, 0, 0.2, 1.62); add(bx, box(0.1, 1.3, 0.2), C.foam, 1.2, 1, -0.4); add(bx, box(0.1, 0.5, 0.8), C.foam, 1.2, 1.5, -0.1);
    const env = paint(256, 176, (c, w, h) => { c.fillStyle = '#eef5f2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#06222b'; c.lineWidth = 9; c.strokeRect(4, 4, w - 8, h - 8); c.beginPath(); c.moveTo(4, 6); c.lineTo(w / 2, h * 0.6); c.lineTo(w - 4, 6); c.stroke(); c.fillStyle = '#ff7d4d'; c.beginPath(); c.arc(w / 2, h * 0.6, 17, 0, 7); c.fill(); });
    const m = new T.MeshStandardMaterial({ map: env, side: T.DoubleSide, roughness: 1 }); const es = [...Array(12)].map(() => add(g, box(1.35, 0.92, 0.06), m));
    for (let i = 0; i < 7; i++) add(g, box(1.35, 0.06, 0.92), m, -3.4 + (i % 2) * 0.1, 2 + i * 0.09, 1.6, 0, i * 0.5);
    return (t) => es.forEach((e, i) => { const u = (t * 0.075 + i / 12) % 1, a = i * 2.4 + u * 2.2, r = 0.2 + u * 8.5; e.position.set(Math.cos(a) * r, 5.2 + Math.sin(u * Math.PI) * 5, 1.6 * (1 - u) + Math.sin(a) * r); e.rotation.set(Math.sin(t + i) * 0.4, -a, Math.sin(t * 1.4 + i) * 0.25); e.scale.setScalar(Math.min(1, u * 8, (1 - u) * 6) + 0.001); });
  },
  office(g) {
    const win = (nx, ny) => paint(nx * 16, ny * 16, (c, w, h) => { c.fillStyle = '#123f4a'; c.fillRect(0, 0, w, h); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { c.fillStyle = (x * 7 + y * 5 + x * y) % 5 < 3 ? '#ffd9a8' : '#2b7280'; c.fillRect(x * 16 + 3, y * 16 + 3, 10, 9); } });
    for (const [x, z, w, h] of [[-2, -1, 2.6, 6.4], [1.2, -2, 2.3, 4.4], [0.6, 1.6, 2.6, 2.8]]) { const tx = win(5, Math.round(h * 2)), m = new T.MeshStandardMaterial({ map: tx, emissiveMap: tx, emissive: 0xffffff, emissiveIntensity: 0.4 }); const top = mat(C.foam); add(g, box(w, h, w), [m, m, top, top, m, m], x, 1.9 + h / 2, z); }
    const cr = new T.Group(); cr.position.set(4, 1.9, 0.6); g.add(cr); add(cr, box(0.35, 8, 0.35), C.sun, 0, 4); const arm = new T.Group(); arm.position.y = 8; cr.add(arm); add(arm, box(7, 0.3, 0.3), C.sun, -1.8); add(arm, box(0.9, 0.7, 0.6), C.ink, 1.3, -0.2); add(arm, cyl(0.03, 0.03, 2.6, 4), C.foam, -4.6, -1.3);
    add(arm, box(1.5, 1, 0.14), C.foam, -4.6, -3); add(arm, box(1.5, 0.24, 0.16), C.sun, -4.6, -2.62); palm(g, -4.6, 3.4);
    return (t) => { arm.rotation.y = Math.sin(t * 0.25) * 0.7; };
  },
  college(g) {
    for (let i = 0; i < 3; i++) add(g, box(8 - i * 0.7, 0.3, 5.4 - i * 0.7), C.foam, 0, 2.05 + i * 0.3); add(g, box(5.6, 2.9, 2.8), C.teal, 0, 4.25, -0.5);
    for (let i = 0; i < 6; i++) add(g, cyl(0.24, 0.3, 2.9, 10), C.foam, -2.6 + i * 1.04, 4.2, 1.35); add(g, box(6.4, 0.45, 4.2), C.foam, 0, 5.85, 0.05);
    const s = new T.Shape([new T.Vector2(-3.3, 0), new T.Vector2(3.3, 0), new T.Vector2(0, 1.6)]); add(g, new T.ExtrudeGeometry(s, { depth: 4, bevelEnabled: false }), C.peach, 0, 6.05, -1.95);
    const cap = new T.Group(); cap.position.y = 9.6; g.add(cap); add(cap, box(2.2, 0.14, 2.2), C.ink); add(cap, cyl(0.75, 0.75, 0.6, 14), C.ink, 0, -0.35); add(cap, cyl(0.04, 0.04, 1.1, 5), C.sun, 1, -0.5, 1); add(cap, cyl(0.12, 0.16, 0.4, 7), C.sun, 1, -1.1, 1); palm(g, 5.2, 2.6); palm(g, -5.2, 2.2, 3);
    return (t) => { cap.rotation.y = t * 0.5; cap.position.y = 9.4 + Math.sin(t * 1.2) * 0.25; };
  },
  light(g) {
    const st = paint(16, 128, (c) => { for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#eef5f2' : '#06222b'; c.fillRect(0, i * 18.3, 16, 19); } });
    add(g, cyl(1.15, 1.9, 8, 24), new T.MeshStandardMaterial({ map: st, roughness: 0.8 }), 0, 5.8); add(g, cyl(1.7, 1.5, 0.3, 20), C.foam, 0, 9.95); add(g, cyl(0.85, 0.85, 1.5, 14), mat(C.glass, { transparent: true, opacity: 0.4 }), 0, 10.8); add(g, ball(0.5, 2), glow(0xfff0d0, 2.2), 0, 10.8); add(g, new T.ConeGeometry(1.35, 1.1, 20), C.sun, 0, 12.1);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying float d;void main(){d=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float d;void main(){gl_FragColor=vec4(1.,.86,.62,.34*d*d);}' });
    const cone = new T.ConeGeometry(2.8, 26, 24, 1, true); cone.translate(0, -13, 0); const bm = new T.Group(); bm.position.y = 10.8; g.add(bm); add(bm, cone, m, 0, 0, 0, 0, 0, Math.PI / 2); add(bm, cone, m, 0, 0, 0, 0, 0, -Math.PI / 2);
    add(g, box(2.6, 1.6, 2), C.peach, 2.9, 2.6, 0.6); add(g, new T.ConeGeometry(2, 1, 4), C.sun, 2.9, 3.9, 0.6, 0, Math.PI / 4); palm(g, -3.8, 2);
    return (t) => { bm.rotation.y = t * 0.6; };
  },
};

// ---------- captain and boat ----------
function captain() {
  const g = new T.Group(), skin = mat(0x6e4128, { flatShading: false, roughness: 0.6 }), suit = mat(0x17181c, { flatShading: false }), hair = mat(0x0c0a0c);
  for (const s of [-1, 1]) { add(g, new T.CapsuleGeometry(0.13, 0.62, 4, 10), suit, s * 0.16, 0.45); add(g, box(0.2, 0.12, 0.38), 0x120d0c, s * 0.16, 0.06, 0.06); }
  const body = add(g, new T.CapsuleGeometry(0.33, 0.55, 6, 16), suit, 0, 1.2); body.scale.z = 0.66;
  add(g, box(0.27, 0.62, 0.06), 0xf4f4f2, 0, 1.3, 0.2); add(g, box(0.08, 0.5, 0.03), 0x101114, 0, 1.33, 0.24); add(g, box(0.1, 0.03, 0.035), 0xe0a550, 0, 1.36, 0.245); add(g, box(0.27, 0.32, 0.075), 0x3d3f46, 0, 1.13, 0.2);
  for (const s of [-1, 1]) { add(g, box(0.12, 0.66, 0.07), suit, s * 0.15, 1.3, 0.225, 0, 0, s * -0.2); }
  add(g, cyl(0.12, 0.13, 0.2, 10), skin, 0, 1.76); const head = new T.Group(); head.position.y = 2.1; g.add(head);
  add(head, new T.SphereGeometry(0.29, 20, 16), skin).scale.set(0.92, 1.12, 0.95);
  for (const s of [-1, 1]) { add(head, ball(0.065, 1), skin, s * 0.275, -0.01, 0); add(head, new T.SphereGeometry(0.045, 8, 8), 0xffffff, s * 0.105, 0.03, 0.248); add(head, new T.SphereGeometry(0.027, 8, 8), 0x130b09, s * 0.105, 0.03, 0.285); add(head, box(0.12, 0.028, 0.03), hair, s * 0.105, 0.115, 0.262, 0, 0, s * -0.1); }
  add(head, new T.ConeGeometry(0.045, 0.12, 6), skin, 0, -0.03, 0.285); add(head, box(0.15, 0.028, 0.03), hair, 0, -0.105, 0.268); add(head, box(0.1, 0.022, 0.02), 0x9a4f44, 0, -0.155, 0.255);
  const crop = add(head, new T.SphereGeometry(0.305, 20, 12, 0, TAU, 0, 1.42), hair, 0, 0.045, -0.035, -0.32); crop.scale.set(0.96, 1.06, 1);
  for (let i = 0; i < 9; i++) add(head, new T.CapsuleGeometry(0.045, 0.2, 3, 6), hair, -0.17 + i * 0.043, 0.33 + Math.sin((i / 8) * Math.PI) * 0.035, 0.1, 1.15, 0, 0.35);
  for (const s of [-1, 1]) { add(head, box(0.17, 0.115, 0.03), mat(0x1b2a3c, { roughness: 0.15, metalness: 0.4 }), s * 0.105, 0.03, 0.31); add(head, box(0.02, 0.025, 0.3), 0xe0a550, s * 0.255, 0.05, 0.17); } add(head, box(0.4, 0.022, 0.03), 0xe0a550, 0, 0.09, 0.31);
  // arms: shoulder and elbow joints, so poses can blend
  const arms = [-1, 1].map((s) => {
    const sh = new T.Group(), el = new T.Group(); sh.position.set(s * 0.34, 1.52, 0); el.position.y = -0.46; g.add(sh); sh.add(el);
    add(sh, new T.CapsuleGeometry(0.095, 0.4, 4, 10), suit, 0, -0.23); add(el, new T.CapsuleGeometry(0.085, 0.3, 4, 10), suit, 0, -0.18); add(el, cyl(0.082, 0.082, 0.05, 10), 0xf4f4f2, 0, -0.37); add(el, ball(0.095, 2), skin, 0, -0.45);
    return { s, sh, el };
  });
  // [shoulder forward, shoulder out, elbow in, elbow forward] for the left arm, then the right
  const P = { hips: [[0, 0.85, -1.75, 0.35], [0, 0.85, -1.75, 0.35]], wave: [[0, 0.85, -1.75, 0.35], [0, 2.35, 0.55, 0]], cheer: [[0, 2.6, 0.25, 0], [0, 2.6, 0.25, 0]], shock: [[-1.5, 0.5, -0.5, -0.9], [-1.5, 0.5, -0.5, -0.9]], point: [[0, 0.85, -1.75, 0.35], [-1.5, 0.15, 0, 0]], think: [[-0.5, 0.2, -1.5, -0.6], [-0.95, 0.1, -0.35, -1.85]] };
  const now = [[0, 0.85, -1.75, 0.35], [0, 0.85, -1.75, 0.35]]; let face = 0;
  const act = (mood, t, dt, steer) => {
    const k = 1 - Math.exp(-dt * 9), to = P[mood] || P.hips;
    arms.forEach((a, i) => { for (let j = 0; j < 4; j++) now[i][j] += (to[i][j] - now[i][j]) * k; const [f, o, e, ef] = now[i], wag = mood === 'wave' && i ? Math.sin(t * 10) * 0.35 : mood === 'cheer' ? Math.sin(t * 12 + i) * 0.18 : 0; a.sh.rotation.set(f, 0, a.s * (o + wag * 0.4)); a.el.rotation.set(ef, 0, a.s * (e + wag)); });
    const turn = mood === 'wave' || mood === 'cheer' || mood === 'think'; face += ((turn ? Math.PI * 0.9 : 0) - face) * (1 - Math.exp(-dt * 6)); g.rotation.y = face;
    g.position.y = 1 + (mood === 'cheer' ? Math.abs(Math.sin(t * 7)) * 0.42 : 0); g.rotation.x = mood === 'shock' ? -0.22 : 0; g.rotation.z = -steer * 0.16;
    head.rotation.set(mood === 'shock' ? 0.1 : mood === 'think' ? 0.05 : -0.2, steer * 0.5, mood === 'think' ? 0.15 : 0);
  };
  return { g, head, act };
}
function boat() {
  const g = new T.Group(), hull = new T.Shape(); hull.moveTo(0, 3.1); hull.quadraticCurveTo(1.35, 1.2, 1.05, -2.2); hull.lineTo(-1.05, -2.2); hull.quadraticCurveTo(-1.35, 1.2, 0, 3.1);
  const e = (d, s) => { const o = new T.ExtrudeGeometry(hull, { depth: d, bevelEnabled: true, bevelSize: s, bevelThickness: 0.14, bevelSegments: 2, curveSegments: 14 }); o.rotateX(Math.PI / 2); return o; };
  add(g, e(0.5, 0.05), mat(C.foam, { flatShading: false }), 0, 0.75); add(g, e(0.12, 0.1), mat(C.sun, { flatShading: false }), 0, 0.86); add(g, e(0.05, -0.2), mat(C.wood, { flatShading: false }), 0, 1.02);
  const ring = add(g, new T.TorusGeometry(1.35, 0.07, 6, 44), glow(0xffdcb0, 1.8), 0, 0.1, 0, Math.PI / 2); ring.scale.y = 1.7;
  add(g, cyl(0.06, 0.08, 6, 8), C.foam, 0, 3.9, 0.7);
  const st = paint(8, 256, (c) => { c.fillStyle = '#f6f3ee'; c.fillRect(0, 0, 8, 256); c.fillStyle = '#0b2b35'; for (let i = 0; i < 11; i++) c.fillRect(0, i * 24, 8, 10); }), sm = new T.MeshStandardMaterial({ map: st, side: T.DoubleSide, roughness: 1, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.16 });
  const sail = (dir, w, h) => { const o = new T.PlaneGeometry(1, 1, 10, 14), p = o.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + 0.5, u = p.getX(i) + 0.5, r = 1 - v; p.setXYZ(i, Math.sin(u * Math.PI * 0.8) * 0.5 * r, v * h, dir * u * w * r); } o.computeVertexNormals(); return o; };
  const main = add(g, sail(-1, 2.7, 4.9), sm, 0, 1.9, 0.62), jib = add(g, sail(1, 2, 4), sm, 0, 1.6, 0.85);
  const flag = add(g, new T.ConeGeometry(0.2, 0.9, 3), C.sun, 0, 6.8, 0.25, -Math.PI / 2);
  const cap = captain(); cap.g.position.set(0.55, 1.0, -1.35); cap.g.scale.setScalar(0.92); g.add(cap.g);
  return { g, ring, sails: [main, jib], flag, cap };
}

// ---------- scanned bust ----------
async function bust(url) {
  const [data, color] = await Promise.all([pixels(url + 'bust-data.png'), pixels(url + 'bust-color.jpg')]);
  const s = small ? 2 : 1, nx = Math.floor((data.w - 1) / s), ny = Math.floor((data.h - 1) / s), H = 14, K = H / data.h;
  const geo = new T.PlaneGeometry(data.w * K, H, nx, ny), p = geo.attributes.position, wt = new Float32Array(p.count), loose = [];
  for (let j = 0, i = 0; j <= ny; j++) for (let x = 0; x <= nx; x++, i++) {
    const o = (j * s * data.w + x * s) * 4, d = (data.data[o] * 256 + data.data[o + 1]) / 65535; wt[i] = data.data[o + 2] / 255;
    p.setZ(i, (0.5 - d) * 2.9);
    if (wt[i] > 0.06 && wt[i] < 0.75 && Math.random() < (small ? 0.4 : 0.16)) loose.push(p.getX(i), p.getY(i), p.getZ(i), Math.random());
  }
  geo.setAttribute('w', new T.BufferAttribute(wt, 1)); geo.computeVertexNormals();
  const uni = { map: { value: texOf(color.canvas) }, t: { value: 0 }, show: { value: 0 }, sun: { value: SUN } };
  const m = new T.Mesh(geo, new T.ShaderMaterial({ uniforms: uni, side: T.DoubleSide,
    vertexShader: 'attribute float w;varying float vw;varying vec2 u;varying vec3 n,q;void main(){vw=w;u=uv;n=normalize(mat3(modelMatrix)*normal);q=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform sampler2D map;uniform float t,show;uniform vec3 sun;varying float vw;varying vec2 u;varying vec3 n,q;
    void main(){
      float l=abs(fract(q.y*5.)-.5)*2.;            // horizontal slats, like the striped shirt
      float edge=smoothstep(show*1.25-.12,show*1.25,u.y);
      float w=mix(vw,min(vw,.34),edge)*step(u.y,show*1.6);
      if(w<.03||w<.92*(1.-l)+.02) discard;
      vec3 c=texture2D(map,u).rgb;
      float g=dot(c,vec3(.3,.59,.11));
      float face=smoothstep(.44,.5,u.y); c=mix(vec3(g),c,.86)*mix(1.22,1.08,face); c=mix(c,c*vec3(1.06,.98,.92)+vec3(.0,.02,.03),.8);
      vec3 line=mix(vec3(1.,.77,.59),vec3(.93,.96,.95),l);
      c=mix(c,line*(.45+g*.8),smoothstep(.8,.3,w));
      c+=vec3(1.,.55,.32)*pow(clamp(1.-abs(n.z),0.,1.),2.)*.35*(1.-face*.9);
      float sweep=exp(-pow((u.y-fract(t*.11)*1.5+.2)*26.,2.)); c+=vec3(1.,.8,.6)*sweep*.28*(1.-face);
      if(!gl_FrontFacing) c=mix(vec3(.04,.2,.25),vec3(1.,.77,.59),step(.72,l)*.8);
      gl_FragColor=vec4(c,1.);
    }` }));
  const pg = new T.BufferGeometry(); const pp = [], pr = []; for (let i = 0; i < loose.length; i += 4) { pp.push(loose[i], loose[i + 1], loose[i + 2]); pr.push(loose[i + 3]); }
  pg.setAttribute('position', new T.Float32BufferAttribute(pp, 3)); pg.setAttribute('r', new T.Float32BufferAttribute(pr, 1));
  const dust = new T.Points(pg, new T.ShaderMaterial({ uniforms: { t: uni.t, show: uni.show, px: { value: 1 } }, transparent: true, depthWrite: false,
    vertexShader: 'attribute float r;uniform float t,show,px;varying float a;void main(){float k=fract(r*7.+t*(.05+r*.06));vec3 p=position;float s=sign(p.x)*(.4+r);p+=vec3(s*k*3.4,k*k*2.6+sin(t+r*40.)*.1,k*(r-.5)*5.);a=(1.-k)*min(1.,k*8.)*show;vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=px*(26.+r*34.)/-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader: 'varying float a;void main(){vec2 c=abs(gl_PointCoord-.5);if(c.y>.17)discard;gl_FragColor=vec4(1.,.84,.68,a*.9);}' }));
  dust.frustumCulled = false; // stance: straighten the head tilt and lean back so the chin lifts
  const lean = new T.Group(); lean.add(m, dust); lean.rotation.set(-0.13, 0, 0.13); lean.position.set(-0.2, 0.25, 0);
  const halo = new T.Group(), hm = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, side: T.DoubleSide, depthWrite: false, fog: false, blending: T.AdditiveBlending }); halo.position.set(0.3, 4.2, -2.6);
  const arcs = [[4.6, 4.68, 0, 5.2, 0.85], [5.0, 5.24, 0.4, 1.5, 0.5], [5.0, 5.24, 3.3, 1.1, 0.5], [5.55, 5.6, 1, 4.4, 0.6]].map(([a, b, from, len, o], i) => { const q = new T.Mesh(new T.RingGeometry(a, b, 90, 1, from, len), hm(i % 2 ? 0xffb27a : 0xfff0dc, o)); halo.add(q); return q; });
  const dial = new T.Group(); halo.add(dial); for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU, l = i % 6 ? 0.14 : 0.34, q = new T.Mesh(new T.PlaneGeometry(0.035, l), hm(0xfff0dc, 0.7)); q.position.set(Math.cos(a) * (6 + l / 2), Math.sin(a) * (6 + l / 2), 0); q.rotation.z = a - Math.PI / 2; dial.add(q); }
  let rx = 0, ry = 0, spinAt = 0, kick = 0, since = 9, kind = '', excite = 0;
  const live = (t, dt, px, py, hot) => {
    since += dt; excite += ((hot ? 1 : 0) - excite) * Math.min(1, dt * 5); kick *= Math.exp(-dt * 1.6);
    const e = Math.exp(-since * 2.2), nod = kind === 'nod' ? Math.sin(since * 11) * 0.1 * e : 0, shake = kind === 'shake' ? Math.sin(since * 13) * 0.16 * e : 0, hop = kind === 'hop' ? Math.abs(Math.sin(since * 7)) * 0.8 * e : 0;
    rx += (py * 0.16 - rx) * Math.min(1, dt * 3.5); ry += (px * 0.42 - ry) * Math.min(1, dt * 3.5);
    lean.rotation.set(-0.13 + rx + nod - excite * 0.04, ry + shake, 0.13 + shake * 0.3); lean.position.y = 0.25 + hop + (still ? 0 : Math.sin(t * 1.1) * 0.08);
    spinAt += dt * (1 + excite * 5 + kick * 9); arcs.forEach((q, i) => { q.rotation.z = spinAt * [0.12, -0.2, -0.2, 0.07][i]; }); dial.rotation.z = -spinAt * 0.04; halo.scale.setScalar(1 + kick * 0.09 + excite * 0.03); halo.rotation.y = ry * 0.4;
  };
  const feel = (k) => { kind = still ? '' : k; since = 0; kick = still ? 0 : 1; };
  const g = new T.Group(); g.add(halo, lean); g.position.y = 6.3; return { g, uni, dust, live, feel };
}

const SKY = `vec3 sky(vec3 d){float y=max(d.y,0.);vec3 a=vec3(1.,.74,.55),b=vec3(.84,.6,.53),c=vec3(.2,.44,.5),e=vec3(.03,.16,.21);
  vec3 s=mix(a,b,smoothstep(0.,.09,y));s=mix(s,c,smoothstep(.05,.32,y));s=mix(s,e,smoothstep(.25,.8,y));
  float k=max(dot(d,sun),0.);s+=vec3(1.,.62,.36)*pow(k,14.)*.36;return s;}`;

export async function createWorld({ canvas, labels, stick, map, say, ports, skills, found, dock, pick, event }) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.8);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 0.3, 900); scene.fog = new T.Fog(0xd9a08a, 70, 260);
  scene.add(new T.HemisphereLight(0xffd9c0, 0x2a5a66, 1.9)); const key = new T.DirectionalLight(0xffd2a6, 2.6); key.position.set(-30, 34, 26); scene.add(key); const back = new T.DirectionalLight(0xff9c66, 1.5); back.position.copy(SUN).multiplyScalar(80); scene.add(back);
  const u = { t: { value: 0 }, sun: { value: SUN }, me: { value: new T.Vector3() }, ping: { value: 99 }, eye: { value: cam.position } };

  const dome = new T.Mesh(new T.SphereGeometry(600, 40, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 sun;uniform float t;varying vec3 d;${SKY}
    float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec3 v=normalize(d);vec3 c=sky(v);float k=dot(v,sun);
      c=mix(c,vec3(1.,.95,.84),smoothstep(.9955,.9962,k));
      vec2 q=vec2(atan(v.x,-v.z)*5.,v.y*24.);float cl=n(q+t*.01)*.6+n(q*2.3)*.4;c=mix(c,mix(vec3(1.,.8,.66),vec3(.42,.5,.54),smoothstep(.1,.35,v.y)),smoothstep(.55,.85,cl)*.5*smoothstep(.02,.08,v.y)*smoothstep(.55,.2,v.y));
      vec2 s=v.xz/(v.y+.2)*42.;float st=step(.985,h(floor(s)))*smoothstep(.35,.0,length(fract(s)-.5))*smoothstep(.3,.6,v.y);c+=st*(.6+.4*sin(t*2.+h(floor(s))*60.));
      gl_FragColor=vec4(c,1.);}` })); scene.add(dome);

  const seg = small ? 110 : 170, sg = new T.PlaneGeometry(1, 1, seg, seg); sg.rotateX(-Math.PI / 2);
  { const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const f = (v) => Math.sign(v) * (Math.abs(v * 2) ** 2.2) * 560; p.setX(i, f(p.getX(i))); p.setZ(i, f(p.getZ(i))); } }
  const waves = W.map(([a, b, w, h]) => `h+=sin(p.x*${a.toFixed(3)}+p.y*${b.toFixed(3)}+t*${w.toFixed(3)})*${h.toFixed(3)};g+=cos(p.x*${a.toFixed(3)}+p.y*${b.toFixed(3)}+t*${w.toFixed(3)})*${h.toFixed(3)}*vec2(${a.toFixed(3)},${b.toFixed(3)});`).join('');
  const isl = ports.map((p) => `f=min(f,length(p-vec2(${p.at[0].toFixed(1)},${p.at[1].toFixed(1)}))-${(p.kind === 'bust' ? 3.4 : p.r * 0.93).toFixed(2)});`).join('');
  const sea = new T.Mesh(sg, new T.ShaderMaterial({ uniforms: u, vertexShader: `uniform float t;varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);vec2 p=q.xz,g=vec2(0.);float h=0.;${waves}q.y+=h;w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader: `uniform float t,ping;uniform vec3 sun,me,eye;varying vec3 w;${SKY}
    float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
    float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
    void main(){vec2 p=w.xz,g=vec2(0.);float h=0.;${waves}
      float dist=length(eye-w),fine=1./(1.+dist*.022);vec2 q=p*.9;float e=.35;
      float n0=ns(q+t*.5)+ns(q*2.1-t*.6)*.5;g+=vec2(ns(q+vec2(e,0.)+t*.5)+ns((q+vec2(e,0.))*2.1-t*.6)*.5-n0,ns(q+vec2(0.,e)+t*.5)+ns((q+vec2(0.,e))*2.1-t*.6)*.5-n0)*.62*fine;
      vec3 N=normalize(vec3(-g.x,1.,-g.y)),V=normalize(eye-w);float fr=.03+.97*pow(1.-max(dot(N,V),0.),4.2);
      vec3 r=reflect(-V,N);r.y=abs(r.y);vec3 c=mix(vec3(.02,.17,.21),vec3(.07,.38,.42),smoothstep(-.4,.5,h)+.12);c=mix(c,sky(normalize(r)),clamp(fr*.82,0.,.8));
      c+=vec3(1.,.8,.55)*pow(max(dot(r,sun),0.),130.)*1.3;
      float f=99.;${isl}
      float lace=ns(p*1.7+vec2(t*.2,-t*.13));float shore=smoothstep(1.7+lace*1.6,.1,f)*step(.38,lace+smoothstep(.9,.0,f)*.5)+smoothstep(.09,.0,abs(fract(f*.22-t*.12)-.5)-.0)*smoothstep(9.,2.,f)*smoothstep(.3,.6,lace)*.5;
      float crest=smoothstep(.3,.5,h)*smoothstep(.6,.72,ns(p*vec2(.8,1.9)+t*.15))*fine;
      c=mix(c,vec3(.95,.96,.93),clamp(shore+crest*.7,0.,.92));
      float d=length(p-me.xz);c+=vec3(1.,.72,.5)*smoothstep(.55,.0,abs(d-ping*16.))*smoothstep(3.4,.4,ping)*.75;
      c=mix(c,vec3(.9,.66,.54),smoothstep(90.,420.,dist)*.92);gl_FragColor=vec4(c,1.);}` })); sea.frustumCulled = false; scene.add(sea);

  // islands
  const list = ports.map((p, i) => {
    const g = new T.Group(); g.position.set(p.at[0], 0, p.at[1]); g.rotation.y = p.kind === 'bust' ? 0 : Math.atan2(-p.at[0], -p.at[1]) * 0.55; scene.add(g);
    let tick = null; if (p.kind !== 'bust') { g.add(ground(p.r, i * 1.7 + 1)); tick = build[p.kind](g); }
    const el = document.createElement('span'); el.textContent = p.name; if (found.has(p.id)) el.className = 'got'; labels.append(el);
    return { ...p, g, tick, el, top: p.kind === 'bust' ? 14.6 : { light: 14, gravity: 12.5, college: 11.5, office: 11.5, canvas: 12, mail: 11.4 }[p.kind] || 9.6 };
  });
  const orbs = skills.map((s, i) => {
    const g = new T.Group(); g.position.set(s.at[0], 0, s.at[1]); scene.add(g); add(g, ball(0.62, 0), glow(C.peach, 0.9), 0, 2.4); const r = add(g, new T.TorusGeometry(1.15, 0.06, 6, 32), glow(C.foam, 0.5), 0, 2.4); add(g, cyl(0.7, 0.9, 0.5, 10), C.sun, 0, 0.2); add(g, cyl(0.72, 0.72, 0.16, 10), C.foam, 0, 0.35);
    g.visible = !found.has('s:' + s.name); return { ...s, g, r, i };
  });

  // the two sea stacks in the original photo
  for (const [f, x, z, w, h] of [['left', -120, -150, 100, 47], ['right', 78, -190, 78, 34.8]]) pixels(`assets/rock-${f}.webp`).then((px) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texOf(px.canvas, true), transparent: true, alphaTest: 0.3, color: 0xd8b0a4, fog: true, side: T.DoubleSide })); o.position.set(x, h / 2 - 3.5, z); o.lookAt(0, h / 2 - 3.5, 0); scene.add(o); }).catch(() => {});

  const B = boat(); scene.add(B.g); const my = { x: 9, z: 26, a: 2.75, v: 0, s: 0 }; let goal = null;
  const WN = 220, wp = new Float32Array(WN * 3), wa = new Float32Array(WN), wg = new T.BufferGeometry(); let wi = 0, wt = 0; wg.setAttribute('position', new T.BufferAttribute(wp, 3)); wg.setAttribute('b', new T.BufferAttribute(wa, 1)); wa.fill(-99);
  const wake = new T.Points(wg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: u.t, px: { value: 1 } }, vertexShader: 'attribute float b;uniform float t,px;varying float a;void main(){float k=(t-b)/2.6;a=clamp(1.-k,0.,1.)*step(0.,k);vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=px*(260.+k*620.)/-v.z;gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.95,.97,.95,smoothstep(.5,.1,d)*a*.42);}' })); wake.frustumCulled = false; scene.add(wake);
  let party = null;

  const S = await bust('assets/'); list[0].g.add(S.g);

  // ---------- input ----------
  const keys = {}, KEYS = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }; let on = false, drag = null, mx = 0, myy = 0;
  addEventListener('keydown', (e) => { if (on && KEYS[e.code] && !e.metaKey && !e.ctrlKey) { keys[KEYS[e.code]] = 1; goal = null; e.preventDefault(); } });
  addEventListener('keyup', (e) => { if (KEYS[e.code]) keys[KEYS[e.code]] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; myy = e.clientY / innerHeight - 0.5; if (drag && e.pointerId === drag.id) { let x = e.clientX - drag.x, y = e.clientY - drag.y; const l = Math.hypot(x, y), k = l > 48 ? 48 / l : 1; x *= k; y *= k; drag.dx = x / 48; drag.dy = y / 48; stick.firstElementChild.style.transform = `translate(${x}px,${y}px)`; if (l > 8) goal = null; } });
  canvas.addEventListener('pointerdown', (e) => { if (!on) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; stick.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; stick.firstElementChild.style.transform = ''; });
  const up = (e) => { if (drag && e.pointerId === drag.id) { drag = null; stick.style.display = 'none'; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);

  // ---------- loop ----------
  let mood = 'hips', moodEnd = 0, hot = false, bumpAt = -9; const bustAt = { x: 0, y: 0, top: 0 }, sayAt = new T.Vector3(), feelCap = (m, sec) => { mood = m; moodEnd = t + sec; };
  let docked = null, last = 0, t = 0, ping = 3, seen = true, vw = 0, vh = 0, slow = 0, frames = 0; const eye = new T.Vector3(), look = new T.Vector3(), lookNow = new T.Vector3(0, 6, 0), v = new T.Vector3(), mg = map.getContext('2d');
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || (w === vw && h === vh && R.getPixelRatio() === ratio)) return; vw = w; vh = h; R.setPixelRatio(ratio); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); S.dust.material.uniforms.px.value = (ratio * h) / 700; wake.material.uniforms.px.value = (ratio * h) / 700;
  }
  function homeView() {
    const wide = vw / vh > 0.95, a = still ? 0.12 : 0.1 + Math.sin(t * 0.18) * 0.13 + mx * 0.3, d = wide ? 26 : 34;
    eye.set(Math.sin(a) * d, 3 - myy * 1.4, Math.cos(a) * d);
    S.g.rotation.y = a * 0.72;
    const half = Math.tan((cam.fov * Math.PI) / 360) * d; if (wide) look.set(-half * cam.aspect * 0.47 * Math.cos(a), 6.9, half * cam.aspect * 0.47 * Math.sin(a)); else look.set(0, 2.6, 0);
  }
  function drive(dt) {
    let th = 0, tu = 0;
    if (keys.f) th = 1; if (keys.b) th = -0.45; if (keys.l) tu = 1; if (keys.r) tu = -1;
    if (drag) { const m = Math.hypot(drag.dx, drag.dy); if (m > 0.15) { const want = Math.atan2(eye.x - look.x, eye.z - look.z) + Math.PI + Math.atan2(-drag.dx, -drag.dy); tu = clamp(wrap(want - my.a) * 2, -1, 1); th = m * (0.35 + 0.65 * Math.max(0, Math.cos(wrap(want - my.a)))); } }
    if (goal) {
      const dx = goal.at[0] - my.x, dz = goal.at[1] - my.z, d = Math.hypot(dx, dz); let want = Math.atan2(dx, dz);
      for (const p of list) { if (p === goal) continue; const ex = p.at[0] - my.x, ez = p.at[1] - my.z, ed = Math.hypot(ex, ez), off = wrap(Math.atan2(ex, ez) - want), rad = p.r + 6; if (ed < d && ed < 40 && Math.abs(off) < Math.asin(clamp(rad / ed, 0, 1)) && Math.cos(off) > 0) want -= (Math.sign(off) || 1) * (Math.asin(clamp(rad / ed, 0, 1)) - Math.abs(off) + 0.08); }
      const e = wrap(want - my.a); tu = clamp(e * 2.4, -1, 1); th = Math.max(0.25, Math.cos(e)); if (d < goal.r + 5) { goal = null; th = 0; }
    }
    my.s += (tu - my.s) * Math.min(1, dt * 4); my.a += my.s * dt * 1.5; my.v += (th * 17 - my.v) * Math.min(1, dt * (th ? 1.1 : 1.5)); my.x += Math.sin(my.a) * my.v * dt; my.z += Math.cos(my.a) * my.v * dt;
    for (const p of list) { const dx = my.x - p.at[0], dz = my.z - p.at[1], d = Math.hypot(dx, dz) || 1, m = p.r + 2.6; if (d < m) { if ((keys.f || drag) && my.v > 7 && t - bumpAt > 4) { bumpAt = t; feelCap('shock', 1.3); event('bump'); } my.x = p.at[0] + (dx / d) * m; my.z = p.at[1] + (dz / d) * m; my.v *= 0.94; } }
    const d = Math.hypot(my.x, my.z); if (d > 118) { my.x *= 118 / d; my.z *= 118 / d; my.v *= 0.95; }
    let near = null; for (const p of list) if (Math.hypot(my.x - p.at[0], my.z - p.at[1]) < p.r + (p === docked ? 10.5 : 8)) near = p; if (near !== docked) { docked = near; dock(near); }
    for (const o of orbs) if (o.g.visible && Math.hypot(my.x - o.at[0], my.z - o.at[1]) < 3.6) { o.g.visible = false; pick(o); ping = 0; }
    if (my.v > 2 && t - wt > 0.035) { wt = t; const s = wi % 2 ? 1 : -1, c = Math.cos(my.a), n = Math.sin(my.a); wp.set([my.x - n * 2.3 + c * s * 0.7, waveAt(my.x, my.z, t) + 0.12, my.z - c * 2.3 - n * s * 0.7], wi * 3); wa[wi] = t; wi = (wi + 1) % WN; wg.attributes.position.needsUpdate = wg.attributes.b.needsUpdate = true; }
  }
  function chase() {
    const tall = vw / vh < 0.8, d = tall ? 21 : 16, n = Math.sin(my.a), c = Math.cos(my.a); eye.set(my.x - n * d, tall ? 10.5 : 7.4, my.z - c * d); look.set(my.x + n * 9, tall ? 1.5 : 3.4, my.z + c * 9);
    if (docked) { const p = docked; look.lerp(v.set(p.at[0], p.top * 0.42, p.at[1]), 0.62); eye.y += 1.5; }
    for (const p of list) { const dx = eye.x - p.at[0], dz = eye.z - p.at[1], q = Math.hypot(dx, dz) || 1, m = p.r + 3; if (q < m) { eye.x = p.at[0] + (dx / q) * m; eye.z = p.at[1] + (dz / q) * m; eye.y += 3; } }
  }
  function chart() {
    const s = 300, k = 1.16, X = (x) => s / 2 + x * k, g = mg; g.fillStyle = '#0f5460'; g.fillRect(0, 0, s, s); g.strokeStyle = '#eef5f22e'; g.lineWidth = 2; for (const r of [45, 90, 135]) { g.beginPath(); g.arc(s / 2, s / 2, r, 0, 7); g.stroke(); }
    for (const o of orbs) if (o.g.visible) { g.fillStyle = '#ffc496'; g.fillRect(X(o.at[0]) - 3, X(o.at[1]) - 3, 6, 6); }
    for (const p of list) { g.beginPath(); g.arc(X(p.at[0]), X(p.at[1]), 10, 0, 7); g.fillStyle = found.has(p.id) ? '#ffc496' : '#06222b'; g.fill(); g.strokeStyle = p === goal ? '#ff7d4d' : '#eef5f2'; g.lineWidth = p === goal ? 6 : 3; g.stroke(); }
    g.save(); g.translate(X(my.x), X(my.z)); g.rotate(-my.a); g.fillStyle = '#ff7d4d'; g.strokeStyle = '#06222b'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 17); g.lineTo(10, -11); g.lineTo(-10, -11); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  function tags() {
    for (const p of list) { const d = Math.hypot(my.x - p.at[0], my.z - p.at[1]); v.set(p.at[0], p.top + 1, p.at[1]).project(cam); const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && d < 105 && p !== docked; p.el.style.display = vis ? '' : 'none'; if (vis) { p.el.style.transform = `translate(${((v.x + 1) / 2) * vw}px,${((1 - v.y) / 2) * vh}px) translate(-50%,-100%)`; p.el.style.opacity = clamp(1.6 - d / 75, 0.35, 1); } }
  }
  function step(dt, snap) {
    size(); t += dt; u.t.value = t; S.uni.t.value = t; S.live(t, dt, on || still ? 0 : clamp(((mx + 0.5) * vw - bustAt.x) / vw * 1.6, -1, 1), on || still ? 0 : clamp(((myy + 0.5) * vh - bustAt.y) / vh * 1.6, -1, 1), hot); S.uni.show.value = still ? 1.2 : Math.min(1.2, S.uni.show.value + dt * 0.5); ping += dt; if (on && ping > 7) ping = 0; u.ping.value = ping;
    if (on) { S.g.rotation.y = 0; drive(dt); chase(); } else homeView();
    const k = snap ? 1 : 1 - Math.exp(-dt * (on ? 3.2 : 2.6)); cam.position.lerp(eye, k); lookNow.lerp(look, k); cam.lookAt(lookNow);
    dome.position.copy(cam.position); sea.position.set(cam.position.x, 0, cam.position.z);
    const h = waveAt(my.x, my.z, t), f = waveAt(my.x + Math.sin(my.a) * 2, my.z + Math.cos(my.a) * 2, t); u.me.value.set(my.x, 0, my.z); B.g.visible = on; wake.visible = on;
    B.g.position.set(my.x, h + 0.25 + my.v * 0.025, my.z); B.g.rotation.set(-(f - h) * 0.35 - my.v * 0.006, my.a, -my.s * 0.2, 'YXZ'); B.sails.forEach((s) => { s.scale.x = 0.4 + my.v * 0.07; s.rotation.y = 0.75 + my.s * 0.3; }); B.ring.material.emissiveIntensity = 1.2 + my.v * 0.08; if (on) { if (t > moodEnd) mood = Math.abs(my.v) > 15.5 ? 'point' : 'hips'; B.cap.act(mood, t, dt, my.s); } B.flag.rotation.y = Math.sin(t * 6) * 0.25;
    for (const p of list) if (p.tick && (on || !frames)) p.tick(t); for (const o of orbs) { o.g.position.y = waveAt(o.at[0], o.at[1], t); o.r.rotation.set(t * 0.9 + o.i, t * 0.6, 0); o.g.children[0].rotation.y = t; }
    if (party) { party.k += dt; party.o.material.opacity = Math.max(0, 1 - party.k / 7); const p = party.o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { party.v[i * 3 + 1] -= dt * 5; for (let j = 0; j < 3; j++) p.array[i * 3 + j] += party.v[i * 3 + j] * dt; } p.needsUpdate = true; if (party.k > 7) { scene.remove(party.o); party = null; } }
    R.render(scene, cam);
    if (on) sayAt.set(B.g.position.x, B.g.position.y + 4.6, B.g.position.z).project(cam); else { sayAt.set(0, 10.6, 0).project(cam); bustAt.x = ((sayAt.x + 1) / 2) * vw; bustAt.y = ((1 - sayAt.y) / 2) * vh; bustAt.r = vh * 0.24; }
    { const card = say.nextElementSibling.querySelector('#card'), floor = on && docked && vw <= 760 ? Math.max(66, card.offsetTop - say.offsetHeight - 10) : vh - 80, w = say.offsetWidth, x = ((sayAt.x + 1) / 2) * vw, y = ((1 - sayAt.y) / 2) * vh; say.style.transform = `translate(${clamp(on ? x - w - 34 : x - w - vh * 0.13, 12, Math.max(12, vw - w - 12))}px,${clamp(on ? y - 30 : y - vh * 0.13, 66, floor)}px)`; }
    if (on) { tags(); if (frames % 3 === 0) chart(); } frames++;
  }
  function loop(now) {
    requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (!on && (!seen || (still && frames > 3 && vw === canvas.clientWidth))) return;
    if (raw > 0.034 && raw < 0.3) { if (++slow > 50 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.8); slow = 0; } } else slow = Math.max(0, slow - 1);
    if (!manual) step(Math.min(raw, 0.05), frames === 0);
  }
  let manual = false; new IntersectionObserver((e) => { seen = e[0].isIntersecting; }).observe(document.querySelector('header')); step(0.016, true); requestAnimationFrame(loop);

  return {
    play(v2) { on = v2; docked = null; goal = null; drag = null; stick.style.display = 'none'; for (const k in keys) keys[k] = 0; if (!on) my.v = 0; },
    sailTo(id) { goal = list.find((p) => p.id === id) || null; if (goal && goal === docked) goal = null; },
    mood(m, sec = 1.6) { feelCap(m, sec); }, feel(k) { S.feel(k); }, hot(v2) { hot = v2; },
    onBust: (x, y) => !on && Math.hypot(x - bustAt.x, (y - bustAt.y) * 0.62) < bustAt.r,
    mark(id) { const p = list.find((q) => q.id === id); if (p) p.el.className = 'got'; },
    celebrate() { const n = 500, p = new Float32Array(n * 3), c = new Float32Array(n * 3), q = new Float32Array(n * 3), k = new T.Color(); for (let i = 0; i < n; i++) { p.set([my.x, 8, my.z], i * 3); const a = Math.random() * TAU, s = 3 + Math.random() * 9; q.set([Math.cos(a) * s, 8 + Math.random() * 13, Math.sin(a) * s], i * 3); k.set([C.sun, C.peach, C.foam, C.glass][i % 4]); c.set([k.r, k.g, k.b], i * 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); const o = new T.Points(g, new T.PointsMaterial({ size: 0.42, vertexColors: true, transparent: true })); o.frustumCulled = false; scene.add(o); party = { o, v: q, k: 0 }; },
    get boat() { return { ...my, goal: goal?.id, docked: docked?.id }; },
    // used by tools/shots.cjs to photograph each island for the project list
    photo(id) { manual = true; const p = list.find((q) => q.id === id); size(); const pt = { gravity: 6.1, canvas: 5.6 }[p.kind] || 7.4; p.tick?.(pt); u.t.value = 7.4; const a = Math.atan2(-SUN.x, -SUN.z) + (p.at[0] > 0 ? 0.55 : -0.55), d = p.r * ({ canvas: 2.35, gravity: 2.3 }[p.kind] || 2); cam.position.set(p.at[0] + Math.sin(a) * d, 6.8, p.at[1] + Math.cos(a) * d); cam.lookAt(p.at[0], p.top * 0.46, p.at[1]); dome.position.copy(cam.position); sea.position.set(cam.position.x, 0, cam.position.z); u.ping.value = 99; B.g.visible = wake.visible = false; R.render(scene, cam); },
    resume() { manual = false; },
  };
}
