// Each pair shares a production. Sending a cue on one side changes the other.
(() => {
  const pad=n=>String(n).padStart(2,'0');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene=`
    <div class="panorama"><div class="vista"></div><div class="beam"></div></div>
    <canvas aria-hidden="true"></canvas>
    <header>
      <button class="leave">←　返回行星</button>
      <span class="local"></span>
      <button class="walk">下一站　→</button>
    </header>
    <div class="residents"></div>
    <section>
      <div class="activity">
        <small></small>
        <h2 id="visit-title"></h2>
        <p aria-live="polite"></p>
        <div class="cues"><button class="cue"></button><button class="cross"></button></div>
      </div>
      <div class="mix">
        <button class="score"></button>
        <div class="stems" aria-label="配器"></div>
        <button class="listen">進入音樂檔案　→</button>
      </div>
    </section>`;

  // Request the renderer only for a real walk. A failed request is retryable.
  let loading;
  function loadStreet(){
    if(window.MusicaStreet)return Promise.resolve(window.MusicaStreet);
    return loading??=new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src='city.bundle.js?v=9';
      const timer=setTimeout(()=>done(),12000);
      const done=()=>{
        clearTimeout(timer);
        script.onload=script.onerror=null;
        script.remove();
        if(window.MusicaStreet)resolve(window.MusicaStreet);
        else {loading=null;reject(Error('City renderer unavailable'));}
      };
      script.onload=script.onerror=done;
      document.head.append(script);
    });
  }

  class DistrictVisit {
    constructor(atlas) {
      this.atlas=atlas;
      this.cues=new Map();
      const el=this.el=document.createElement('dialog');
      el.className='visit';
      el.setAttribute('aria-labelledby','visit-title');
      el.innerHTML=scene;
      document.body.append(el);
      const find=this.find=s=>el.querySelector(s);
      find('.leave').onclick=()=>this.close();
      el.oncancel=e=>{e.preventDefault();this.close();};
      el.onkeydown=e=>{
        if(e.key==='Escape') {
          e.preventDefault();
          e.stopPropagation();
          if(!e.repeat){if(this.city)this.city.back();else this.close();}
        }
      };
      find('.listen').onclick=()=>{this.close();atlas.enter();};
      find('.walk').onclick=()=>this.move(1);
      find('.cross').onclick=()=>this.move(3);
      find('.score').onclick=()=>{
        if(Tides.playing) Tides.stop(); else this.play();
        this.sync();
      };
      find('.cue').onclick=()=>this.act();
      this.people=[0,1].map(i=>{
        const person=document.createElement('button');
        person.onclick=()=>this.observe(i);
        find('.residents').append(person);
        return person;
      });
      this.stems=Tides.names.map((name,i)=>{
        const stem=document.createElement('button');
        stem.textContent=name;
        stem.onclick=()=>{
          Tides.toggle(i);
          if(!Tides.playing)this.play();
          this.sync();
        };
        find('.stems').append(stem);
        return stem;
      });
      this.motes=Array.from({length:96},()=>[Math.random(),Math.random(),.2+Math.random()]);
      document.addEventListener('visibilitychange',()=>{if(el.open)this.sync();});
    }
    open() {
      CosmosAudio.pause();
      PlanetRenderer.stop();
      this.el.showModal();
      this.show();
      this.clock=setInterval(()=>this.tick(),1000);
      const walk=this.walk={};
      this.el.classList.add('arriving');
      this.find('.local').textContent='正在走進城市…';
      const fallback=error=>{
        if(this.walk!==walk)return;
        console.warn('Using the illustrated visit.',error);
        this.stopCity();
        this.tick();
        if(!reduced)this.drift();
      };
      // The back button always works. A stalled download must never trap the visitor.
      loadStreet().then(Street=>{
        if(this.walk!==walk)return;
        this.startCity=requestAnimationFrame(()=>{
          if(this.walk!==walk)return;
          try{
            this.city=new Street(this);
            this.city.start();
            this.el.classList.remove('arriving');
          }catch(error){fallback(error);}
        });
      },fallback);
    }
    stopCity(){
      this.walk=null;
      this.el.classList.remove('arriving');
      this.city?.destroy();
      this.city=null;
    }
    move(delta,walking=false) {
      const atlas=this.atlas;
      atlas.select((atlas.active+delta)%6);
      atlas.project(atlas.coords[atlas.active][0]);
      this.show();
      if(!walking)this.city?.land(atlas.active);
    }
    show(){
      const {world,active:i,index,kind}=this.atlas, branch=i%3;
      const {el,find}=this;
      const site=this.site=districtFor(world.id,i);
      this.key=world.id+branch;
      this.shift=[-2,0,3,-4,2,5,-1][index]+branch;
      this.tempo={art:68,pop:88,media:76}[kind]+branch*3;
      this.minuteOffset=index*103;
      this.pattern=(index+branch+(i>=3?2:0))%5;
      this.feature=[2,0,4,1,3][this.pattern];
      if(world.id==='film')this.feature=[1,2,3][branch];
      el.style.setProperty('--painting',site.painting);
      el.style.setProperty('--scene-y',branch*50+'%');
      el.classList.toggle('far-side',i>=3);
      el.classList.toggle('projector',world.id==='film' && branch===1);
      find('.activity small').textContent=world.name+'   /   '+pad(i+1)+'　'+(i>=3?'幕後':'現場');
      find('h2').textContent=site.name;
      find('.cross').textContent='往'+site.neighbour+'　↗';
      this.people.forEach((p,j)=>{
        p.textContent=site.roles[j];
        p.style.left=(j?72+this.pattern*2:19+this.pattern*3)+'%';
        p.style.top=(j?32+this.pattern*2:44-this.pattern*2)+'%';
      });
      const prior=this.cues.get(this.key);
      const cued=prior?.name===site.name;
      el.classList.toggle('lit',!!prior);
      Tides.enabled.forEach((_,lane)=>{
        Tides.enabled[lane]=lane===this.feature?cued:lane!==((this.feature+2)%5);
      });
      find('.cue').textContent=(cued?'再次':'')+site.action;
      this.tick();
      this.observe(0);
      if(prior) {
        find('p').textContent=cued?site.result:prior.name+'傳來了訊號。'+prior.result;
      }
      if(Tides.playing)this.play();
      this.sync();
      if(!reduced)find('.vista').animate([{opacity:.22},{opacity:1}],{duration:460});
    }
    tick(){
      // One local minute per ten seconds, synchronized across a planet.
      const n=Math.floor(Date.now()/10000)+this.minuteOffset;
      if(!this.el.classList.contains('arriving'))this.find('.local').textContent='星球時刻　'+pad(Math.floor(n/60)%24)+':'+pad(n%60);
      if(Date.now()-this.lastLook>=11000) this.observe(1-this.resident);
    }
    observe(i) {
      this.lastLook=Date.now();
      this.resident=i;
      this.people.forEach((p,j)=>p.setAttribute('aria-pressed',i===j));
      const {roles,work,neighbour}=this.site;
      this.find('p').textContent=(i?neighbour+'的':'')+roles[i]+work[i]+'。';
    }
    act(){
      const {el,find,feature}=this;
      this.lastLook=Date.now();
      this.cues.set(this.key,this.site);
      el.classList.add('lit');
      find('p').textContent=this.site.result;
      find('.cue').textContent='再次'+this.site.action;
      this.city?.join(this.atlas.active);
      Tides.enabled[feature]=true;
      this.play(true);
      this.sync();
      if(!reduced) find('.beam').animate([{opacity:.06},{opacity:1,offset:.33},{opacity:.62}],{duration:1400});
    }
    play(cue=false) {
      const bar=cue?4+(this.pattern%4):this.pattern*2;
      Tides.play(this.shift,this.tempo,bar);
      if(cue) Tides.signal(this.feature,this.atlas.active>=3,bar);
    }
    sync(){
      this.find('.score').textContent=(Tides.playing?'Ⅱ　停止':'▷　聆聽')+'《潮汐之間》';
      this.stems.forEach((s,j)=>s.setAttribute('aria-pressed',Tides.enabled[j]));
    }
    drift(){
      const canvas=this.find('canvas'),ctx=canvas.getContext('2d');
      let last=0;
      const draw=now=>{
        this.frame=requestAnimationFrame(draw);
        if(now-last<40 || document.hidden || (this.city&&!this.city.reading))return;
        last=now;
        const w=Math.min(1920,innerWidth),h=Math.round(innerHeight*w/innerWidth);
        if(canvas.width!==w || canvas.height!==h){canvas.width=w;canvas.height=h;}
        ctx.clearRect(0,0,w,h);
        const t=now*.001;
        ctx.fillStyle='#ffe2a6';
        for(const [x,y,z] of this.motes){
          const px=((x+t*z*.006)%1)*w+Math.cos(t*.33+z*10)*16;
          const py=((y+1-t*z*.017)%1+1)%1*h;
          ctx.globalAlpha=(.23+.2*Math.sin(t*z+x*19))*z;
          ctx.beginPath();
          ctx.arc(px,py,z*1.9,0,Math.PI*2);
          ctx.fill();
        }
      };
      this.frame=requestAnimationFrame(draw);
    }
    close(){
      cancelAnimationFrame(this.startCity);
      this.stopCity();
      clearInterval(this.clock);
      cancelAnimationFrame(this.frame);
      Tides.stop();
      const a=this.atlas;
      PlanetRenderer.show(a.world,a.sphere);
      a.project(a.angle);
      this.el.close();
      if(a.nodes[a.active].hidden)a.project(a.coords[a.active][0]);
      a.stops[a.active].focus({preventScroll:true});
    }
  }
  window.DistrictVisit=DistrictVisit;
})();
