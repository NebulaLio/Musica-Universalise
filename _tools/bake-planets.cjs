// Run with the local server up. Generates the chart and no-WebGL globe textures.
const { chromium } = require('playwright');
const fs = require('node:fs');
const url = process.argv[2] || 'http://127.0.0.1:8099/';
(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage();
    page.on('pageerror', e => console.error(e));
    await page.goto(new URL('classic.html',url).href);
    fs.mkdirSync('assets/planets',{ recursive:true });
    await page.waitForFunction(() => PlanetRenderer.preview({id:'medieval'},96),null,{timeout:8000});
    for (const file of ['app','pop','media']) {
      const ids = [...fs.readFileSync(file+'.js','utf8').matchAll(/^      id: '([a-z]+)',/gm)].map(match => match[1]);
      if (ids.length !== 7) throw Error('Expected seven planets');
      for (const id of ids) {
        const data = await page.evaluate(id => PlanetRenderer.preview({id},512),id);
        fs.writeFileSync('assets/planets/'+id+'.webp',Buffer.from(data.split(',')[1],'base64'));
      }
    }
  } finally { await browser.close(); }
})();
