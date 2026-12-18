(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const paths = [
    [[26,39],[59,25],[69,64]],
    [[30,28],[44,64],[76,43]],
    [[21,52],[54,31],[66,71]],
    [[31,65],[40,26],[76,49]]
  ];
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
  const template = `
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
        <p class="atlas-hint">懸停預覽地點　·　點選節點試聽</p>
      </div>
      <section class="atlas-place" aria-labelledby="place-title">
        <div class="place-window"><div class="place-art" aria-hidden="true"></div></div>
        <div class="place-copy" aria-live="polite">
          <small class="place-index"></small>
          <h3 id="place-title"></h3>
          <p></p>
        </div>
        <div class="atlas-audio"><div data-world-audio></div></div>
        <button type="button" class="atlas-enter"><span></span><i aria-hidden="true">↗</i></button>
      </section>
    </div>`;

  class PlanetAtlas {
    constructor(kind, worlds, openWorld) {
      this.kind = kind;
      document.documentElement.style.setProperty('--places','url("assets/places/'+kind+'.webp")');
      this.worlds = worlds;
      this.openWorld = openWorld;
      this.el = document.createElement('dialog');
      this.el.className = 'atlas';
      this.el.setAttribute('aria-labelledby','atlas-title');
      this.el.innerHTML = template;
      document.body.append(this.el);
      this.find = selector => this.el.querySelector(selector);
      this.globe = this.find('.atlas-globe');
      this.sphere = this.find('.atlas-sphere');
      this.nav = this.find('.atlas-nodes');
      this.buttons = [...document.querySelectorAll('.planets .planet')];
      this.buttons.forEach((button,i) => {
        const world = worlds[i];
        const texture = 'url("assets/planets/'+world.id+'.webp")';
        button.style.setProperty('--globe',texture);
        button.setAttribute('aria-label',world.name+' · '+world.years+'，探索三個地點');
        button.setAttribute('aria-haspopup','dialog');
        button.dataset.ring = world.planet.ring;
      });
      this.find('.atlas-back').onclick = () => this.close();
      const [prev,next] = this.el.querySelectorAll('nav button');
      prev.onclick = () => this.switch(-1);
      next.onclick = () => this.switch(1);
      this.find('.atlas-enter').onclick = () => this.enter();
      this.el.addEventListener('cancel',e => { e.preventDefault(); this.close(); });
      this.el.addEventListener('keydown',e => {
        if(e.key==='Escape') {
          e.preventDefault();
          if(!e.repeat) this.close();
          return;
        }
        if(e.target.closest('.atlas-audio')) return;
        const dir = {ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
        if (!dir) return;
        e.preventDefault();
        if (e.target.closest('.atlas-node')) this.nodes[(this.active+dir+3)%3].focus();
        else this.switch(dir);
      });
      this.globe.addEventListener('pointermove',e => {
        if (e.pointerType==='touch' || reduced) return;
        const box = this.globe.getBoundingClientRect();
        PlanetRenderer.aim(((e.clientX-box.left)/box.width-.5)*.042);
      });
      this.globe.onpointerleave = () => PlanetRenderer.aim(0);
    }

    open(index, branch=0, returning=false) {
      this.title = document.title;
      this.el.showModal();
      this.el.getAnimations({subtree:true}).forEach(animation => {
        if (!animation.animationName) animation.cancel();
      });
      document.body.classList.add('in-orbit');
      this.display(index,branch);
      if (returning) this.nodes[branch].focus({preventScroll:true});
      else if (!reduced) {
        const from = this.buttons[index].querySelector('.planet__float').getBoundingClientRect();
        const to = this.globe.getBoundingClientRect();
        const dx = from.x+from.width/2-to.x-to.width/2;
        const dy = from.y+from.height/2-to.y-to.height/2;
        this.globe.animate([
          {transform:'translate('+dx+'px,'+dy+'px) scale('+from.width/to.width+')'},
          {transform:getComputedStyle(this.globe).transform}
        ],{duration:950,easing:'cubic-bezier(.2,.7,.14,1)'});
        this.find('.atlas-sky').animate([{opacity:0},{opacity:1}],{duration:620});
        for (const item of this.el.querySelectorAll('.atlas-nodes,.atlas-head,.atlas-place,.atlas-title,.atlas-hint')) {
          item.animate([{opacity:0},{opacity:1}],{duration:370,delay:510,fill:'backwards'});
        }
      }
    }

    switch(delta) {
      this.display((this.index+delta+this.worlds.length)%this.worlds.length,0);
      if (!reduced) this.globe.animate([{opacity:.4,scale:.9},{opacity:1,scale:1}],{duration:420});
    }

    display(index,branch) {
      this.index = index;
      this.world = this.worlds[index];
      const world = this.world;
      this.el.scrollTop = 0;
      this.el.style.setProperty('--tone',world.accent);
      this.el.style.setProperty('--globe',this.buttons[index].style.getPropertyValue('--globe'));
      this.globe.dataset.ring = world.planet.ring;
      document.title = world.name+' · 行星地圖';
      this.find('.atlas-count').textContent = 'PLANET  '+world.idx+'  /  07';
      this.find('.atlas-title small').textContent = world.en;
      this.find('.atlas-title h2').textContent = world.name;
      this.find('.atlas-title p').textContent = world.years;
      this.el.style.setProperty('--place-y',(index*100/6)+'%');
      PlanetRenderer.show(world,this.sphere);
      this.makeNodes();
      const stage = this.find('.atlas-audio');
      CosmosAudio.mount({root:this.el,stage,tracks:world.tracks,universe:this.kind,style:this.kind,
        planet:world.id,index:branch,accent:world.accent,secondary:world.planet.c1});
      this.active = -1;
      this.select(branch);
    }

    makeNodes() {
      const coords = paths[this.index%paths.length];
      const route = coords.map(([x,y],i) => {
        if (!i) return 'M'+x+' '+y;
        const [a,b] = coords[i-1];
        return 'Q'+((x+a)/2+(y-b)*.21)+' '+((y+b)/2-(x-a)*.21)+' '+x+' '+y;
      }).join(' ');
      this.nav.innerHTML = '<svg aria-hidden="true" viewBox="0 0 100 100"><path d="'+route+'"/><path d="'+route+'"/></svg>';
      const offset = {art:0,pop:3,media:6}[this.kind];
      this.nodes = coords.map(([x,y],i) => {
        const button = document.createElement('button');
        const name = MusicaPlaces[this.world.id][i][0];
        button.type='button';
        button.className='atlas-node';
        button.style.left=x+'%';
        button.style.top=y+'%';
        button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[i+offset]+'"/></svg><span>'+name+'</span>';
        button.setAttribute('aria-label',name+'，試聽'+this.world.branches[i].title);
        button.onpointerenter = e => { if (e.pointerType==='mouse') this.select(i); };
        button.onfocus = () => this.select(i);
        button.onclick = () => {
          this.select(i);
          if (CosmosAudio.current!==this.world.tracks[i]) {
            CosmosAudio.setTrack(i);
            if (!CosmosAudio.playing) CosmosAudio.play();
          }
          else CosmosAudio.toggle();
        };
        this.nav.append(button);
        return button;
      });
    }

    select(i) {
      if (i===this.active) return;
      this.active = i;
      this.nodes.forEach((node,j) => node.setAttribute('aria-pressed',String(i===j)));
      const [name,description] = MusicaPlaces[this.world.id][i];
      const art = this.find('.place-art');
      art.style.setProperty('--place-x',(i*50)+'%');
      this.find('.place-index').textContent = 'SITE  0'+(i+1)+'   /   '+this.world.branches[i].title;
      this.find('#place-title').textContent = name;
      this.find('.place-copy p').textContent = description;
      this.find('.atlas-enter span').textContent = '進入'+this.world.worldName+'　·　深入探索';
      if (!reduced) art.animate([{opacity:.36},{opacity:1}],{duration:270});
      // Moving over another site previews the story without interrupting a playing track.
      if (!CosmosAudio.playing) CosmosAudio.setTrack(i);
    }

    close(entering = false) {
      PlanetRenderer.stop();
      if (!entering) CosmosAudio.unmount();
      this.el.close();
      document.body.classList.remove('in-orbit');
      document.title = this.title;
      this.buttons[this.index].focus({preventScroll:true});
    }

    enter() {
      this.inRoom = true;
      this.close(true);
      this.openWorld(this.world.id,this.buttons[this.index],this.active);
    }

    resume(index,branch) {
      if (!this.inRoom) return false;
      this.inRoom = false;
      this.open(index,branch,true);
      return true;
    }
  }
  window.PlanetAtlas = PlanetAtlas;
})();
