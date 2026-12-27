import { me, projects, places, skills, hackathons, wants, paces } from './data.js?v=cf6a8e0c';
import { rides, ride, journey } from './rides.js?v=cf6a8e0c';
import { face } from './face.js?v=cf6a8e0c';
import { visits } from './visits.js?v=cf6a8e0c';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const ports = [...places.slice(0, 1), ...projects, ...places.slice(1)];

// ---------- the readable page ----------
$('#list').innerHTML = projects.map((p) => `
  <article id="p-${p.id}">
    <div class="pic"><img src="assets/islands/${p.id}.jpg" alt="The ${esc(p.name)} stop in the 3D world" width="1280" height="800" loading="lazy"></div>
    <div class="txt"><h3>${esc(p.name)}</h3><p class="lead">${esc(p.line)}</p><p>${esc(p.text)}</p><p class="tags">${p.tags.map(esc).join(', ')}</p>
      <div class="go">${p.url ? `<a href="${esc(p.url)}">View the code</a>` : ''}<button class="sail" type="button" data-id="${p.id}">Drive there in 3D</button></div></div>
  </article>`).join('');
$('#hold').innerHTML = skills.map((s) => `<div><dt>${esc(s.name)}</dt><dd>${s.list.map(esc).join(', ')}</dd></div>`).join('');
$('#hacks').innerHTML = hackathons.map((h) => `<article>${h.when ? `<p>${esc(h.when)}</p>` : ''}<h3>${esc(h.name)}</h3><p class="role">${esc(h.result || h.role)}</p><p>${esc(h.text)}</p></article>`).join('');
$('#links').innerHTML = `<a class="btn line" href="mailto:${esc(me.email)}">${esc(me.email)}</a><a class="btn line" href="${esc(me.linkedin)}">LinkedIn</a><a class="btn line" href="${esc(me.github)}">GitHub</a>`;
$('.rain').textContent = `from livekit import agents\n\nclass Jarvis(Agent):\n    async def on_voice(self, clip):\n        text = await self.hear(clip)\n        return await self.answer(text)\n\n<section class="ticket">\n  <h2>Where are we going?</h2>\n</section>\n\n.half { clip-path: inset(0 0 0 50%); }\n\nqueue.sort((a, b) =>\n  b.priority - a.priority);\n\nmodel = LinearRegression()\nmodel.fit(X_train, y_train)\n\n@app.route("/api/delays")\ndef delays():\n    return jsonify(rows)\n\nconst tip = hand.landmarks[8];\nctx.lineTo(tip.x, tip.y);`;

// ---------- the boarding pass ----------
const pass = $('#pass'), pick1 = (n) => pass.querySelector(`[name=${n}]:checked`)?.value;
$('#wants').innerHTML = wants.map((w, i) => `<label><input type="radio" name="want" value="${esc(w)}" ${i ? '' : 'checked'}><span>${esc(w)}</span></label>`).join('');
$('#paces').innerHTML = paces.map((p, i) => `<label><input type="radio" name="pace" value="${i}" ${i === 1 ? 'checked' : ''}><span>${ride(p.ride)}${esc(p.text)}</span></label>`).join('');
function ticket() {
  const p = paces[pick1('pace')]; $('#t-from').textContent = $('#f-name').value.trim() || 'You'; $('#t-to').textContent = pick1('want'); $('#t-when').textContent = p.text;
  if ($('#stubride').dataset.k !== p.ride) { $('#stubride').dataset.k = p.ride; $('#stubride').innerHTML = ride(p.ride); }
}
pass.addEventListener('input', (e) => { ticket(); $('#oops').textContent = ''; e.target.removeAttribute('aria-invalid'); }); ticket();
pass.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('#f-name'), mail = $('#f-mail'), idea = $('#f-idea');
  const bad = !name.value.trim() ? [name, 'Add your name so I know who’s travelling.'] : !mail.value.trim() || !mail.checkValidity() ? [mail, 'Add an email address I can reply to, like name@example.com.'] : !idea.value.trim() ? [idea, 'Tell me what it should do. One sentence is enough.'] : null;
  for (const f of [name, mail, idea]) f.setAttribute('aria-invalid', f === bad?.[0]);
  if (bad) { $('#oops').textContent = bad[1]; bad[0].focus(); return; }
  const want = pick1('want'), body = `Hi Prem,\n\n${idea.value.trim()}\n\nWhat I need: ${want}\nWhen: ${paces[pick1('pace')].text}${$('#f-budget').value.trim() ? `\nBudget: ${$('#f-budget').value.trim()}` : ''}\n\n${name.value.trim()}\n${mail.value.trim()}`;
  dispatchEvent(new Event('enquiry'));
  const url = `mailto:${me.email}?subject=${encodeURIComponent(`${want} project from ${name.value.trim()}`)}&body=${encodeURIComponent(body.replace(/\n/g, '\r\n'))}`;
  $('#letter').value = body; $('#again-mail').href = url; pass.classList.add('done'); $('#sent').hidden = false; $('#sent').focus({ preventScroll: true }); $('#sent').scrollIntoView({ block: 'center' });
  location.href = url;
});
$('#copy').onclick = async () => { try { await navigator.clipboard.writeText(`To: ${me.email}\n\n${$('#letter').value}`); } catch { $('#letter').select(); document.execCommand('copy'); } $('#copy').textContent = 'Copied'; setTimeout(() => { $('#copy').textContent = 'Copy the message'; }, 2000); };
$('#edit').onclick = () => { pass.classList.remove('done'); $('#sent').hidden = true; $('#f-idea').focus(); };

