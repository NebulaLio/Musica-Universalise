import {Transport,volume} from './3d-build/src/lib/transport.js';
import {ScoreOrbit} from './3d-build/src/lib/score-orbit.js';
import {BeatPractice} from './3d-build/src/lib/beat-practice.js';

// A listening desk shared by the planet atlas and the walkable street.
// One clock, one audible source (apart from a short equal-position crossfade).
(() => {
  'use strict';

  const memory=new Set();
  const stamp=id=>'musica.ear.1.'+id;
  function earned(id){
    try{return memory.has(id)||localStorage.getItem(stamp(id))==='1'}
    catch{return memory.has(id)}
  }
  function award(id){
    memory.add(id);
    try{localStorage.setItem(stamp(id),'1')}catch{/* Private browsing still works. */}
    document.dispatchEvent(new CustomEvent('musica:stamp',{detail:id}));
  }
  const count=()=>Object.keys(MusicEtudes).filter(earned).length;
  const pad=n=>String(n).padStart(2,'0');
  const wave='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.7"><path d="M2 10v4m4-8v12m4-16v20m4-15v10m4-13v16m4-11v6"/></svg>';
  const play='<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M6 3l15 9-15 9z"/></svg>';
  const pause='<svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M5 4h5v16H5zm9 0h5v16h-5z"/></svg>';
  const again='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4v6h6M3 10a9 9 0 1 1 2 8"/></svg>';
  const speaker='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9v6h4l6 5V4L7 9zm13-1q4 4 0 8m3-11q6 7 0 14"/></svg>';
  const star='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 1c1 7 4 10 11 11-7 1-10 4-11 11C11 16 8 13 1 12 8 11 11 8 12 1Z"/></svg>';

  // Export only this desk's generated exercise, never a city's soundtrack.
  function saveTake(lesson,take){
    const {buffer,value}=take;
    const channels=buffer.numberOfChannels,rate=buffer.sampleRate;
    const samples=Array.from({length:channels},(_,i)=>buffer.getChannelData(i));
    const size=buffer.length*channels*2;
    const data=new DataView(new ArrayBuffer(44+size));
    const text=(at,label)=>Array.from(label,(letter,i)=>data.setUint8(at+i,letter.charCodeAt(0)));
    const short=(at,v)=>data.setInt16(at,v,true);
    const long=(at,v)=>data.setUint32(at,v,true);
    text(0,'RIFF');long(4,size+36);text(8,'WAVE');
    text(12,'fmt ');long(16,16);short(20,1);short(22,channels);
    long(24,rate);long(28,rate*channels*2);short(32,channels*2);short(34,16);
    text(36,'data');long(40,size);
    let at=44;
    for(let i=0;i<buffer.length;i++)for(let c=0;c<channels;c++){
      const v=Math.min(1,Math.max(-1,samples[c][i]));
      short(at,Math.round(v*(v<0?32768:32767)));at+=2;
    }
    const url=URL.createObjectURL(new Blob([data],{type:'audio/wav'}));
    const link=document.createElement('a');
    const mark=value===lesson.control.a?'A':value===lesson.control.b?'B':'mix';
    const setting=lesson.control.kind==='scale'?lesson.control.format(value):value;
    link.href=url;
    link.download='Musica-'+lesson.id+'-'+lesson.bpm+'bpm-'+mark+'-'+setting.replace(/\s+/g,'')+'.wav';
    document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }

  const body=`
    <div class="ear-top">
      <div class="ear-locator">${wave}<span></span></div>
      <button class="ear-link" aria-label="複製這個地點的連結" title="複製這個地點的連結"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.7" aria-hidden="true"><path d="M9 15l6-6m-4-2 3-3a4.25 4.25 0 0 1 6 6l-3 3M7 11l-3 3a4.25 4.25 0 0 0 6 6l3-3"/></svg></button>
      <span class="ear-stars" title="在本機收集的聽辨星章">${star}<span></span></span>
      <button type="button" class="ear-close" aria-label="關閉聽辨室" title="關閉聽辨室（Esc）" autofocus>×</button>
    </div>
    <div class="ear-copy" role="status" hidden></div>
    <div class="ear-content">
      <header><div class="ear-mode"></div>
        <h2 id="ear-title"></h2><p class="ear-task" id="ear-task"></p>
      </header>
      <section class="ear-stage" aria-label="試聽控制">
        <div class="ear-caption">
          <span class="ear-caption-text"></span><span class="ear-speed"></span>
        </div>
        <canvas class="ear-chart" aria-hidden="true"></canvas>
        <input type="range" class="ear-seek" aria-label="練習播放進度" min="0" max="1000" value="0">
        <div class="ear-deck">
          <button class="ear-play" aria-label="播放練習">${play}</button>
          <button class="ear-again" title="從頭播放" aria-label="從頭播放">${again}</button>
          <span class="ear-time"></span>
          <label class="ear-level">${speaker}<input type="range" min="0" max="100" aria-label="練習音量"></label>
        </div>
        <div class="ear-practice">
          <button class="ear-repeat" aria-pressed="false" title="重複目前的四拍，拖動進度條可換段落">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M2.8 11V9q0-4 4-4H20l-3-3m3 3-3 3m4.2 5v2q0 4-4 4H4l3 3m-3-3 3-3"/></svg>
            循環四拍
          </button>
          <button class="ear-tap" aria-keyshortcuts="T" title="跟著每一拍按一下，也可以按 T。裝置延遲會影響提示。"><kbd>T</kbd>
            <span class="ear-timing" role="status">跟著拍子點</span>
          </button>
        </div>
      </section>
      <div class="ear-error" role="status" hidden>聲音還沒就緒。請按播放再試一次，或先閱讀下面的練習提示。</div>
      <div class="ear-choices">
        <button type="button"><b>A</b><span></span></button>
        <button type="button"><b>B</b><span></span></button>
      </div>
      <div class="ear-studio">
        <label class="ear-param">
          <span class="ear-name"></span>
          <input type="range" class="ear-slide" min="0" step="1">
          <output class="ear-value"></output>
        </label>
        <div class="ear-steps"></div>
      </div>
      <div class="ear-response" role="status"></div>
      <p class="ear-note"></p>
      <a class="ear-next" hidden>
        <span class="ear-bridge"></span>
        <span class="ear-destination"></span><i aria-hidden="true">→</i>
      </a>
      <footer>
        <button class="ear-save" disabled title="下載目前的原創練習音檔" aria-label="匯出目前的原創練習 WAV">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65"><path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/></svg>匯出 WAV
        </button>
        <button class="ear-return" hidden>← 回到試奏</button>
        <button class="ear-test">${star}<span>聽辨挑戰</span><i aria-hidden="true">→</i></button>
      </footer>
    </div>`;

  let current;
  const topics={
    medieval:'持續低音',renaissance:'聲部模仿',baroque:'裝飾音',classical:'終止式',
    romantic:'彈性速度',modern:'重音分組',contemporary:'相位差',
    blues:'吉他推弦',jazz:'搖擺節奏',rock:'反拍小鼓',soul:'貝斯切分',hiphop:'取樣切片',electronic:'低通濾波',pop:'人聲疊錄',
    vinyl:'唱片底噪',radio:'廣播頻寬',cassette:'磁帶漂移',tv:'音色接力',film:'大小和弦',game:'快速琶音',internet:'片段循環'
  };
  const walk=EarTrails.flatMap(([name,stops])=>stops.map(([id,file,cue],i)=>({
    id,file,cue,stage:name+' '+(i+1)+' / '+stops.length
  })));
  // A fresh draw starts near the musical event, even when the contrast comes
  // several bars into the score. The transport itself always loops the whole étude.
  const pickup={renaissance:3,classical:4,contemporary:8,electronic:9,tv:3,internet:1};

  // A small, opt-in listening desk on each seven-planet chart. One transport
  // per visitor, handed to the full exercise when they follow the same song.
  class OrbitPlayer {
    constructor(atlas){
      this.atlas=atlas;
      this.el=document.querySelector('.orbit-player');
      this.el.innerHTML=`
        <p class="orbit-question"></p>
        <div class="orbit-heading">
          <button class="orbit-play" aria-label="試聽">${play}</button>
          <button class="orbit-go" aria-haspopup="dialog">
            <span class="orbit-title"></span>
            <small class="orbit-status" role="status"></small>
          </button>
          <button class="orbit-prev" aria-label="上一首試聽">‹</button>
          <button class="orbit-next" aria-label="下一首試聽">›</button>
        </div>
        <div class="orbit-ab">
          <button><b>A</b><span></span></button>
          <button><b>B</b><span></span></button>
        </div>`;
      const find=this.find=part=>this.el.querySelector('.orbit-'+part);
      this.versions=[...find('ab').children];
      this.pulse=document.createElement('span');
      this.pulse.className='orbit-ripple';
      this.pulse.setAttribute('aria-hidden','true');
      this.versions.forEach((button,index)=>{
        button.setAttribute('aria-keyshortcuts',index?'B':'A');
        button.onclick=()=>this.listen(index);
      });
      find('play').setAttribute('aria-keyshortcuts','L');
      find('play').title='試聽或暫停（L）';
      find('go').onclick=()=>atlas.open(this.index);
      find('play').onclick=()=>{
        const t=this.transport;
        if(t?.wanted)this.pause(this.index);
        else this.listen(this.version);
      };
      find('prev').onclick=()=>this.step(-1);
      find('next').onclick=()=>this.step(1);
      this.show({art:0,pop:1,media:4}[atlas.kind]);
      atlas.buttons.forEach((button,i)=>{
        // Looking around should never switch a piece that's being heard.
        const follow=()=>{if(!this.transport&&!atlas.el.open)this.show(i);};
        button.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')follow();});
        button.addEventListener('focus',follow);
        button.setAttribute('aria-keyshortcuts','L A B');
      });
      document.addEventListener('keydown',e=>{
        if(!['KeyA','KeyB','KeyL'].includes(e.code)||e.defaultPrevented||e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
        // The incoming star map is already usable during the last stretch of flight.
        if(atlas.el.open||this.el.closest('[aria-hidden=true],[inert]')||document.querySelector('dialog[open],.passage:not(.arriving)'))return;
        if(!document.body.matches('.is-ready:not(.is-world,.is-pop-world,.is-media-world,.is-detail)'))return;
        if(e.target.closest?.('input,textarea,[contenteditable]'))return;
        e.preventDefault();
        const index=atlas.buttons.indexOf(e.target.closest?.('.planet'));
        if(index>=0)this.show(index);
        if(e.code==='KeyL')find('play').click();
        else this.listen(e.code==='KeyA'?0:1);
      });
      const pauseChart=()=>this.pause(this.index);
      document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseChart();});
      document.querySelector('[data-replay]')?.addEventListener('click',pauseChart);
      window.addEventListener('pagehide',()=>this.release());
    }
    show(i,continuePlaying=false){
      if(i===this.index)return;
      if(continuePlaying)clearTimeout(this.pending);
      else this.release();
      this.index=i;this.version=0;
      const w=this.atlas.worlds[i];
      const lesson=this.lesson=MusicEtudes[w.id];
      if(continuePlaying){
        this.transport.retune(lesson);
        this.waiting=true;
      }
      this.el.style.setProperty('--ink',w.accent);
      this.find('question').textContent=lesson.question;
      this.find('title').textContent=w.name+' · '+topics[w.id];
      this.find('go').setAttribute('aria-label','探索'+w.name+'星球，'+topics[w.id]);
      this.find('go').title='前往'+w.name+'星球';
      this.versions.forEach((button,j)=>{
        button.querySelector('span').textContent=lesson.labels[j];
        button.title=lesson.labels[j];
        button.setAttribute('aria-label','試聽 '+(j?'B':'A')+' · '+lesson.labels[j]);
      });
      this.atlas.buttons[i].append(this.pulse);
      this.sync();
    }
    step(delta){
      const playing=this.transport?.wanted;
      this.show((this.index+delta+this.atlas.worlds.length)%this.atlas.worlds.length,playing);
      if(playing)this.pending=setTimeout(()=>this.listen(0),105);
    }
    listen(index){
      clearTimeout(this.pending);
      const l=this.lesson;
      this.version=index;this.failed=false;
      const t=this.transport??=new Transport(l,this);
      const value=index?l.control.b:l.control.a;
      if(t.take?.value===value&&!this.waiting)t.play();
      else {
        t.resume();
        t.wanted=true;
        t.select(value,t.take?undefined:(pickup[l.id]||0)*60/l.bpm);
      }
      this.sync();
    }
    busy(on){this.waiting=on;this.sync()}
    ready(){this.busy(false)}
    error(){
      this.release();
      this.failed=true;this.sync();
    }
    sync(){
      const playing=!!this.transport?.wanted;
      const button=this.find('play'),l=this.lesson;
      button.innerHTML=playing?pause:play;
      button.setAttribute('aria-label',(playing?'暫停':'試聽')+' · '+l.name);
      this.el.classList.toggle('sounding',playing);
      this.versions.forEach((b,j)=>b.setAttribute('aria-pressed',String(!!this.transport&&this.version===j)));
      this.find('status').textContent=this.failed?'點擊重試':!playing?'試聽  ·  '+l.bpm+' BPM':this.waiting?'準備聲音中…':l.labels[this.version];
      this.draw();
    }
    draw(){
      this.animation?.cancel();
      const t=this.transport;
      if(!t?.current||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      const beat=60000/this.lesson.bpm;
      this.animation=this.pulse.animate(
        [{transform:'scale(1)',opacity:.95},{transform:'scale(1.46)',opacity:0}],
        {duration:beat,delay:-(t.beat%1)*beat,iterations:Infinity,easing:'ease-out'});
    }
    pause(i){
      this.show(i);
      clearTimeout(this.pending);
      this.transport?.pause();
    }
    handoff(id,desk){
      const t=this.transport;
      if(!t||this.lesson.id!==id)return;
      this.transport=null;
      this.waiting=false;
      t.client=desk;
      this.sync();
      return t;
    }
    release(){
      clearTimeout(this.pending);
      this.animation?.cancel();
      this.transport?.dispose();
      this.transport=null;this.waiting=false;this.failed=false;
      if(this.lesson)this.sync();
    }
  }

  class Desk{
    constructor(atlas,city){
      this.atlas=atlas;this.city=city;
      const {world}=atlas,id=world.id;
      const lesson=this.lesson=MusicEtudes[id],c=this.control=lesson.control;
      const site=city?city.active:atlas.active;
      this.mission=EarGuide[id][site];
      this.target=c.a;
      this.el=document.createElement('dialog');
      const el=this.el;
      el.className='ear-room';
      el.setAttribute('aria-labelledby','ear-title');
      el.setAttribute('aria-describedby','ear-task');
      el.style.setProperty('--ear-tone',world.accent);
      el.innerHTML=body;
      const find=this.find=name=>el.querySelector('.ear-'+name);
      find('locator').querySelector('span').textContent=world.name+'　/　'+districtFor(id,site).name;
      el.querySelector('h2').textContent=lesson.title;
      find('speed').textContent=lesson.bpm+' BPM';
      const stop=walk.findIndex(place=>place.id===id);
      const next=walk[(stop+1)%walk.length];
      find('next').href=next.file+'.html?planet='+next.id;
      find('bridge').textContent=walk[stop].cue;
      find('destination').textContent='前往'+MusicEtudes[next.id].name+' · '+topics[next.id]+'　'+next.stage;
      const level=find('level').querySelector('input');
      level.value=100*volume;
      level.style.setProperty('--at',level.value+'%');
      level.oninput=()=>{
        this.transport.sound(level.valueAsNumber/100);
        level.style.setProperty('--at',level.value+'%');
      };
      find('close').onclick=()=>this.close();
      find('link').onclick=()=>this.copyLink(site);
      find('play').onclick=()=>this.toggle();
      find('again').onclick=()=>{
        this.beats.reset();
        this.transport.play(this.transport.loop??0);
      };
      find('seek').oninput=e=>{
        const v=e.target.valueAsNumber/1000;
        this.beats.reset();
        this.transport.start(Math.min(v,.999)*lesson.duration);
        this.draw();
      };
      this.choices=[...find('choices').querySelectorAll('button')];
      this.choices.forEach((button,i)=>{
        button.querySelector('span').textContent=lesson.labels[i];
        button.onclick=()=>this.answer(i);
      });
      find('save').onclick=()=>{
        const take=this.transport.take;
        if(take&&this.mode==='practice'&&!this.waiting)saveTake(lesson,take);
      };
      find('test').onclick=()=>this.quiz();
      find('return').onclick=()=>this.practice();
      this.observer=new AbortController();
      const signal=this.observer.signal;
      el.addEventListener('cancel',e=>{e.preventDefault();this.close()});
      el.addEventListener('keydown',e=>{
        e.stopPropagation();
        if(e.ctrlKey||e.metaKey||e.altKey)return;
        if(e.key==='Escape'){
          e.preventDefault();
          if(!e.repeat)this.close();
        }else if(e.code==='KeyT'&&this.mode==='practice'){
          e.preventDefault();if(!e.repeat)this.beats.hit(e.timeStamp);
        }else if(e.code==='KeyA'||e.code==='KeyB'){
          e.preventDefault();
          if(!e.repeat)this.choices[e.code==='KeyA'?0:1].click();
        }else if(e.code==='Space'&&!e.target.closest('button,input')){
          e.preventDefault();if(!e.repeat)this.toggle();
        }
      });
      // The dialog traps keyboard focus. Only a press and release on the
      // backdrop dismiss it, so a long slider drag cannot close the lesson.
      const outside=e=>{const b=el.getBoundingClientRect();return e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom};
      let backdrop;
      el.onpointerdown=e=>{
        if(e.button===0&&outside(e))backdrop={id:e.pointerId,beat:this.orbit?.beatAt(e)};
      };
      el.onpointercancel=()=>{backdrop=null};
      el.onpointerup=e=>{
        if(e.pointerId!==backdrop?.id)return;
        const {beat}=backdrop;backdrop=null;
        if(!outside(e))return;
        if(beat==null){this.close();return;}
        if(this.waiting||!this.transport.take)return;
        this.beats.reset();
        this.transport.play(beat*this.transport.span/4);
      };
      document.addEventListener('visibilitychange',()=>{if(document.hidden)this.transport.pause()},{signal});
      window.addEventListener('pagehide',()=>this.close(false),{signal});
      document.addEventListener('visibilitychange',()=>this.draw(),{signal});
      window.addEventListener('resize',()=>this.draw(),{signal});
      this.configure();
      this.resumeChart=!!CosmosAudio.playing;
      CosmosAudio.pause();
      if(city)city.study(true);
      document.body.append(el);
      el.showModal();
      document.body.classList.add('ear-open');
      city?.frameStudy(el);
      this.chart=new EarChart(find('chart'),lesson);
      if(!city)this.orbit=new ScoreOrbit(atlas);
      this.transport=atlas.preview.handoff(id,this) || new Transport(lesson,this);
      this.target=this.transport.value??city?.sound.ensemble?.value??atlas.studyValue??c.a;
      this.beats=new BeatPractice(this);
      this.practice();
      this.draw();
    }
    async copyLink(site){
      const target=new URL(location.href);
      target.search='';target.hash='';
      target.searchParams.set('planet',this.lesson.id);
      target.searchParams.set('site',site+1);
      const region=this.find('copy');
      clearTimeout(this.copyTimer);
      try{
        await navigator.clipboard.writeText(target.href);
        region.textContent='已複製星球與地點連結';
        this.copyTimer=setTimeout(()=>{region.hidden=true},2200);
      }catch{
        if(!this.el.open)return;
        region.textContent='複製星球與地點連結';
        const url=document.createElement('input');
        url.type='text';url.readOnly=true;url.value=target.href;
        url.setAttribute('aria-label','星球與地點連結');
        region.append(url);region.hidden=false;
        url.focus();url.select();
      }
      region.hidden=false;
    }
    configure(){
      const {find,control:c,lesson}=this;
      find('name').textContent=c.name;
      const slide=find('slide'),pads=find('steps');
      this.pads=[];
      if(c.kind==='scale'){
        slide.setAttribute('aria-label',c.name);
        slide.max=c.values.length-1;
        slide.oninput=()=>this.choose(c.values[slide.valueAsNumber],true);
        pads.hidden=true;
      }else{
        slide.hidden=true;find('value').hidden=true;
        this.pads=Array.from(c.a,(_,i)=>{
          const el=document.createElement('button');
          el.type='button';
          el.onclick=()=>{
            const cells=Array.from(this.target);
            cells[i]=lesson.id==='hiphop'?String((Number(cells[i])%4)+1):cells[i]==='1'?'0':'1';
            this.choose(cells.join(''),true);
          };
          pads.append(el);
          return el;
        });
      }
    }
    progress(){
      const {find,lesson}=this;
      const saved=earned(lesson.id);
      const label=find('stars');
      label.classList.toggle('is-gold',saved);
      label.querySelector('span').textContent=pad(count())+' / 21';
      label.setAttribute('aria-label','已收集 '+count()+' 枚聽辨星章，共 21 枚');
    }
    practice(){
      const {find,lesson}=this;
      this.mode='practice';
      this.el.classList.remove('ear-blind','ear-solved');
      this.progress();
      find('task').textContent=this.mission;
      find('mode').textContent='試奏　/　'+topics[lesson.id];
      find('next').hidden=true;
      find('studio').hidden=false;find('save').hidden=false;
      find('practice').hidden=false;
      this.beats.reset();
      find('response').textContent='';
      find('note').textContent=lesson.explain;
      find('return').hidden=true;
      find('test').querySelector('span').textContent=earned(lesson.id)?'再次挑戰':'聽辨挑戰';
      this.choices.forEach(button=>button.classList.remove('is-wrong','is-right'));
      this.choose(this.target,false);
    }
    choose(value,adjusting){
      if(this.mode!=='practice')return;
      const {find,lesson,control:c,transport}=this;
      this.target=value;
      for(const [i,v] of [c.a,c.b].entries())this.choices[i].setAttribute('aria-pressed',v===value);
      if(c.kind==='scale'){
        const slide=find('slide');
        slide.value=c.values.indexOf(value);
        slide.style.setProperty('--at',100*slide.valueAsNumber/Number(slide.max)+'%');
        slide.setAttribute('aria-valuetext',c.format(value));
        find('value').textContent=c.format(value);
      }else{
        this.pads.forEach((el,i)=>{
          if(lesson.id==='hiphop'){
            el.textContent=value[i];el.dataset.cell=value[i];
            el.setAttribute('aria-label','第 '+(i+1)+' 拍用第 '+value[i]+' 格，點選換切片');
          }else{
            el.textContent=String(i+1);
            el.setAttribute('aria-pressed',value[i]==='1');
            el.setAttribute('aria-label',c.name+' 第 '+(i+1)+' 格');
          }
        });
      }
      if(!adjusting){
        transport.resume();transport.wanted=true;
        transport.select(value);
      }else transport.adjust(value);
    }
    busy(on){
      this.waiting=on;
      this.el.classList.toggle('ear-wait',on);
      for(const choice of this.choices)choice.disabled=on&&this.mode==='quiz';
      this.find('save').disabled=on||this.mode!=='practice';
      this.find('test').disabled=on||this.mode==='quiz';
      if(on)this.find('caption-text').textContent='準備聲音中…';
    }
    ready(take){
      this.busy(false);
      this.find('error').hidden=true;
      if(this.mode==='practice')this.atlas.studyValue=take.value;
      this.chart.update(take,this.mode==='quiz');
      this.sync();
      this.draw();
    }
    error(){
      this.busy(false);this.find('error').hidden=false;
      this.find('test').disabled=true;
      this.find('save').disabled=true;
      this.find('caption-text').textContent='試聽暫停';
      this.transport.wanted=false;
      this.transport.stop();
      this.transport.take=null;
      this.chart.update(null,this.mode==='quiz');
      this.sync();this.draw();
    }
    sync(){
      const {transport:t,find,mode}=this;
      this.beats.sync();
      const running=t.wanted&&!document.hidden;
      const toggle=find('play');
      toggle.innerHTML=running?pause:play;
      toggle.setAttribute('aria-label',running?'暫停練習':'播放練習');
      if(!this.waiting&&find('error').hidden){
        const v=t.take?.value,c=this.control;
        const marker=v===c.a?'A':v===c.b?'B':'自訂';
        find('caption-text').textContent=mode==='quiz'?'隱藏版本　·　聽辨中':marker+'　·　原創合成練習';
      }
    }
    toggle(){
      const t=this.transport;
      if(t.playing||t.wanted&&this.waiting)t.pause();else t.play();
    }
    quiz(){
      if(this.waiting||this.mode==='quiz')return;
      const {find,lesson,transport:t,control:c}=this;
      this.mode='quiz';
      this.guess=Math.random()<.5?0:1;
      this.el.classList.add('ear-blind');this.el.classList.remove('ear-solved');
      find('next').hidden=true;
      find('studio').hidden=true;find('save').hidden=true;find('return').hidden=false;
      find('practice').hidden=true;
      this.beats.sync();
      find('test').querySelector('span').textContent='請選 A 或 B';
      find('mode').textContent='聽辨挑戰　/　'+topics[lesson.id];
      find('task').textContent='正在播放哪一種？'+lesson.question;
      find('note').textContent='聽到有把握再選。可以暫停、重播，或拖動進度條比較前後。';
      find('response').textContent='';
      this.choices.forEach(b=>{b.removeAttribute('aria-pressed');b.classList.remove('is-wrong','is-right')});
      this.pads.forEach(el=>el.removeAttribute('aria-pressed'));
      this.chart.update(null,true);
      this.draw();
      this.find('caption-text').textContent='隱藏版本';
      t.resume();t.stop();t.loop=null;t.wanted=true;
      t.select(this.guess===0?c.a:c.b,(pickup[lesson.id]||0)*60/lesson.bpm);
      find('play').focus({preventScroll:true});
    }
    answer(i){
      const {find,mode,lesson,transport:t,control:c}=this;
      if(mode==='solved'){this.target=i?c.b:c.a;this.practice();return}
      if(mode==='practice'){this.choose(i?c.b:c.a,false);return}
      if(this.waiting)return;
      if(!volume||!t.take||t.take.value!==(this.guess?c.b:c.a)){
        find('response').textContent='先開啟聲音，聽一小段再選。';
        return;
      }
      if(this.guess!==i){
        find('response').textContent='再聽一次，還是同一段。';
        find('note').textContent=lesson.explain;
        this.choices[i].classList.add('is-wrong');
        t.play((pickup[lesson.id]||0)*60/lesson.bpm);
        return;
      }
      this.mode='solved';
      this.el.classList.remove('ear-blind');this.el.classList.add('ear-solved');
      this.choices[i].classList.add('is-right');
      const first=!earned(lesson.id);
      find('response').textContent='答對了！'+lesson.labels[i]+(first?'　·　獲得'+lesson.name+'星章':'');
      find('note').textContent=EarGuide[lesson.id][6];
      find('next').hidden=false;
      find('test').querySelector('span').textContent='再來一題';
      find('test').disabled=false;
      award(lesson.id);this.progress();this.chart.update(t.take,false);this.sync();this.draw();
      if(this.el.scrollHeight>this.el.clientHeight)find('next').scrollIntoView({block:'nearest'});
    }
    draw(){
      cancelAnimationFrame(this.raf);
      if(!this.el.open||document.hidden)return;
      const {find,transport:t,lesson}=this;
      const sec=t.position,beat=sec*lesson.beats/lesson.duration,percent=sec/lesson.duration;
      const bar=t.loop===null?-1:Math.round(t.loop/t.span);
      if(this.bar!==bar){
        this.bar=bar;
        const seek=find('seek');
        seek.style.setProperty('--from',bar<0?'0%':100*bar*4/lesson.beats+'%');
        seek.style.setProperty('--to',bar<0?'0%':100*(bar+1)*4/lesson.beats+'%');
        find('again').setAttribute('aria-label',bar<0?'從頭播放':'從這四拍的開頭播放');
      }
      this.chart.render(beat);
      this.orbit?.render(this.chart,beat);
      const second=Math.floor(sec);
      if(this.second!==second||this.shownBar!==bar){
        this.shownBar=bar;
        this.second=second;
        find('time').textContent=bar>=0?'第 '+(bar*4+1)+'–'+(bar*4+4)+' 拍':'0:'+pad(second)+' / 0:'+pad(Math.round(lesson.duration));
        find('seek').setAttribute('aria-valuetext',second+' 秒，共 '+Math.round(lesson.duration)+' 秒');
      }
      const seek=find('seek');
      const v=Math.round(percent*1000);
      if(seek.valueAsNumber!==v){seek.value=v;seek.style.setProperty('--at',v/10+'%')}
      if(this.pads.length){
        const cur=Math.min(this.pads.length-1,Math.floor(beat%4*this.pads.length/4));
        if(this.cur!==cur){
          this.cur=cur;this.pads.forEach((el,i)=>el.classList.toggle('is-now',cur===i));
        }
      }
      if(t.wanted||this.waiting)this.raf=requestAnimationFrame(()=>this.draw());
    }
    close(restore=true){
      if(!this.el.open)return;
      current=null;
      cancelAnimationFrame(this.raf);
      this.orbit?.dispose();
      this.transport.dispose();this.observer.abort();
      clearTimeout(this.copyTimer);
      this.el.close();this.el.remove();document.body.classList.remove('ear-open');
      if(this.city){
        if(restore&&this.atlas.studyValue!=null)this.city.sound.change(this.atlas.studyValue);
        this.city.study(false,restore);
      }
      else if(restore&&this.resumeChart&&this.atlas.el.open&&!document.hidden)CosmosAudio.play();
    }
  }
  window.MusicLab={
    wave,topics,earned,OrbitPlayer,
    open(atlas,city){
      if(!current&&MusicEtudes[atlas.world.id]&&!atlas.closing)current=new Desk(atlas,city);
    },
    release(owner){
      if(current&&(owner===current.city||owner===current.atlas))current.close(false);
    },
    get active(){return current}
  };
})();
