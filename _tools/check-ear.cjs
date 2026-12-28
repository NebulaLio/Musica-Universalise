// Run against _tools/serve.js. Each take is synthesized locally by the browser.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8099/';

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  const pages=['classic','universe-2','universe-3'];
  try{
    const page=await browser.newPage({viewport:{width:1366,height:864},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(String(e)));
    page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.url())});
    page.on('console',m=>{if(m.type()==='error'&&/shader|WebGL|AudioContext/i.test(m.text()))errors.push(m.text().slice(0,160))});
    page.setDefaultTimeout(24000);
    const click=selector=>page.locator(selector).first().click();
    const open=async file=>{
      await page.goto(new URL(file+'.html',base).href);
      await page.locator('.intro__skip').evaluate(b=>b.click());
      await page.waitForSelector('body.is-ready');
      await page.waitForSelector('.planet');
    };
    const enter=async index=>{
      await page.locator('.planet').nth(index).evaluate(b=>b.click());
      await page.waitForSelector('.atlas[open]');
      await page.waitForSelector('.atlas .passage',{state:'detached'});
      await page.waitForSelector('.atlas-ear');
    };
    const ready=()=>page.waitForFunction(()=>{
      const lab=MusicLab.active;
      return lab&&!lab.waiting&&lab.transport.playing&&lab.transport.take?.value===lab.transport.value;
    });
    const back=async()=>{
      await click('.atlas-back');
      await page.waitForSelector('.atlas[open]',{state:'detached'});
    };
    const close=async()=>{
      await page.evaluate(()=>window.previousAudio=MusicLab.active.transport.ctx);
      await page.keyboard.press('Escape');
      await page.waitForFunction(()=>!MusicLab.active&&previousAudio.state==='closed');
      assert.equal(await page.locator('.ear-room').count(),0);
    };
    const layout=()=>page.evaluate(()=>{
      const el=MusicLab.active.el;
      const clip=el.scrollWidth-el.clientWidth;
      const count=[...el.querySelectorAll('button:not([hidden])')].filter(b=>{
        const rect=b.getBoundingClientRect();return rect.width>0&&(rect.left<0||rect.right>innerWidth+1);
      }).length;
      return clip<=1&&count===0;
    });
    const next=new Map();
    let earned=0;
    const seen=new Set();
    for(const file of pages){
      await open(file);
      const names=await page.evaluate(()=>{
        const guide=Object.values(EarGuide).flatMap(g=>g.slice(0,6));
        return [Object.keys(MusicEtudes).length,new Set(guide).size];
      });
      assert.deepEqual(names,[21,126]);
      for(let j=0;j<7;j++){
        await enter(j);
        await page.locator('.atlas-stops button').nth(j%6).evaluate(b=>b.click());
        await click('.atlas-ear');await ready();
        const [id,site,task]=await page.evaluate(()=>{
          const lab=MusicLab.active;
          window.firstTake=lab.transport.take;
          return [lab.lesson.id,lab.atlas.active,lab.mission===EarGuide[lab.lesson.id][lab.atlas.active]];
        });
        assert.equal(site,j%6);assert(task);assert(!seen.has(id));seen.add(id);
        assert(await layout(),id+' overflows desktop');
        await page.keyboard.press('b');await ready();
        assert(await page.evaluate(()=>MusicLab.active.transport.value===MusicLab.active.control.b));
        const difference=await page.evaluate(()=>{
          const lab=MusicLab.active,{take}=lab.transport;
          const a=firstTake.buffer.getChannelData(0),b=take.buffer.getChannelData(0);
          window.secondTake=take;
          if(a.length!==b.length||!take.marks.length||firstTake.value!==lab.control.a)return 0;
          let delta=0;
          for(let i=0;i<a.length;i++){
            if(!Number.isFinite(b[i])||!Number.isFinite(a[i])||Math.abs(b[i])>.9||Math.abs(a[i])>.9)return 0;
            delta+=(a[i]-b[i])**2;
          }
          return Math.sqrt(delta/a.length);
        });
        assert(difference>.001,id+' named versions too similar');
        await page.evaluate(()=>{
          const d=MusicLab.active,c=d.control;
          if(c.kind==='pads')d.pads[0].click();
          else{
            const slider=d.find('slide');
            slider.value=c.values.findIndex(v=>v!==c.a&&v!==c.b);
            slider.dispatchEvent(new Event('input',{bubbles:true}));
          }
        });
        await ready();
        const valid=await page.evaluate(()=>{
          const lab=MusicLab.active,{take}=lab.transport;
          if([lab.control.a,lab.control.b].includes(take.value)||take.value!==lab.target)return false;
          const a=firstTake.buffer.getChannelData(0),b=secondTake.buffer.getChannelData(0),c=take.buffer.getChannelData(0);
          const changed=c.some((v,i)=>Math.abs(a[i]-v)>.001)&&c.some((v,i)=>Math.abs(b[i]-v)>.001);
          window.firstTake=null;window.secondTake=null;
          return changed;
        });
        assert(valid,id+' custom control must change the generated sound');
        if(!j){
          const download=page.waitForEvent('download');
          await click('.ear-save');
          const file=await download;
          assert(file.suggestedFilename().includes(id+'-'));
          const data=require('node:fs').readFileSync(await file.path());
          assert.equal(data.toString('ascii',0,4),'RIFF');
          assert.equal(data.toString('ascii',8,12),'WAVE');
          assert.equal(data.readUInt16LE(22),2);
          assert.equal(data.readUInt32LE(24),44100);
          assert.equal(data.length,44+data.readUInt32LE(40));
          const sample=await page.evaluate(()=>{
            const t=MusicLab.active.transport.take.buffer;
            return {frames:t.length,l:t.getChannelData(0)[38537],r:t.getChannelData(1)[38537]};
          });
          assert.equal(data.length,44+sample.frames*4);
          for(const [channel,number] of [sample.l,sample.r].entries()){
            const v=data.readInt16LE(44+4*38537+channel*2)/32768;
            assert(Math.abs(number-v)<.0001);
          }
          await click('.ear-play');
          const at=await page.evaluate(()=>MusicLab.active.transport.position);
          await page.waitForTimeout(115);
          assert.equal(await page.evaluate(()=>MusicLab.active.transport.position),at);
          await page.locator('.ear-seek').fill('425');
          assert(await page.evaluate(()=>Math.abs(MusicLab.active.transport.position/MusicLab.active.lesson.duration-.425)<.002));
          await click('.ear-play');await ready();
          await click('.ear-again');await ready();
          assert(await page.evaluate(()=>MusicLab.active.transport.position<1.5));
        }
        await click('.ear-test');await ready();
        const answer=await page.evaluate(()=>{
          const lab=MusicLab.active;
          if(!lab.chart.blind||!lab.find('studio').hidden||lab.el.querySelector('[aria-pressed]'))throw Error('Answer leaked');
          if(lab.transport.take.value!==[lab.control.a,lab.control.b][lab.guess])throw Error('Incorrect take');
          return lab.guess;
        });
        const choices=page.locator('.ear-choices button');
        await choices.nth(1-answer).click();
        assert(await page.evaluate(()=>!MusicLab.earned(MusicLab.active.lesson.id)));
        await choices.nth(answer).click();
        await page.waitForSelector('.ear-solved');
        assert(await page.evaluate(()=>MusicLab.earned(MusicLab.active.lesson.id)));
        assert.equal(await page.locator('.ear-stars span').textContent(),String(++earned).padStart(2,'0')+' / 21');
        const target=new URL(await page.locator('.ear-next').getAttribute('href'),base);
        const to=target.searchParams.get('planet');
        assert(target.pathname.endsWith(pages[Math.floor(await page.evaluate(id=>Object.keys(MusicEtudes).indexOf(id),to)/7)]+'.html'));
        assert(await page.isVisible('.ear-next'));
        next.set(id,to);
        await click('.ear-return');await ready();
        await close();
        assert.equal(await page.locator('.atlas[open]').count(),1);
        await back();
        assert.equal(await page.locator('.has-ear-star').count(),j+1);
        console.log(id,'A/B, custom take, blind quiz, star and close passed');
      }
    }

    let stop='rock';
    const route=new Set();
    for(let n=0;n<21;n++){route.add(stop);stop=next.get(stop)}
    assert.equal(stop,'rock');assert.equal(route.size,21);
    // The same profile revisits its collected stars. Test a real walk, a sign
    // hit, the player's L key, a resident, and music hand-off in both directions.
    await open('universe-2');
    assert.equal(await page.locator('[data-star-count]').textContent(),'7/7');
    await enter(2);
    await click('.atlas-visit');
    await page.waitForSelector('.visit.roaming');
    await page.evaluate(async()=>{
      window.street=PopCosmos.atlas.district.city;
      await street.crowd.ready;
    });
    const original=await page.evaluate(()=>[street.avatar.x,street.avatar.z,...street.camera.projectionMatrix.elements]);
    await click('.city-music');
    await page.waitForFunction(()=>street.sound.ac?.state==='running');
    await page.keyboard.press('l');await ready();
    await page.waitForFunction(()=>street.sound.ac.state==='suspended');
    assert(await page.evaluate(()=>street.soundOn&&street.popup==='study'));
    await close();
    await page.waitForFunction(()=>street.sound.ac.state==='running');
    assert.deepEqual(await page.evaluate(()=>[street.avatar.x,street.avatar.z,...street.camera.projectionMatrix.elements]),original);
    await click('.city-music');
    const sign=await page.evaluate(()=>{
      const face=street.signs[0],v=face.position.clone().project(street.camera);
      return [innerWidth*(1+v.x)/2,innerHeight*(1-v.y)/2];
    });
    await page.mouse.click(...sign);await ready();
    await close();
    assert(await page.evaluate(()=>!street.soundOn&&!street.popup));
    await click('.city-talk');await click('.city-lesson');await ready();
    await close();
    assert(await page.isVisible('.city-act'));
    await click('.city-dismiss');
    await click('.city-back');
    await back();

    for(const [width,height] of [[320,640],[390,844],[844,390],[768,1024],[3840,2160]]){
      await page.setViewportSize({width,height});
      await enter(width===390?2:4);
      const rect=await page.locator('.atlas-ear').boundingBox();
      assert(rect.x>=0&&rect.x+rect.width<=width+1,'planet layout '+width);
      if(height>=800)assert(rect.y>=0&&rect.y+rect.height<=height+1,'hidden exercise '+width);
      await click('.atlas-ear');await ready();
      assert(await layout(),'exercise width '+width);
      if(width===320){
        const button=await page.locator('.ear-test').boundingBox();
        assert(button.y>0&&button.y+button.height<=height+1,'challenge is visible on a short phone');
      }
      await click('.ear-test');await ready();
      assert(await layout(),'quiz width '+width);
      await page.evaluate(()=>MusicLab.active.choices[MusicLab.active.guess].click());
      assert(await layout(),'next planet link '+width);
      await click('.ear-close');
      await back();
      console.log(width+'×'+height,'listening room and quiz passed');
    }
    // Cancelling while an OfflineAudioContext is rendering must not cause
    // a second audible source or write to the next page.
    await page.setViewportSize({width:1280,height:800});
    await enter(4);
    await page.evaluate(()=>{
      for(let i=0;i<3;i++){
        document.querySelector('.atlas-ear').click();
        MusicLab.active.close();
      }
    });
    await click('.atlas-ear');await ready();
    await page.evaluate(()=>{
      const lab=MusicLab.active;
      for(const value of [1,2,3,0]){
        lab.pads[value].click();
      }
      lab.choices[1].click();
    });
    await ready();
    assert(await page.evaluate(()=>MusicLab.active.transport.take.value===MusicLab.active.control.b));
    await close();
    for(const [file,id,site,active] of [['classic','medieval',3,2],['universe-2','jazz',2,1],['universe-3','cassette',4,3],['classic','modern',45,0]]){
      await page.goto(new URL(file+'.html?planet='+id+'&site='+site,base).href);
      await page.waitForSelector('.atlas[open]');
      const state=await page.evaluate(()=>{
        const a=(window.MusicUniverse||window.PopCosmos||window.MediaCosmos).atlas;
        return [a.world.id,a.active,!!CosmosAudio.playing,!!MusicLab.active];
      });
      assert.deepEqual(state,[id,active,false,false]);
      await click('.atlas-ear');await ready();
      await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true}));
      await click('.ear-link');
      const copy=new URL(await page.locator('.ear-copy input').inputValue());
      assert.equal(copy.searchParams.get('planet'),id);
      assert.equal(copy.searchParams.get('site'),String(active+1));
      await close();await back();
    }
    // Test the player's real pause and resume behaviour when opening a lesson.
    await page.goto(new URL('universe-2.html?planet=rock',base).href);
    await page.waitForSelector('.atlas[open]');
    await page.waitForSelector('.atlas .passage',{state:'detached'});
    await click('.atlas-audio [data-cabin-play]');
    await page.waitForFunction(()=>CosmosAudio.playing);
    await click('.atlas-ear');await ready();
    assert.equal(await page.evaluate(()=>CosmosAudio.playing),false);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await page.keyboard.press('b');await ready();
    await page.waitForFunction(()=>!MusicLab.active.chart.mq.matches);
    const hits=await page.evaluate(()=>{
      const c=MusicLab.active.chart;
      return [0,1,2,3].map(i=>c.lighting(i)[2*i]>.7);
    });
    assert.deepEqual(hits,[false,true,false,true]);
    await click('.ear-test');await ready();
    assert.equal(await page.evaluate(()=>MusicLab.active.chart.lighting(1)),null);
    await close();
    await page.waitForFunction(()=>CosmosAudio.playing);
    await click('.atlas-audio [data-cabin-play]');
    await page.emulateMedia({reducedMotion:'reduce'});
    await back();
    console.log('Player hand-off, backbeat lights and blind mode passed');
    // No WebGL, unavailable local storage and disabled audio should all
    // leave the rest of the planet accessible.
    await page.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.includes('webgl')?null:get.call(this,type,...args);
      };
      Object.defineProperty(window,'localStorage',{get(){throw new DOMException('Blocked','SecurityError')}});
    });
    await page.goto(new URL('universe-3.html?planet=cassette&site=4',base).href);
    await page.waitForSelector('.atlas[open]');
    await click('.atlas-ear');await ready();
    await click('.ear-test');await ready();
    await page.evaluate(()=>MusicLab.active.choices[MusicLab.active.guess].click());
    assert(await page.evaluate(()=>MusicLab.earned('cassette')));
    await close();await back();
    await page.addInitScript(()=>{window.AudioContext=window.webkitAudioContext=undefined});
    await page.goto(new URL('classic.html?planet=baroque',base).href);
    await page.waitForSelector('.atlas[open]');
    await click('.atlas-ear');
    await page.waitForSelector('.ear-error:not([hidden])');
    assert(await page.isDisabled('.ear-save'));
    assert(await page.isDisabled('.ear-test'));
    await click('.ear-play');
    await page.waitForSelector('.ear-error:not([hidden])');
    await click('.ear-close');await back();
    console.log('Software atlas, memory-only progress and disabled audio passed');
    // Start at the actual map on a small touch device. The guide must
    // remain visible alongside SOUND and reset, and lead to a silent planet.
    const phone=await browser.newPage({viewport:{width:320,height:640},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
    phone.on('pageerror',e=>errors.push(String(e)));
    await phone.goto(new URL('index.html?fast=1',base).href);
    await phone.waitForSelector('body.is-entered');
    for(const name of ['guide','sound','reset']){
      const rect=await phone.locator('#'+name+'Btn').boundingBox();
      assert(rect&&rect.x>=0&&rect.x+rect.width<=320.5,'touch control '+name);
    }
    await phone.tap('#guideBtn');
    await phone.waitForSelector('.guide-touch');
    assert.deepEqual(await phone.locator('.guide-trails a').evaluateAll(links=>links.map(a=>new URL(a.href).searchParams.get('planet'))),['rock','medieval','blues']);
    await phone.locator('.guide-trails a').first().tap();
    await phone.waitForSelector('.atlas[open]');
    assert(await phone.evaluate(()=>PopCosmos.atlas.world.id==='rock'&&!CosmosAudio.playing));
    await phone.tap('.atlas-ear');
    await phone.waitForFunction(()=>MusicLab.active?.transport.playing);
    await phone.tap('.ear-test');await phone.waitForFunction(()=>!MusicLab.active.waiting);
    await phone.locator('.ear-choices button').nth(await phone.evaluate(()=>MusicLab.active.guess)).tap();
    await phone.tap('.ear-next');
    await phone.waitForSelector('.atlas[open]');
    assert(await phone.evaluate(()=>PopCosmos.atlas.world.id==='jazz'&&!CosmosAudio.playing));
    await phone.close();
    assert.deepEqual(errors,[]);
    console.log('21/21, city hand-off, sign picking, keyboard, rapid close and repeat visits passed');
  }finally{await browser.close()}
})();
