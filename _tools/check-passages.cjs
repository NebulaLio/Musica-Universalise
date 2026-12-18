// Run alongside check-atlas.cjs with _tools/serve.js running.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.argv[2] || 'http://127.0.0.1:8099/';

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
    const failures = [];
    page.on('pageerror', error => failures.push(error.message));
    page.on('response', r => {
      if (r.url().startsWith(base) && r.status() >= 400) failures.push(r.url());
    });
    const go = file => page.goto(new URL(file, base).href);
    const routes = new Set();
    for (const file of ['classic','universe-2','universe-3']) {
      await go(file+'.html');
      await page.locator('.intro__skip').evaluate(el=>el.click());
      await page.waitForSelector('body.is-ready');
      for (const planet of await page.locator('.planet').all()) {
        const id=await planet.evaluate(el=>el.dataset.era||el.dataset.genre||el.dataset.media);
        await planet.evaluate(el=>el.click());
        const layer=page.locator('.atlas .passage');
        assert.equal(await layer.getAttribute('data-route'),id);
        routes.add(await layer.locator('small').textContent());
        await layer.waitFor({state:'detached'});
        await page.keyboard.press('Escape');
        await page.waitForSelector('.atlas[open]',{state:'detached'});
        assert(await planet.evaluate(el=>el===document.activeElement));
      }
    }
    assert.equal(routes.size,21);
    console.log('21 passages and return flights passed');

    for(const via of ['label','key','core']){
      await go('index.html?fast=1');
      await page.waitForSelector('body.is-entered');
      await page.waitForSelector('.node-label.is-visible');
      if(via==='label')await page.click('.create-link');
      if(via==='key')await page.keyboard.press('4');
      if(via==='core')await page.mouse.click(720,400);
      await page.waitForSelector('[data-route="studio"]',{state:'attached'});
      if(via==='key')await page.keyboard.press('Escape');
      await page.waitForURL('**/studio.html?entry='+(via==='key'?'skip':'flight'));
      await page.waitForSelector('.passage',{state:'detached'});
      await page.waitForSelector('#start');
    }
    console.log('Studio label, keyboard, skip, and direct planet click passed');
    await page.click('#compose');
    await page.click('[data-step="0"][data-pitch="81"]');
    await page.click('#clear');
    assert.equal(await page.evaluate(()=>Tides.melody[0]),0);
    await page.click('#undo');
    assert.equal(await page.evaluate(()=>Tides.melody[0]),81);
    await page.click('#mix');
    await page.locator('.track input').nth(1).fill('41');
    await page.locator('#bpm').fill('96');
    await page.click('.track:nth-child(2) .solo');
    assert.deepEqual(await page.evaluate(()=>Tides.enabled),[false,true,false,false,false]);
    await page.click('.track:nth-child(2) .solo');
    await page.click('.bars button:nth-child(8)');
    await page.click('#loop');
    await page.waitForTimeout(2800); // More than a 4/4 measure at 96 BPM.
    assert.equal(await page.evaluate(()=>Math.floor(Tides.step/8)),7);
    await page.click('#start');
    await page.click('#save');
    await page.fill('#version input','test');
    await page.click('#version button');
    await page.emulateMedia({reducedMotion:'reduce'});
    await go('studio.html');
    assert.equal(await page.locator('.passage').count(),0);
    await page.click('#shelf');
    await page.click('.version button');
    assert.equal(await page.inputValue('#bpm'),'96');
    assert.equal(await page.evaluate(()=>Tides.levels[1]),.41);
    const download=page.waitForEvent('download');
    await page.click('#midi');
    const midi=require('node:fs').readFileSync(await (await download).path());
    assert(midi.includes(Buffer.from([0,144,81])));
    const themes=new Set();
    for(const id of [1,2,0]){
      await page.click('.venues button[data-id="'+id+'"]');
      themes.add(await page.evaluate(()=>Tides.melody.join(',')));
    }
    assert.equal(themes.size,3);
    await page.click('#reset');
    await page.click('#toast button');
    assert.equal(await page.evaluate(()=>Tides.melody[0]),81);
    await page.setViewportSize({width:390,height:844});
    await page.click('#compose');
    const editor=await page.locator('.piano').boundingBox();
    assert(editor.y>=0 && editor.y+editor.height<=844);
    await page.click('#show');
    await page.keyboard.press('Escape');
    assert(await page.isVisible('.editing'));
    assert.deepEqual(failures,[]);
    console.log('Studio editing, MIDI, shelf, looping and mobile passed');
  } finally {
    await browser.close();
  }
})();
