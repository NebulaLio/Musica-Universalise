// Run against _tools/serve.js with Playwright and Chrome available.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8099/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:1280,height:800}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(25000);
    const click=s=>page.locator(s).first().click();
    const ready=id=>page.waitForFunction(n=>{
      const s=window.street.sound.score;
      return s.current===n&&s.decks.some(d=>d.id===n&&!d.audio.paused&&d.ready&&d.gain.gain.value>.95);
    },id);
    const jump=async i=>{
      await click('.city-nav');
      await click('[data-walk=jump]');
      await click('.city-stops [data-to="'+i+'"]');
    };
    await page.goto(new URL('classic.html',base).href);
    await page.locator('.intro__skip').evaluate(el=>el.click());
    await page.waitForSelector('body.is-ready');
    await page.locator('.planet').first().evaluate(el=>el.click());
    await page.waitForSelector('.atlas .passage',{state:'detached'});
    await click('.atlas-visit');
    await page.waitForSelector('.visit.roaming');
    await page.evaluate(()=>{window.street=MusicUniverse.atlas.district.city;});
    await click('.city-music');
    await ready(1);
    await page.evaluate(()=>{
      const {ac,score}=street.sound;
      window.meter=ac.createAnalyser();
      score.decks[0].gain.connect(meter);
    });
    await page.waitForFunction(()=>{
      const samples=new Float32Array(1024);
      meter.getFloatTimeDomainData(samples);
      return samples.some(x=>Math.abs(x)>.002);
    });
    await click('.city-score');
    await ready(0);
    await click('.city-score');
    await page.waitForFunction(()=>street.sound.score.ensemble.gain.value>.98);
    await click('.city-score');
    await ready(1);
    assert(await page.evaluate(()=>{
      const s=street.sound.score;
      return s.offsets.get(1)>0&&s.decks.find(d=>d.id===1).audio.currentTime>s.offsets.get(1);
    }));
    await click('.city-journal');
    assert(await page.evaluate(()=>street.sound.score.decks.every(d=>d.audio.paused)));
    await click('.city-resume');
    await ready(1);
    for(const i of [1,3,4,2]){
      await jump(i);
      await ready(i+1);
    }
    // The 41 m bridge should go straight from chapel to market.
    await page.evaluate(()=>{
      window.transitions=[];
      const sample=()=>{
        const n=street.sound.score.current;
        if(transitions.at(-1)!==n)transitions.push(n);
        if(n!==6)requestAnimationFrame(sample);
      };
      sample();
    });
    await click('.city-nav');
    await click('[data-walk=tour]');
    await click('.city-stops [data-to="5"]');
    await page.waitForFunction(()=>street.active===5&&!street.tour,null,{timeout:75000});
    await ready(6);
    assert.deepEqual(await page.evaluate(()=>transitions),[3,6]);
    await click('.city-music');
    assert(await page.evaluate(()=>street.sound.score.decks.every(d=>d.audio.paused)));
    await click('.city-music');
    await ready(6);

    // Change destination while waiting for a file, then force a missing track.
    await page.evaluate(()=>{street.go(1);});
    await page.waitForFunction(()=>street.sound.score.current===2);
    await page.evaluate(()=>street.go(4));
    await ready(5);
    await page.waitForFunction(()=>street.sound.score.decks.filter(d=>d.id>=0).length===1);
    await page.route('**/hillside-chants.mp3',route=>route.abort());
    await jump(0);
    await page.waitForFunction(()=>street.sound.score.failed.has(1)&&street.sound.score.ensemble.gain.value>.98);
    await jump(2);
    await ready(3);
    await click('.city-back');
    assert(await page.evaluate(()=>street.sound.score.decks.every(d=>d.audio.paused&&!d.audio.hasAttribute('src'))));
    assert.deepEqual(errors,[]);
    console.log('Medieval music, bridge, resume, rapid travel, fallback and disposal passed');
  }finally{await browser.close();}
})();
