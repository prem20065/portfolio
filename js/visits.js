// The visitor counter (GoatCounter, no cookies). It runs only on the live site, never on a local copy.
// Clicks are counted by name. Nothing typed into the form is ever sent.
const LIVE = 'prem20065.github.io', ACCOUNT = 'premkumar200605';
const names = [
  ['a[href="#contact"]', 'start-a-project', 'Start a project'],
  ['#enter, #again', 'drive-3d', 'Drive the 3D world'],
  ['#links a[href^="mailto:"]', 'email', 'Email link'],
  ['a[href*="linkedin.com"]', 'linkedin', 'LinkedIn link'],
  ['a[href*="github.com"]', 'github', 'GitHub link'],
];

export function visits(host = location.hostname) {
  if (host !== LIVE) return;
  const count = (path, title) => window.goatcounter?.count?.({ path, title, event: true });
  const s = document.createElement('script'); s.async = true; s.src = 'https://gc.zgo.at/count.js'; s.dataset.goatcounter = `https://${ACCOUNT}.goatcounter.com/count`; document.head.append(s);
  addEventListener('click', (e) => { const n = names.find(([sel]) => e.target.closest?.(sel)); if (n) count(n[1], n[2]); }, true);
  addEventListener('enquiry', () => count('form-finished', 'Finished the project form'));
}
