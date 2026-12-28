// Perspective passages. Each gate is a cross-section perpendicular to the
// direction of flight. Project the geometry at a range of depths, far to near.
(() => {
  const TAU=Math.PI*2;
  const {cos,sin,PI}=Math;
  const clamp=n=>Math.max(0,Math.min(1,n));
  const smooth=x=>(x=clamp(x),x*x*(3-2*x));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const colors={home:'#8aecd8',studio:'#81f6df',art:'#e8c79e',media:'#7fe3d2',popular:'#ff9fd6'};
  const routes={
    home:'歸航',studio:'星環共鳴',art:'序曲',popular:'脈動',media:'訊號',
    medieval:'彩窗穹頂',renaissance:'黃金螺線',baroque:'鎏金卷飾',classical:'鐘擺',romantic:'花雨',modern:'稜鏡',contemporary:'錯位節拍',
    blues:'滑弦',jazz:'銅管迴旋',rock:'電弧',soul:'鏡球',hiphop:'切拍',electronic:'振盪波',pop:'星芒',
    vinyl:'唱片溝槽',radio:'電波',cassette:'捲帶',tv:'掃描線',film:'膠片隧道',game:'像素之門',internet:'訊號網'
  };
  const ring=(c,r,x=0,y=0,start=0,end=TAU)=>{
    c.beginPath(); c.arc(x,y,r,start,end); c.stroke();
  };
  function path(c,points){
    c.beginPath();
    for(const [x,y] of points)c.lineTo(x,y);
    c.stroke();
  }
  function repeat(c,n,draw) {
    c.save();
    for(let i=0;i<n;i++) {draw(i); c.rotate(TAU/n);}
    c.restore();
  }
  function gate(c,id,t,k){
    const a=t*TAU;
    switch(id){
      case 'home':
        c.rotate(.22*k+.7*t);
        repeat(c,3,()=>{
          c.beginPath();c.ellipse(0,0,1.9,1.04,.24,0,TAU);c.stroke();
          c.beginPath();c.arc(1.83,.44,.049,0,TAU);c.fill();
        });
        break;
      case 'studio':
        c.rotate(.4*sin(a)+k*.17);
        for(let n=0;n<5;n++){
          const y=1+n*.054;
          ring(c,y,0,0,.16+n*.15,5.25+n*.15);
          repeat(c,8,i=>{
            if((i+n+k)%3===0) {
              c.beginPath();c.ellipse(y,0,.022,.036,-.6,0,TAU);c.fill();
              path(c,[[y,-.03],[y+.16,-.03]]);
            }
          });
          c.rotate(.2);
        }
        break;
      case 'art':
        c.rotate(-.45+t);
        repeat(c,3,()=>{
          for(let j=0;j<5;j++){
            c.beginPath();
            c.moveTo(.94+j*.054,-2.4);
            c.bezierCurveTo(1.58+j*.057,-.5,.44+j*.051,.8,1.44+j*.055,2.4);
            c.stroke();
          }
          c.beginPath();c.ellipse(1.12,0,.036,.06,-.6,0,TAU);c.fill();
          path(c,[[1.12,-.05],[1.48,-.05]]);
        });
        break;
      case 'medieval':
        c.rotate(.32*t);
        ring(c,1.35);
        repeat(c,12,()=>{
          c.beginPath();
          c.moveTo(1.34,-.35);c.quadraticCurveTo(.95,-.28,.78,0);
          c.quadraticCurveTo(.95,.28,1.34,.35);c.stroke();
          ring(c,.108,1.07);ring(c,.049,1.27);
        });
        break;
      case 'renaissance':
        c.rotate(-a+k*.38);
        repeat(c,7,()=>path(c,Array.from({length:47},(_,i)=>{
          const r=.79*Math.exp(i*.03);
          return [r*cos(i*.041),r*sin(i*.041)];
        })));
        break;
      case 'baroque':
        c.rotate(k*.4+t);
        repeat(c,8,()=>{
          for(const v of [-1,1]){
            path(c,Array.from({length:45},(_,i)=>{
              const r=.32*(1-i/46),b=i*.267+PI;
              return [1.25+r*cos(b),v*(.21+r*sin(b))];
            }));
          }
          c.fillRect(.92,-.018,.36,.036);
        });
        break;
      case 'classical':
        repeat(c,12,i=>{
          c.save();c.translate(1.58,0);c.rotate(.5*sin(a*1.5+i*.4));path(c,[[0,0],[-.66,0]]);
          ring(c,.066,-.66);c.restore();
        });
        ring(c,1.58);
        break;
      case 'romantic':
        c.rotate(k*2.4+1.4*t);
        repeat(c,8,i=>{
          c.save();c.translate(1+.2*sin(i+a),0);c.rotate(i+t*4);
          c.beginPath();c.moveTo(0,-.18);c.bezierCurveTo(.35,0,.06,.14,0,.22);
          c.bezierCurveTo(-.18,.08,-.23,-.15,0,-.18);c.fill();c.restore();
        });
        break;
      case 'modern':
        c.rotate(k*1.81+a*.16);
        ['#98f9ec','#d8bbff','#ffc277'].forEach((col,i)=>{
          c.strokeStyle=col;c.rotate(.065);path(c,[[0,-1.7],[1.5,.9],[-1.5,.9],[0,-1.7]]);
        });
        break;
      case 'contemporary':
        c.rotate(PI/4+k*.13+a*.09);
        repeat(c,4,i=>{
          for(let j=0;j<8;j++){
            const v=.16*sin(j*.84+a+i*1.6);
            c.strokeRect(-1+j*.25,1+v,.21,.21);
            if((i+j+k)%4===0)c.fillRect(-1+j*.25,1+v,.21,.21);
          }
        });
        break;
      case 'blues':
        c.rotate(-.35);
        repeat(c,2,()=>{
          for(let j=0;j<6;j++){
            path(c,Array.from({length:60},(_,i)=>[i*.09-2.7, .91+j*.07+.1*sin(i*.41+a*2+j*.44)]));
          }
        });
        break;
      case 'jazz':
        c.rotate(-a*.55-k*.88);
        repeat(c,3,()=>{
          for(const shift of [-.1,0,.1]){
            c.beginPath();c.moveTo(1+shift,0);c.bezierCurveTo(.95+shift,1.1,1.8,.6,2.3,1.5+shift*4);c.stroke();
          }
          ring(c,.28,1.4,.45);
        });
        break;
      case 'rock':
        c.rotate(k*.58);
        repeat(c,5,i=>{
          path(c,Array.from({length:25},(_,j)=>[.92+.073*j,.15*sin(34*j+i)+.1*cos(a*3+j)]));
        });
        break;
      case 'soul':
        c.rotate(t+k*.24);
        repeat(c,32,i=>{
          const glow=.028+.13*(.5+.5*sin(2*a+i));
          c.fillRect(1,-glow/2,.13,glow);
          c.strokeRect(1.18,-.09,.17,.18);
        });
        break;
      case 'hiphop':
        c.rotate((k%2?1:-1)*a*.5);
        repeat(c,8,i=>{
          c.save();c.lineWidth=.12;ring(c,1+(i%2)*.2,0,0,0,.6);c.restore();
          path(c,[[.88,.02],[1.39,.02]]);
        });
        break;
      case 'popular':
        c.rotate(a*.24);ring(c,1);
        repeat(c,64,i=>{
          const level=(1+sin(i*.52+a*2))*(1+sin(i*.17-a));
          c.fillRect(1.05,-.026,.12+.19*level,.052);
        });
        break;
      case 'electronic':
        c.rotate(-a*.3);
        for(let j=0;j<3;j++){
          path(c,Array.from({length:181},(_,i)=>{
            const b=i*TAU/180,r=1.1+.16*sin(b*18+a*2+j)*cos(b*3+a)+j*.036;
            return [r*cos(b),r*sin(b)];
          }));
        }
        break;
      case 'pop':
        c.rotate(-k*.41+a*.29);
        repeat(c,10,i=>{
          c.save();c.translate(1+.16*cos(a+i),0);c.rotate(t*4);
          c.beginPath();
          for(let j=0;j<8;j++){
            const r=j%2?.046:.22;c.lineTo(r*cos(j*PI/4),r*sin(j*PI/4));
          }
          c.fill();c.restore();
        });
        break;
      case 'vinyl':
        c.rotate(-a*.8);
        for(let j=0;j<9;j++)ring(c,1+.032*j,0,0,.19,6.12);
        path(c,[[1,0],[1.58,-.23],[1.92,-.2]]);ring(c,.065,1);
        break;
      case 'radio':
        repeat(c,2,()=>{
          for(let j=0;j<6;j++)ring(c,1+.084*j,0,0,-.76,.76);
          ring(c,.07,.83);
        });
        break;
      case 'cassette':
        repeat(c,2,()=>{
          c.save();c.translate(1.39,0);c.rotate(3*a);
          ring(c,.49);ring(c,.34);repeat(c,6,()=>c.fillRect(.24,-.038,.11,.076));c.restore();
        });
        path(c,[[-1.39,-.49],[1.39,.49]]);path(c,[[-1.39,.49],[1.39,-.49]]);
        break;
      case 'tv':
        c.beginPath();c.roundRect(-1.45,-.95,2.9,1.9,.3);c.stroke();
        for(let i=0;i<30;i++) {
          const y=i*.064-.96;
          if(Math.abs(y)>.6) c.fillRect(-1.3,y,2.6,.014);
        }
        c.fillRect(-1.43,((k+t*4)%1-.5)*1.8,2.86,.022);
        break;
      case 'film':
        c.rotate(-.18+.25*sin(t*3));
        repeat(c,2,()=>{
          c.strokeRect(-2.8,1,5.6,.48);
          for(let j=-24;j<24;j++){
            const x=(j+(t*6)%1)*.14;
            c.fillRect(x,1.07,.08,.09);c.fillRect(x,1.32,.08,.09);
          }
          for(let i=0;i<4;i++)c.fillRect(1.85,1-i*.48,.023,.42);
        });
        break;
      case 'game':
        repeat(c,4,()=>{
          for(let i=-5;i<5;i++){
            const y=Math.abs(i)>3?.8:1;
            if((i+k)%3)c.fillRect(.2*i,y,.18,.18);
            else c.strokeRect(.2*i,y,.18,.18);
          }
        });
        break;
      case 'media':
        c.rotate(.48*t);
        repeat(c,4,()=>{
          c.strokeRect(-.6,-1.43,1.2,.5);
          for(let i=0;i<34;i++){
            const h=(.1+.12*sin(i*.42+a))*(.5+.5*cos(i-a));
            path(c,[[-.56+i*.034,-1.17-h],[-.56+i*.034,-1.17+h]]);
          }
        });
        break;
      case 'internet':
        c.rotate(k*.12+t*.36);
        repeat(c,12,i=>{
          const x=i%2?.98:1.24;ring(c,.05,x);
          path(c,[[x,0],[1.48,0],[1.75,.27],[2.25,.27]]);
          path(c,[[x,0],[1.05,.59],[1.56,.41],[x,0]]);
        });
    }
  }

  function launch({id,name,color=colors[id],parent=document.body,duration=1440,from=0,to=1,finish,update}){
    if(reduced.matches){finish?.();return {cancel(){}};}
    const layer=document.createElement('div');
    layer.className='passage';
    layer.dataset.route=id;
    layer.setAttribute('role','status');
    layer.setAttribute('aria-label','前往'+name);
    layer.style.setProperty('--glint',color);
    layer.innerHTML='<canvas aria-hidden="true"></canvas><div class="passage-type"><small></small><strong></strong></div>';
    const label=layer.lastElementChild;
    label.firstChild.textContent=routes[id];
    label.lastChild.textContent=name;
    const canvas=layer.firstChild;
    const c=canvas.getContext('2d');
    const studio=id==='studio';
    const outbound=to<1;
    if(outbound || from>0) layer.classList.add('cross-page');
    if(from>0&&!outbound)layer.classList.add('arriving');
    const haze=document.createElement('canvas'),blur=haze.getContext('2d');
    const skippable=!!finish;
    parent.append(layer);
    let handle,ended=false,departed=false;
    function cancel(){
      if(ended)return;
      ended=true;
      cancelAnimationFrame(handle);
      window.removeEventListener('keydown',key,true);
      window.removeEventListener('pagehide',cancel);
      document.removeEventListener('DOMContentLoaded',startFlight);
      if(outbound)parent.classList.remove('in-passage');
      layer.remove();
    }
    function done(skip=false){
      if(ended||departed)return;
      if(outbound){
        // Keep a fully opaque frame until the new document takes over, even
        // on Escape and during slow loads. pageshow resets a cached nexus.
        departed=true;
        cancelAnimationFrame(handle);
        window.removeEventListener('keydown',key,true);
        layer.querySelector('button')?.remove();
        if(skip)draw(to);
      } else cancel();
      finish?.(skip);
    }
    function key(e){
      if(e.key!=='Escape')return;
      e.preventDefault();e.stopImmediatePropagation();done(true);
    }
    if(skippable){
      const button=document.createElement('button');
      button.textContent='略過飛行　→';
      button.onclick=()=>done(true);
      layer.append(button);
      window.addEventListener('keydown',key,true);
    }
    if(!outbound)window.addEventListener('pagehide',cancel);
    let w,h,span,halo;
    function resize(){
      const dpr=Math.min(devicePixelRatio,Math.sqrt(3150000/(innerWidth*innerHeight)));
      w=canvas.width=Math.round(innerWidth*dpr);
      h=canvas.height=Math.round(innerHeight*dpr);
      span=Math.min(w,h);
      haze.width=Math.max(1,Math.round(w/6));
      haze.height=Math.max(1,Math.round(h/6));
      halo=c.createRadialGradient(0,0,0,0,0,span*.82);
      halo.addColorStop(0,'#040914');
      halo.addColorStop(.19,'#0a1127');
      halo.addColorStop(.37,color);
      halo.addColorStop(.9,'#020512');
    }
    resize();
    // Seeded positions give the two documents exactly the same handoff frame.
    let seed=2717;
    function random(){seed=seed*16807%2147483647;return seed/2147483647;}
    const stars=Array.from({length:studio?980:540},()=>{
      const a=random()*TAU,r=.6+random()*1.9;
      return [r*cos(a),r*sin(a),random(),random()];
    });
    let start;
    function draw(t){
      const rise=smooth(t/.31),fade=outbound?1:smooth((1-t)/.33);
      layer.style.opacity=String(rise*fade);
      if(outbound && rise===1)parent.classList.add('in-passage');
      label.style.opacity=String(smooth((t-.18)/.18)*smooth((.78-t)/.18));
      label.style.transform='scale('+( .84+.32*t )+')';
      const flight=smooth(t)*1.44;
      const flare=sin(PI*t);
      c.setTransform(1,0,0,1,w/2,h/2);
      c.globalCompositeOperation='source-over';
      c.globalAlpha=1;
      c.clearRect(-w/2,-h/2,w,h);
      c.fillStyle='#020611';c.globalAlpha=studio||outbound||from>0?1:.88;c.fillRect(-w/2,-h/2,w,h);
      c.globalCompositeOperation='lighter';
      c.globalAlpha=.17;c.fillStyle=halo;c.fillRect(-w/2,-h/2,w,h);
      c.save();
      c.rotate(.15*cos(PI*t));
      for(const [x,y,offset,intensity] of stars){
        const z=1-((offset+flight)%1);
        const s=span*.113/(z+.024),end=span*.113/(z+.024+.087*flare);
        c.strokeStyle=intensity>.74?'#f8ddb7':intensity>.49?'#ffffff':color;
        c.globalAlpha=(1-z)*(.25+.68*intensity);
        c.lineWidth=Math.max(.55,span*.0014*intensity);
        c.beginPath();c.moveTo(x*end,y*end);c.lineTo(x*s,y*s);c.stroke();
      }
      c.restore();
      for(let i=0;i<6;i++){
        const depth=((i+6-(flight*4)%6)%6)/6;
        const r=span*.15/(depth+.045);
        c.save();
        c.translate((.09*sin(depth*5+flight*4))*r,.06*cos(depth*7+flight*2)*r);
        c.scale(r,r);
        c.strokeStyle=c.fillStyle=i%3===1?'#ffe6b6':color;
        c.globalAlpha=.79*Math.pow(1-depth,1.3);
        c.lineWidth=Math.max(.003,span*.0011/r);
        gate(c,id,t,i);
        c.restore();
      }
      // Add the light scattered by the rails in a low resolution buffer.
      blur.globalCompositeOperation='copy';
      blur.drawImage(canvas,0,0,haze.width,haze.height);
      blur.filter='blur(2px)';
      blur.drawImage(haze,0,0);
      blur.filter='none';
      c.globalAlpha=.71;
      c.drawImage(haze,-w/2,-h/2,w,h);
    }
    function tick(now){
      const u=clamp((now-start)/duration);
      draw(from+(to-from)*u);
      update?.(u);
      if(u<1)handle=requestAnimationFrame(tick);
      else done();
    }
    function startFlight(){
      if(ended)return;
      start=performance.now();
      tick(start);
    }
    if(from>0 && document.readyState==='loading'){
      draw(from);
      document.addEventListener('DOMContentLoaded',startFlight,{once:true});
    }else startFlight();
    return {cancel};
  }

  const handoff=.62;
  const ticket='musica.flight';
  function depart({href,id,finish,...options}){
    return launch({...options,id,to:handoff,finish(skip){
      if(finish) return finish(skip);
      if(!skip&&!reduced.matches){
        try { sessionStorage.setItem(ticket,JSON.stringify({id,time:Date.now()})); } catch {}
      }
      location.assign(href);
    }});
  }
  function arrive(id,name){
    let entry;
    try {
      entry=JSON.parse(sessionStorage.getItem(ticket));
      sessionStorage.removeItem(ticket);
    } catch { return; }
    if(entry?.id===id && Date.now()-entry.time<30000)
      launch({id,name,from:handoff,duration:810,finish(){}});
  }
  window.Passage={launch,depart,arrive,handoff};
})();
