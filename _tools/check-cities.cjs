// Start _tools/serve.js and pass its URL. Uses input plus scene readback.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8099/';
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[];
    page.on('pageerror',e=>errors.push(''+e));
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240));});
    page.setDefaultTimeout(16000);
    const click=s=>page.locator(s).first().click();
    async function home(){
      await page.goto(new URL('classic.html',base).href);
      await page.locator('.intro__skip').evaluate(el=>el.click());
      await page.waitForSelector('body.is-ready');
    }
    async function enter(i){
      await page.locator('.planet').nth(i).evaluate(el=>el.click());
      await page.waitForSelector('.atlas .passage',{state:'detached'});
      await click('.atlas-visit');
      await page.waitForSelector('.visit.roaming');
    }
    const active=()=>page.evaluate(()=>MusicUniverse.atlas.district.city.active);
    await home();
    await enter(6);
    await click('.city-music');
    await page.evaluate(()=>{
      const city=MusicUniverse.atlas.district.city;
      const monitor=window.level=city.sound.ac.createAnalyser();
      city.sound.bus.connect(monitor);
    });
    await page.waitForFunction(()=>{
      const buffer=new Float32Array(1024);window.level.getFloatTimeDomainData(buffer);
      return buffer.some(v=>Math.abs(v)>.002);
    });
    await click('.city-music');
    await page.waitForFunction(()=>MusicUniverse.atlas.district.city.sound.ac.state==='suspended');
    await click('.city-music');
    await page.waitForFunction(()=>MusicUniverse.atlas.district.city.sound.ac.state==='running');
    await page.keyboard.down('w');
    await page.waitForFunction(()=>MusicUniverse.atlas.district.city.gates.size===7);
    await page.keyboard.up('w');
    assert.equal(await active(),1);
    assert.equal(await page.evaluate(()=>MusicUniverse.atlas.district.city.phase),7);
    await page.keyboard.press('m');
    await click('[data-walk=jump]');
    await click('.city-stops [data-to="3"]');
    await page.keyboard.press('e');
    await click('.city-act');
    assert.equal(await page.evaluate(()=>MusicUniverse.atlas.district.city.phase),0);
    await click('.city-journal');
    await page.waitForFunction(()=>MusicUniverse.atlas.district.city.sound.ac.state==='suspended');
    await click('.visit .cue');assert(await page.evaluate(()=>Tides.playing));
    await click('.visit .cross');
    assert.equal(await active(),0);
    await click('.city-resume');
    await page.waitForFunction(()=>MusicUniverse.atlas.district.city.sound.ac.state==='running');
    assert.equal(await page.evaluate(()=>Tides.playing),false);
    for(let n=1;n<=4;n++){
      await click('.city-weather');
      assert.equal(await page.evaluate(()=>MusicUniverse.atlas.district.city.weather),n%4);
    }
    // Horizontal mouse motion should turn the camera and the direction of travel together.
    await page.mouse.move(690,396);
    await page.mouse.down();
    await page.mouse.move(795,396,{steps:5});
    await page.mouse.up();
    await page.waitForFunction(()=>MusicUniverse.atlas.district.city.camera.matrixWorld.elements[8]<-.32);
    await page.keyboard.down('w');
    await page.waitForFunction(()=>MusicUniverse.atlas.district.city.avatar.x>.33);
    await page.keyboard.up('w');
    await page.mouse.move(796,396);
    await page.mouse.down();
    await page.mouse.move(586,396,{steps:8});
    await page.mouse.up();
    await page.waitForFunction(()=>MusicUniverse.atlas.district.city.camera.matrixWorld.elements[8]>.32);
    await page.evaluate(()=>{
      const city=MusicUniverse.atlas.district.city;
      window.chamberLevel=city.sound.ac.createAnalyser();
      city.sound.roomBus.connect(chamberLevel);
    });
    for(let i=0;i<3;i++){
      await click('.city-nav');await click('[data-door="'+i+'"]');
      await page.keyboard.down('w');
      await page.waitForFunction(n=>{
        const c=MusicUniverse.atlas.district.city;
        return c.interior&&(n===2?c.avatar.x>12.62:c.avatar.x< -8.5);
      },i);
      await page.keyboard.up('w');
      assert.equal(await page.locator('.city-heading div').textContent(),['紫藤弦樂廳','暮光琴房','燈塔觀景臺'][i]);
      if(i===1){
        // In the piano room, sample both directions of travel including both bow reversals.
        await page.evaluate(async()=>{
          const city=MusicUniverse.atlas.district.city;
          await city.crowd.ready;
          const player=city.crowd.actors.find(a=>a.pose==='bow'&&a.z<-16&&a.x<0);
          const {body,b}=player.rig;
          const v=()=>b.Head.position.clone().setScalar(0);
          const pos=bone=>body.worldToLocal(bone.getWorldPosition(v()));
          const path=[];
          for(let sample=0;sample<=16;sample++){
            const beat=sample/8;
            city.crowd.update(0,beat,{rain:0},null,city.avatar,beat);
            body.updateWorldMatrix(true,true);
            for(const hand of ['L_','R_']){
              const wrist=b[hand+'Hand'];
              const axis=wrist.position.clone().normalize();
              const bend=axis.angleTo(axis.clone().applyQuaternion(wrist.quaternion));
              if(!(bend<1.08))throw Error('Wrist folded at beat '+beat);
              for(let j=1;j<=4;j++){
                const finger=hand+'Finger'+j;
                const a=pos(b[finger]),m=pos(b[finger+'1']),tip=pos(b[finger+'2']);
                if(!(m.clone().sub(a).angleTo(tip.sub(m))<1.4))throw Error('Reversed finger '+finger);
              }
            }
            path.push(pos(b.R_Finger22));
          }
          if(path[0].distanceTo(path[8])<.13||path.some((p,j)=>j&&p.distanceTo(path[j-1])>.081))
            throw Error('Stalled bow or discontinuity in the stroke');
        });
      }
      if(i<2){
        await page.waitForFunction(()=>{
          const data=new Float32Array(2048);chamberLevel.getFloatTimeDomainData(data);
          return data.some(x=>Math.abs(x)>.003);
        });
      }
      await page.keyboard.press('e');await click('.city-act');
      await page.keyboard.down('s');
      await page.waitForFunction(n=>{
        const c=MusicUniverse.atlas.district.city;
        return !c.interior&&(n===2?c.avatar.x<4.88:c.avatar.x> -4.9);
      },i);
      await page.keyboard.up('s');
    }
    for(let i=3;i<6;i++){
      await click('.city-nav');await click('.city-stops [data-to="'+i+'"]');
      await page.keyboard.down('w');
      await page.waitForFunction(()=>{
        const c=MusicUniverse.atlas.district.city;
        return !!c.city.roomAt(c.avatar.x,c.avatar.z);
      });
      await page.keyboard.up('w');await page.keyboard.press('e');await click('.city-act');
      await page.keyboard.down('s');
      await page.waitForFunction(()=>{
        const c=MusicUniverse.atlas.district.city;
        return !c.city.roomAt(c.avatar.x,c.avatar.z);
      });
      await page.keyboard.up('s');
    }
    console.log('Mouse steering, both rehearsal rooms, bridge, workshops and returning on foot passed');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('.city-view').count(),0);
    assert.equal(await page.locator('.atlas[open]').count(),1);
    await click('.atlas-back');
    await page.waitForSelector('.atlas[open]',{state:'detached'});
    console.log('Walking, phase, audio, weather, journal, return passed');

    await page.emulateMedia({reducedMotion:'reduce'});
    const patterns=new Set(),networks=new Set();
    for(const file of ['universe-2','universe-3','classic']){
      await page.goto(new URL(file+'.html',base).href);
      for(let i=0;i<7;i++){
        await enter(i);
        const result=await page.evaluate(async()=>{
          const a=(window.MusicUniverse||window.PopCosmos||window.MediaCosmos).atlas, street=a.district.city;
          await street.crowd.ready;
          await new Promise(requestAnimationFrame);
          const actors=street.crowd.actors;
          const rigs=actors.map(p=>p.rig);
          if(!rigs.every(r=>r?.mesh.isSkinnedMesh && r.b.R_Finger42 && r.b.L_Finger02 && r.mesh.material.map))throw Error('Missing rig');
          if(new Set(rigs.map(r=>r.mesh.skeleton)).size!==actors.length)throw Error('Shared skeleton');
          if(!rigs.some(r=>r.body.visible))throw Error('Empty street');
          const instrument=actors.find(p=>p.band||p.pose==='bow');
          if(!rigs.every(r=>r.suit?.isSkinnedMesh&&r.suit.skeleton===r.mesh.skeleton))throw Error('Unbound clothing');
          const costume=rigs[0].suit.name;
          if(!costume.startsWith('costume-'))throw Error('Missing costume');
          const city=street.city;
          const pose=beat=>{
            street.crowd.update(0,beat,{rain:0},null,{x:instrument.x,z:instrument.z+1.5,yaw:0},beat);
            const bones=instrument.rig.b;
            return ['R_Hand','R_Finger2','Spine1'].map(key=>bones[key].quaternion.clone());
          };
          const initial=pose(.035),frames=[.653,1.42,2.87].map(pose);
          if(!initial.every((p,i)=>frames.some(r=>p.angleTo(r[i])>.00001)))throw Error('Stiff joint '+street.city.id);
          if(city.id!=='contemporary'&&(city.rooms.length!==6||actors.filter(p=>p.band).length<12))throw Error('Missing interior actors');
          if(city.id==='medieval'&&actors.some(p=>p.pose==='bow'||p.pose==='piano'))throw Error('Wrong era');

          const map=street.city;
          const seen=new Set(),q=[map.sites[0]],key=(x,z)=>(x+110)*1024+z;
          while(q.length){
            const [x,z]=q.pop();
            if(seen.has(key(x,z))||!map.passable(x,z))continue;
            seen.add(key(x,z));q.push([x+.5,z],[x-.5,z],[x,z+.5],[x,z-.5]);
          }
          for(const e of map.net.edges){
            const steps=Math.ceil(e.len*10);
            for(let k=0;k<=steps;k++){
              const x=e.a[0]+k*e.dx/steps,z=e.a[1]+k*e.dz/steps;
              if(!map.passable(x,z))throw Error(map.id+' street blocked '+e.i+' to '+e.j+' at '+x+' '+z);
            }
          }
          const loops=new Set(street.crowd.actors.map(a=>a.route).filter(Boolean));
          if(loops.size!==4)throw Error('Missing walks');
          for(const path of loops)path.forEach(([x,z],i)=>{
            const [u,v]=path[(i+1)%path.length];
            const count=Math.ceil(50*Math.hypot(x-u,z-v));
            for(let j=0;j<=count;j++){
              if(!map.passable(x+(u-x)*j/count,z+(v-z)*j/count))throw Error('Blocked walk in '+map.id+' at '+x+','+z);
            }
          });
          const ok=(x,z)=>map.passable(x,z)&&seen.has(key(Math.round(2*x)*.5,Math.round(2*z)*.5));
          for(let s=0;s<6;s++){
            street.go(s);
            const {x,z}=street.avatar;
            if(!ok(x,z))throw Error(map.id+' blocked entry '+s+' at '+x+' '+z);
            if(a.active!==s||street.active!==s||street.visit.site.name!==districtFor(map.id,s).name)throw Error('Wrong station');
            const actor=street.crowd.leads[s];
            if(Math.hypot(x-actor.x,z-actor.z)>8.6)throw Error('No resident at '+map.id+s);
            if(map.id!=='contemporary'){
              const room=map.rooms[s];
              if(!ok(room.x,room.z)||!map.roomAt(actor.x,actor.z))throw Error('Blocked room '+map.id+s);
              const p=street.avatar;
              for(const direction of ['KeyW','KeyS']){
                street.keys.add(direction);
                for(let t=0;t<34;t++)street.walk(.06);
                street.keys.delete(direction);
                if(direction==='KeyW'&&map.roomAt(p.x,p.z)!==room)throw Error('Cannot enter '+map.id+s);
                if(direction==='KeyS'&&map.roomAt(p.x,p.z))throw Error('Cannot leave '+map.id+s);
              }
            }
            const before=JSON.stringify([street.avatar,street.camera.projectionMatrix.elements]);
            street.panel('talk');
            if(!street.portrait)throw Error('Missing portrait '+map.id+s);
            if(!['medieval','contemporary'].includes(map.id)){
              street.listenPart();
              const {ensemble,solo}=street.sound;
              if(!ensemble?.audible(s)||solo!==s)throw Error('Silent seat '+map.id+s);
            }
            street.perform();
            if(street.sound.solo!=null||street.portrait||JSON.stringify([street.avatar,street.camera.projectionMatrix.elements])!==before)
              throw Error('Lost walking position '+map.id+s);
          }
          if(street.sound.ensemble){
            const {ensemble,lesson}=street.sound;
            for(const value of [lesson.control.a,lesson.control.b]){
              street.sound.change(value);
              const events=ensemble.groups.flat();
              if(!events.length||events.length!==lesson.write(value).events.length||events.some(e=>!e.out?.length))
                throw Error('Missing live part '+map.id+' '+value);
            }
          }
          for(let s=0;s<6;s++)for(let offset=1;offset<6;offset++){
            const end=(s+offset)%6;
            street.go(s);
            street.panel('map');
            const guide=street.paths[end],estimate=window.MusicaStreet.distances(map.id)[s][end];
            if(!(Math.abs(estimate-guide.metres)<2))throw Error(map.id+' wrong route estimate '+estimate+' '+guide.metres);
            street.travel(end);
            const start=street.distance;
            for(let n=0;n<1500&&street.tour;n++)street.walk(.06);
            const [x,z]=map.net.nodes[end],d=street.distance-start;
            if(street.tour||street.active!==end||Math.hypot(x-street.avatar.x,z-street.avatar.z)>.11||Math.abs(d-guide.metres)>1.2)
              throw Error(map.id+' walk '+s+' to '+end+' stopped at '+JSON.stringify(street.avatar)+' after '+d+' of '+guide.metres+'m');
          }
          if(map.id==='medieval'){
            if(!(map.net.nodes[0][2]-map.net.nodes[2][2]>=18))throw Error('Missing hill');
            if(map.passable(0,23.5)||!map.passable(25,23.5))throw Error('Crossing bypasses the stone bridge');
            street.go(0);
            street.keys.add('KeyW');for(let t=0;t<31;t++)street.walk(.06);street.keys.clear();
            street.panel('map');street.travel(5);
            for(let n=0;n<1500&&street.tour;n++)street.walk(.06);
            if(street.active!==5||street.tour)throw Error('Failed to reach market from the choir');
          }
          street.go(0);
          return [map.id,street.heard.size,seen.size,actors.length,instrument.pose,costume,JSON.stringify(map.net.lines)];
        });
        assert.equal(result[1],6);patterns.add(result[5]);networks.add(result[6]);console.log(...result.slice(0,6));
        // Exit before the pending Web Audio resume has settled.
        await page.evaluate(()=>{
          for(const sel of ['.city-journal','.city-resume','.city-back'])document.querySelector(sel).click();
        });
        assert.equal(await page.locator('.city-ui').count(),0);
        assert.equal(await page.locator('.atlas-stops [aria-pressed=true]').textContent(),'01');
        await click('.atlas-back');
      }
    }
    assert.equal(patterns.size,21);assert.equal(networks.size,21);
    console.log('21 district plans and all 630 directed walks passed');
    await page.setViewportSize({width:3840,height:2160});
    await enter(6);
    for(const sel of ['.city-back','.city-heading','.city-tools','.city-talk','.city-parts']){
      const r=await page.locator(sel).boundingBox();
      assert(r&&r.x>=0&&r.y>=0&&r.x+r.width<=3840&&r.y+r.height<=2160,sel+' clipped at 4K');
    }
    console.log('4K controls in frame');
    await page.setViewportSize({width:390,height:844});
    assert.equal(await page.locator('.city-parts i.lit').count(),6);
    const stick=await page.locator('.city-stick').boundingBox();
    const x=stick.x+stick.width/2,y=stick.y+stick.height/2;
    const device=await page.context().newCDPSession(page);
    await device.send('Emulation.setTouchEmulationEnabled',{enabled:true});
    const touch=(type,touchPoints)=>device.send('Input.dispatchTouchEvent',{type,touchPoints});
    await touch('touchStart',[{x,y}]);
    await touch('touchMove',[{x,y:y-44}]);
    await page.waitForFunction(()=>MusicUniverse.atlas.district.city.avatar.z<26);
    await touch('touchEnd',[]);
    await touch('touchStart',[{x:310,y:388}]);
    await touch('touchMove',[{x:251,y:390}]);
    await touch('touchEnd',[]);
    assert(await page.evaluate(()=>MusicUniverse.atlas.district.city.avatar.yaw>.1));
    await click('.city-nav');
    await click('[data-walk=jump]');
    await click('.city-stops [data-to="2"]');
    assert.equal(await active(),2);
    await click('.city-talk');await click('.city-act');await click('.city-journal');
    await click('.visit .listen');await page.waitForSelector('#worldView.is-open');
    assert.equal(await page.locator('.city-ui').count(),0);
    await page.locator('#worldBack').evaluate(el=>el.click());
    await page.waitForSelector('.atlas[open]');
    console.log('Phone layout, stick and music archive passed');
    await page.addInitScript(()=>{
      const context=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(name,...args){
        return name.startsWith('webgl')?null:context.call(this,name,...args);
      };
    });
    await home();
    await page.locator('.planet').last().evaluate(el=>el.click());
    await click('.atlas-visit');
    await page.waitForSelector('.visit .cue');
    await click('.visit .leave');
    assert(await page.isVisible('.atlas[open]'));
    console.log('WebGL fallback passed');
    assert.deepEqual(errors,[]);
  }finally{await browser.close();}
})();
