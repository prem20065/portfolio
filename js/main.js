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
// ---------- what he says, and how he reacts ----------
const talk = {
  hello: 'Hi, I’m Prem.', sail: 'Ready when you are.', projects: 'Good choice. Six of them.', skills: 'Python first, always.', experience: 'It’s a short log, for now.', contact: 'Yes, please do.',
  poke: ['I’m listening.', 'Careful, that’s a new suit.', 'I was built from one photo.', 'Go on, take the boat.', 'Yes, the shades stay on.'],
  bump: ['Mind the paint!', 'That was a rock.', 'We meant to do that.'], skill: ['Got one!', 'Nice catch.', 'That goes in the hold.'],
  start: 'All aboard.', go: 'Setting a course.', done: 'We found it all!', again: 'Back here again.',
  about: 'Handsome statue.', 'rail-radar': 'Right on time.', 'air-canvas': 'Look, no brush.', gravityhub: 'Mind the orbit.', 'recipe-recommender': 'I’m hungry now.', 'ipl-time-series': 'What a shot!', 'email-automation': 'You’ve got mail.', education: 'Back to class.', contact2: 'Say hello!', work: 'My first internship.',
};
let sayT; const turn = {};
function say(k, ms = 2200) {
  let t = talk[k]; if (Array.isArray(t)) { turn[k] = ((turn[k] ?? -1) + 1) % t.length; t = t[turn[k]]; } if (!t) return;
  $('#say').textContent = t; $('#say').classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => $('#say').classList.remove('on'), ms);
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
  if (found.size === total) setTimeout(() => { toast('Whole sea explored', 'You’ve seen everything. The lighthouse is lit for you.'); chime([523, 659, 784, 1047, 1319]); world.celebrate(); world.mood('cheer', 7); say('done', 6000); }, 3800);
  return true;
}
function dock(p) {
  const c = $('#card');
  if (!p) { c.hidden = true; return; }
  c.innerHTML = `<h3>${esc(p.name)}</h3><p class="lead">${esc(p.line)}</p><p>${esc(p.text)}</p>${p.tags.length ? `<p class="tags">${p.tags.map(esc).join(', ')}</p>` : ''}${p.url ? `<a class="btn dark" href="${esc(p.url)}">${esc(p.urlText || 'View the code')}</a>` : ''}${p.more ? `<p class="go">${p.more.map(([n, u]) => `<a href="${esc(u)}">${esc(n)}</a>`).join('')}</p>` : ''}`;
  c.hidden = false; c.scrollTop = 0;
  const fresh = discover(p.id), line = { experience: 'work', contact: 'contact2' }[p.id] || p.id;
  world.mood(fresh ? 'cheer' : 'wave', fresh ? 2.6 : 1.8); say(fresh ? line : 'again', 2800);
  if (fresh) chime([392, 523, 659]);
}
function pick(s) {
  if (!discover('s:' + s.name)) return;
  chime([659, 880]); world.mood('cheer', 1.5); say('skill'); toast(s.name, s.list.join(', '));
}
function hint(t, ms) { const h = $('#hint'); h.textContent = t; h.style.opacity = 1; clearTimeout(hintT); hintT = setTimeout(() => { h.style.opacity = 0; }, ms); }

function enter(to) {
  if (!world || playing) return;
  playing = true;
  document.body.classList.add('game'); $('#hud').hidden = false; score();
  try { audio ||= new AudioContext(); audio.resume(); } catch { /* silent is fine */ }
  hint(touch ? 'Drag anywhere to steer. Tap the chart to pick a place.' : 'Steer with the arrow keys or WASD. Or open the chart and pick a place.', 7000);
  world.play(true); world.hot(false); world.mood('wave', 2.4); say('start', 2600); if (typeof to === 'string') world.sailTo(to);
  $('#leave').focus({ preventScroll: true });
}
function leave() {
  if (!playing) return;
  playing = false; world.play(false); $('#say').classList.remove('on');
  document.body.classList.remove('game'); $('#hud').hidden = true; $('#card').hidden = true;
  $('#enter').focus({ preventScroll: true });
}
function chart(open) { if (open) world.mood('think', 60); else world.mood('hips', 0); $('#ports').hidden = !open; $('#chartbtn').setAttribute('aria-expanded', open); }

$('#enter').onclick = () => enter();
$('#again').onclick = () => enter();
$('#leave').onclick = leave;
$('#list').onclick = (e) => { const b = e.target.closest('.sail'); if (b) enter(b.dataset.id); };
$('#chartbtn').onclick = () => chart($('#ports').hidden);
$('#ports').onclick = (e) => {
  const b = e.target.closest('button'); if (!b) return;
  world.sailTo(b.dataset.id); world.mood('point', 2); say('go'); chart(false); hint(`Heading for ${ports.find((p) => p.id === b.dataset.id).name}.`, 2500);
};
$('#mute').onclick = () => { muted = !muted; $('#mute').textContent = muted ? 'Sound off' : 'Sound on'; $('#mute').setAttribute('aria-pressed', muted); };
addEventListener('keydown', (e) => { if (e.key === 'Escape' && playing) { if (!$('#ports').hidden) chart(false); else leave(); } });

try {
  const { createWorld } = await import('./world.js');
  world = await createWorld({ canvas: $('#sea'), labels: $('#labels'), stick: $('#stick'), map: $('#map'), ports, skills, found, dock, pick, say: $('#say'), event: () => say('bump') });
  window.world = world;
  // the bust reacts to what you point at, tab to, or tap
  const on = (el, line, move) => { const f = () => { if (playing) return; world.hot(true); world.feel(move); say(line); }; const off = () => world.hot(false); el.addEventListener('pointerenter', f); el.addEventListener('focus', f); el.addEventListener('pointerleave', off); el.addEventListener('blur', off); };
  on($('#enter'), 'sail', 'nod'); on($('.hero .ghost'), 'projects', 'nod');
  for (const [k, move] of [['projects', 'nod'], ['skills', 'nod'], ['experience', 'shake'], ['contact', 'hop']]) on($(`nav a[href="#${k}"]`), k, move);
  $('header').addEventListener('pointermove', (e) => { $('header').style.cursor = !e.target.closest('a,button') && world.onBust(e.clientX, e.clientY) ? 'pointer' : ''; });
  $('header').addEventListener('click', (e) => { if (!e.target.closest('a,button') && world.onBust(e.clientX, e.clientY)) { say('poke', 2600); world.feel(['nod', 'shake', 'hop'][turn.poke % 3]); } });
  setTimeout(() => { if (!playing && scrollY < 200) { say('hello', 3200); world.feel('nod'); } }, 2600);
} catch (err) {
  console.warn('3D view unavailable, showing the page without it:', err);
  document.body.classList.add('nogl');
}
