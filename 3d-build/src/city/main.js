import {preloadCast} from './players.js';
import {stoneFinish} from './valley.js';
import {pulseGlass} from './joinery.js';
import {signals} from './signals.js';
import * as T from 'three';
import {network,directions,distances} from './network.js';
import {plan,clamp} from './plan.js';
import {Kit,V,lit} from './kit.js';
import {skyline} from './streets.js';
import {landmarks} from './landmarks.js';
import {atmosphere} from './weather.js';
import {crowd} from './people.js';
import {CitySound} from './sound.js';
import {hud} from './hud.js';
import {portrait} from './portrait.js';
import {seatName} from './ensemble.js';

const dialogue=[
  '聽，第一道門還跟得上我的腳步。試著往前走七道門，兩列琴音會逐漸錯開。到西邊的測量所就能校回來。',
  '霧越厚，船就越靠耳朵認路。我把長音送出去，你留意雲上那盞光。',
  '我們今晚放映的日出，配的是黃昏的弦樂。換個鏡頭，看看天空怎麼回應。',
  '我把石門兩側的時間寫在這裡。現在把第二句移回第一拍，再走一次試試。',
  '站在這裡可以聽見風鑽過銅管。我想把那一縷泛音送給燈塔員。',
  '只差最後一格了。接上它，銀幕上的清晨就會跟這座城的星夜相遇。'
];

