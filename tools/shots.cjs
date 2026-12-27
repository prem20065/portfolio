// Re-photographs the islands for the project list. Needs Playwright and a server: python3 -m http.server 8080
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  await p.goto('http://localhost:8080/#world'); await p.waitForFunction('window.world');
  await p.addStyleTag({ content: 'body>*:not(#sea){display:none!important}#sea{z-index:9!important}' });
  for (const id of ['medhub', 'jarvis', 'sandsentinel', 'voicevitals', 'aurakids', 'rail-radar', 'air-canvas', 'gravityhub', 'email-automation']) {
    const url = await p.evaluate((i) => { world.photo(i); return document.querySelector('#sea').toDataURL('image/jpeg', 0.86); }, id);
    require('fs').writeFileSync(`assets/islands/${id}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
  }
  await b.close();
})();