// ---------- the game ----------
const KEY = 'prem-world-v2';
let found = new Set();
try { found = new Set(JSON.parse(localStorage.getItem(KEY) || '[]')); } catch { /* storage may be blocked */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify([...found])); } catch { /* fine */ } };
const total = ports.length + skills.length;
found = new Set([...found].filter((id) => ports.some((p) => p.id === id) || skills.some((s) => 's:' + s.name === id)));  // forget places that have since been removed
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
  hello: 'Hi, I’m Prem.', enter: 'Keys are in it.', ask: 'Tell me everything.', projects: 'Good choice. Seven of them.', skills: 'Python first, always.', hackathons: 'Sleep is optional.',
  toon: 'All drawn, no bugs.', code: 'This is my true form.', half: 'Best of both.',
  poke: ['I’m listening.', 'Fresh haircut, thanks.', 'Drag the line, go on.', 'That smile is hand-drawn.', 'Half of me is JavaScript.'],
  bump: ['Mind the paint!', 'That was a rock.', 'We meant to do that.'], skill: ['Got one!', 'Nice catch.', 'That goes in the luggage.'],
  start: 'All aboard.', go: 'Setting a course.', done: 'We found it all!', again: 'Back here again.',
  boat: 'Sails up.', car: 'It floats. Don’t ask.', train: 'No tracks needed.', plane: 'Better view up here.', rocket: 'Hold on tight!',
  about: 'Bigger than I remember.', medhub: 'Most urgent first.', jarvis: 'At your service.', 'tgr-event-ops': 'Lights, truck, action.', sandsentinel: 'Always watching.', 'rail-radar': 'Right on time.', 'air-canvas': 'Look, no brush.', 'email-automation': 'You’ve got mail.', education: 'Back to class.', hackathons2: 'Coffee first.', contact2: 'Say hello!', work: 'My first internship.',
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
  if (found.size === total) setTimeout(() => { toast('Whole world explored', 'You’ve seen everything. The lighthouse is lit for you.'); chime([523, 659, 784, 1047, 1319]); world.celebrate(); world.mood('cheer', 7); say('done', 6000); }, 3800);
  return true;
}
function dock(p) {
  const c = $('#card');
  if (!p) { c.hidden = true; return; }
  c.innerHTML = `<h3>${esc(p.name)}</h3><p class="lead">${esc(p.line)}</p><p>${esc(p.text)}</p>${p.tags.length ? `<p class="tags">${p.tags.map(esc).join(', ')}</p>` : ''}${p.url ? `<a class="btn dark" href="${esc(p.url)}">${esc(p.urlText || 'View the code')}</a>` : ''}${p.more ? `<p class="go">${p.more.map(([n, u]) => `<a href="${esc(u)}">${esc(n)}</a>`).join('')}</p>` : ''}`;
  c.hidden = false; c.scrollTop = 0;
  const fresh = discover(p.id), line = { experience: 'work', contact: 'contact2', hackathons: 'hackathons2' }[p.id] || p.id;
  world.mood(fresh ? 'cheer' : 'wave', fresh ? 2.6 : 1.8); say(fresh ? line : 'again', 2800);
  if (fresh) chime([392, 523, 659]);
}
function pick(s) {
  if (!discover('s:' + s.name)) return;
  chime([659, 880]); world.mood('cheer', 1.5); say('skill'); toast(s.name, s.list.join(', '));
}
function hint(t, ms) { const h = $('#hint'); h.textContent = t; h.style.opacity = 1; clearTimeout(hintT); hintT = setTimeout(() => { h.style.opacity = 0; }, ms); }

