import { me, projects, places, skills } from './data.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ports = [...places.slice(0, 1), ...projects, ...places.slice(1)];

// ---------- the readable page ----------
$('#list').innerHTML = projects.map((p) => `
  <article id="p-${p.id}">
    <div class="pic"><img src="assets/islands/${p.id}.jpg" alt="The ${esc(p.name)} island in the 3D world" width="1280" height="800" loading="lazy"></div>
    <div class="txt"><h3>${esc(p.name)}</h3><p class="lead">${esc(p.line)}</p><p>${esc(p.text)}</p><p class="tags">${p.tags.map(esc).join(', ')}</p>
      <div class="go">${p.url ? `<a href="${esc(p.url)}">View the code</a>` : ''}<button class="sail" type="button" data-id="${p.id}">Sail to this island</button></div></div>
  </article>`).join('');
$('#hold').innerHTML = skills.map((s) => `<div><dt>${esc(s.name)}</dt><dd>${s.list.map(esc).join(', ')}</dd></div>`).join('');
$('#links').innerHTML = [
  me.email && `<a class="btn dark" href="mailto:${esc(me.email)}">${esc(me.email)}</a>`,
  `<a class="btn ${me.email ? 'ghost' : 'dark'}" href="${esc(me.github)}">GitHub: prem20065</a>`,
  me.linkedin && `<a class="btn ghost" href="${esc(me.linkedin)}">LinkedIn</a>`,
].filter(Boolean).join('');

// ---------- the game ----------
const KEY = 'prem-sea-v1';
let found = new Set();
try { found = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { /* storage may be blocked */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...found])); } catch { /* fine */ } };
const total = ports.length + skills.length;
const touch = matchMedia('(pointer:coarse)').matches;
let world, playing = false, muted = false, audio, toastT, hintT;

function chime(notes) {
  if (muted || !audio) return;
  notes.forEach((f, i) => {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.09;
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.65);
  });
}
function toast(title, text) {
  const t = $('#toast'), b = document.createElement('b');
  b.textContent = title; t.replaceChildren(b, text); t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3600);
}
function score() {
  $('#score').textContent = `${found.size} of ${total} found`;
  $('#ports ul').innerHTML = ports.map((p) => `<li><button type="button" data-id="${p.id}"><span>${esc(p.name)}</span>${found.has(p.id) ? '<small>Visited</small>' : ''}</button></li>`).join('');
}
function discover(id) {
  if (found.has(id)) return false;
  found.add(id); save(); score(); world.mark(id);
  if (found.size === total) setTimeout(() => { toast('Whole sea explored', 'You’ve seen everything. The lighthouse is lit for you.'); chime([523, 659, 784, 1047, 1319]); world.celebrate(); }, 3800);
  return true;
}
function dock(p) {
  const c = $('#card');
  if (!p) { c.hidden = true; return; }
  c.innerHTML = `<h3>${esc(p.name)}</h3><p class="lead">${esc(p.line)}</p><p>${esc(p.text)}</p>${p.tags.length ? `<p class="tags">${p.tags.map(esc).join(', ')}</p>` : ''}${p.url ? `<a class="btn dark" href="${esc(p.url)}">${esc(p.urlText || 'View the code')}</a>` : ''}`;
  c.hidden = false; c.scrollTop = 0;
  if (discover(p.id)) chime([392, 523, 659]);
}
function pick(s) {
  if (!discover('s:' + s.name)) return;
  chime([659, 880]); toast(s.name, s.list.join(', '));
}
function hint(t, ms) { const h = $('#hint'); h.textContent = t; h.style.opacity = 1; clearTimeout(hintT); hintT = setTimeout(() => { h.style.opacity = 0; }, ms); }

function enter(to) {
  if (!world || playing) return;
  playing = true;
  document.body.classList.add('game'); $('#hud').hidden = false; score();
  try { audio ||= new AudioContext(); audio.resume(); } catch { /* silent is fine */ }
  hint(touch ? 'Drag anywhere to steer. Tap the chart to pick a place.' : 'Steer with the arrow keys or WASD. Or open the chart and pick a place.', 7000);
  world.play(true); if (typeof to === 'string') world.sailTo(to);
  $('#leave').focus({ preventScroll: true });
}
function leave() {
  if (!playing) return;
  playing = false; world.play(false);
  document.body.classList.remove('game'); $('#hud').hidden = true; $('#card').hidden = true;
  $('#enter').focus({ preventScroll: true });
}
function chart(open) { $('#ports').hidden = !open; $('#chartbtn').setAttribute('aria-expanded', open); }

$('#enter').onclick = () => enter();
$('#again').onclick = () => enter();
$('#leave').onclick = leave;
$('#list').onclick = (e) => { const b = e.target.closest('.sail'); if (b) enter(b.dataset.id); };
$('#chartbtn').onclick = () => chart($('#ports').hidden);
$('#ports').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  world.sailTo(b.dataset.id); chart(false); hint(`Heading for ${ports.find((p) => p.id === b.dataset.id).name}.`, 2500);
};
$('#mute').onclick = () => { muted = !muted; $('#mute').textContent = muted ? 'Sound off' : 'Sound on'; $('#mute').setAttribute('aria-pressed', muted); };
addEventListener('keydown', (e) => { if (e.key === 'Escape' && playing) { if (!$('#ports').hidden) chart(false); else leave(); } });

try {
  const { createWorld } = await import('./world.js');
  world = await createWorld({ canvas: $('#sea'), labels: $('#labels'), stick: $('#stick'), map: $('#map'), ports, skills, found, dock, pick });
  window.world = world;
} catch (err) {
  console.warn('3D view unavailable, showing the page without it:', err);
  document.body.classList.add('nogl');
}
