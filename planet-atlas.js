(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const icons = [
    'M3 20h18M5 19V9l4-4v14M15 19V5l4 4v10M9 11l3-3 3 3M12 19v-5M12 2v4M10 4h4',
    'M2 19h20M4 19V9h16v10M2 9l10-6 10 6M8 10v9m4-9v9m4-9v9',
    'M3 20h18M5 20V8l3-4 3 4v12M13 20V8l3-4 3 4v12M8 12v2m8-2v2',
    'M5 18v-4l12-3v4M5 14V6l12-3v8M5 18a3 2 0 1 1-3-2h3m12-1a3 2 0 1 1-3-2h3',
    'M3 9v6m4-9v12m5-16v20m5-15v10m4-8v6',
    'M12 3a9 9 0 1 0 .01 0M12 9a3 3 0 1 0 .01 0M5 12a7 7 0 0 1 7-7m7 7a7 7 0 0 1-7 7',
    'M3 5h18v14H3zM10 9l5 3-5 3z',
    'M8 8a6 6 0 0 0 0 8m8 0a6 6 0 0 0 0-8M5 5a10 10 0 0 0 0 14m14 0a10 10 0 0 0 0-14M12 10a2 2 0 1 0 .01 0',
    'M3 5h18v14H3zM6 15h12M7 10a2 2 0 1 0 .01-4M17 10a2 2 0 1 0 .01-4M7 18l1-3m8 0 1 3'
  ];
  const TAU=Math.PI*2;
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const rad=degrees=>degrees*Math.PI/180;
  const template=`
    <div class="atlas-sky" aria-hidden="true"></div>
    <header class="atlas-head">
      <button class="atlas-back" type="button"><span>←</span> 返回星圖</button>
      <div class="atlas-count"></div>
      <nav aria-label="切換行星">
        <button type="button" aria-label="上一顆行星">←</button>
        <button type="button" aria-label="下一顆行星">→</button>
      </nav>
    </header>
    <div class="atlas-body">
      <div class="atlas-map">
        <div class="atlas-title"><small></small><h2 id="atlas-title"></h2><p></p></div>
        <div class="atlas-globe">
          <div class="atlas-sphere" aria-hidden="true"></div>
          <div class="atlas-nodes" role="group" aria-label="地表節點"></div>
        </div>
        <div class="atlas-compass"><small>拖曳旋轉 · 360°</small>
          <button type="button" aria-label="前一個地點">‹</button>
          <div class="atlas-stops"></div>
          <button type="button" aria-label="下一個地點">›</button>
          <button type="button" class="atlas-flip">轉到背面 ↻</button>
        </div>
      </div>
      <section class="atlas-place" aria-labelledby="place-title">
        <button class="place-window" type="button" aria-label="走進現場"><span class="place-art" aria-hidden="true"></span><span class="on-air"></span></button>
        <div class="place-copy" aria-live="polite">
          <small class="place-index"></small>
          <h3 id="place-title"></h3>
          <p></p>
        </div>
        <div class="atlas-audio"><div data-world-audio></div></div>
        <div class="atlas-actions">
          <button type="button" class="atlas-ear" aria-haspopup="dialog" aria-keyshortcuts="L" title="開啟聽辨室（L）"></button>
          <button type="button" class="atlas-visit"><span></span><i>↗</i></button>
        </div>
        <button type="button" class="atlas-enter"><span></span><i>→</i></button>
      </section>
    </div>`;

  class PlanetAtlas {
    constructor(kind,worlds,openWorld) {
      this.kind=kind;
      this.worlds=worlds;
      this.openWorld=openWorld;
      this.el=document.createElement('dialog');
      this.el.className='atlas';
      this.el.setAttribute('aria-labelledby','atlas-title');
      this.el.innerHTML=template;
      document.body.append(this.el);
      this.find=s=>this.el.querySelector(s);
      this.globe=this.find('.atlas-globe');
      this.sphere=this.find('.atlas-sphere');
      this.nav=this.find('.atlas-nodes');
      this.sites=this.find('.atlas-stops');
      this.buttons=[...document.querySelectorAll('.planets .planet')];
      this.buttons.forEach((button,i)=>{
        const world=worlds[i];
        button.style.setProperty('--globe','url("assets/planets/'+world.id+'.webp")');
        button.setAttribute('aria-haspopup','dialog');
        button.dataset.ring=world.planet.ring;
      });
      this.district=new DistrictVisit(this);
      this.preview=new MusicLab.OrbitPlayer(this);
      this.find('.atlas-ear').onclick=()=>{
        this.cancelFlight();
        MusicLab.open(this);
      };
      const markProgress=()=>{
        let total=0;
        this.buttons.forEach((button,i)=>{
          const world=this.worlds[i],done=MusicLab.earned(world.id);
          total+=Number(done);
          button.classList.toggle('has-ear-star',done);
          button.setAttribute('aria-label',world.name+' · '+world.years+'，探索六個地點，試奏'+MusicLab.topics[world.id]+(done?'，聽辨已完成':''));
        });
        const count=document.querySelector('[data-star-count]');
        if(count)count.textContent=total+'/7';
        this.listenButton();
      };
      markProgress();
      document.addEventListener('musica:stamp',markProgress);
      window.addEventListener('pageshow',markProgress);
      window.addEventListener('storage',markProgress);
      this.find('.atlas-back').onclick=()=>this.close();
      const [prev,next]=this.el.querySelectorAll('nav button');
      prev.onclick=()=>this.switch(-1);
      next.onclick=()=>this.switch(1);
      this.find('.atlas-enter').onclick=()=>this.enter();
      this.find('.atlas-visit').onclick=this.find('.place-window').onclick=()=>this.visit();
      const [left,right,flip]=this.el.querySelectorAll('.atlas-compass > button');
      left.onclick=()=>this.seek(this.active-1);
      right.onclick=()=>this.seek(this.active+1);
      flip.onclick=()=>this.seek(this.active+3);
      this.el.oncancel=e=>{e.preventDefault(); this.close();};
      this.el.onkeydown=e=>{
        if (e.key==='Escape') {
          e.preventDefault();
          if(!e.repeat) this.close();
          return;
        }
        if(e.target.closest('.atlas-audio')) return;
        if(e.code==='KeyL'&&!e.isComposing&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
          if(!e.repeat&&!this.closing)this.find('.atlas-ear').click();
          e.preventDefault();return;
        }
        const dir={ArrowRight:1,ArrowLeft:-1,ArrowDown:1,ArrowUp:-1}[e.key];
        if (!dir) return;
        e.preventDefault();
        if(e.key==='ArrowDown'||e.key==='ArrowUp') this.switch(dir);
        else this.seek(this.active+dir);
      };
      this.bindRotation();
      const params=new URLSearchParams(location.search);
      const destination=this.worlds.findIndex(w=>w.id===params.get('planet'));
      if(destination!==-1){
        const number=Number(params.get('site'));
        const site=Number.isInteger(number)&&number>=1&&number<=6?number-1:0;
        // Wait for the universe’s intro controls.
        // Arrival is silent. Only a gesture on the planet starts a practice.
        const arrive=()=>{
          if(this.el.open)return;
          if(!document.body.classList.contains('is-ready'))document.querySelector('.intro__skip')?.click();
          this.open(destination,site);
        };
        if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',arrive,{once:true});
        else requestAnimationFrame(arrive);
      }
    }

    bindRotation() {
      const g=this.globe;
      g.onpointerdown=e=>{
        if (this.closing || this.drag || e.button!==0) return;
        cancelAnimationFrame(this.spin);
        this.spin=0;
        this.drag={id:e.pointerId,x:e.clientX,angle:this.angle,moved:false};
      };
      g.onpointermove=e=>{
        const drag=this.drag;
        if(!drag || e.pointerId!==drag.id) return;
        const dx=e.clientX-drag.x;
        if(!drag.moved && Math.abs(dx)<5) return;
        if(!drag.moved) {
          g.setPointerCapture(e.pointerId);
          g.classList.add('dragging');
          drag.moved=true;
        }
        this.project(drag.angle-dx*Math.PI/g.clientWidth,true);
      };
      const end=e=>{
        if(!this.drag || e.pointerId!==this.drag.id) return;
        if(this.drag.moved) this.suppressClick=performance.now()+100;
        this.drag=null;
        g.classList.remove('dragging');
      };
      window.addEventListener('pointerup',end);
      window.addEventListener('pointercancel',end);
      g.onlostpointercapture=end;
    }

    // Invert the shader's axial tilt, then project only the front hemisphere.
    point(lon,lat) {
      const angle=lon-this.angle;
      const x=Math.cos(lat)*Math.sin(angle), y=Math.sin(lat);
      return [50+49*(x*this.cos+y*this.sin),50+49*(x*this.sin-y*this.cos),Math.cos(lat)*Math.cos(angle)];
    }
    project(angle,choose=false) {
      this.angle=angle;
      PlanetRenderer.rotate(angle/TAU);
      let nearest=0, distance=Infinity, path='',visible=false;
      this.coords.forEach(([lon,lat],i)=>{
        const [x,y,z]=this.point(lon,lat);
        const button=this.nodes[i];
        button.hidden=z<.14;
        if (!button.hidden) {
          button.style.left=x+'%';
          button.style.top=y+'%';
          button.style.opacity=Math.min(1,(z-.14)*5);
          button.classList.toggle('north',y>69);
        }
        const d=Math.abs(wrap(lon-angle));
        if(d<distance){distance=d;nearest=i;}
        const [toLon,toLat]=this.coords[(i+1)%6];
        for(let j=0;j<20;j++){
          const u=j/20;
          const [px,py,depth]=this.point(lon+wrap(toLon-lon)*u,lat+(toLat-lat)*u+.08*Math.sin(u*Math.PI));
          if(depth>.04) path+=(visible?'L':'M')+px.toFixed(2)+' '+py.toFixed(2);
          visible=depth>.04;
        }
      });
      this.nav.querySelectorAll('path.route').forEach(line=>line.setAttribute('d',path));
      if(choose) this.select(nearest);
    }

    seek(index) {
      if(this.closing) return;
      const i=(index+6)%6;
      this.select(i);
      cancelAnimationFrame(this.spin);
      const from=this.angle, change=wrap(this.coords[i][0]-from);
      if(reduced.matches) return this.project(from+change);
      const start=performance.now();
      const step=now=>{
        const t=Math.min(1,(now-start)/650);
        this.project(from+change*t*t*(3-2*t));
        this.spin=t<1 ? requestAnimationFrame(step) : 0;
      };
      this.spin=requestAnimationFrame(step);
    }

    open(index,branch=0,returning=false) {
      this.title=document.title;
      this.el.showModal();
      this.el.inert=false;
      this.closing=false;
      document.body.classList.add('in-orbit');
      this.display(index,branch,returning);
      if(returning) {
        this.stops[branch].focus({preventScroll:true});
      } else if(!reduced.matches) {
        this.el.classList.add('awaiting-map');
        this.playPassage(index,1450);
      }
    }

    // Swap views behind the opaque part of the passage. The map is always
    // laid out at its final size, including when changing planets in orbit.
    playPassage(index,duration) {
      const world=this.worlds[index];
      this.destination=index;
      this.transit=Passage.launch({...world,color:world.accent,parent:this.el,duration,
        update:t=>{
          if(t>=.5 && this.destination!=null){
            if(index!==this.index) this.display(index,0);
            this.destination=null;
            this.el.classList.remove('awaiting-map');
          }
          if(t===1) this.transit=null;
        }
      });
    }

    async returnToChart() {
      const globe=this.globe;
      const planet=this.buttons[this.index];
      const small=planet.querySelector('.planet__float').getBoundingClientRect();
      const large=globe.getBoundingClientRect();
      const dx=small.x+small.width/2-large.x-large.width/2;
      const dy=small.y+small.height/2-large.y-large.height/2;
      // Include the map's CSS translation in both keyframes.
      const base=getComputedStyle(globe).transform;
      const duration=710;
      const options={duration,easing:'cubic-bezier(.22,.68,.2,1)',fill:'both'};
      const anim=globe.animate([
        {transform:base},
        {transform:(base==='none'?'':base+' ')+'translate('+dx+'px,'+dy+'px) scale('+small.width/large.width+')'}
      ],options);
      const items=[...this.el.querySelectorAll('.atlas-nodes,.atlas-head,.atlas-place,.atlas-title,.atlas-compass')];
      const fade=[{opacity:1},{opacity:0}];
      this.moves=[anim,this.find('.atlas-sky').animate(fade,options),
        ...items.map(el=>el.animate(fade,{duration:160,fill:'both'}))];
      planet.classList.add('landing');
      document.body.classList.add('returning-chart');
      const start=performance.now(), turn=wrap(this.angle);
      const unwind=now=>{
        const t=Math.min(1,(now-start)/duration);
        PlanetRenderer.rotate(turn*(1-t)/TAU);
        if(t<1)this.unwind=requestAnimationFrame(unwind);
      };
      this.unwind=requestAnimationFrame(unwind);
      try { await anim.finished; } catch { return; }
      this.cancelFlight();
      this.finishClose();
    }

    cancelFlight() {
      this.transit?.cancel();
      this.transit=null;
      this.destination=null;
      this.el.classList.remove('awaiting-map');
      cancelAnimationFrame(this.unwind);
      this.moves?.forEach(a=>a.cancel());
      this.moves=null;
    }

    switch(delta) {
      if(this.closing) return;
      const index=((this.destination??this.index)+delta+this.worlds.length)%this.worlds.length;
      this.cancelFlight();
      if(reduced.matches) this.display(index,0);
      else this.playPassage(index,960);
    }

    display(index,site,returning=false) {
      if(this.index!==index)this.studyValue=undefined;
      this.preview.pause(index);
      this.studyValue=this.preview.transport?.value??this.studyValue;
      cancelAnimationFrame(this.spin);
      this.spin=0;
      const savedAngle=returning && this.index===index && this.active===site ? this.angle : null;
      this.index=index;
      const world=this.world=this.worlds[index];
      this.el.scrollTop=0;
      this.el.style.setProperty('--tone',world.accent);
      this.el.style.setProperty('--globe',this.buttons[index].style.getPropertyValue('--globe'));
      this.globe.dataset.ring=world.planet.ring;
      document.title=world.name+' · 行星地圖';
      this.find('.atlas-count').textContent='PLANET  '+world.idx+'  /  07';
      this.find('.atlas-title small').textContent=world.en;
      this.find('.atlas-title h2').textContent=world.name;
      this.find('.atlas-title p').textContent=world.years;
      PlanetRenderer.show(world,this.sphere);
      this.listenButton();
      this.makeNodes();
      this.project(savedAngle??(site>=3?Math.PI:0));
      if(this.nodes[site].hidden) this.project(this.coords[site][0]);
      const stage=this.find('.atlas-audio');
      CosmosAudio.mount({root:this.el,stage,tracks:world.tracks,universe:this.kind,style:this.kind,
        planet:world.id,index:site%3,accent:world.accent,secondary:world.planet.c1});
      this.active=-1;
      this.select(site);
    }
    listenButton(){
      if(!this.world)return;
      const id=this.world.id,button=this.find('.atlas-ear');
      const done=MusicLab.earned(id);
      button.innerHTML=MusicLab.wave+'<span>試奏 · '+MusicLab.topics[id]+'</span>'+(done?'<i class="stamp" aria-hidden="true">✦</i>':'');
      button.setAttribute('aria-label','試奏'+MusicLab.topics[id]+'，開啟聽辨室'+(done?'，已獲星章':''));
    }
    makeNodes() {
      const tilt=PlanetRenderer.tilt(this.world.id);
      this.cos=Math.cos(tilt);
      this.sin=Math.sin(tilt);
      this.walks=PlanetAtlas.distances(this.world.id);
      this.coords=[-48,0,48,132,180,228].map((lon,i)=>[rad(lon),rad([3,27,-16,9,-24,19][i]+3*Math.sin(i+this.index))]);
      this.nav.innerHTML='<svg aria-hidden="true" viewBox="0 0 100 100"><path class="route"/><path class="route"/></svg>';
      this.sites.replaceChildren();
      const offset={art:0,pop:3,media:6}[this.kind];
      const button=(parent,label,html)=>{
        const el=document.createElement('button');
        el.type='button';
        el.setAttribute('aria-label',label);
        el.innerHTML=html;
        parent.append(el);
        return el;
      };
      this.stops=[];
      this.nodes=this.coords.map((_,i)=>{
        const {name}=districtFor(this.world.id,i);
        const stop=button(this.sites,'定位'+name,'0'+(i+1));
        stop.onclick=()=>this.seek(i);
        this.stops.push(stop);
        const node=button(this.nav,'走進'+name,'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i%3+offset]+'"/></svg><span>'+name+'</span>');
        node.className='atlas-node';
        const preview=()=>{
          if(!this.drag && !this.spin && !this.transit && !this.moves && !this.closing && !this.district.el.open) this.select(i);
        };
        node.onpointerenter=e=>{ if(e.pointerType==='mouse') preview(); };
        node.onfocus=preview;
        node.onclick=()=>{
          if(performance.now()<this.suppressClick || this.closing) return;
          this.select(i);
          this.visit();
        };
        return node;
      });
    }

    select(i) {
      if(i===this.active) return;
      const from=this.active;
      this.active=i;
      this.nodes.forEach((node,j)=>{
        for(const el of [node,this.stops[j]]) el.setAttribute('aria-pressed',String(i===j));
      });
      const site=districtFor(this.world.id,i);
      this.el.style.setProperty('--painting',site.painting);
      this.el.style.setProperty('--scene-y',(i%3)*50+'%');
      this.el.classList.toggle('far-side',i>=3);
      this.find('.place-index').textContent='SITE  0'+(i+1)+'  /  '+this.world.branches[i%3].title;
      if(this.walks){
        const j=from>=0?from:(i+1)%6;
        const source=districtFor(this.world.id,j).name;
        this.find('.place-index').textContent='0'+(i+1)+'　/　'+(from>=0?'從':'至')+source+'　步行 '+this.walks[i][j]+' m';
        this.nodes.forEach((node,n)=>{
          const label=districtFor(this.world.id,n).name+(i===n?'':'　步行 '+this.walks[i][n]+' m');
          node.setAttribute('aria-label','走進'+label);
          this.stops[n].title=label;
          const title=node.querySelector('span');
          if(n===i)delete title.dataset.metres;else title.dataset.metres=this.walks[i][n]+' m';
        });
      }
      this.find('#place-title').textContent=site.name;
      this.find('.place-copy p').textContent=site.story;
      this.find('.on-air').textContent=site.roles[0]+site.work[0];
      this.find('.atlas-visit span').textContent='漫步城市';
      this.find('.atlas-enter span').textContent='探索'+this.world.worldName+'的音樂';
      this.find('.atlas-flip').textContent=(i>=3?'轉到正面':'轉到背面')+' ↻';
      if(!reduced.matches) this.find('.place-art').animate([{opacity:.45},{opacity:1}],{duration:260});
      if(!CosmosAudio.playing) CosmosAudio.setTrack(i%3);
    }

    visit(){
      if(this.closing) return;
      this.cancelFlight();
      cancelAnimationFrame(this.spin);
      this.spin=0;
      this.preview.release();
      this.district.open();
    }

    close(entering=false) {
      MusicLab.release(this);
      if(this.closing || !this.el.open) return;
      this.cancelFlight();
      cancelAnimationFrame(this.spin);
      this.drag=null;
      this.globe.classList.remove('dragging');
      if(!entering) CosmosAudio.unmount();
      this.closing=true;
      this.el.inert=true;
      if(!reduced.matches && !entering) this.returnToChart();
      else this.finishClose();
    }

    finishClose() {
      PlanetRenderer.stop();
      this.el.close();
      this.el.inert=false;
      document.body.classList.remove('in-orbit','returning-chart');
      this.buttons[this.index].classList.remove('landing');
      document.title=this.title;
      this.buttons[this.index].focus({preventScroll:true});
      this.closing=false;
    }

    enter() {
      if(this.closing) return;
      this.preview.release();
      this.inRoom=true;
      this.close(true);
      this.openWorld(this.world.id,this.buttons[this.index],this.active%3);
    }

    resume(index,branch) {
      if(!this.inRoom) return false;
      this.inRoom=false;
      this.open(index,branch+(index===this.index && this.active>=3?3:0),true);
      return true;
    }
  }
  window.PlanetAtlas=PlanetAtlas;
})();
