// Node + Playwright. Start _tools/serve.js first and pass its base URL if needed.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.argv[2] || 'http://127.0.0.1:8099/';

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({reducedMotion:'reduce'});
    const failures = [];
    page.on('pageerror', e => failures.push(e.message));
    page.on('response', r => {
      if (r.url().startsWith(base) && r.status() >= 400) failures.push(r.url());
    });
    // Exercise the offline audio fallback, without relying on external recordings.
    await page.route('https://upload.wikimedia.org/**', r => r.abort());
    for (const file of ['classic','universe-2','universe-3']) {
      await page.goto(new URL(file+'.html',base).href);
      const result = await page.evaluate(async () => {
        const query = s => document.querySelector(s);
        const all = s => [...document.querySelectorAll(s)];
        const places = new Set();
        const planets = all('.planet');
        for (const planet of planets) {
          const id = planet.dataset.era || planet.dataset.genre || planet.dataset.media;
          planet.click();
          for (let i=0; i<3; i++) {
            const node = all('.atlas-node')[i];
            node.focus();
            const title = query('#place-title').textContent;
            if (title !== MusicaPlaces[id][i][0]) throw Error(id+' preview '+i);
            places.add(title);
            node.click();
            const track = CosmosAudio.current;
            if (!CosmosAudio.playing || CosmosAudio.state.index !== i) throw Error(id+' audio '+i);
            query('.atlas-enter').click();
            await new Promise(resolve => requestAnimationFrame(resolve));
            const data = query('#worldView').dataset;
            if (data.world !== id || +data.branch !== i || CosmosAudio.current !== track ||
                !CosmosAudio.playing) throw Error(id+' detail '+i);
            query('#worldBack').click();
            if (!query('.atlas[open]') || CosmosAudio.current !== track || !CosmosAudio.playing ||
                query('#place-title').textContent !== title) throw Error(id+' return '+i);
          }
          query('.atlas-back').click();
          if (CosmosAudio.mounted || CosmosAudio.playing || document.activeElement !== planet) throw Error(id+' close');
        }
        return [planets.length,places.size];
      });
      assert.deepEqual(result,[7,21]);
      await page.locator('.planet').first().click();
      await page.locator('.atlas-node').last().hover();
      assert.equal(await page.locator('.atlas-node').last().getAttribute('aria-pressed'),'true');
      await page.locator('.atlas-enter').click();
      await page.keyboard.press('Escape');
      await page.waitForSelector('.atlas[open]');
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('.atlas').isVisible(),false);
      assert.equal(await page.locator('.planet:focus').count(),1);
      console.log(file, '7 planets / 21 locations passed');
    }
    assert.deepEqual(failures,[]);
  } finally {
    await browser.close();
  }
})();