let loading = null;
const load = () => loading ||= import('./world.js?v=cf6a8e0c').then(({ createWorld }) => createWorld({ canvas: $('#sea'), labels: $('#labels'), stick: $('#stick'), map: $('#map'), ports, skills, found, dock, pick, say: $('#say'), event: () => say('bump') })).then((w) => { world = w; window.world = w; return w; });
let current = 'boat';
function board(k, quiet) { current = k; world.board(k); document.querySelectorAll('#garage button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.k === k)); if (!quiet) { say(k); chime([330, 440, 587]); world.mood('cheer', 1.4); } }
async function enter(to, by) {
  if (playing) return;
  playing = true; $('#say').classList.remove('on'); back = document.activeElement;
  const btn = $('#enter'), label = btn.textContent; btn.textContent = 'Starting the engine…';
  try { audio ||= new AudioContext(); audio.resume(); } catch { /* silent is fine */ }
  document.body.classList.add('game');
  try { await load(); } catch (err) { console.warn('3D view unavailable:', err); playing = false; loading = null; document.body.classList.remove('game'); document.body.classList.add('nogl'); $('#nogl').hidden = false; return; } finally { btn.textContent = label; }
  $('#hud').hidden = false; score();
  hint(touch ? 'Drag anywhere to steer. Tap a vehicle to switch, or the chart to pick a place.' : 'Steer with the arrow keys or WASD. Press 1 to 5 to switch vehicle.', 7000);
  world.play(true); board(by || current, true); world.mood('wave', 2.4); say('start', 2600); if (typeof to === 'string') world.sailTo(to);
  $('#leave').focus({ preventScroll: true });
}
let back;
function leave() {
  if (!playing) return;
  playing = false; world.play(false); $('#say').classList.remove('on');
  document.body.classList.remove('game'); $('#hud').hidden = true; $('#card').hidden = true;
  (back?.isConnected ? back : $('#enter')).focus({ preventScroll: true });
}
function chart(open) { if (open) world.mood('think', 60); else world.mood('hips', 0); $('#ports').hidden = !open; $('#chartbtn').setAttribute('aria-expanded', open); }

const garage = { boat: 1, car: 1, train: 1, plane: 1, rocket: 1 };
$('#garage').innerHTML = Object.keys(garage).map((k) => `<button type="button" data-k="${k}" aria-pressed="false">${ride(k)}<span>${rides[k].name}</span></button>`).join('');
$('#garage').onclick = (e) => { const b = e.target.closest('button'); if (b && world) board(b.dataset.k); };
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
addEventListener('keydown', (e) => { const k = playing && Object.keys(garage)[+e.key - 1]; if (k) board(k); if (e.key === 'Escape' && playing) { if (!$('#ports').hidden) chart(false); else leave(); } });

// ---------- the page: the journey, the split face, and small reactions ----------
journey((k) => enter(undefined, k));
const head = { getBoundingClientRect() { const r = $('#toon').getBoundingClientRect(); return { right: r.left + r.width * 0.75, top: r.top + r.height * 0.04 }; } };
const react = (k, ms) => { if (playing || scrollY > innerHeight * 0.7) return; const f = head.getBoundingClientRect(), b = $('#say'); say(k, ms); const w = b.offsetWidth; b.style.transform = `translate(${Math.max(12, Math.min(innerWidth - w - 12, f.right + 6))}px,${Math.max(80, f.top + 10)}px)`; for (const el of document.querySelectorAll('.portrait')) { el.classList.remove('nod'); void el.offsetWidth; el.classList.add('nod'); } };
const on = (el, k) => { el.addEventListener('pointerenter', () => react(k)); el.addEventListener('focus', () => { if (el.matches(':focus-visible')) react(k); }); };
on($('#enter'), 'enter'); on($('header .btn'), 'ask'); for (const k of ['projects', 'skills', 'hackathons']) on($(`nav a[href="#${k}"]`), k);
document.querySelectorAll('.portrait').forEach((p) => p.addEventListener('click', () => react('poke', 2600)));
face($('header'), react).catch((e) => console.warn('code portrait skipped:', e));
setTimeout(() => react('hello', 3200), 1800);
addEventListener('scroll', () => { if (!playing && scrollY > 260) $('#say').classList.remove('on'); }, { passive: true });
visits();
if (location.hash === '#world') enter();
