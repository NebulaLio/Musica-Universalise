// All artwork comes from paths and dots. The audio spectrum changes the curves while playing.
(() => {
  'use strict';
  const tau=Math.PI*2,{sin,cos,abs,pow}=Math;
  const palettes=[
    ['#123437','#d6ad68','#fff1c6','#64cfc6'],['#173e3c','#6bcec3','#c5ffd9','#8cce8c'],
    ['#392139','#ca89a3','#ffe0a9','#d996bc'],['#152c4b','#80aad6','#e5eaff','#5db8bf'],
    ['#412119','#e58958','#ffedb9','#f1b757'],['#202844','#9482de','#f1d3ff','#8cc3ea'],
    ['#17332e','#92be81','#f9ebb0','#4bc4ab']
  ];
  function rng(n){let s=n+79;return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296)}
  function line(c,x,y,u,v){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
  function dot(c,x,y,r){c.beginPath();c.arc(x,y,r,0,tau);c.fill()}
  function circle(c,r){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
  function fog(c,x,y,r,col,alpha){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,col);g.addColorStop(1,col+'00');c.fillStyle=g;c.globalAlpha=alpha;
    c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=1;
  }
  function cover(canvas,index){
    const c=canvas.getContext('2d'),n=index%7,[bg,base,bright,soft]=palettes[n],random=rng(index*11);
    canvas.width=600;canvas.height=420;c.fillStyle=bg;c.fillRect(0,0,600,420);
    fog(c,410,160,338,base,.32);fog(c,90,420,430,'#030d14',.7);
    c.save();c.translate(300,210);c.rotate((index>6?-.19+index*.18:0));
    c.globalCompositeOperation='lighter';
    c.lineWidth=1.45;
    for(let i=0;i<49;i++){
      const u=i/48;
      c.strokeStyle=i%7===1?bright:base;c.globalAlpha=.28+.31*pow(sin(u*5+.15),2);
      c.beginPath();
      for(let j=0;j<=430;j++){
        const a=tau*j/430,x=(j/430-.5)*860;
        let px,py;
        if(n===0){
          px=x;py=-75+u*240-95*cos(x/72+u*5)*cos(x/153-u*4)+16*cos(x/44+u*14);
        }else if(n===1){
          const r=108+84*u+22*sin(5*a+u*6);
          px=r*cos(a)+32*sin(3*a+u*4);py=.8*r*sin(a)+29*sin(a*2+u*3);
        }else if(n===2){
          px=x;py=21*sin(3*u+x/120)+sin(x/12+u*.86)*Math.exp(-x*x/29000)*152*(.5+u*.6)+30*(u-.5);
        }else if(n===3){
          const r=92+52*cos(7*a+u*1.4)+47*u;
          px=r*cos(a)+34*cos(2*a+u*4);py=r*sin(a)+34*sin(2*a+u*4);
        }else if(n===4){
          px=x;py=134*sin(u*4+x/96)*cos(u*1.7-x/224)-.24*x;
        }else if(n===5){
          px=165*cos(a+u*2.1)+53*sin(a*2+u*5);
          py=129*sin(a+u*2.1)-84*cos(3*a+u*8);
        }else{
          px=x;py=78*cos(x/68-u*5)+43*sin(x/20+2*u)+125*u-53;
        }
        c.lineTo(px,py);
      }
      c.stroke();
    }
    c.restore();c.fillStyle=bright;
    for(let i=0;i<2200;i++){c.globalAlpha=random()**4*.64;dot(c,random()*600,random()*420,.1+random()**3*1.7)}
    c.globalAlpha=1;
  }
  function create(el){
    const c=el.getContext('2d'),back=document.createElement('canvas');
    const reduce=matchMedia('(prefers-reduced-motion: reduce)');
    let w=0,h=0,R=0,n=0,phase=0,active=false,analyser=null,progress=0,band=new Uint8Array(256),beat=0,last=0,raf=0;
    function background(){
      const random=rng(n),k=back.getContext('2d'),[,base,light,cool]=palettes[n%7];
      back.width=w;back.height=h;k.translate(w*.5,h*.495);
      fog(k,0,0,R*1.44,cool,.075);
      fog(k,R*.48,-R*.39,R*.85,base,.085);
      // An engraved minute scale and the inner grooves of the disc.
      k.lineWidth=R*.0022;
      k.strokeStyle=light;
      for(let i=0;i<300;i++){
        const a=i*tau/300;
        const r=1.144+(i%25===0?.038:i%5===0?.017:.006);
        k.globalAlpha=i%25===0?.78:i%5===0?.42:.24;
        line(k,R*1.136*cos(a),R*1.136*sin(a),R*r*cos(a),R*r*sin(a));
      }
      k.globalAlpha=.25;circle(k,R*1.106);k.globalAlpha=.125;circle(k,R*1.24);
      k.strokeStyle=cool;
      for(let i=0;i<10;i++){k.globalAlpha=.04+i*.012;circle(k,R*(.275+.019*i))}
      k.lineWidth=R*.002;
      for(let j=0;j<4;j++){
        k.beginPath();k.globalAlpha=.095+j*.016;
        k.ellipse(0,0,R*(1.49+j*.12),R*(.71+j*.104),-.45+j*.07,0,tau);
        k.stroke();
      }
      k.globalAlpha=1;
      for(let i=0;i<3400;i++){
        const x=(random()-.5)*w,y=(random()-.5)*h;
        const strength=Math.min(1,(w/2-abs(x))/(w*.16),(h/2-abs(y))/(h*.1));
        k.fillStyle=random()<.6?base:cool;k.globalAlpha=random()**3*.78*strength;
        dot(k,x,y,R*(.00075+random()**7*.0046));
      }
      for(let i=0;i<16;i++){
        const a=random()*tau,x=R*(1.05+random()*.72)*cos(a),y=R*1.12*sin(a);
        fog(k,x,y,R*.054,light,.24);
        k.globalAlpha=.78;dot(k,x,y,R*.004);
      }
    }
    function frame(now){
      raf=0;
      if(document.hidden)return;
      if(active&&!reduce.matches)raf=requestAnimationFrame(frame);
      if(raf&&now-last<40)return;
      if(active)phase+=Math.min(85,Math.max(0,now-last))*.00028;
      last=now;
      const [,base,light,cool]=palettes[n%7];
      if(active&&analyser)analyser.getByteFrequencyData(band);else band.fill(0);
      let amp=0;for(let i=0;i<54;i++)amp+=band[i]/13770;
      beat=active?beat*.72+amp*.28:0;
      c.clearRect(0,0,w,h);c.drawImage(back,0,0);
      c.save();c.translate(w*.5,h*.495);
      c.globalCompositeOperation='lighter';
      const num=active?62:90,segments=active?340:536;
      const spin=phase+n*.37;
      // A ribbon of partials. Sound energy changes the radius of individual harmonics.
      for(let i=0;i<num;i++){
        const u=i/(num-1),q=tau*u;
        c.beginPath();c.strokeStyle=u<.22?cool:u<.8?base:light;
        c.globalAlpha=(active?.48:.34)*(.64+.45*pow(cos(q*2.25),2));
        c.lineWidth=Math.max(.65,R*(active?.00265:.0022));
        const harmonics=3+n%3;
        for(let j=0;j<=segments;j++){
          const a=j*tau/segments;
          const freq=band[Math.round(10+9*sin(a*3+q)+45*pow(sin(a*2),4))]/255;
          const r=.50+u*.428 + .078*cos(a*harmonics+spin+q*.28) + .102*sin(5*a-q*.66+spin*.68)
            +.038*cos(8*a+q*1.4-spin) +.022*sin(13*a+q*.85+spin*.6)
            +freq*.084*sin(7*a+q*.57+spin)+beat*.047*cos(2*a+q);
          c.lineTo(R*(r*cos(a)+.125*sin(2*a+q*.73+spin*.61)),R*(r*sin(a)+.118*cos(3*a+q*.82+spin*.8)));
        }
        c.closePath();c.stroke();
      }
      // Fine gold filaments sit outside the denser mint-coloured folds.
      c.lineWidth=R*.002;
      for(let k=0;k<15;k++){
        c.globalAlpha=.21+k*.016;c.strokeStyle=k%3===0?light:base;
        c.beginPath();
        for(let j=0;j<=360;j++){
          const a=tau*j/360,r=.89+.018*k+.092*cos(4*a+spin+.21*k)+.033*sin(a*8+spin+k*.2)+.047*beat;
          c.lineTo(R*r*cos(a),R*r*sin(a));
        }
        c.stroke();
      }
      c.globalAlpha=.58;c.strokeStyle=light;circle(c,R*.22);
      c.globalAlpha=.18;circle(c,R*.243);
      fog(c,0,0,R*.28,base,.18+beat*.12);
      c.lineCap='round';c.lineWidth=.012*R;c.strokeStyle=light;
      for(let i=-6;i<=6;i++){
        const x=i*R*.021;
        let d=R*(.009+.07*(.47+.53*cos(i*2.27))*(1-abs(i)/7)+band[abs(i)*5+1]/255*.05);
        line(c,x,-d,x,d);
      }
      const angle=tau*progress-Math.PI*.5,x=R*1.106*cos(angle),y=R*1.106*sin(angle);
      c.strokeStyle=base;c.globalAlpha=.95;c.lineWidth=R*.005;
      c.beginPath();c.arc(0,0,R*1.106,-Math.PI*.5,angle);c.stroke();
      fog(c,x,y,R*.078,base,.52);c.fillStyle=light;dot(c,x,y,R*.013);
      c.restore();
    }
    function draw(){if(!raf)raf=requestAnimationFrame(frame)}
    function size(){
      const rect=el.getBoundingClientRect();
      const s=Math.min(devicePixelRatio*1.3,1850/Math.max(rect.width,rect.height));
      w=el.width=Math.floor(rect.width*s);h=el.height=Math.floor(rect.height*s);
      R=Math.min(w*.362,h*.375);
      if(!R)return;
      background();draw();
    }
    document.addEventListener('visibilitychange',draw);
    reduce.addEventListener?.('change',draw);
    new ResizeObserver(size).observe(el);size();
    return {
      source(node){analyser=node;draw()},
      theme(i){n=i;phase=0;progress=0;background();draw()},
      play(on){active=on;draw()},
      seek(p){progress=p;if(!active||reduce.matches)draw()}
    };
  }
  window.Resonance={cover,create};
})();