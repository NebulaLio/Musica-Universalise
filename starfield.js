// Three inclined particle systems share a camera. Geometry is in CSS pixels so
// projection of the orbital plane stays aligned with the accessible HTML chart.
(() => {
  'use strict';
  const TAU = Math.PI*2;
  const rand = Math.random;
  const normal = () => (rand()+rand()+rand()-1.5)*2;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const palettes = {
    art: ['#c3dfff','#ae95ff','#ffcb8d'],
    pop: ['#ffb0d0','#ff8386','#ffbd79'],
    media: ['#87edff','#76aaff','#63ffca']
  };

  function star(tint) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const c = sprite.getContext('2d');
    const glow = c.createRadialGradient(32,32,0,32,32,32);
    for(const [p,color] of [[0,'white'],[.09,'#fff'],[.16,tint],[.34,tint+'55'],[1,tint+'00']]) {
      glow.addColorStop(p,color);
    }
    c.fillStyle = glow;
    c.fillRect(0,0,64,64);
    return sprite;
  }

  class Starfield {
    // Project the backdrop and the accessible HTML orbits with the same bounds.
    geometry(w=innerWidth,h=innerHeight){
      const art=this.kind==='art';
      if(w>h&&h<=545)return {cx:w*.5,cy:h*.465,rx:w*.34,ry:h*.245};
      if(w<=760){
        const labels=h>=712;
        return {cx:w*.5,cy:h*(labels ? .59:.556),
          rx:Math.min(w*(art ? .33:.36),art?220:204),ry:Math.min(h*(art ? .21:.22),art?230:200)};
      }
      if(h>=w)return {cx:w*.5,cy:h*.56,rx:Math.min(w*.36,480),ry:Math.min(h*.2,280)};
      if(w<=1080)return {cx:w*.654,cy:h*.49,rx:w*.26,ry:Math.min(h*.264,w*.214)};
      return {cx:w*(art ? .64:.63),cy:h*.49,
        rx:Math.min(w*(art ? .285:.29),h*.57),ry:Math.min(h*(art ? .3:.29),w*.2)};
    }

    // The transfer already has its own overture. Keep the cinematic prologue
    // on replay, independent of the time required to load actual resources.
    arrivals(beforeReplay){
      const intro=document.querySelector('.intro'), skip=intro.querySelector('.intro__skip');
      const status=intro.querySelector('.intro__status');
      const bar=intro.querySelector('.intro__progress span');
      const chrome=document.querySelectorAll('.topbar,.stage,.nexus-return');
      const lines={
        art:['正在凝聚星塵','校準引力場','星圖已成形'],
        pop:['正在校準流行軌道','正在接收無線電波','環形星圖已成形'],
        media:['正在搜尋媒介訊號','正在解碼載體','訊號網絡已成形']
      }[this.kind];
      const duration=this.kind==='art'?3950:3750;
      let timers=[],progress;
      const stage=visible=>{
        document.body.classList.toggle('is-intro',!visible);
        document.body.classList.toggle('is-ready',visible);
        for(const el of chrome){
          el.inert=!visible;
          if(visible)el.removeAttribute('aria-hidden');
          else el.setAttribute('aria-hidden','true');
        }
        intro.classList.toggle('is-leaving',visible);
        intro.setAttribute('aria-hidden',String(visible));
        intro.inert=visible;
        this.paused=document.hidden;
      };
      const clear=()=>{
        timers.forEach(t=>clearTimeout(t));
        timers=[];
        progress?.cancel();
      };
      const arrive=(instant=false,focus=false)=>{
        clear();
        stage(true);
        this.skipReveal();
        bar.style.width='100%';
        if(instant)intro.style.visibility='hidden';
        else timers.push(setTimeout(()=>intro.style.visibility='hidden',1000));
        if(focus)document.querySelector('.planet')?.focus({preventScroll:true});
      };
      const start=()=>{
        if(reduced)return arrive(true,true);
        clear();
        this.resetReveal();
        stage(false);
        intro.style.visibility='visible';
        intro.classList.remove('is-running');
        void intro.offsetWidth;
        intro.classList.add('is-running');
        const caption=i=>status.lastChild.textContent=lines[i];
        caption(0);
        bar.style.width='0%';
        progress=bar.animate([{width:'0%'},{width:'100%'}],{duration:duration-250,easing:'ease-out',fill:'both'});
        timers.push(setTimeout(()=>caption(1),1200),setTimeout(()=>caption(2),2850),
          setTimeout(()=>arrive(false,true),duration));
        skip.focus({preventScroll:true});
      };
      skip.onclick=()=>{if(!intro.inert)arrive(false,true);};
      document.querySelector('[data-replay]').addEventListener('click',()=>{
        beforeReplay();
        start();
      });
      if(new URLSearchParams(location.search).has('intro')&&!reduced)start();
      else arrive(true);
    }
    constructor(canvas, kind) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.kind = kind;
      this.palette = palettes[kind];
      this.sprites = this.palette.map(star);
      this.nodes = [];
      this.paused = false;
      this.last = 0;
      this.time = 0;
      this.x = this.y = this.tx = this.ty = 0;
      this.nebula = new Image();
      this.nebula.onload = () => this.draw();
      this.nebula.src = 'assets/space/'+kind+'.webp';
      this.stars = Array.from({length:1600}, () => ({
        x:rand()*1.2-.1,y:rand()*1.2-.1,z:rand(),phase:rand()*TAU
      }));
      this.dust = Array.from({length:3600}, (_,i) => {
        const r = rand()**.86;
        return {
          r, a: i%2*Math.PI + r*4.6 + normal()*.14,
          w:normal(), h:normal(), color:i%3, size:rand(), phase:rand()*TAU
        };
      });
      this.resetReveal();
      this.resize();
      if (!reduced) {
        window.addEventListener('pointermove', event => {
          this.tx = event.clientX/innerWidth-.5;
          this.ty = event.clientY/innerHeight-.5;
        },{passive:true});
        requestAnimationFrame(this.frame);
      }
    }
    setNodes(nodes) {
      this.nodes = nodes;
      if (reduced) this.draw();
    }
    resetReveal() {
      this.fast = false;
      this.reveal = reduced ? 1 : 0;
    }
    skipReveal() { this.fast = true; }
    resize() {
      this.w = innerWidth;
      this.h = innerHeight;
      this.geo = this.geometry();
      this.small = this.w < 760;
      const ratio = Math.min(devicePixelRatio,1.6,Math.sqrt(5400000/(this.w*this.h)));
      this.canvas.width = Math.round(this.w*ratio);
      this.canvas.height = Math.round(this.h*ratio);
      this.ctx.setTransform(ratio,0,0,ratio,0,0);
      this.draw();
    }
    frame = now => {
      requestAnimationFrame(this.frame);
      if (this.paused || document.hidden || document.body.classList.contains('in-orbit')) return;
      if (now-this.last < 30) return;
      const dt = Math.min(60,now-this.last);
      this.last = now;
      this.reveal = Math.min(1,this.reveal+dt/(this.fast ? 350 : 3400));
      this.time += dt*.001;
      this.x += (this.tx-this.x)*.085;
      this.y += (this.ty-this.y)*.085;
      this.draw();
    };
    glow(x,y,size,color,alpha) {
      this.ctx.globalAlpha = Math.min(1,alpha);
      this.ctx.drawImage(this.sprites[color],x-size/2,y-size/2,size,size);
    }
    draw() {
      const c = this.ctx, {cx,cy,rx,ry} = this.geo;
      const t = this.time, p = this.reveal;
      c.clearRect(0,0,this.w,this.h);
      c.save();
      c.globalCompositeOperation = 'lighter';
      if(this.nebula.naturalWidth) {
        const width = Math.max(rx*4.65, this.w*1.27, this.h*.96);
        const height = Math.max(ry*4.25,this.h*1.12, this.w*.63);
        c.globalAlpha = .17+.42*p;
        c.drawImage(this.nebula,cx-width*.5+this.x*12,cy-height*.5+this.y*10,width,height);
        c.save();
        c.translate(cx-this.x*45,cy-this.y*35);
        c.rotate(Math.PI+.13*Math.sin(t*.058));
        c.globalAlpha = p*.11;
        c.drawImage(this.nebula,-width*.4,-height*.44,width*.8,height*.88);
        c.restore();
      }
      c.fillStyle = '#d7e5ff';
      for(const s of this.stars) {
        const depth = s.z**4;
        const x = s.x*this.w+this.x*(8-depth*85)+Math.sin(t*.11+s.phase)*depth*10;
        const y = s.y*this.h+this.y*(8-depth*70);
        const flicker = .68+.31*Math.cos(s.phase+t*(.4+s.z));
        if (depth>.85) this.glow(x,y,6+10*depth*Math.sin(s.phase)**8,0,flicker*.96);
        else {
          c.globalAlpha = flicker*(.29+s.z*.57);
          c.fillRect(x,y,.58+depth*1.45,.58+depth*1.45);
        }
      }
      if (p>0) {
        c.translate(cx,cy);
        if(this.kind==='media') this.signals(c,t,p);
        this.disk(t,p);
        if(this.kind==='pop') this.meteors(c,t,p);
        const d=Math.min(rx,ry);
        this.glow(0,0,d*1.4,1,p*.19);
        this.glow(0,0,d*.72,2,p*.48);
        this.glow(0,0,d*.34,2,p*.87);
        c.scale(1,.035);
        this.glow(0,0,rx*1.5,2,p*.59);
      }
      c.restore();
    }
    disk(t,p) {
      const {rx,ry}=this.geo;
      const art=this.kind==='art', media=this.kind==='media';
      const tilt=Math.acos(Math.min(1,ry/rx))+.16*this.y;
      const ct=Math.cos(tilt), st=Math.sin(tilt);
      const count=(media?1350:3100)*(this.small ? .55 : 1);
      const angle=(art ? -.32 : media ? .25 : -.19)+.15*this.x;
      const ca=Math.cos(angle), sa=Math.sin(angle);
      for(let i=0; i<count; i++) {
        const s=this.dust[i];
        const a=(art?s.a:s.phase)+t*(art ? .028 : .068)+(1-p)*2.6;
        let radius=art?s.r*1.15:media ? .17+s.r*.55 : .91+.042*s.w+.05*Math.cos(3*a);
        if(i%6===0) radius=s.r*1.24;
        radius*=1+(1-p)*2;
        const x=radius*Math.cos(a);
        const v=radius*Math.sin(a);
        const h=s.h*(media ? .085 : .032)+.026*Math.sin(a*4+t*.55);
        const y=v*ct-h*st;
        const z=v*st+h*ct;
        const scale=1/(1.08-z*.29);
        const px=((ca*x-sa*y)*rx-this.x*z*35)*scale;
        const py=((sa*x+ca*y)*rx-this.y*z*35)*scale;
        const pulse=.72+.27*Math.sin(t*1.3+s.phase*5);
        this.glow(px,py,(1.7+s.size**5*10)*scale,s.color,p*pulse*scale*.81);
      }
    }
    signals(c,t,p) {
      const {cx,cy,rx} = this.geo;
      c.lineWidth = .85;
      this.nodes.forEach(({x,y},i) => {
        const dx=x-cx, dy=y-cy, bend=i%2?-.14:.14;
        const u=dx*.5-dy*bend, v=dy*.5+dx*bend;
        c.strokeStyle = this.palette[i%3];
        c.globalAlpha=.32*p;
        c.beginPath();
        c.moveTo(0,0);
        c.quadraticCurveTo(u,v,dx,dy);
        c.stroke();
        for(let k=0;k<21;k++) {
          const q=(t*.19+i*.283+1-k*.006)%1, b=2*q*(1-q);
          this.glow(b*u+q*q*dx,b*v+q*q*dy,k?5:18,i%3,p*(1-k/21));
        }
      });
      for (let i=0;i<5;i++) {
        const a=(t*.12+i/5)%1;
        c.globalAlpha=.56*(1-a)*p;
        c.beginPath();
        c.ellipse(0,0,rx*a*.76,rx*a*.22,-.6,0,TAU);
        c.stroke();
      }
    }
    meteors(c,t,p) {
      const {rx,ry}=this.geo;
      for(let i=0;i<5;i++){
        const f=(t/(3.9+i*.32)+i*.23)%1;
        if(f>.43) continue;
        const q=f/.43, x=(1.5-3.2*q)*rx, y=ry*((i*1.37)%2.1-1.7+q*1.28);
        const fade=Math.sin(q*Math.PI)*p;
        const g=c.createLinearGradient(x,y,x+rx*.48,y-ry*.19);
        g.addColorStop(0,'#fff2da');
        g.addColorStop(.28,'#ffae83a0');
        g.addColorStop(1,'#ff709400');
        c.strokeStyle=g;
        c.globalAlpha=fade;
        c.lineWidth=1.6;
        c.beginPath();
        c.moveTo(x,y);
        c.lineTo(x+rx*.48,y-ry*.19);
        c.stroke();
        this.glow(x,y,28,2,fade);
      }
    }
  }
  window.Starfield = Starfield;
})();