class Street {
  constructor(visit){
    this.visit=visit;
    this.abort=new AbortController();
    this.soundOn=false;
  }
  start(){
    const visit=this.visit,el=visit.el;
    const c=this.city=plan(visit.atlas.world.id);
    const canvas=this.canvas=document.createElement('canvas');
    const context=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'});
    if(!context)throw Error('WebGL 2 unavailable');
    preloadCast(); // Stream the cast while building the street, only if 3D is usable.
    const renderer=this.renderer=new T.WebGLRenderer({canvas,context});
    canvas.className='city-view';
    canvas.tabIndex=0;canvas.setAttribute('aria-label','步行探索，W A S D 移動，拖曳環視，E 交談，M 地圖');
    el.append(canvas);
    const scene=this.scene=new T.Scene();
    const camera=this.camera=new T.PerspectiveCamera(63,1,.055,265);
    camera.rotation.order='YXZ';
    const k=new Kit(scene,c.seed);
    this.sky=atmosphere(scene,c,renderer);
    stoneFinish(k,c);
    const theatre=['tv','game','electronic','internet'].includes(c.id);
    this.sconce=new T.PointLight(theatre?0xb2dfff:c.band?0xffc092:0xffb579,0,8.7,1.65);
    scene.add(this.sconce);
    this.ground=skyline(k,c);
    this.effects=landmarks(k,c);
    k.finish();
    this.playLights=pulseGlass(k);
    this.signs=k.signs||[];
    this.glow=k.lights();
    this.crowd=crowd(scene,c);
    // Late GLBs arrive with the bodies hidden until their first pose. Always
    // draw that pose on the next frame, even on a 120/144 Hz panel.
    this.crowd.ready.then(()=>{
      if(this.abort.signal.aborted)return;
      this.castArrived=true;
      renderer.shadowMap.needsUpdate=true;
    });
    this.hud=hud(visit,c);
    this.sound=new CitySound(c,this.hud.find('score'),visit.atlas);
    this.sound.phase=0;
    this.sound.onChange=()=>this.showPart();
    this.signals=signals(scene,c,this.sound.beat);
    this.weather=c.style==='castle'?3:['medieval','jazz','electronic','tv','game','film','internet'].includes(c.id)?1:0;
    this.time=0;this.pulse=0;this.phase=0;this.gates=new Set();
    this.avatar={x:0,z:0,yaw:0,pitch:0};
    this.keys=new Set();
    this.axis={x:0,z:0};
    this.distance=0;this.nextStep=.62;
    this.heard=new Set();
    try{
      const stored=JSON.parse(localStorage.getItem('musica.city.'+c.id));
      if(Array.isArray(stored))this.heard=new Set(stored.filter(i=>Number.isInteger(i)&&i>=0&&i<6));
    }catch{}
    this.media=matchMedia('(prefers-reduced-motion: reduce)');
    this.hud.updateParts(this.heard);
    this.bind();
    this.resize();
    this.land(visit.atlas.active);
    this.setWeather(this.weather);
    this.last=performance.now();
    this.frame(this.last);
    el.classList.add('roaming');
    canvas.focus({preventScroll:true});
  }
  resize(){
    const w=innerWidth,h=innerHeight;
    const scale=Math.min(devicePixelRatio,Math.sqrt(4850000/(w*h)),1.8);
    this.renderer.setSize(Math.round(w*scale),Math.round(h*scale),false);
    this.camera.aspect=w/h;
    // Let the adjacent street, balcony and eaves stay in view on arrival.
    this.camera.fov=w<h?82:this.city.terrain?73:66;
    this.frameStudy(this.studying?MusicLab.active?.el:null);
    this.glow.pixels.value=h*scale;
  }
  cancelWalk(){
    this.tour=null;
    this.hud.find('trip').hidden=true;
  }
  showPaths(){
    this.paths=directions(this.city,this.avatar);
    const {find,ui}=this.hud;
    this.paths.forEach(({metres},i)=>{
      find('stops [data-to="'+i+'"] span').textContent=Number.isFinite(metres)?Math.round(metres)+' m':'—';
    });
    const quick=!!this.quick;
    for(const el of ui.querySelectorAll('[data-walk]'))el.setAttribute('aria-pressed',String((el.dataset.walk==='jump')===quick));
    find('footnote').textContent=quick?'點選地點直接抵達入口':'點選地點沿街步行　·　移動或轉向即可停止';
    this.previewPath((this.active+1)%6);
  }
  previewPath(i){
    if(!this.paths)return;
    this.hud.find('line').setAttribute('points',this.paths[i].way.map(p=>p.slice(0,2).join(',')).join(' '));
  }
  travel(i){
    if(this.quick)return this.go(i);
    const {way,metres}=this.paths[i];
    if(!Number.isFinite(metres)){
      this.hud.find('footnote').textContent='請先走到門口或切換至直接抵達';return;
    }
    this.hide();
    this.canvas.focus({preventScroll:true});
    this.tour={way,i,next:1,metres,left:metres};
    this.hud.find('trip').hidden=false;
  }
  guide(dt){
    const p=this.avatar,t=this.tour;
    if(!t)return null;
    while(t.next<t.way.length&&Math.hypot(t.way[t.next][0]-p.x,t.way[t.next][1]-p.z)<.06)t.next++;
    const end=t.next===t.way.length;
    const dest=t.way[t.next]||[p.x,p.z],x=dest[0]-p.x,z=dest[1]-p.z;
    const yaw=end?-(this.city.rooms[t.i]?.yaw||0):Math.atan2(x,-z);
    const delta=Math.atan2(Math.sin(yaw-p.yaw),Math.cos(yaw-p.yaw));
    p.yaw+=clamp(delta,-dt*2.5,dt*2.5);
    const dist=Math.hypot(x,z);
    const rise=this.city.height(dest[0],dest[1])-this.city.height(p.x,p.z);
    p.pitch+=((end?.169:Math.atan2(rise,dist)*.8-.072)-p.pitch)*(1-Math.exp(-5*dt));
    const text=districtFor(this.city.id,t.i).name;
    this.hud.find('trip span').textContent=text+'　'+Math.ceil(t.left)+' m';
    if(end&&Math.abs(delta)<.04){
      this.cancelWalk();this.message('已抵達　'+text);
    }
    if(end||Math.abs(delta)>.54)return [0,0];
    const rate=1/Math.max(.0001,dist,dt*(this.keys.has('ShiftLeft')||this.keys.has('ShiftRight')?7.45:4.15));
    return [x*rate,z*rate];
  }
  land(i){
    const [x,z]=this.city.sites[i],p=this.avatar;
    p.x=x;
    p.yaw=0;
    p.pitch=.183;
    p.z=z+7.1;
    if(this.city.style!=='orbit'){
      p.z=z;p.yaw=-this.city.rooms[i].yaw;
      p.pitch=[.19,.161,.206,.119,.145,.122][i];
    }
    if(this.city.style==='orbit'){
      p.pitch=.124;p.z=z+5.92;
      if(i===1){p.x=-1.5;p.yaw=.72;p.pitch=.226;}
    }
    clearTimeout(this.timer);
    this.hud.find('status').textContent='';
    this.interior=null;
    this.active=i;
    this.hud.heading(i);
    this.resetInput();
    this.hide();
  }
  door(i){
    const d=this.city.doors[i];
    this.go(d.site);
    Object.assign(this.avatar,{x:d.x,z:d.z,yaw:d.yaw,pitch:d.site===1?.29:.095});
    this.message(d.site===1?'沿棧橋上行，前往燈塔觀景臺。':'向前走進'+d.name+'，開啟聲音聽排練。');
  }
  go(i){
    this.visit.move(i-this.visit.atlas.active);
    this.canvas.focus({preventScroll:true});
  }
  resetInput(){
    this.cancelWalk();
    this.keys.clear();
    this.axis.x=this.axis.z=0;
    this.drag=null;this.joy=null;this.target=null;
    this.hud.find('stick i').style.transform='';
  }
  message(text){
    const note=this.hud.find('status');
    note.textContent=text;
    clearTimeout(this.timer);
    this.timer=setTimeout(()=>note.textContent='',4600);
  }
  setWeather(i){
    this.weather=i;
    this.hud.find('weather b').textContent=this.sky.names[i];
    this.nextWeather=this.time+110;
  }
  music(on){
    if(on){
      try{this.sound.start(this.avatar);}
      catch(error){
        this.message('這個瀏覽器無法開啟聲音，仍可繼續漫步。');
        return;
      }
    }else this.sound.stop();
    this.soundOn=on;
    this.muted=!on;
    if(!on)this.sound.solo=null;
    this.showPart();
    if(this.popup==='talk')this.frameStudy(null);
    this.hud.find('music').setAttribute('aria-pressed',on);
    this.hud.find('music span').textContent=on?'聲音開啟':'開啟聲音';
  }
  showPart(){
    const {sound,hud,active:i}=this;
    const button=hud.find('solo');
    const name=seatName(this.city.id,i);
    button.hidden=!name;
    if(!name)return;
    const solo=sound.solo===i;
    const rest=sound.ensemble&&!sound.ensemble.audible(i);
    button.textContent=solo?'回到合奏':(rest?'B 版獨聽':'只聽')+' · '+name;
    button.title=solo?'目前獨聽'+name+'，返回合奏':button.textContent;
    button.setAttribute('aria-pressed',solo);
  }
  listenPart(){
    if(!this.soundOn)this.music(true);
    const {active:i,sound}=this;
    if(!sound.ensemble||!this.soundOn)return;
    if(!sound.ensemble.audible(i))sound.change(sound.lesson.control.b);
    sound.solo=sound.solo===i?null:i;
    sound.spotUntil=0;
    this.showPart();
  }
  frameStudy(panel){
    // Shift only the lens. Keep the player's position and facing direction,
    // even if the window is resized or the lesson changes to a bottom sheet.
    const camera=this.camera,w=innerWidth,h=innerHeight;
    this.portrait=this.popup==='talk'?portrait(this):null;
    if(this.portrait)return;
    const left=panel?.getBoundingClientRect().left||0;
    if(w>800&&left>w*.45){
      camera.zoom=1-.44*(w-left)/w;
      camera.setViewOffset(w,h,(w-left)/2,0,w,h);
    }else{
      camera.zoom=1;
      camera.clearViewOffset();
    }
  }
  study(on,restore=true){
    this.studying=on;
    this.hud.ui.classList.toggle('ear-muted',on);
    this.resetInput();
    if(on){
      this.previousPanel=this.popup;
      this.popup='study';
      this.sound.stop();
    }else{
      this.popup=this.previousPanel;
      this.frameStudy(null);
      if(restore&&this.soundOn&&!document.hidden)this.sound.start(this.avatar);
      if(restore&&!this.popup)this.canvas.focus({preventScroll:true});
    }
  }
  journal(on){
    const el=this.visit.el;
    this.reading=on;
    el.classList.toggle('reading',on);
    if(on){
      this.hide();
      this.resetInput();
      this.sound.stop();
      this.visit.find('.cue').focus({preventScroll:true});
    }else{
      Tides.stop();this.visit.sync();
      if(this.soundOn)this.sound.start(this.avatar);
      this.canvas.focus({preventScroll:true});
    }
  }
  panel(type){
    this.resetInput();
    this.popup=type;
    this.sound.solo=null;
    const {find,ui}=this.hud;
    ui.classList.toggle('conversing',type==='talk');
    find('sheet').hidden=false;
    find('detail').hidden=type!=='talk';
    find('map').hidden=type!=='map';
    if(type==='map')this.showPaths();
    find('nav').setAttribute('aria-expanded',type==='map');
    if(type==='talk'){
      const s=this.visit.site,i=this.active;
      if(!this.interior&&!this.media.matches)this.crowd.leads[i].speechUntil=this.time+2.9;
      find('detail small').textContent=s.name+'　/　'+s.roles[0];
      find('detail strong').textContent=s.action;
      find('detail div').textContent=this.city.style==='orbit'?dialogue[i]:'我正在'+s.work[0]+'。'+s.story;
      find('act').textContent=(this.heard.has(i)?'再次':'')+s.action+'　♪';
      if(this.interior){
        const {title,site}=this.interior;
        find('detail small').textContent=title+'　/　'+['大提琴手','領航員','鋼琴家'][site];
        find('detail strong').textContent=['聽一次換弓','回應霧笛','聽一段尾奏'][site];
        find('detail div').textContent=[
          '你聽見高音和低音了嗎？小提琴每拍換一次弓，我把低音拉滿兩拍，等它們回到同一個和弦。',
          '霧裡看不清岸邊的燈，船隻會靠燈塔的長音辨別方向。你也來試一回。',
          '這一段要跟著日出的鏡頭走。左手落下去的時候，聽右手怎樣把旋律接過來。'
        ][site];
        find('act').textContent=(site===1?'送出長波':'聆聽排練')+'　♪';
      }
      this.showPart();
      find('act').focus({preventScroll:true});
    }else find('dismiss').focus({preventScroll:true});
    find('sheet').scrollTop=0;
    this.frameStudy(null);
  }
  hide(){
    this.popup=null;
    this.sound.solo=null;
    this.hud.ui.classList.remove('conversing');
    this.hud.find('sheet').hidden=true;
    if(this.portrait)this.frameStudy(null);
    this.hud.find('nav').setAttribute('aria-expanded',false);
  }
  back(){
    if(this.reading)this.journal(false);
    else if(this.popup){this.hide();this.canvas.focus({preventScroll:true});}
    else this.visit.close();
  }
  perform(){
    if(this.interior){
      const room=this.interior;
      if(!this.soundOn)this.music(true);
      this.hide();
      if(room.site===1){
        this.join(1);this.sound.cue(1);
        this.message('霧笛響起，飛船回應了你的信號。');
      }else this.message(room.site===2?'《落日之前》　·　鋼琴與弦樂':'《石門回聲》　·　小提琴與大提琴');
      this.canvas.focus({preventScroll:true});
      return;
    }
    const i=this.active;
    if(!this.soundOn&&!this.muted)this.music(true);
    this.join(i);
    this.visit.cues.set(this.visit.key,this.visit.site);
    this.visit.el.classList.add('lit');
    this.visit.find('.cue').textContent='再次'+this.visit.site.action;
    this.visit.find('p').textContent=this.visit.site.result;
    this.visit.lastLook=Date.now();
    Tides.enabled[this.visit.feature]=true;
    this.visit.sync();
    this.sound.cue(i);
    this.hide();
    const result=this.city.style==='orbit'&&i===3?'校準完成。走過下一道石門前，兩道琴音會保持同步。':this.visit.site.result;
    this.message(result+(this.heard.size===6?'　六個聲部已合奏。':''));
    this.canvas.focus({preventScroll:true});
  }
  join(i){
    this.heard.add(i);
    try{localStorage.setItem('musica.city.'+this.city.id,JSON.stringify([...this.heard]));}catch{}
    this.hud.updateParts(this.heard);
    this.pulse=1;this.lastCue=i;
    if(this.city.style==='orbit'){
      if(i===0){this.offset=3.5;this.phase=3.5;this.gates.clear();}
      if(i===3){this.offset=0;this.phase=0;this.gates.clear();}
      if(i===2||i===5)this.setWeather(this.weather===1?0:1);
      if(i===4)this.setWeather(2);
    }
    this.sound.phase=this.phase;
  }
  bind(){
    const {ui,find}=this.hud,canvas=this.canvas;
    const on=(el,name,fn)=>el.addEventListener(name,fn,{signal:this.abort.signal});
    find('back').onclick=()=>this.visit.close();
    find('ear').onclick=find('lesson').onclick=()=>MusicLab.open(this.visit.atlas,this);
    const updateStar=()=>find('ear').classList.toggle('earned',MusicLab.earned(this.city.id));
    updateStar();
    on(document,'musica:stamp',updateStar);
    find('music').onclick=()=>this.music(!this.soundOn);
    find('weather').onclick=()=>this.setWeather((this.weather+1)%4);
    find('journal').onclick=()=>this.journal(true);
    find('resume').onclick=()=>this.journal(false);
    find('nav').onclick=()=>this.popup==='map'?this.hide():this.panel('map');
    find('dismiss').onclick=()=>this.back();
    find('talk').onclick=find('tag').onclick=()=>this.panel('talk');
    find('act').onclick=()=>this.perform();
    find('solo').onclick=()=>this.listenPart();
    find('trip').onclick=()=>this.cancelWalk();
    for(const el of ui.querySelectorAll('[data-walk]'))el.onclick=()=>{this.quick=el.dataset.walk==='jump';this.showPaths();};
    for(const button of ui.querySelectorAll('[data-to]')){
      button.onclick=()=>this.travel(+button.dataset.to);
      button.onfocus=button.onpointerenter=()=>this.previewPath(+button.dataset.to);
    }
    for(const button of ui.querySelectorAll('[data-door]'))button.onclick=()=>this.door(+button.dataset.door);
    on(window,'resize',()=>this.resize());
    on(canvas,'webglcontextlost',()=>this.visit.stopCity());
    on(window,'blur',()=>this.resetInput());
    on(document,'visibilitychange',()=>{
      this.resetInput();
      if(document.hidden)this.sound.stop();
      else if(!this.reading&&!this.studying&&this.soundOn)this.sound.start(this.avatar);
    });
    on(this.visit.el,'keydown',e=>{
      if(this.reading||e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.code==='KeyL'&&!e.repeat)find('ear').click();
      if(e.code==='KeyV'&&!e.repeat&&(!this.popup||this.popup==='talk')&&this.soundOn)find('score')?.click();
      if(e.code==='KeyM'&&!e.repeat)find('nav').click();
      if(e.code==='KeyE'&&!e.repeat){
        if(this.popup==='talk')this.perform();
        else if(this.near&&!this.popup)this.panel('talk');
      }
      if(!this.popup && /^(Key[WASD]|Arrow(Up|Left|Right|Down)|Shift(Left|Right))$/.test(e.code)){
        e.preventDefault();if(!e.code.startsWith('Shift'))this.cancelWalk();
        this.keys.add(e.code);this.target=null;
      }
    });
    on(window,'keyup',e=>this.keys.delete(e.code));
    on(canvas,'pointerdown',e=>{
      if(this.popup){this.back();return;}
      if(this.drag||e.button!==0)return;
      this.cancelWalk();canvas.setPointerCapture(e.pointerId);
      this.drag={x:e.clientX,y:e.clientY,id:e.pointerId,moved:0};
      this.target=null;
    });
    on(canvas,'pointermove',e=>{
      const d=this.drag;
      if(!d||d.id!==e.pointerId)return;
      const dx=e.clientX-d.x,dy=e.clientY-d.y;
      this.avatar.yaw+=dx*(e.pointerType==='touch' ? -.0044 : .0044);
      this.avatar.pitch=clamp(this.avatar.pitch-dy*.004,-1.18,1.21);
      d.moved+=Math.abs(dx)+Math.abs(dy);d.x=e.clientX;d.y=e.clientY;
    });
    on(canvas,'pointerup',e=>{
      if(this.drag?.id!==e.pointerId)return;
      if(this.drag.moved<6)this.aim(e);
      this.drag=null;
    });
    on(canvas,'lostpointercapture',()=>this.drag=null);
    const stick=find('stick');
    const steer=e=>{
      if(this.joy!==e.pointerId)return;
      const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2;
      const d=Math.max(Math.hypot(x,z),r.width*.31);
      this.axis={x:x/d,z:z/d};
      find('stick i').style.transform='translate('+x/d*32+'px,'+z/d*32+'px)';
    };
    on(stick,'pointerdown',e=>{
      this.joy=e.pointerId;stick.setPointerCapture(e.pointerId);this.target=null;steer(e);
    });
    on(stick,'pointermove',steer);
    on(stick,'lostpointercapture',()=>{
      this.axis={x:0,z:0};this.joy=null;find('stick i').style.transform='';
    });
  }
  aim(e){
    const rect=this.canvas.getBoundingClientRect();
    const ray=new T.Raycaster();
    ray.setFromCamera({x:2*(e.clientX-rect.left)/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},this.camera);
    const sign=this.signs[this.active];
    if(sign&&ray.intersectObject(sign,false)[0]?.distance<12){
      this.hud.find('ear').click();return;
    }
    const origin=ray.ray.origin,dir=ray.ray.direction;
    const actor=this.crowd.leads[this.active];
    let picked=null,closest=8;
    const viewerRoom=this.city.roomAt(origin.x,origin.z);
    for(const person of this.crowd.actors){
      if(viewerRoom!==this.city.roomAt(person.x,person.z)&&person!==actor)continue;
      const h=person.pose==='sit'||person.pose==='cello'?.89:1.28;
      const center=V(person.x+(person.ox||0),this.city.height(person.x,person.z)+h,person.z+(person.oz||0));
      const distance=center.distanceTo(origin);
      if(distance<closest && ray.ray.distanceToPoint(center)<.51){
        closest=distance;picked=person;
      }
    }
    if(picked){
      if(!this.media.matches)picked.speechUntil=this.time+2.45;
      if(picked===actor&&this.near&&!this.interior){this.panel('talk');return;}
      if(picked.line){this.message('「'+picked.line+'」');this.sound.cue(this.active);return;}
      if(picked.route){
        picked.pause=3.9;
        picked.yaw=Math.atan2(origin.x-picked.x,origin.z-picked.z);
        const goal=picked.route.slice(picked.goal).concat(picked.route.slice(0,picked.goal))
          .map(pt=>this.city.net.nodes.slice(0,6).findIndex(([x,z])=>Math.hypot(x-pt[0],z-pt[1])<1))
          .find(i=>i>=0&&i!==this.active);
        const next=goal??(this.active+1+picked.i%5)%6;
        this.message('「我正要去'+districtFor(this.city.id,next).name+'，你可以按地圖找路。」');
      }else{
        this.message(picked.pose==='sit'?'「聽，'+this.visit.site.roles[0]+'正在等人一起演奏。」':'「樂句結束之前，請跟我一起打拍子。」');
        this.sound.cue(this.active);
      }
      return;
    }
    for(let d=.5;d<=24;d+=.13){
      const x=origin.x+dir.x*d,z=origin.z+dir.z*d;
      if(origin.y+dir.y*d<this.city.height(x,z)){
        this.target={x,z};return;
      }
    }
  }
  walk(dt){
    if(this.popup||this.reading)return;
    const p=this.avatar,k=code=>+this.keys.has(code);
    p.yaw+=dt*1.96*(k('ArrowRight')-k('ArrowLeft'));
    const f=k('KeyW')+k('ArrowUp')-k('KeyS')-k('ArrowDown')-this.axis.z;
    const r=k('KeyD')-k('KeyA')+this.axis.x;
    let x=f*Math.sin(p.yaw)+r*Math.cos(p.yaw);
    let z=-f*Math.cos(p.yaw)+r*Math.sin(p.yaw);
    if(this.axis.x||this.axis.z)this.cancelWalk();
    const auto=this.guide(dt);
    if(auto)[x,z]=auto;
    if(this.target){
      x=this.target.x-p.x;z=this.target.z-p.z;
      if(Math.hypot(x,z)<.18){this.target=null;return;}
    }
    const len=Math.hypot(x,z);
    if(!len)return;
    const speed=k('ShiftLeft')||k('ShiftRight')?7.45:4.15;
    const steps=Math.ceil(dt*speed/.108)||1;
    const stride=dt*speed/steps/Math.max(1,len);
    const startX=p.x,startZ=p.z;
    for(let s=0;s<steps;s++){
      if(this.city.passable(p.x+x*stride,p.z))p.x+=x*stride;
      if(this.city.passable(p.x,p.z+z*stride))p.z+=z*stride;
    }
    const distance=Math.hypot(p.x-startX,p.z-startZ,this.city.height(p.x,p.z)-this.city.height(startX,startZ));
    if(this.tour){
      this.tour.left=Math.max(0,this.tour.left-distance);
      if(distance<.001&&dt>.01){this.cancelWalk();this.message('道路受阻，請重新選擇路線');}
    }
    if(distance<.0001)this.target=null;
    this.distance+=distance;
    if(this.distance>=this.nextStep){this.sound.foot();this.nextStep=this.distance+.79;}
    if(this.city.style==='orbit' && Math.abs(p.x)<4.28){
      for(let i=0;i<7;i++){
        const z=22-i*3.37;
        if(!this.gates.has(i) && (startZ-z)*(p.z-z)<=0 && startZ!==p.z){
          this.gates.add(i);this.phase=Math.min(7,this.gates.size+(this.offset||0));
          this.sound.phase=this.phase;
          this.sound.cue(0);
          this.message('石門　'+this.gates.size+' / 7　 ·　'+(this.phase===7?'錯開一拍，前往回環測量所校準':this.soundOn?'兩道樂句正在錯開':'開啟聲音，聽兩道樂句錯開'));
        }
      }
    }
    const distances=this.city.sites.map(([a,b])=>Math.hypot(p.x-a,p.z-b));
    const room=this.city.roomAt(p.x,p.z);
    const deck=this.city.gallery(p.x,p.z)||this.city.bridge(p.x,p.z);
    const i=room?room.site:deck?1:distances.indexOf(Math.min(...distances));
    if(i!==this.active && (room||deck||distances[i]+.6<distances[this.active])){
      this.visit.move(i-this.active,true);
      this.active=i;this.hud.heading(i);
    }
  }
  track(){
    const p=this.avatar,{find}=this.hud,person=this.crowd.leads[this.active];
    const room=this.city.roomAt(p.x,p.z);
    const deck=this.city.gallery(p.x,p.z);
    const title=deck?'燈塔觀景臺':room?.side?room.title:null;
    if(title!==(this.interior?.title??null)){
      this.interior=deck?{title,site:1}:room?.side?room:null;
      if(this.interior){
        this.hud.inside(room,deck);
        clearTimeout(this.timer);
        find('status').textContent='';
        if(!this.soundOn&&!deck)this.message('開啟聲音聽排練');
      }else{
        clearTimeout(this.timer);find('status').textContent='';
        this.hud.heading(this.active);
      }
    }
    const pos=V(person.x,this.city.height(person.x,person.z)+2.2,person.z).project(this.camera);
    this.near=Math.hypot(person.x-p.x,person.z-p.z)<8.6;
    if(this.interior)this.near=true;
    else if(this.active>=3&&this.city.style==='orbit'&&!room){
      const d=this.city.rooms.find(r=>r.site===this.active), [u,v]=d.local(p.x,p.z);
      if(Math.abs(u)>1.55||v<d.d/2)this.near=false;
    }
    const visible=!this.interior&&pos.z<1 && pos.z>0 && Math.abs(pos.x)<.88 && Math.abs(pos.y)<.73 && !this.popup;
    const tag=find('tag');
    tag.hidden=!visible || !this.near;
    tag.style.left=(pos.x+1)*50+'%';tag.style.top=(1-pos.y)*50+'%';
    find('interact').hidden=!this.near || !!this.popup;
    find('you').setAttribute('transform','translate('+p.x+' '+p.z+') rotate('+(p.yaw*180/Math.PI)+')');

  }
  frame=now=>{
    const dt=clamp((now-this.last)/1000,0,.09);
    const frameInterval=this.studying?32:15;
    if(document.hidden||this.reading||(!this.castArrived&&now-this.last<frameInterval&&this.time>0)){
      this.raf=requestAnimationFrame(this.frame);return;
    }
    this.castArrived=false;
    this.last=now;this.time+=dt;
    const p=this.avatar,c=this.city,cam=this.camera,reduced=this.media.matches;
    this.walk(dt);
    if(this.time>this.nextWeather&&!reduced)this.setWeather((this.weather+1)%4);
    this.pulse=Math.max(0,this.pulse-dt*.2);
    const t=reduced?0:this.time;
    const room=c.roomAt(p.x,p.z);
    if(this.sconce){
      const deck=c.gallery(p.x,p.z);
      // Pool of light at the closest stage, including the view from the
      // street. Use one local light for all six venues. Avoid a jump at the door.
      const venue=room||(c.terrain&&c.rooms[this.active]);
      if(venue){
        const [x,z]=venue.point(venue.form?.94:.46,venue.form?2.07:.44);
        this.sconce.position.set(x,venue.y+(venue.form?3.127:2.63),z);
        const distance=Math.hypot(p.x-venue.x,p.z-venue.z);
        this.sconce.intensity=venue.form?(this.weather===1?22:14)*clamp((18-distance)*.13,0,1):19;
      }else{
        this.sconce.position.set(13.8,6.1,-10);
        this.sconce.intensity=deck?9:0;
      }
    }
    if(this.time>=(this.nextShadow||0)&&!reduced){
      this.renderer.shadowMap.needsUpdate=true;
      this.nextShadow=this.time+.13;
    }
    const eye=this.portrait||p;
    cam.position.set(eye.x,eye.y??c.height(p.x,p.z)+1.64+(reduced?0:Math.sin(this.distance*7.94)*.022),eye.z);
    cam.rotation.set(eye.pitch,-eye.yaw,0,'YXZ');
    cam.updateMatrixWorld();
    const weather=this.sky.update(dt,t,cam,this.weather,reduced,!!room||!!this.portrait&&!!c.terrain);
    this.glow.power.value=(.69+weather.night*.42+.38*this.pulse)*(c.id==='medieval'?.79:1);
    this.ground.roughness=.77-.61*weather.rain;
    this.ground.color.setScalar(1-weather.rain*.35);
    for(const u of c.pools){
      u.time.value=t;u.rain.value=weather.rain;u.night.value=weather.night;
    }
    this.sound.phase=this.phase;
    const desk=this.studying?MusicLab.active:null;
    const lesson=desk?.transport;
    if(!this.studying)this.sound.mix(eye,this.heard,weather.rain);
    for(const [i,fn] of this.effects)fn(t,(c.style!=='orbit'?this.lastCue:this.lastCue%3)===i?this.pulse:0,this.lastCue);
    const beat=lesson?lesson.beat:(this.soundOn?this.sound.clock():t)/(2*this.sound.beat);
    const pattern=desk ? desk.chart.lighting(beat)
      : this.soundOn&&!reduced ? this.sound.ensemble?.lights(beat) : null;
    this.playLights(beat,this.active,lesson?lesson.playing:this.soundOn,reduced,pattern);
    this.signals(t,beat*2*this.sound.beat,this.phase,this.pulse,this.lastCue,this.crowd.leads,reduced);
    const players=this.soundOn&&!this.studying&&!reduced?this.sound.ensemble:null;
    this.crowd.update(reduced?0:dt,t,weather,this.pulse?this.lastCue:null,eye,reduced?0:beat,cam,players);
    this.track();
    this.renderer.render(this.scene,cam);
    this.raf=requestAnimationFrame(this.frame);
  };
  destroy(){
    MusicLab.release(this);
    cancelAnimationFrame(this.raf);
    clearTimeout(this.timer);
    this.abort.abort();
    this.hud?.ui.remove();
    this.sound?.dispose();
    this.crowd?.dispose();
    this.visit.el.classList.remove('roaming','reading');
    const resources=new Set();
    this.scene?.traverse(o=>{
      if(o.isInstancedMesh)o.dispose();
      if(o.isLight)o.shadow?.dispose();
      if(o.geometry)resources.add(o.geometry);
      if(o.material){resources.add(o.material);if(o.material.map)resources.add(o.material.map);}
    });
    for(const r of resources)r.dispose();
    this.sky?.tex.dispose();
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
    this.canvas?.remove();
  }
}
Street.distances=distances;
window.MusicaStreet=Street;
