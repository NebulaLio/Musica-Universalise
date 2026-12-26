// node _tools/check-listening.cjs [http://127.0.0.1:8099/]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8099/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:930}});
    const errors=[],files=new Set();
    page.on('pageerror',e=>errors.push(e.stack));
    page.on('response',r=>{
      const u=r.url();
      if(r.status()>=400 || /\.(webp|png|jpg)(\?|$)|city.bundle/.test(u))errors.push(u);
      if(u.endsWith('.mp3'))files.add(u);
    });
    await page.addInitScript(()=>{
      const create=AudioContext.prototype.createAnalyser;
      AudioContext.prototype.createAnalyser=function(){
        return window.testMeter=create.apply(this,arguments);
      };
    });
    page.setDefaultTimeout(12000);
    const click=s=>page.locator(s).click();
    const signal=()=>page.waitForFunction(()=>{
      if(!window.testMeter)return false;
      const data=new Float32Array(512);
      testMeter.getFloatTimeDomainData(data);
      return data.some(v=>Math.abs(v)>.002);
    });
    await page.goto(base);
    assert.equal(files.size,0);
    assert.equal(await page.locator('#items button').count(),7);
    for(let n=0;n<7;n++){
      if(n)await click('#items button:nth-child('+(n+1)+')');
      for(let k=1;k<=3;k++){
        const sel='#notes button:nth-child('+k+')';
        const [m,s]=(await page.locator(sel+' b').textContent()).split(':').map(Number);
        await click(sel);
        await page.waitForFunction(t=>!record.paused&&!record.seeking&&record.readyState>2&&
          record.currentTime>=t-.05&&record.currentTime<t+2.5,m*60+s);
        await signal();
      }
      assert(await page.evaluate(()=>Math.abs(record.duration-Number(timelineRange.max))<.1 &&
        document.querySelector('[download]').href===record.currentSrc));
    }
    assert.equal(files.size,7);
    await click('#next');
    await page.waitForFunction(()=>record.currentSrc.endsWith('/stone-and-valley.mp3')&&!record.paused&&record.readyState>2);
    await page.evaluate(()=>{record.currentTime=record.duration-.2});
    await page.waitForFunction(()=>record.currentSrc.endsWith('/hillside-chants.mp3')&&!record.paused&&record.readyState>2);
    await click('#repeat');
    await page.evaluate(()=>{record.currentTime=record.duration-.15});
    await page.waitForFunction(()=>!record.paused&&record.currentTime<1);
    await click('#love');await click('#focus');
    assert(await page.isHidden('#shelf'));
    await page.keyboard.press('Escape');
    assert(await page.isVisible('#shelf'));
    await page.reload();await click('#myList');
    assert.equal(await page.locator('.drawer-row a').count(),1);
    await click('.drawer-row a');await signal();
    assert((await page.locator('#walkNav').getAttribute('href')).endsWith('#listen/hillside-chants'));
    await click('#lessonNav');
    await page.waitForSelector('#compare button');
    const tracks=await page.evaluate(()=>ListeningLessons.map(t=>t.id));
    assert.equal(new Set(tracks).size,21);
    for(let i=0;i<21;i++){
      if(i)await click('#next');
      await page.waitForFunction(id=>document.querySelector('#walkNav').href.includes('planet='+id+'&')&&
          ListeningLessons.find(t=>t.id===id).peaks?.length===2,tracks[i]);
      assert.equal(await page.locator('#more details').count(),3);
      assert(!/undefined|null/.test(await page.locator('#more').textContent()));
      if(!i)await click('[data-mode="0"]');
      await page.waitForFunction(()=>+timelineRange.value>.18);
      const before=await page.locator('#timelineRange').inputValue();
      await click('[data-mode="1"]');
      assert.equal(await page.locator('[data-mode="1"]').getAttribute('aria-pressed'),'true');
      assert(Number(await page.locator('#timelineRange').inputValue())>=Number(before));
      await signal();
      assert.equal(await page.locator('#notice').textContent(),'');
    }
    await click('#play');
    const old=page.url();await click('#notes a');assert.equal(page.url(),old);
    await click('#categories button:nth-child(2)');
    await click('#items button:nth-child(2)');
    assert(page.url().endsWith('#jazz'));
    await signal();
    await click('#play');
    const widths=[320,390,700,701,768,850,851,1024,1280,1440,3840];
    for(const width of widths){
      await page.setViewportSize({width,height:width>1800?2160:844});
      assert(await page.evaluate(()=>document.body.scrollWidth<=innerWidth+1 &&
        [...document.querySelectorAll('nav a,#compare button,#play,#love,#focus')].every(el=>{
          const r=el.getBoundingClientRect();
          return r.left>=0&&r.right<=innerWidth&&r.width>0&&r.height>0;
        })), 'Player overflow at '+width);
    }
    assert.deepEqual(errors,[]);
    console.log('PASS 7 audio files, 21 cues, auto advance, loop, favourites, focus, 21 A/B tests, 11 viewport widths.');
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
