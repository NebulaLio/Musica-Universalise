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
          for (let i=0; i<6; i++) {
            all('.atlas-stops button')[i].click();
            const node = all('.atlas-node')[i];
            node.focus();
            const title = query('#place-title').textContent;
            if (node.hidden || title !== districtFor(id,i).name) throw Error(id+' preview '+i);
            places.add(title);
            node.click();
            if(query('.visit h2').textContent!==title || !query('.visit[open]')) throw Error(id+' visit '+i);
            if(!i){
              query('.cue').click();
              if(!Tides.playing) throw Error(id+' score');
              query('.cross').click();
              if(query('.visit h2').textContent!==districtFor(id,3).name)throw Error(id+' crossing');
              if(!query('.activity p').textContent.includes(districtFor(id,0).result))throw Error(id+' missed cue');
              query('.cue').click();
              query('.cross').click();
              if(!query('.activity p').textContent.includes(districtFor(id,3).result))throw Error(id+' missed reply');
            }
            query('.leave').click();
            if(Tides.playing)throw Error(id+' lingering music');
            CosmosAudio.setTrack(i%3);
            CosmosAudio.play();
            const track = CosmosAudio.current;
            if (!CosmosAudio.playing || CosmosAudio.state.index !== i%3) throw Error(id+' audio '+i);
            query('.atlas-enter').click();
            await new Promise(resolve => requestAnimationFrame(resolve));
            const data = query('#worldView').dataset;
            if (data.world !== id || +data.branch !== i%3 || CosmosAudio.current !== track ||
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
      assert.deepEqual(result,[7,42]);
      await page.locator('.planet').first().click();
      await page.locator('.atlas-node:visible').last().hover();
      assert.equal(await page.locator('.atlas-node:visible').last().getAttribute('aria-pressed'),'true');
      await page.locator('.atlas-enter').click();
      await page.keyboard.press('Escape');
      await page.waitForSelector('.atlas[open]');
      await page.keyboard.press('Escape');
      assert.equal(await page.locator('.atlas').isVisible(),false);
      assert.equal(await page.locator('.planet:focus').count(),1);
      console.log(file, '7 planets / 42 locations passed');
    }
    await page.goto(new URL('studio.html',base).href);
    await page.click('#start');
    assert.equal(await page.evaluate(()=>Tides.playing),true);
    await page.click('.variants button');
    assert.deepEqual(await page.evaluate(()=>Tides.enabled),[true,true,false,false,false]);
    await page.click('#reset');
    assert.equal(await page.evaluate(()=>Tides.playing),false);
    const midi=await page.evaluate(()=>Array.from(Tides.midiFile(76).slice(0,14)));
    assert.deepEqual(midi,[77,84,104,100,0,0,0,6,0,1,0,6,1,224]);
    // Verify the software renderer without WebGL, including wraparound.
    await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(kind,...args){
        return kind.startsWith('webgl') ? null : get.call(this,kind,...args);
      };
    });
    await page.emulateMedia({reducedMotion:'reduce'});
    for (const file of ['classic','universe-2','universe-3']){
      await page.goto(new URL(file+'.html',base).href);
      await page.waitForSelector('body.is-ready');
      const n=await page.evaluate(async()=>{
        const frame=()=>new Promise(r=>requestAnimationFrame(r));
        const planets=[...document.querySelectorAll('.planet')];
        for(const planet of planets){
          planet.click();
          await frame();
          const sphere=document.querySelector('.atlas-sphere');
          const c=sphere.querySelector('canvas'),ctx=c.getContext('2d');
          const sample=()=>ctx.getImageData(0,c.height>>1,c.width,1).data;
          const first=sample();
          PlanetRenderer.rotate(.5);
          await frame();
          const other=sample();
          if(getComputedStyle(sphere).transform!=='none'||!other.some((v,i)=>v!==first[i]))throw Error('Flat spin or frozen surface');
          PlanetRenderer.rotate(1);
          await frame();
          if(sample().some((v,i)=>v!==first[i]))throw Error('Date line discontinuity');
          document.querySelector('.atlas-back').click();
        }
        return planets.length;
      });
      assert.equal(n,7);
      console.log(file,'software rotation and full 360° return passed');
    }
    assert.deepEqual(failures,[]);
  } finally {
    await browser.close();
  }
})();
