(() => {
  const find=s=>document.querySelector(s);
  const colors=['#aaf9df','#f3d292','#99c2ff','#c598f4','#f8a396'];
  const canvas=find('canvas'), context=canvas.getContext('2d');
  const bpm=find('#bpm'), start=find('#start');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let position=0,lastTime=0,previous=-1;

  function play(step=position) {
    position=step;
    Tides.play(0,Number(bpm.value),step/8);
    sync();
  }
  function pause(){
    position=Math.floor(Tides.step);
    Tides.stop();
    sync();
  }
  function setMix(enabled,tempo){
    for(const [i,v] of [...enabled].entries())Tides.enabled[i]=v==='1';
    bpm.value=tempo;
    play(Tides.playing?Math.floor(Tides.step):position);
  }
  const buttons=Tides.names.map((name,i)=>{
    const button=document.createElement('button');
    button.textContent=name;
    button.style.setProperty('--ink',colors[i]);
    button.onclick=()=>{
      Tides.toggle(i);
      if(!Tides.playing && Tides.enabled[i])play();
      sync();
    };
    find('.tracks').append(button);
    return button;
  });
  const bars=Array.from({length:16},(_,i)=>{
    const bar=document.createElement('button');
    bar.setAttribute('aria-label','從第'+(i+1)+'小節播放');
    bar.onclick=()=>play(i*8);
    find('.bars').append(bar);
    return bar;
  });
  function sync(){
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',Tides.enabled[i]));
    find('#midi').disabled=!Tides.enabled.some(Boolean);
    start.setAttribute('aria-pressed',Tides.playing);
    start.setAttribute('aria-label',Tides.playing?'暫停':'播放');
    find('#start span').textContent=Tides.playing?'Ⅱ':'▶';
    find('#start small').textContent=Tides.playing?'暫停':'播放';
    find('output').textContent=bpm.value+' BPM';
    draw();
  }
  find('#midi').onclick=()=>{
    const blob=new Blob([Tides.midiFile(Number(bpm.value))],{type:'audio/midi'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);
    link.download='Between-Tides-'+bpm.value+'bpm.mid';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),3000);
  };
  start.onclick=()=>Tides.playing?pause():play();
  find('#reset').onclick=()=>{Tides.stop();position=0;bpm.value=76;Tides.enabled.fill(true);sync();};
  for(const button of document.querySelectorAll('[data-mix]')){
    button.onclick=()=>setMix(button.dataset.mix,button.dataset.tempo);
  }
  bpm.oninput=()=>{find('output').textContent=bpm.value+' BPM';};
  bpm.onchange=()=>{if(Tides.playing)play(Math.floor(Tides.step));};
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')location.assign('index.html?fast=1');
    if(e.key===' ' && e.target===document.body){e.preventDefault();start.click();}
  });
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);

  const angle=n=>Math.PI*(n/64-.5);
  const dust=Array.from({length:430},()=>[Math.random()-.5,Math.random()-.5,Math.random()*1.45]);
  const notes=colors.map((_,i)=>Array.from({length:128},(_,n)=>Tides.noteAt(i,n)));
  function resize(){
    canvas.width=canvas.height=Math.ceil(canvas.clientWidth*Math.min(devicePixelRatio,2));
    draw();
  }
  function draw(){
    if(Tides.playing)position=Tides.step;
    const bar=Math.floor(position/8);
    if(bar!==previous){
      bars.forEach((b,i)=>b.setAttribute('aria-current',bar===i));
      find('#position').textContent=String(bar+1).padStart(2,'0')+' / 16';
      previous=bar;
    }
    const c=context;
    const size=canvas.width;
    c.setTransform(size/800,0,0,size/800,size/2,size/2);
    c.clearRect(-400,-400,800,800);
    c.fillStyle='#d4f8f5a1';
    for(const [x,y,w] of dust)c.fillRect(x*800,y*800,w,w);
    function ring(radius,color,width,from=0,to=128){
      c.strokeStyle=color;
      c.lineWidth=width;
      c.beginPath();
      c.arc(0,0,radius,angle(from),angle(to));
      c.stroke();
    }
    ring(372,'#e1e8ff38',1);
    for(let n=0;n<128;n++)ring(372,n%8===0?'#ffeac3':'#cefff569',n%8===0?17:5,n,n+.06);
    colors.forEach((color,i)=>{
      const radius=350-43*i;
      c.globalAlpha=Tides.enabled[i]?1:.2;
      ring(radius,color+'4f',1);
      notes[i].forEach((note,n)=>{
        if(!note)return;
        ring(radius,color,i===4?11:3+note%12,n,n+(i===2||i===3?6.5:.66));
      });
      if(!Tides.enabled[i])return;
      c.fillStyle=color;
      const a=angle(position);
      c.beginPath();
      c.arc(radius*Math.cos(a),radius*Math.sin(a),notes[i][Math.floor(position)]?8:4,0,Math.PI*2);
      c.fill();
    });
    c.globalAlpha=1;
    c.rotate(angle(position));
    c.fillStyle='#f8fff4c9';
    c.fillRect(145,-.9,240,1.8);

  }
  function update(time){
    if(Tides.playing && time-lastTime>(reduced?320:32)){draw();lastTime=time;}
    requestAnimationFrame(update);
  }
  addEventListener('resize',resize);
  resize();
  sync();
  requestAnimationFrame(update);
})();
