// The world: sea, islands, five vehicles and the driver. Everything is built in code, except two rocks cut from a photo.
import * as T from '../vendor/three.min.js';

const C = { ink: 0x2a0a2e, teal: 0x6a2ba6, foam: 0xfbf8ff, peach: 0xd7f24a, sun: 0xff4a1c, haze: 0xd59be0, rock: 0x4d2a5c, rockLight: 0x8a5fa0, grass: 0x8fc63d, sand: 0xffc06b, wood: 0x8a3b2a, glass: 0xcdb8ff, pink: 0xe3227a };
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
      c.set(k < 0.6 ? C.grass : y > 0.55 ? C.rockLight : y > -0.1 ? C.rock : 0x2a0f36).multiplyScalar(0.86 + 0.28 * Math.abs(Math.sin(i * 12.9 + j * 7.3 + seed)));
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
  sand(g) {
    const s = mat(C.sand); for (const [x, z, a, h] of [[-3.4, 1.5, 3.6, 2.6], [3.2, 2.6, 3, 1.8], [2.6, -3, 3.8, 3.2], [-2.8, -3.6, 2.8, 2]]) add(g, new T.ConeGeometry(a, h, 9), s, x, 1.8 + h / 2, z, 0, x);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(g, cyl(0.12, 0.16, 6.4, 6), C.wood, x * 0.85, 4.8, z * 0.85, z * -0.06, 0, x * 0.06);
    add(g, box(2.8, 0.25, 2.8), C.ink, 0, 8); const eye = new T.Group(); eye.position.y = 9.1; g.add(eye); add(eye, cyl(0.9, 1.05, 1.7, 8), C.sun); add(eye, box(1.3, 0.5, 0.4), glow(C.peach, 1.4), 0, 0.1, 0.85); add(g, new T.ConeGeometry(1.7, 1, 8), C.ink, 0, 10.5);
    const ring = add(g, new T.TorusGeometry(1, 0.05, 5, 50), new T.MeshBasicMaterial({ color: C.peach, transparent: true }), 0, 2.6, 0, Math.PI / 2);
    return (t) => { eye.rotation.y = Math.sin(t * 0.6) * 1.6; const k = (t * 0.4) % 1; ring.scale.setScalar(1 + k * 7); ring.material.opacity = 1 - k; };
  },
  jarvis(g) {
    const p = new T.Group(); p.position.y = 7; g.add(p); const core = add(p, ball(1.1, 3), glow(C.peach, 1.1));
    const rings = [1.9, 2.6, 3.4].map((r, i) => { const o = new T.Group(); p.add(o); for (let k = 0; k < 3; k++) add(o, new T.TorusGeometry(r, 0.13 - i * 0.02, 6, 30, 1.6), glow([C.sun, C.foam, C.pink][i], 0.7), 0, 0, 0, 0, 0, k * 2.09); return o; });
    const bars = [...Array(24)].map((_, i) => { const a = (i / 24) * TAU; return add(g, box(0.34, 1, 0.34), i % 2 ? C.sun : C.pink, Math.cos(a) * 4.7, 2.4, Math.sin(a) * 4.7, 0, -a); });
    add(g, cyl(1.4, 2, 0.6, 10), C.ink, 0, 2.1); add(g, cyl(0.5, 1.1, 3, 18, 1), new T.MeshBasicMaterial({ color: C.peach, transparent: true, opacity: 0.25, depthWrite: false }), 0, 3.8);
    return (t) => { core.scale.setScalar(1 + Math.sin(t * 4) * 0.07); rings.forEach((r, i) => { r.rotation.set(Math.sin(t * 0.5 + i) * 0.5, t * (0.4 - i * 0.3), t * (i % 2 ? -0.7 : 0.6)); }); bars.forEach((b, i) => { const h = 0.6 + 1.6 * Math.abs(Math.sin(t * 2.4 + i * 0.9) * Math.sin(t * 1.1 + i * 0.4)); b.scale.y = h; b.position.y = 1.9 + h / 2; }); };
  },
  med(g) {
    add(g, box(5.6, 3.4, 3.4), C.foam, 0, 3.6, -1); add(g, box(2.4, 5.6, 3), C.foam, 0, 4.7, -1.1); for (const x of [-2, 2]) for (const y of [3, 4.3]) add(g, box(1, 0.7, 0.1), glow(C.glass, 0.4), x, y, 0.74);
    const x = new T.Group(); x.position.set(0, 9.3, -1); g.add(x); add(x, box(0.8, 2.4, 0.8), C.sun); add(x, box(2.4, 0.8, 0.8), C.sun); add(g, box(1.2, 1.6, 0.1), C.ink, 0, 2.7, 0.76);
    const q = [C.sun, 0xff9a3d, C.peach, C.grass, C.grass].map((c, i) => { const o = new T.Group(); g.add(o); add(o, new T.CapsuleGeometry(0.32, 0.6, 4, 10), c, 0, 0.7); add(o, ball(0.3, 2), 0x8a4e2e, 0, 1.6); return o; });
    const van = new T.Group(); g.add(van); add(van, box(1, 1, 1.9), C.foam, 0, 0.8); add(van, box(0.9, 0.7, 0.7), C.glass, 0, 0.65, 1.2); add(van, box(1.03, 0.2, 1.92), C.sun, 0, 0.7); const lamp = add(van, box(0.6, 0.2, 0.25), glow(C.pink, 1).clone(), 0, 1.4, 0.4);
    return (t) => { x.rotation.y = t * 0.7; q.forEach((o, i) => { o.position.set(-3 + i * 1.5, 1.9 + Math.abs(Math.sin(t * 2 + i)) * 0.18, 2.6); }); const a = t * 0.4; van.position.set(Math.cos(a) * 5.6, 1.95, Math.sin(a) * 5.4); van.rotation.y = -a; lamp.material.emissiveIntensity = t % 0.6 < 0.3 ? 2 : 0.1; };
  },
  voice(g) {
    const m = new T.Group(); m.position.y = 6.6; g.add(m); add(m, new T.CapsuleGeometry(1.25, 1.7, 6, 18), mat(C.sun, { flatShading: false }), 0, 0.6); for (let i = 0; i < 4; i++) add(m, new T.TorusGeometry(1.28, 0.06, 5, 28), C.ink, 0, 0.1 + i * 0.5, 0, Math.PI / 2);
    add(m, new T.TorusGeometry(1.9, 0.16, 6, 30, Math.PI), C.foam, 0, 0.3, 0, 0, 0, Math.PI); add(g, cyl(0.16, 0.16, 3, 8), C.foam, 0, 3.6); add(g, cyl(1.3, 1.6, 0.4, 16), C.ink, 0, 2.1);
    const bars = [...Array(30)].map((_, i) => { const a = (i / 30) * TAU; return add(g, box(0.3, 1, 0.3), i % 3 ? C.peach : C.pink, Math.cos(a) * 4.4, 3, Math.sin(a) * 4.4, 0, -a); });
    return (t) => { m.rotation.y = t * 0.5; bars.forEach((b, i) => { const u = ((i / 30 - t * 0.12) % 1 + 1) % 1, h = 0.4 + (u < 0.2 ? [0.5, 0.2, 3.6, 0.9, 1.4, 0.3][Math.floor(u * 30)] || 0.3 : 0.2); b.scale.y += (h - b.scale.y) * 0.3; b.position.y = 1.9 + b.scale.y / 2; }); };
  },
  kids(g) {
    const L = (s, bg) => new T.MeshStandardMaterial({ map: paint(64, 64, (c) => { c.fillStyle = bg; c.fillRect(0, 0, 64, 64); c.strokeStyle = '#2a0a2e'; c.lineWidth = 5; c.strokeRect(3, 3, 58, 58); c.fillStyle = '#2a0a2e'; c.font = '900 42px sans-serif'; c.textAlign = 'center'; c.fillText(s, 32, 47); }) });
    for (const [s, bg, x, y, z] of [['A', '#d7f24a', -3, 2.8, 1.6], ['I', '#ff9a3d', -1.2, 2.8, 2.2], ['+', '#cdb8ff', -2.1, 4.5, 1.9]]) add(g, box(1.7, 1.7, 1.7), L(s, bg), x, y, z, 0, x * 0.2);
    [C.sun, C.peach, C.pink, C.glass].forEach((c, i) => add(g, new T.TorusGeometry(5 - i * 0.55, 0.28, 8, 40, Math.PI), glow(c, 0.25), 0, 1.7, -2.6));
    const b = new T.Group(); b.position.set(2.4, 1.9, 1.4); g.add(b); add(b, box(1.8, 1.8, 1.3), C.sun, 0, 1.7); add(b, box(1.4, 1.1, 1.1), C.foam, 0, 3.3); for (const s of [-1, 1]) { add(b, ball(0.18, 2), C.ink, s * 0.32, 3.4, 0.56); add(b, cyl(0.25, 0.3, 0.8, 8), C.ink, s * 0.5, 0.4); } add(b, cyl(0.04, 0.04, 0.7, 5), C.ink, 0, 4.2); add(b, ball(0.18, 1), glow(C.peach, 1.2), 0, 4.6); const arms = [-1, 1].map((s) => { const a = new T.Group(); a.position.set(s * 1.05, 2.3, 0); b.add(a); add(a, box(0.3, 1.4, 0.3), C.ink, 0, -0.6); return a; });
    return (t) => { b.rotation.y = Math.sin(t) * 0.35; b.position.y = 1.9 + Math.abs(Math.sin(t * 3)) * 0.25; arms[1].rotation.z = 2.5 + Math.sin(t * 6) * 0.35; arms[0].rotation.z = -0.2; };
  },
  hack(g) {
    const scr = paint(256, 160, (c) => { c.fillStyle = '#2a0a2e'; c.fillRect(0, 0, 256, 160); [[14, 90, '#ff4a1c'], [30, 130, '#d7f24a'], [30, 70, '#cdb8ff'], [46, 150, '#fbf8ff'], [46, 100, '#d7f24a'], [30, 60, '#e3227a'], [14, 40, '#ff4a1c']].forEach(([x, n, f], i) => { c.fillStyle = f; c.fillRect(x, 14 + i * 20, n, 9); }); });
    const p = new T.Group(); p.position.y = 2.2; g.add(p); add(p, box(6.4, 0.35, 4), C.foam, 0, 0, 1); for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) add(p, box(0.5, 0.12, 0.5), C.ink, -2.4 + i * 0.6, 0.22, 0.1 + r * 0.62);
    const s = add(p, box(6.4, 4.1, 0.3), C.foam, 0, 2.1, -1.2, -0.18); add(s, new T.PlaneGeometry(5.9, 3.6), new T.MeshStandardMaterial({ map: scr, emissiveMap: scr, emissive: 0xffffff, emissiveIntensity: 0.8 }), 0, 0, 0.17);
    add(g, cyl(0.1, 0.1, 6, 6), C.wood, 4.6, 4.6, -1.5); const fl = add(g, box(0.08, 1.5, 2.4), C.sun, 4.6, 6.8, -0.3); const cup = add(g, cyl(0.6, 0.45, 1.1, 14), C.peach, -4.6, 2.5, 1.6); add(cup, new T.TorusGeometry(0.35, 0.1, 6, 16), C.peach, -0.6);
    const st = [0, 1, 2].map(() => add(g, ball(0.2, 1), new T.MeshBasicMaterial({ color: C.foam, transparent: true }), -4.6, 3.4, 1.6));
    return (t) => { fl.rotation.y = Math.sin(t * 2.5) * 0.25; st.forEach((o, i) => { const k = (t * 0.4 + i / 3) % 1; o.position.set(-4.6 + Math.sin(k * 6 + i) * 0.2, 3.2 + k * 2.4, 1.6); o.material.opacity = 0.7 * (1 - k); o.scale.setScalar(0.7 + k); }); };
  },
  mail(g) {
    add(g, cyl(0.22, 0.28, 2.4, 8), C.wood, 0, 3); const bx = new T.Group(); bx.position.set(0, 4.9, 0); g.add(bx);
    add(bx, box(2.2, 1.4, 3.2), C.sun); add(bx, cyl(1.1, 1.1, 3.2, 18, 1), C.sun, 0, 0.7, 0, Math.PI / 2); add(bx, box(1.7, 1.5, 0.08), C.ink, 0, 0.2, 1.62); add(bx, box(0.1, 1.3, 0.2), C.foam, 1.2, 1, -0.4); add(bx, box(0.1, 0.5, 0.8), C.foam, 1.2, 1.5, -0.1);
    const env = paint(256, 176, (c, w, h) => { c.fillStyle = '#fbf8ff'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a0a2e'; c.lineWidth = 9; c.strokeRect(4, 4, w - 8, h - 8); c.beginPath(); c.moveTo(4, 6); c.lineTo(w / 2, h * 0.6); c.lineTo(w - 4, 6); c.stroke(); c.fillStyle = '#ff4a1c'; c.beginPath(); c.arc(w / 2, h * 0.6, 17, 0, 7); c.fill(); });
    const m = new T.MeshStandardMaterial({ map: env, side: T.DoubleSide, roughness: 1 }); const es = [...Array(12)].map(() => add(g, box(1.35, 0.92, 0.06), m));
    for (let i = 0; i < 7; i++) add(g, box(1.35, 0.06, 0.92), m, -3.4 + (i % 2) * 0.1, 2 + i * 0.09, 1.6, 0, i * 0.5);
    return (t) => es.forEach((e, i) => { const u = (t * 0.075 + i / 12) % 1, a = i * 2.4 + u * 2.2, r = 0.2 + u * 8.5; e.position.set(Math.cos(a) * r, 5.2 + Math.sin(u * Math.PI) * 5, 1.6 * (1 - u) + Math.sin(a) * r); e.rotation.set(Math.sin(t + i) * 0.4, -a, Math.sin(t * 1.4 + i) * 0.25); e.scale.setScalar(Math.min(1, u * 8, (1 - u) * 6) + 0.001); });
  },
  office(g) {
    const win = (nx, ny) => paint(nx * 16, ny * 16, (c, w, h) => { c.fillStyle = '#3a1460'; c.fillRect(0, 0, w, h); for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { c.fillStyle = (x * 7 + y * 5 + x * y) % 5 < 3 ? '#ffd9a8' : '#6a2ba6'; c.fillRect(x * 16 + 3, y * 16 + 3, 10, 9); } });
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
    const st = paint(16, 128, (c) => { for (let i = 0; i < 7; i++) { c.fillStyle = i % 2 ? '#fbf8ff' : '#2a0a2e'; c.fillRect(0, i * 18.3, 16, 19); } });
    add(g, cyl(1.15, 1.9, 8, 24), new T.MeshStandardMaterial({ map: st, roughness: 0.8 }), 0, 5.8); add(g, cyl(1.7, 1.5, 0.3, 20), C.foam, 0, 9.95); add(g, cyl(0.85, 0.85, 1.5, 14), mat(C.glass, { transparent: true, opacity: 0.4 }), 0, 10.8); add(g, ball(0.5, 2), glow(0xfff0d0, 2.2), 0, 10.8); add(g, new T.ConeGeometry(1.35, 1.1, 20), C.sun, 0, 12.1);
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying float d;void main(){d=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float d;void main(){gl_FragColor=vec4(1.,.86,.62,.34*d*d);}' });
    const cone = new T.ConeGeometry(2.8, 26, 24, 1, true); cone.translate(0, -13, 0); const bm = new T.Group(); bm.position.y = 10.8; g.add(bm); add(bm, cone, m, 0, 0, 0, 0, 0, Math.PI / 2); add(bm, cone, m, 0, 0, 0, 0, 0, -Math.PI / 2);
    add(g, box(2.6, 1.6, 2), C.peach, 2.9, 2.6, 0.6); add(g, new T.ConeGeometry(2, 1, 4), C.sun, 2.9, 3.9, 0.6, 0, Math.PI / 4); palm(g, -3.8, 2);
    return (t) => { bm.rotation.y = t * 0.6; };
  },
};

// ---------- captain and boat ----------
function captain() {
  const g = new T.Group(), skin = mat(0x8a4e2e, { flatShading: false, roughness: 0.65 }), tee = mat(C.peach, { flatShading: false, emissive: C.peach, emissiveIntensity: 0.28 }), hair = mat(0x150f1a, { flatShading: false }), fade = mat(0x3a2b45, { flatShading: false });
  for (const s of [-1, 1]) { add(g, new T.CapsuleGeometry(0.13, 0.62, 4, 10), 0x3a1f6e, s * 0.16, 0.45); add(g, box(0.2, 0.12, 0.38), C.foam, s * 0.16, 0.06, 0.06); }
  const body = add(g, new T.CapsuleGeometry(0.33, 0.55, 6, 16), tee, 0, 1.2); body.scale.z = 0.66; add(g, cyl(0.335, 0.37, 0.52, 20), tee, 0, 0.86).scale.z = 0.7;
  const vee = (a, m, z) => { const s = new T.Shape([new T.Vector2(-a, 0), new T.Vector2(a, 0), new T.Vector2(0, -a * 1.9)]); add(g, new T.ShapeGeometry(s), mat(m, { side: T.DoubleSide }), 0, 1.72, z, -0.12); }; vee(0.19, 0x8aa31c, 0.2); vee(0.14, 0x8a4e2e, 0.215);
  add(g, cyl(0.12, 0.13, 0.2, 10), skin, 0, 1.76); const head = new T.Group(); head.position.y = 2.1; g.add(head);
  add(head, new T.SphereGeometry(0.29, 24, 18), skin).scale.set(0.92, 1.12, 0.95);
  for (const s of [-1, 1]) { add(head, ball(0.065, 1), skin, s * 0.275, -0.01, 0); add(head, new T.SphereGeometry(0.066, 12, 10), 0xffffff, s * 0.105, 0.03, 0.235); add(head, new T.SphereGeometry(0.04, 10, 10), 0x1d0d08, s * 0.1, 0.03, 0.275); add(head, new T.SphereGeometry(0.012, 6, 6), glow(0xffffff, 1), s * 0.1 + 0.014, 0.046, 0.312); add(head, box(0.13, 0.03, 0.03), hair, s * 0.105, 0.128, 0.25, 0, 0, s * -0.12); }
  add(head, new T.ConeGeometry(0.04, 0.1, 6), skin, 0, -0.04, 0.29);
  const grin = new T.Shape(); grin.moveTo(-0.12, 0); grin.quadraticCurveTo(0, -0.03, 0.12, 0); grin.quadraticCurveTo(0.09, -0.12, 0, -0.12); grin.quadraticCurveTo(-0.09, -0.12, -0.12, 0); add(head, new T.ShapeGeometry(grin), mat(0x4a1220, { side: T.DoubleSide }), 0, -0.09, 0.29, 0.25); const teeth = add(head, new T.ShapeGeometry(grin), glow(0xffffff, 0.4), 0, -0.095, 0.294, 0.25); teeth.scale.set(0.9, 0.55, 1);
  add(head, new T.SphereGeometry(0.3, 20, 12, 0, TAU, 0, 1.5), fade, 0, 0.05, -0.04, -0.34).scale.set(0.95, 1.02, 1); const top = add(head, new T.SphereGeometry(0.3, 20, 12, 0, TAU, 0, 1.25), hair, 0, 0.12, -0.02, -0.12); top.scale.set(0.88, 1.08, 0.98);
  add(head, new T.CapsuleGeometry(0.075, 0.26, 4, 10), hair, 0.02, 0.3, 0.17, 0, 0, 1.45);
  // arms: shoulder and elbow joints, so poses can blend
  const arms = [-1, 1].map((s) => {
    const sh = new T.Group(), el = new T.Group(); sh.position.set(s * 0.34, 1.52, 0); el.position.y = -0.46; g.add(sh); sh.add(el);
    add(sh, new T.CapsuleGeometry(0.125, 0.16, 4, 10), tee, 0, -0.12); add(sh, new T.CapsuleGeometry(0.085, 0.38, 4, 10), skin, 0, -0.24); add(el, new T.CapsuleGeometry(0.075, 0.3, 4, 10), skin, 0, -0.18); add(el, ball(0.1, 2), skin, 0, -0.44);
    return { s, sh, el };
  });
  // [shoulder forward, shoulder out, elbow in, elbow forward] for the left arm, then the right
  const P = { hips: [[0, 0.85, -1.75, 0.35], [0, 0.85, -1.75, 0.35]], wave: [[0, 0.85, -1.75, 0.35], [0, 2.35, 0.55, 0]], cheer: [[0, 2.6, 0.25, 0], [0, 2.6, 0.25, 0]], shock: [[-1.5, 0.5, -0.5, -0.9], [-1.5, 0.5, -0.5, -0.9]], point: [[0, 0.85, -1.75, 0.35], [-1.5, 0.15, 0, 0]], think: [[-0.5, 0.2, -1.5, -0.6], [-0.95, 0.1, -0.35, -1.85]] };
  const now = [[0, 0.85, -1.75, 0.35], [0, 0.85, -1.75, 0.35]]; let face = 0;
  const act = (mood, t, dt, steer) => {
    const k = 1 - Math.exp(-dt * 9), to = P[mood] || P.hips;
    arms.forEach((a, i) => { for (let j = 0; j < 4; j++) now[i][j] += (to[i][j] - now[i][j]) * k; const [f, o, e, ef] = now[i], wag = mood === 'wave' && i ? Math.sin(t * 10) * 0.35 : mood === 'cheer' ? Math.sin(t * 12 + i) * 0.18 : 0; a.sh.rotation.set(f, 0, a.s * (o + wag * 0.4)); a.el.rotation.set(ef, 0, a.s * (e + wag)); });
    const turn = mood === 'wave' || mood === 'cheer' || mood === 'think'; face += ((turn ? Math.PI * 0.9 : 0) - face) * (1 - Math.exp(-dt * 6)); g.rotation.y = face;
    g.position.y = cap.seat[1] + (mood === 'cheer' ? Math.abs(Math.sin(t * 7)) * 0.42 : 0); g.rotation.x = mood === 'shock' ? -0.22 : 0; g.rotation.z = -steer * 0.16;
    head.rotation.set(mood === 'shock' ? 0.1 : mood === 'think' ? 0.05 : -0.2, steer * 0.5, mood === 'think' ? 0.15 : 0);
  };
  const cap = { g, head, act, seat: [0.55, 1.0, -1.35] }; return cap;
}
function boat() {
  const g = new T.Group(), hull = new T.Shape(); hull.moveTo(0, 3.1); hull.quadraticCurveTo(1.35, 1.2, 1.05, -2.2); hull.lineTo(-1.05, -2.2); hull.quadraticCurveTo(-1.35, 1.2, 0, 3.1);
  const e = (d, s) => { const o = new T.ExtrudeGeometry(hull, { depth: d, bevelEnabled: true, bevelSize: s, bevelThickness: 0.14, bevelSegments: 2, curveSegments: 14 }); o.rotateX(Math.PI / 2); return o; };
  add(g, e(0.5, 0.05), mat(C.foam, { flatShading: false }), 0, 0.75); add(g, e(0.12, 0.1), mat(C.sun, { flatShading: false }), 0, 0.86); add(g, e(0.05, -0.2), mat(C.wood, { flatShading: false }), 0, 1.02);
  const ring = add(g, new T.TorusGeometry(1.35, 0.07, 6, 44), glow(0xffdcb0, 1.8), 0, 0.1, 0, Math.PI / 2); ring.scale.y = 1.7;
  add(g, cyl(0.06, 0.08, 6, 8), C.foam, 0, 3.9, 0.7);
  const st = paint(8, 256, (c) => { c.fillStyle = '#f6f3ee'; c.fillRect(0, 0, 8, 256); c.fillStyle = '#2a0a2e'; for (let i = 0; i < 11; i++) c.fillRect(0, i * 24, 8, 10); }), sm = new T.MeshStandardMaterial({ map: st, side: T.DoubleSide, roughness: 1, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0.16 });
  const sail = (dir, w, h) => { const o = new T.PlaneGeometry(1, 1, 10, 14), p = o.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + 0.5, u = p.getX(i) + 0.5, r = 1 - v; p.setXYZ(i, Math.sin(u * Math.PI * 0.8) * 0.5 * r, v * h, dir * u * w * r); } o.computeVertexNormals(); return o; };
  const main = add(g, sail(-1, 2.7, 4.9), sm, 0, 1.9, 0.62), jib = add(g, sail(1, 2, 4), sm, 0, 1.6, 0.85);
  const flag = add(g, new T.ConeGeometry(0.2, 0.9, 3), C.sun, 0, 6.8, 0.25, -Math.PI / 2);
  const cap = captain(); cap.g.position.set(0.55, 1.0, -1.35); cap.g.scale.setScalar(0.92); g.add(cap.g);
  return { g, ring, sails: [main, jib], flag, cap };
}

// The other vehicles. All face +z. seat: where the driver stands, top: speed, up: cruising height, back: extra camera distance.
function wheel(p, x, y, z, r = 0.55) { const w = new T.Group(); w.position.set(x, y, z); p.add(w); add(w, cyl(r, r, 0.4, 16), C.ink, 0, 0, 0, 0, 0, Math.PI / 2); add(w, cyl(r * 0.5, r * 0.5, 0.42, 10), C.peach, 0, 0, 0, 0, 0, Math.PI / 2); return w; }
function car() {
  const g = new T.Group(), red = mat(C.sun, { flatShading: false, roughness: 0.35 }); add(g, box(2.5, 0.75, 5), red, 0, 0.9); add(g, box(2.3, 0.4, 1.7), red, 0, 1.4, 1.5); add(g, box(2.3, 0.45, 0.9), red, 0, 1.4, -1.9); add(g, box(1.9, 0.2, 1.9), C.ink, 0, 1.3, -0.4);
  add(g, box(2.1, 0.8, 0.08), mat(C.glass, { transparent: true, opacity: 0.55 }), 0, 1.9, 0.7, -0.45); add(g, box(2.6, 0.22, 0.3), C.foam, 0, 0.7, 2.5); for (const s of [-1, 1]) { add(g, ball(0.24, 2), glow(0xfff0d0, 1.8), s * 0.85, 1.05, 2.5); add(g, box(0.5, 0.2, 0.1), glow(C.pink, 1), s * 0.8, 1, -2.52); }
  const wh = [[-1, 1.6], [1, 1.6], [-1, -1.6], [1, -1.6]].map(([x, z]) => wheel(g, x * 1.25, 0.5, z)); const pad = add(g, new T.TorusGeometry(1.7, 0.09, 6, 40), glow(C.peach, 1.6), 0, 0.02, 0, Math.PI / 2); pad.scale.y = 1.6;
  return { g, seat: [0, 0.5, -0.5], top: 23, up: 0.25, back: 0, tick: (t, v) => { wh.forEach((w) => { w.rotation.x += v * 0.03; }); pad.material.emissiveIntensity = 1.2 + Math.sin(t * 9) * 0.4; } };
}
function train() {
  const g = new T.Group(); add(g, box(2.2, 0.4, 5), C.ink, 0, 0.7); add(g, cyl(0.95, 0.95, 3.1, 18), mat(C.pink, { flatShading: false }), 0, 1.85, 0.9, Math.PI / 2); for (const z of [-0.1, 1.2, 2.3]) add(g, new T.TorusGeometry(0.97, 0.07, 6, 24), C.peach, 0, 1.85, z);
  add(g, cyl(0.45, 0.25, 1.3, 12), C.ink, 0, 3.2, 1.8); add(g, ball(0.38, 2), C.peach, 0, 2.9, 0.4); add(g, ball(0.26, 2), glow(0xfff0d0, 1.8), 0, 1.95, 2.55); add(g, new T.ConeGeometry(1.2, 1, 4), C.sun, 0, 0.6, 2.9, 0.6, Math.PI / 4); add(g, box(2.1, 1.1, 1.8), C.pink, 0, 1.4, -1.5);
  const wh = [-1.6, 0, 1.6].flatMap((z) => [wheel(g, -1.05, 0.5, z), wheel(g, 1.05, 0.5, z)]);
  const cars = [C.sun, C.foam].map((c) => { const o = new T.Group(); add(o, box(2, 0.3, 4), C.ink, 0, 0.7); add(o, box(2.1, 1.7, 3.8), c, 0, 1.7); add(o, box(2.3, 0.2, 4.1), C.peach, 0, 2.65); for (const s of [-1, 1]) for (const z of [-1.2, 0, 1.2]) add(o, box(0.05, 0.7, 0.8), glow(0xffe2b0, 0.7), s * 1.06, 1.85, z); for (const z of [-1.3, 1.3]) { wheel(o, -1, 0.45, z, 0.42); wheel(o, 1, 0.45, z, 0.42); } return o; });
  const puffs = [...Array(6)].map(() => add(g, ball(0.45, 1), new T.MeshBasicMaterial({ color: C.foam, transparent: true, depthWrite: false })));
  return { g, cars, seat: [0, 1.0, -1.5], top: 20, up: 0.15, back: 4, tick: (t, v) => { wh.forEach((w) => { w.rotation.x += v * 0.03; }); puffs.forEach((p, i) => { const k = (t * 0.6 + i / 6) % 1; p.position.set(Math.sin(i * 3) * k, 3.9 + k * 3, 1.8 - k * (1 + v * 0.3)); p.scale.setScalar(0.5 + k * 1.6); p.material.opacity = 0.75 * (1 - k); }); } };
}
function plane() {
  const g = new T.Group(), y = mat(C.peach, { flatShading: false }); const f = add(g, cyl(0.85, 0.35, 5.4, 16), y, 0, 1.2, 0, Math.PI / 2); add(g, cyl(0.88, 0.88, 0.7, 16), C.sun, 0, 1.2, 2.6, Math.PI / 2);
  add(g, box(8.6, 0.16, 1.6), C.sun, 0, 0.75, 0.9); add(g, box(8.6, 0.16, 1.5), C.sun, 0, 3.3, 1); for (const s of [-1, 1]) { for (const z of [0.4, 1.4]) add(g, cyl(0.05, 0.05, 2.5, 6), C.ink, s * 3.1, 2, z); add(g, box(0.9, 0.18, 3.2), C.foam, s * 1.3, -0.6, 0.7); add(g, cyl(0.06, 0.06, 1.3, 6), C.ink, s * 1.1, 0.1, 0.7, 0, 0, s * -0.3); add(g, box(1.3, 0.02, 0.5), C.foam, s * 3, 3.4, 1); }
  add(g, box(3, 0.12, 0.9), C.sun, 0, 1.4, -2.5); add(g, box(0.12, 1.4, 1), C.pink, 0, 2, -2.6); const pr = new T.Group(); pr.position.set(0, 1.2, 3.05); g.add(pr); add(pr, box(3, 0.22, 0.08), C.ink); add(pr, ball(0.25, 2), C.foam);
  return { g, seat: [0, 0.75, -0.7], top: 27, up: 7.5, back: 3, tick: (t, v) => { pr.rotation.z = t * 24; } };
}
function rocket() {
  const g = new T.Group(), w = mat(C.foam, { flatShading: false }); add(g, cyl(0.95, 0.95, 4.4, 20), w, 0, 1.2, 0, Math.PI / 2); add(g, new T.ConeGeometry(0.95, 2, 20), mat(C.sun, { flatShading: false }), 0, 1.2, 3.2, Math.PI / 2); add(g, cyl(0.97, 0.97, 0.5, 20), C.pink, 0, 1.2, 1.4, Math.PI / 2); add(g, cyl(0.6, 0.9, 0.7, 16), C.ink, 0, 1.2, -2.5, Math.PI / 2);
  for (let i = 0; i < 3; i++) { const p = new T.Group(); p.position.set(0, 1.2, -1.7); p.rotation.z = (i / 3) * TAU + Math.PI; g.add(p); add(p, box(0.14, 1.5, 1.4), C.sun, 0, 1.4, -0.3, 0.45); } for (const s of [-1, 1]) add(g, cyl(0.32, 0.32, 0.1, 16), glow(C.glass, 0.8), s * 0.95, 1.3, 0.4, 0, 0, Math.PI / 2);
  const fl = [add(g, new T.ConeGeometry(0.75, 3, 14), glow(0xff9a3d, 1.6), 0, 1.2, -4.2, -Math.PI / 2), add(g, new T.ConeGeometry(0.4, 1.8, 14), glow(C.peach, 2), 0, 1.2, -3.6, -Math.PI / 2)];
  return { g, seat: [0, 2.05, -0.6], top: 36, up: 5, back: 4, tick: (t, v) => { fl.forEach((o, i) => { const k = (0.35 + v / 30) * (1 + Math.sin(t * 40 + i * 2) * 0.12); o.scale.set(1, k, 1); o.position.z = -2.8 - k * (i ? 0.9 : 1.5); }); } };
}

// ---------- the statue at the start ----------
function statue() {
  const g = new T.Group(), c = captain(); c.seat = [0, 0, 0]; c.g.scale.setScalar(4.6); c.g.position.y = 0; const lift = new T.Group(); lift.position.y = 2.2; lift.add(c.g); g.add(lift);
  add(g, cyl(3.1, 3.5, 1.5, 28), C.ink, 0, 0.4); add(g, cyl(2.8, 3, 1, 28), C.sun, 0, 1.6); add(g, new T.TorusGeometry(3.05, 0.1, 6, 50), glow(C.peach, 1), 0, 1.15, 0, Math.PI / 2);
  return { g, live: (t, dt) => { c.act(t % 9 < 5 ? 'wave' : 'hips', t, dt, 0); c.g.rotation.y = 0; } };
}

const SKY = `vec3 sky(vec3 d){float y=max(d.y,0.);vec3 a=vec3(1.,.66,.42),b=vec3(.98,.55,.62),c=vec3(.66,.52,.95),e=vec3(.3,.15,.52);
  vec3 s=mix(a,b,smoothstep(0.,.09,y));s=mix(s,c,smoothstep(.05,.32,y));s=mix(s,e,smoothstep(.25,.8,y));
  float k=max(dot(d,sun),0.);s+=vec3(1.,.5,.2)*pow(k,14.)*.36;return s;}`;

export async function createWorld({ canvas, labels, stick, map, say, ports, skills, found, dock, pick, event }) {
  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.6 : 1.8);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 0.3, 900); scene.fog = new T.Fog(0xe08fa8, 70, 260);
  scene.add(new T.HemisphereLight(0xf0dcff, 0x5a2a80, 2.1)); const key = new T.DirectionalLight(0xffe0c0, 2.7); key.position.set(-30, 34, 26); scene.add(key); const back = new T.DirectionalLight(0xff9c66, 1.5); back.position.copy(SUN).multiplyScalar(80); scene.add(back);
  const u = { t: { value: 0 }, sun: { value: SUN }, me: { value: new T.Vector3() }, ping: { value: 99 }, eye: { value: cam.position } };

  const dome = new T.Mesh(new T.SphereGeometry(600, 40, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: u, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 sun;uniform float t;varying vec3 d;${SKY}
    float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
    void main(){vec3 v=normalize(d);vec3 c=sky(v);float k=dot(v,sun);
      c=mix(c,vec3(1.,.95,.84),smoothstep(.9955,.9962,k));
      vec2 q=vec2(atan(v.x,-v.z)*5.,v.y*24.);float cl=n(q+t*.01)*.6+n(q*2.3)*.4;c=mix(c,mix(vec3(1.,.86,.74),vec3(.85,.72,1.),smoothstep(.1,.35,v.y)),smoothstep(.55,.85,cl)*.5*smoothstep(.02,.08,v.y)*smoothstep(.55,.2,v.y));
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
      vec3 r=reflect(-V,N);r.y=abs(r.y);vec3 c=mix(vec3(.12,.02,.2),vec3(.36,.1,.52),smoothstep(-.4,.5,h)+.12);c=mix(c,sky(normalize(r)),clamp(fr*.82,0.,.8));
      c+=vec3(1.,.8,.55)*pow(max(dot(r,sun),0.),130.)*1.3;
      float f=99.;${isl}
      float lace=ns(p*1.7+vec2(t*.2,-t*.13));float shore=smoothstep(1.7+lace*1.6,.1,f)*step(.38,lace+smoothstep(.9,.0,f)*.5)+smoothstep(.09,.0,abs(fract(f*.22-t*.12)-.5)-.0)*smoothstep(9.,2.,f)*smoothstep(.3,.6,lace)*.5;
      float crest=smoothstep(.3,.5,h)*smoothstep(.6,.72,ns(p*vec2(.8,1.9)+t*.15))*fine;
      c=mix(c,vec3(.95,.96,.93),clamp(shore+crest*.7,0.,.92));
      float d=length(p-me.xz);c+=vec3(1.,.72,.5)*smoothstep(.55,.0,abs(d-ping*16.))*smoothstep(3.4,.4,ping)*.75;
      c=mix(c,vec3(.98,.6,.56),smoothstep(90.,420.,dist)*.92);gl_FragColor=vec4(c,1.);}` })); sea.frustumCulled = false; scene.add(sea);

  // islands
  const list = ports.map((p, i) => {
    const g = new T.Group(); g.position.set(p.at[0], 0, p.at[1]); g.rotation.y = p.kind === 'bust' ? 0 : Math.atan2(-p.at[0], -p.at[1]) * 0.55; scene.add(g);
    let tick = null; if (p.kind !== 'bust') { g.add(ground(p.r, i * 1.7 + 1)); tick = build[p.kind](g); }
    const el = document.createElement('span'); el.textContent = p.name; if (found.has(p.id)) el.className = 'got'; labels.append(el);
    return { ...p, g, tick, el, top: p.kind === 'bust' ? 14 : { light: 14, gravity: 12.5, college: 11.5, office: 11.5, canvas: 12, mail: 11.4, sand: 11.6, jarvis: 11.4, med: 11.4 }[p.kind] || 9.6 };
  });
  const orbs = skills.map((s, i) => {
    const g = new T.Group(); g.position.set(s.at[0], 0, s.at[1]); scene.add(g); add(g, ball(0.62, 0), glow(C.peach, 0.9), 0, 2.4); const r = add(g, new T.TorusGeometry(1.15, 0.06, 6, 32), glow(C.foam, 0.5), 0, 2.4); add(g, cyl(0.7, 0.9, 0.5, 10), C.sun, 0, 0.2); add(g, cyl(0.72, 0.72, 0.16, 10), C.foam, 0, 0.35);
    g.visible = !found.has('s:' + s.name); return { ...s, g, r, i };
  });

  // the two sea stacks in the original photo
  for (const [f, x, z, w, h] of [['left', -120, -150, 100, 47], ['right', 78, -190, 78, 34.8]]) pixels(`assets/rock-${f}.webp`).then((px) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: texOf(px.canvas, true), transparent: true, alphaTest: 0.3, color: 0xd0a0d8, fog: true, side: T.DoubleSide })); o.position.set(x, h / 2 - 3.5, z); o.lookAt(0, h / 2 - 3.5, 0); scene.add(o); }).catch(() => {});

  const B = boat(), rides = { boat: { g: B.g, seat: [0.55, 1.0, -1.35], top: 17, up: 0, back: 0 }, car: car(), train: train(), plane: plane(), rocket: rocket() }; let ride = rides.boat, height = 0; const trail = [];
  for (const k in rides) { scene.add(rides[k].g); rides[k].g.visible = false; for (const c of rides[k].cars || []) { scene.add(c); c.visible = false; } }
  const board = (k) => { ride.g.visible = false; for (const c of ride.cars || []) c.visible = false; ride = rides[k]; ride.g.visible = true; for (const c of ride.cars || []) c.visible = true; ride.g.add(B.cap.g); B.cap.seat = ride.seat; B.cap.g.position.set(...ride.seat); trail.length = 0; ping = 0; };
  const my = { x: 9, z: 26, a: 2.75, v: 0, s: 0 }; let goal = null;
  const WN = 220, wp = new Float32Array(WN * 3), wa = new Float32Array(WN), wg = new T.BufferGeometry(); let wi = 0, wt = 0; wg.setAttribute('position', new T.BufferAttribute(wp, 3)); wg.setAttribute('b', new T.BufferAttribute(wa, 1)); wa.fill(-99);
  const wake = new T.Points(wg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: u.t, px: { value: 1 } }, vertexShader: 'attribute float b;uniform float t,px;varying float a;void main(){float k=(t-b)/2.6;a=clamp(1.-k,0.,1.)*step(0.,k);vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=px*(260.+k*620.)/-v.z;gl_Position=projectionMatrix*v;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(.95,.97,.95,smoothstep(.5,.1,d)*a*.42);}' })); wake.frustumCulled = false; scene.add(wake);
  let party = null;

  const S = statue(); list[0].g.add(S.g);

  // ---------- input ----------
  const keys = {}, KEYS = { ArrowUp: 'f', KeyW: 'f', ArrowDown: 'b', KeyS: 'b', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' }; let on = false, drag = null;
  addEventListener('keydown', (e) => { if (on && KEYS[e.code] && !e.metaKey && !e.ctrlKey) { keys[KEYS[e.code]] = 1; goal = null; e.preventDefault(); } });
  addEventListener('keyup', (e) => { if (KEYS[e.code]) keys[KEYS[e.code]] = 0; }); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
  addEventListener('pointermove', (e) => { if (drag && e.pointerId === drag.id) { let x = e.clientX - drag.x, y = e.clientY - drag.y; const l = Math.hypot(x, y), k = l > 48 ? 48 / l : 1; x *= k; y *= k; drag.dx = x / 48; drag.dy = y / 48; stick.firstElementChild.style.transform = `translate(${x}px,${y}px)`; if (l > 8) goal = null; } });
  canvas.addEventListener('pointerdown', (e) => { if (!on) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; stick.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; stick.firstElementChild.style.transform = ''; });
  const up = (e) => { if (drag && e.pointerId === drag.id) { drag = null; stick.style.display = 'none'; } }; addEventListener('pointerup', up); addEventListener('pointercancel', up);

  // ---------- loop ----------
  let mood = 'hips', moodEnd = 0, bumpAt = -9; const sayAt = new T.Vector3(), feelCap = (m, sec) => { mood = m; moodEnd = t + sec; };
  let docked = null, last = 0, t = 0, ping = 3, vw = 0, vh = 0, slow = 0, frames = 0; const eye = new T.Vector3(), look = new T.Vector3(), lookNow = new T.Vector3(0, 6, 0), v = new T.Vector3(), mg = map.getContext('2d');
  function size() {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || (w === vw && h === vh && R.getPixelRatio() === ratio)) return; vw = w; vh = h; R.setPixelRatio(ratio); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); wake.material.uniforms.px.value = (ratio * h) / 700;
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
    my.s += (tu - my.s) * Math.min(1, dt * 4); my.a += my.s * dt * 1.5; my.v += (th * ride.top - my.v) * Math.min(1, dt * (th ? 1.1 : 1.5)); my.x += Math.sin(my.a) * my.v * dt; my.z += Math.cos(my.a) * my.v * dt;
    for (const p of list) { const dx = my.x - p.at[0], dz = my.z - p.at[1], d = Math.hypot(dx, dz) || 1, m = p.r + 2.6; if (d < m) { if ((keys.f || drag) && my.v > 7 && t - bumpAt > 4) { bumpAt = t; feelCap('shock', 1.3); event('bump'); } my.x = p.at[0] + (dx / d) * m; my.z = p.at[1] + (dz / d) * m; my.v *= 0.94; } }
    const d = Math.hypot(my.x, my.z); if (d > 118) { my.x *= 118 / d; my.z *= 118 / d; my.v *= 0.95; }
    let near = null; for (const p of list) if (Math.hypot(my.x - p.at[0], my.z - p.at[1]) < p.r + (p === docked ? 10.5 : 8)) near = p; if (near !== docked) { docked = near; dock(near); }
    for (const o of orbs) if (o.g.visible && Math.hypot(my.x - o.at[0], my.z - o.at[1]) < 3.6) { o.g.visible = false; pick(o); ping = 0; }
    if (my.v > 2 && ride.up < 1 && t - wt > 0.035) { wt = t; const s = wi % 2 ? 1 : -1, c = Math.cos(my.a), n = Math.sin(my.a); wp.set([my.x - n * 2.3 + c * s * 0.7, waveAt(my.x, my.z, t) + 0.12, my.z - c * 2.3 - n * s * 0.7], wi * 3); wa[wi] = t; wi = (wi + 1) % WN; wg.attributes.position.needsUpdate = wg.attributes.b.needsUpdate = true; }
  }
  function chase() {
    const tall = vw / vh < 0.8, d = (tall ? 21 : 16) + ride.back, n = Math.sin(my.a), c = Math.cos(my.a); eye.set(my.x - n * d, (tall ? 10.5 : 7.4) + height * 0.95 + ride.back * 0.3, my.z - c * d); look.set(my.x + n * 9, (tall ? 1.5 : 3.4) + height * 0.75, my.z + c * 9);
    if (docked) { const p = docked; look.lerp(v.set(p.at[0], p.top * 0.42, p.at[1]), 0.62); eye.y += 1.5; }
    for (const p of list) { const dx = eye.x - p.at[0], dz = eye.z - p.at[1], q = Math.hypot(dx, dz) || 1, m = p.r + 3; if (q < m) { eye.x = p.at[0] + (dx / q) * m; eye.z = p.at[1] + (dz / q) * m; eye.y += 3; } }
  }
  function chart() {
    const s = 300, k = 1.16, X = (x) => s / 2 + x * k, g = mg; g.fillStyle = '#4a1d72'; g.fillRect(0, 0, s, s); g.strokeStyle = '#fbf8ff2e'; g.lineWidth = 2; for (const r of [45, 90, 135]) { g.beginPath(); g.arc(s / 2, s / 2, r, 0, 7); g.stroke(); }
    for (const o of orbs) if (o.g.visible) { g.fillStyle = '#d7f24a'; g.fillRect(X(o.at[0]) - 3, X(o.at[1]) - 3, 6, 6); }
    for (const p of list) { g.beginPath(); g.arc(X(p.at[0]), X(p.at[1]), 10, 0, 7); g.fillStyle = found.has(p.id) ? '#d7f24a' : '#2a0a2e'; g.fill(); g.strokeStyle = p === goal ? '#ff4a1c' : '#fbf8ff'; g.lineWidth = p === goal ? 6 : 3; g.stroke(); }
    g.save(); g.translate(X(my.x), X(my.z)); g.rotate(-my.a); g.fillStyle = '#ff4a1c'; g.strokeStyle = '#2a0a2e'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 17); g.lineTo(10, -11); g.lineTo(-10, -11); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  function tags() {
    for (const p of list) { const d = Math.hypot(my.x - p.at[0], my.z - p.at[1]); v.set(p.at[0], p.top + 1, p.at[1]).project(cam); const vis = v.z < 1 && Math.abs(v.x) < 1.1 && (1 - v.y) / 2 * vh > 104 && v.y > -1.1 && d < 105 && p !== docked; p.el.style.display = vis ? '' : 'none'; if (vis) { p.el.style.transform = `translate(${((v.x + 1) / 2) * vw}px,${((1 - v.y) / 2) * vh}px) translate(-50%,-100%)`; p.el.style.opacity = clamp(1.6 - d / 75, 0.35, 1); } }
  }
  function step(dt, snap) {
    size(); t += dt; u.t.value = t; S.live(t, dt); ping += dt; if (on && ping > 7) ping = 0; u.ping.value = ping;
    if (on) { drive(dt); chase(); } 
    const k = snap ? 1 : 1 - Math.exp(-dt * (on ? 3.2 : 2.6)); cam.position.lerp(eye, k); lookNow.lerp(look, k); cam.lookAt(lookNow);
    dome.position.copy(cam.position); sea.position.set(cam.position.x, 0, cam.position.z);
    const h = waveAt(my.x, my.z, t), f = waveAt(my.x + Math.sin(my.a) * 2, my.z + Math.cos(my.a) * 2, t); u.me.value.set(my.x, 0, my.z); ride.g.visible = wake.visible = on; height += ((docked && ride.up > 6 ? ride.up * 0.8 : ride.up) - height) * Math.min(1, dt * 1.6);
    const fly = ride.up > 1, bob = fly ? Math.sin(t * 1.3) * 0.25 : h; ride.g.position.set(my.x, bob + 0.25 + my.v * 0.012 + height, my.z); ride.g.rotation.set(fly ? Math.sin(t) * 0.03 - (ride.up - height) * 0.06 : -(f - h) * 0.35 - my.v * 0.006, my.a, my.s * (fly ? -0.5 : -0.2), 'YXZ'); ride.tick?.(t, my.v);
    if (ride.cars) { const q = trail[0]; if (!q || Math.hypot(q[0] - my.x, q[1] - my.z) > 0.25) { trail.unshift([my.x, my.z]); trail.length = Math.min(trail.length, 90); } let px = my.x, pz = my.z; ride.cars.forEach((c, i) => { const want = 4.9 + i * 4.5; let s = 0, a = [my.x, my.z], at = null; for (const b of trail) { s += Math.hypot(b[0] - a[0], b[1] - a[1]); a = b; if (s >= want) { at = b; break; } } if (!at) { const left = want - s, l = trail.length > 1 ? trail[trail.length - 2] : null, dx = l ? a[0] - l[0] : -Math.sin(my.a), dz = l ? a[1] - l[1] : -Math.cos(my.a), m = Math.hypot(dx, dz) || 1; at = [a[0] + (dx / m) * left, a[1] + (dz / m) * left]; } c.position.set(at[0], waveAt(at[0], at[1], t) + 0.3, at[1]); c.rotation.y = Math.atan2(px - at[0], pz - at[1]); px = at[0]; pz = at[1]; }); }
    B.sails.forEach((s) => { s.scale.x = 0.4 + my.v * 0.07; s.rotation.y = 0.75 + my.s * 0.3; }); B.ring.material.emissiveIntensity = 1.2 + my.v * 0.08; if (on) { if (t > moodEnd) mood = my.v > ride.top * 0.92 ? 'point' : 'hips'; B.cap.act(mood, t, dt, my.s); } B.flag.rotation.y = Math.sin(t * 6) * 0.25;
    for (const p of list) if (p.tick && (on || !frames)) p.tick(t); for (const o of orbs) { o.g.position.y = waveAt(o.at[0], o.at[1], t); o.r.rotation.set(t * 0.9 + o.i, t * 0.6, 0); o.g.children[0].rotation.y = t; }
    if (party) { party.k += dt; party.o.material.opacity = Math.max(0, 1 - party.k / 7); const p = party.o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { party.v[i * 3 + 1] -= dt * 5; for (let j = 0; j < 3; j++) p.array[i * 3 + j] += party.v[i * 3 + j] * dt; } p.needsUpdate = true; if (party.k > 7) { scene.remove(party.o); party = null; } }
    R.render(scene, cam);
    sayAt.set(ride.g.position.x, ride.g.position.y + 4.6, ride.g.position.z).project(cam);
    { const card = say.nextElementSibling.querySelector('#card'), floor = on && docked && vw <= 760 ? Math.max(66, card.offsetTop - say.offsetHeight - 10) : vh - 80, w = say.offsetWidth, x = ((sayAt.x + 1) / 2) * vw, y = ((1 - sayAt.y) / 2) * vh; say.style.transform = `translate(${clamp(x - w - 34, 12, Math.max(12, vw - w - 12))}px,${clamp(y - 30, 66, floor)}px)`; }
    if (on) { tags(); if (frames % 3 === 0) chart(); } frames++;
  }
  function loop(now) {
    requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (!on) return;
    if (raw > 0.034 && raw < 0.3) { if (++slow > 50 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.8); slow = 0; } } else slow = Math.max(0, slow - 1);
    if (!manual) step(Math.min(raw, 0.05), frames === 0);
  }
  let manual = false; board('boat'); step(0.016, true); requestAnimationFrame(loop);

  return {
    play(v2) { on = v2; docked = null; goal = null; drag = null; stick.style.display = 'none'; for (const k in keys) keys[k] = 0; if (!on) my.v = 0; },
    sailTo(id) { goal = list.find((p) => p.id === id) || null; if (goal && goal === docked) goal = null; },
    board, mood(m, sec = 1.6) { feelCap(m, sec); },
    mark(id) { const p = list.find((q) => q.id === id); if (p) p.el.className = 'got'; },
    celebrate() { const n = 500, p = new Float32Array(n * 3), c = new Float32Array(n * 3), q = new Float32Array(n * 3), k = new T.Color(); for (let i = 0; i < n; i++) { p.set([my.x, 8, my.z], i * 3); const a = Math.random() * TAU, s = 3 + Math.random() * 9; q.set([Math.cos(a) * s, 8 + Math.random() * 13, Math.sin(a) * s], i * 3); k.set([C.sun, C.peach, C.foam, C.glass][i % 4]); c.set([k.r, k.g, k.b], i * 3); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); const o = new T.Points(g, new T.PointsMaterial({ size: 0.42, vertexColors: true, transparent: true })); o.frustumCulled = false; scene.add(o); party = { o, v: q, k: 0 }; },
    get boat() { return { ...my, goal: goal?.id, docked: docked?.id }; },
    // used by tools/shots.cjs to photograph each island for the project list
    photo(id) { manual = true; const p = list.find((q) => q.id === id); size(); const pt = { gravity: 6.1, canvas: 5.6, med: 9.2 }[p.kind] || 7.4; p.tick?.(pt); u.t.value = 7.4; const a = ['med', 'kids', 'sand'].includes(p.kind) ? p.g.rotation.y + 0.4 : Math.atan2(-SUN.x, -SUN.z) + (p.at[0] > 0 ? 0.55 : -0.55), d = p.r * ({ canvas: 2.35, gravity: 2.3 }[p.kind] || 2); cam.position.set(p.at[0] + Math.sin(a) * d, 6.8, p.at[1] + Math.cos(a) * d); cam.lookAt(p.at[0], p.top * 0.46, p.at[1]); dome.position.copy(cam.position); sea.position.set(cam.position.x, 0, cam.position.z); u.ping.value = 99; ride.g.visible = wake.visible = false; for (const c of ride.cars || []) c.visible = false; R.render(scene, cam); },
    resume() { manual = false; },
  };
}
