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
    // Hold navigation after the last outbound animation frame to catch flicker.
    for(const [key,id,file] of [['1','art','classic'],['2','popular','universe-2'],['3','media','universe-3'],['4','studio','studio']]){
      await go('index.html?fast=1&debug=1');
      await page.waitForSelector('.node-label.is-visible');
      const pattern='**/'+file+'.html*';
      await page.route(pattern,async route=>{
        await new Promise(resolve=>setTimeout(resolve,470));
        await route.continue();
      },{times:1});
      const axes=()=>page.evaluate(()=>{
        const {coreGroup,corePlanet,nodes}=NEXUS_DEBUG;
        const orb=nodes.find(n=>n.data.kind==='orb').group;
        return [coreGroup.quaternion.toArray(),orb.quaternion.toArray(),corePlanet.mesh.rotation.y,orb.userData.planet.mesh.rotation.y];
      });
      const first=await axes();
      await page.waitForTimeout(380);
      const next=await axes();
      assert.deepEqual(first.slice(0,2),next.slice(0,2));
      assert(first[2]!==next[2] && first[3]!==next[3]);
      await page.evaluate(()=>{
        sessionStorage.removeItem('flightFrames');
        const frames=[];
        function check(){
          const layer=document.querySelector('.passage');
          if(document.body.classList.contains('in-passage'))
            frames.push(layer && getComputedStyle(layer).opacity==='1' &&
              getComputedStyle(document.querySelector('#nexusCanvas')).visibility==='hidden');
          requestAnimationFrame(check);
        }
        check();
        addEventListener('pagehide',()=>sessionStorage.setItem('flightFrames',JSON.stringify(frames)),{once:true});
      });
      await page.keyboard.press(key);
      await page.waitForURL(pattern);
      const frames=await page.evaluate(()=>JSON.parse(sessionStorage.getItem('flightFrames')));
      assert(frames.length>2 && frames.every(Boolean),id+' showed the nexus during handoff');
      await page.waitForSelector('.passage[data-route="'+id+'"]',{state:'attached'});
      if(id==='popular'){
        // Do not lose the first musical input while the inbound veil fades.
        await page.locator('.planet').nth(1).focus();
        await page.keyboard.press('b');
        await page.waitForFunction(()=>{
          const {lesson,transport}=PopCosmos.atlas.preview;
          return lesson.id==='jazz'&&transport?.playing&&transport.take.value===lesson.control.b;
        });
        await page.keyboard.press('l');
      }
      await page.waitForSelector('.passage',{state:'detached'});
      await page.goBack();
      assert.equal(await page.locator('.is-warping,.in-passage').count(),0);
      console.log(id,frames.length,'opaque frames, stable axes and back navigation passed');
    }
    const routes = new Set();
    const checkArrival=async()=>{
      const result=await page.evaluate(async()=>{
        const globe=document.querySelector('.atlas-globe');
        const start=globe.getBoundingClientRect();
        let count=0;
        do {
          const rect=globe.getBoundingClientRect();
          if(Math.abs(rect.width-globe.offsetWidth)>1 || Math.abs(rect.x-start.x)>1 || Math.abs(rect.y-start.y)>1)
            return 'globe moved during entry';
          count++;
          await new Promise(resolve=>requestAnimationFrame(resolve));
        }while(document.querySelector('.atlas .passage'));
        if(document.querySelector('.atlas.awaiting-map'))return 'map still hidden';
        return count;
      });
      assert(result>1,String(result));
    };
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
        await checkArrival();
        await page.keyboard.press('Escape');
        assert(await planet.evaluate(el=>{
          const anim=document.querySelector('.atlas-globe').getAnimations()[0];
          if(!anim || !el.classList.contains('landing'))return false;
          const last=anim.effect.getKeyframes().at(-1);
          const scale=new DOMMatrix(last.transform).a;
          const target=el.querySelector('.planet__float').getBoundingClientRect().width;
          return scale<1 && Math.abs(scale*anim.effect.target.offsetWidth-target)<1;
        }),id+' failed to shrink onto its chart marker');
        await page.waitForSelector('.atlas[open]',{state:'detached'});
        assert(await planet.evaluate(el=>el===document.activeElement));
      }
      await page.locator('.planet').first().evaluate(el=>el.click());
      await checkArrival();
      await page.locator('.atlas-head nav button').last().click();
      await checkArrival();
      await page.locator('.atlas-back').click();
      await page.waitForSelector('.atlas[open]',{state:'detached'});
      assert(await page.locator('.planet').nth(1).evaluate(el=>el===document.activeElement));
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
    const dial=page.locator('#rings'),bounds=await dial.boundingBox();
    assert(bounds.width>=250&&bounds.x>=0&&bounds.y>=0);
    if(await page.getAttribute('#loop','aria-pressed')!=='true')await page.click('#loop');
    for(let i=0;i<16;i++){
      const a=(i+.5)*Math.PI/8;
      await dial.click({position:{x:bounds.width*(.5+.36*Math.sin(a)),y:bounds.height*(.5-.36*Math.cos(a))}});
      assert.equal(await page.evaluate(()=>Math.floor(Tides.step/8)),i);
    }
    await dial.press('Home');await dial.press('ArrowRight');
    assert.equal(await page.evaluate(()=>Math.floor(Tides.step/8)),1);
    const parts=page.locator('.concert-parts button');
    for(let i=0;i<5;i++){
      await parts.nth(i).click();
      assert.deepEqual(await page.evaluate(()=>Tides.enabled),Array.from({length:5},(_,n)=>i===n));
    }
    await parts.last().click();
    await page.keyboard.press('Escape');
    assert(await page.isVisible('.editing'));
    assert.deepEqual(failures,[]);
    console.log('Studio editing, MIDI, shelf, looping and mobile passed');
  } finally {
    await browser.close();
  }
})();
