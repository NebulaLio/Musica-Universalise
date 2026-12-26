// From the website root, start _tools/serve.js and pass the local URL if needed.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv.slice(2).find(arg=>arg!=='--all')||'http://127.0.0.1:8099/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[],files=new Set();
    const watch=p=>{
      p.on('pageerror',e=>errors.push(e.message));
      p.on('response',r=>{
        if(r.status()>=400)errors.push(r.url());
        if(r.url().endsWith('.mp3'))files.add(r.url());
        if(r.url().endsWith('.webp'))errors.push(r.url());
      });
    };
    watch(page);
    page.setDefaultTimeout(20000);
    const open=async(p,id,site)=>{
      await p.goto(new URL('walk.html?planet='+id+'&site='+site,base).href);
      await p.waitForSelector('.city-talk',{state:'attached'});
      assert.equal(await p.evaluate(()=>walkScene.active),site);
      assert.equal(await p.locator('.city-back').getAttribute('href'),'index.html#'+id);
    };
    const click=s=>page.locator('.city-'+s).click();
    const ready=id=>page.waitForFunction(n=>{
      const s=walkScene.sound.score;
      return s.current===n&&s.decks.some(d=>d.id===n&&!d.audio.paused&&d.ready&&d.gain.gain.value>.95);
    },id);
    await open(page,'medieval',0);
    await click('music');await ready(1);
    await click('journal');
    await page.waitForFunction(()=>walkScene.sound.meter!=null);
    await page.waitForFunction(()=>{
      const samples=new Float32Array(2048);
      walkScene.sound.meter.getFloatTimeDomainData(samples);
      return samples.some(x=>Math.abs(x)>.002);
    });
    assert.equal(await page.locator('.city-now').textContent(),'Hillside Chants');
    await click('solo');
    await page.waitForFunction(()=>walkScene.sound.score.ensemble.gain.value>.99);
    await click('dismiss');await ready(1);
    await click('score');await ready(0);
    await click('score');await page.waitForFunction(()=>walkScene.sound.score.ensemble.gain.value>.98);
    await click('score');await ready(1);
    for(let i=0;i<6;i++){
      if(i){
        await click('nav');
        await page.locator('[data-walk=jump]').click();
        await page.locator('.city-stops [data-to="'+i+'"]').click();
        await ready(i+1);
      }
      await click('talk');await click('act');
    }
    assert.equal(files.size,7);
    await page.waitForFunction(()=>walkScene.sound.focus===-1&&walkScene.sound.score.ensemble.gain.value>.99);
    assert(await page.evaluate(()=>walkScene.sound.lanes.every(l=>l.gain.gain.value>.5)));
    await page.evaluate(()=>{
      const s=walkScene.sound;
      window.mix=s.ac.createAnalyser();s.score.ensemble.connect(mix);
    });
    await page.waitForFunction(()=>{
      const b=new Float32Array(1024);
      mix.getFloatTimeDomainData(b);
      return b.some(v=>Math.abs(v)>.002);
    });
    await click('parts');await ready(6);
    await click('music');
    assert(await page.evaluate(()=>walkScene.sound.score.decks.every(d=>d.audio.paused)));
    await page.setViewportSize({width:3840,height:2160});
    await page.waitForFunction(()=>walkScene.canvas.width===3840&&walkScene.canvas.height===2160);
    await page.setViewportSize({width:960,height:640});
    await open(page,'contemporary',3);
    await click('music');await click('journal');await click('neighbour');
    assert.equal(await page.evaluate(()=>walkScene.active),0);
    await page.close();
    const mobile=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
    watch(mobile);
    await open(mobile,'jazz',2);
    await mobile.tap('.city-music');
    await mobile.tap('.city-nav');
    await mobile.tap('[data-walk=jump]');
    await mobile.tap('.city-stops [data-to="3"]');
    await mobile.tap('.city-journal');
    await mobile.tap('.city-solo');
    assert.equal(await mobile.evaluate(()=>walkScene.sound.focus),3);
    await mobile.tap('.city-dismiss');
    if(process.argv.includes('--all')){
      await mobile.setViewportSize({width:360,height:760});
      const planets='medieval renaissance baroque classical romantic modern contemporary blues jazz rock soul hiphop electronic pop vinyl radio cassette tv film game internet';
      for(const id of planets.split(' ')){
        await open(mobile,id,0);
        const playable=await mobile.evaluate(()=>{
          const s=walkScene,stations=[];
          for(let i=0;i<6;i++){
            s.go(i);s.track();s.panel('notes');
            const prompt=s.hud.find('prompt').textContent;
            s.panel('map');
            const sheet=s.hud.find('sheet');
            if(s.active===i&&s.near&&prompt.length>5&&sheet.scrollWidth===sheet.clientWidth)stations.push(i);
            s.hide();
          }
          return stations;
        });
        assert.deepEqual(playable,[0,1,2,3,4,5],id);
      }
      console.log('All 126 entrances, conversations, journal prompts and narrow maps passed');
    }
    await mobile.close();
    const noGL=await browser.newPage();
    await noGL.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(t,...a){return t==='webgl2'?null:get.call(this,t,...a)};
    });
    await noGL.goto(new URL('walk.html?planet=medieval&site=5',base).href);
    await noGL.waitForSelector('.arrival audio');
    assert((await noGL.locator('audio').getAttribute('src')).endsWith('mountain-chimes.mp3'));
    assert.deepEqual(errors,[]);
    console.log('Seven songs, journal continuity, solo, all six parts, mute, 4K, mobile, contemporary, no WebGL passed');
  }finally{await browser.close();}
})();
