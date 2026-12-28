import './tides.js';
(() => {
  const find=s=>document.querySelector(s);
  const all=s=>[...document.querySelectorAll(s)];
  const pad=n=>String(n).padStart(2,'0');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const colors=['#95e7d0','#eecd92','#9bc0ff','#c49ae9','#f69889'];
  const pieces=[
    ['潮汐之間','BETWEEN TIDES','鋼片琴隨著潮聲，替遠方的燈塔報時。',76,'#98e6ce','Between-Tides'],
    ['月落花影','MOON GARDEN','山谷沉入夜色，花瓣落在琴鍵的休止符上。',64,'#dfc0ff','Moon-Garden'],
    ['破曉協奏曲','DAYBREAK','第一束陽光穿過星盤，弦樂接住了晨光。',96,'#ffcc97','Daybreak']
  ];
  const bpm=find('#bpm'),start=find('#start'),score=find('#notes');
  const cache=new Map(),history=[];
  const pitches=[81,79,77,76,74,72,71,69,67,65,64,62,60];
  const pitchNames=['A5','G5','F5','E5','D5','C5','B4','A4','G4','F4','E4','D4','C4'];
  let scene=0,position=0,looping=false,editing=false,solo=-1,dirty=false;
  let muted=Tides.names.map(()=>false);
  let lastBar=-1,lastTick=-1,lastDraw=0,toastTimer,playing=false;
  function notify(text){
    clearTimeout(toastTimer);
    find('#toast').textContent=text;
    toastTimer=setTimeout(()=>find('#toast').textContent='',2600);
  }
  function changed(){
    dirty=true;
    if(find('#toast button'))find('#toast').replaceChildren();
  }
  function currentBar(){return Math.floor(position/8);}
  function snapshot(){
    return {scene,bpm:Number(bpm.value),notes:Tides.melody,muted:muted.slice(),gains:Tides.levels.slice(),solo};
  }
  function switchScene(id,data){
    const resume=Tides.playing;
    Tides.stop();
    find('#toast').replaceChildren();
    cache.set(scene,{...snapshot(),dirty});
    scene=id;
    const track=pieces[id], state=data||cache.get(id);
    dirty=!!state?.dirty;
    const [name,en,story,tempo,theme]=track;
    document.body.style.setProperty('--accent',theme);
    all('.scene').forEach((el,i)=>el.classList.toggle('current',i===id));
    all('.venues button').forEach((el,i)=>el.setAttribute('aria-pressed',i===id));
    find('#story').textContent=story;
    find('h1').textContent=name;
    document.title='創聲星 · '+name;
    find('#scene-index').textContent=pad(id+1)+' / 03';
    find('#english').textContent=en;
    Tides.arrange(id,state?.notes);
    muted=state?.muted.slice()||Tides.names.map(()=>false);
    solo=state?.solo??-1;
    bpm.value=state?.bpm??tempo;
    Tides.names.forEach((_,lane)=>Tides.volume(lane,state?.gains[lane]??.8));
    history.length=0;
    position=0;
    lastBar=-1;
    looping=false;
    Tides.loopBar=null;
    refreshMix();
    if(resume)play();
  }
  function play(step=Math.floor(position)){
    position=step;
    Tides.loopBar=looping?currentBar():null;
    Tides.play(0,Number(bpm.value),step/8);
    updatePlayer();
  }
  function pause(){
    if(Tides.playing)position=Math.floor(Tides.step);
    Tides.stop();
    updatePlayer();
  }
  function seek(bar,preview=false){
    position=((bar+16)%16)*8;
    if(Tides.playing||preview)play(position);
    else updatePosition();
  }
  function updatePlayer(){
    playing=Tides.playing;
    start.setAttribute('aria-pressed',playing);
    start.setAttribute('aria-label',playing?'暫停':'播放');
    start.querySelector('path').setAttribute('d',playing?'M5 4h5v16H5zm9 0h5v16h-5z':'M6 3v18l14-9Z');
    find('#loop').setAttribute('aria-pressed',looping);
    find('#loop').title=looping?'取消單節循環':'循環目前小節';
    updatePosition();
  }
  function updateTempo(){
    const n=Number(bpm.value);
    find('output[for=bpm]').textContent=n+' BPM';
    bpm.style.setProperty('--percent',(n-56)/.6+'%');
  }
  function refreshMix(){
    tracks.forEach(({button,s,listen,slider,value},i)=>{
      const on=solo<0?!muted[i]:solo===i;
      if(Tides.enabled[i]!==on)Tides.toggle(i);
      button.setAttribute('aria-pressed',on);
      s.setAttribute('aria-pressed',solo===i);
      listen.setAttribute('aria-pressed',solo===i);
      listen.title=solo===i?'回到合奏':'獨聽'+Tides.names[i];
      slider.value=Math.round(Tides.levels[i]*100);
      slider.style.setProperty('--percent',slider.value+'%');
      value.textContent=slider.value;
    });
    find('#midi').disabled=!Tides.enabled.some((on,i)=>on&&Tides.levels[i]);
    updateTempo();
    drawScore();
    updatePlayer();
  }
  const tracks=Tides.names.map((name,i)=>{
    const row=document.createElement('div');
    row.className='track';
    row.style.setProperty('--tint',colors[i]);
    row.innerHTML='<button class="instrument"><i></i>'+name+'</button><button class="solo">S</button>'+
      '<input type="range" min="0" max="100" step="1"><output></output>';
    find('.tracks').append(row);
    const [button,s]=row.querySelectorAll('button');
    const slider=row.querySelector('input'), value=row.querySelector('output');
    slider.setAttribute('aria-label',name+'音量');
    button.title='開關'+name;
    s.title='獨奏'+name;
    s.setAttribute('aria-label',s.title);
    button.onclick=()=>{
      const enabled=Tides.enabled[i];
      muted[i]=enabled;
      solo=-1;
      changed();
      refreshMix();
      if(!enabled&&!Tides.playing)play(i===4&&scene===0?32:Math.floor(position));
    };
    s.onclick=()=>{
      solo=solo===i?-1:i;
      changed();refreshMix();
      if(solo>=0){
        const drumBreak=i===4&&scene===0&&(currentBar()<4||currentBar()>11);
        if(!playing||drumBreak)play(drumBreak?32:currentBar()*8);
      }
    };
    slider.oninput=()=>{
      Tides.volume(i,Number(slider.value)/100);
      changed();refreshMix();
    };
    const listen=document.createElement('button');
    listen.textContent=name;
    listen.style.setProperty('--tint',colors[i]);
    listen.onclick=s.onclick;
    find('.concert-parts').append(listen);
    return {button,s,listen,slider,value};
  });
  const bars=Array.from({length:16},(_,i)=>{
    const button=document.createElement('button');
    button.setAttribute('aria-label','從第'+(i+1)+'小節播放');
    button.textContent=pad(i+1);
    button.onclick=()=>seek(i,true);
    find('.bars').append(button);
    const area=document.createElement('button');
    area.setAttribute('aria-label',button.getAttribute('aria-label'));
    area.tabIndex=-1;
    area.onclick=()=>seek(i,true);
    find('#seeker').append(area);
    return button;
  });
  function drawScore(){
    if(!score.clientWidth)return;
    const d=Math.min(devicePixelRatio,2);
    const w=score.clientWidth,h=score.clientHeight;
    score.width=w*d;score.height=h*d;
    const c=score.getContext('2d');
    c.scale(d,d);
    const dx=w/128,row=h/5;
    for(let lane=0;lane<5;lane++){
      const y=lane*row;
      c.fillStyle='#ffffff16';c.fillRect(0,y,w,1);
      c.fillStyle=colors[lane];
      c.globalAlpha=Tides.enabled[lane] ? .048 : .01;
      c.fillRect(0,y,w,row);
      c.globalAlpha=Tides.enabled[lane] ? .28+.65*Tides.levels[lane]:.14;
      for(let j=0;j<128;j++){
        const pitch=Tides.noteAt(lane,j);
        if(!pitch)continue;
        let length=1;
        while((j+length)%8 && !Tides.noteAt(lane,j+length))length++;
        const base=[60,51,55,36,45][lane];
        const offset=lane===4?(j%4===0?.62:.28):.75-(pitch-base)*[.026,.041,.046,.053,0][lane];
        const width=lane===4?.68:lane===3?6:length-.23;
        c.fillRect((j+.08)*dx,y+offset*row,Math.max(1.2,width*dx),Math.max(2,row*.105));
        if(lane===2)c.fillRect((j+.08)*dx,y+(offset-.16)*row,width*dx,Math.max(1,row*.054));
      }
      c.globalAlpha=1;
    }
  }
  function updatePosition(){
    const bar=currentBar(),n=Math.floor(position);
    if(lastBar!==bar){
      lastBar=bar;
      rings.setAttribute('aria-valuenow',bar+1);
      rings.setAttribute('aria-valuetext','第 '+(bar+1)+' 小節，共 16 小節');
      bars.forEach((b,i)=>b.setAttribute('aria-current',bar===i));
      find('#position').textContent=pad(bar+1);
      if(editing)renderEditor();
    }
    if(lastTick!==n){
      lastTick=n;
      if(editing)cells.forEach(cell=>cell.classList.toggle('now',+cell.dataset.step===n%8));
    }
    const sec=Math.floor(position*30/Number(bpm.value));
    const counter=find('#clock'),time=pad(Math.floor(sec/60))+':'+pad(sec%60);
    if(counter.textContent!==time)counter.textContent=time;
    if(rings.hidden)find('#head').style.left=position*100/128+'%';
  }
  function backup(){
    history.push({melody:Tides.melody,bar:currentBar()});
    if(history.length>100)history.shift();
    changed();
  }
  const cells=[];
  pitches.forEach((pitch,i)=>{
    const label=document.createElement('span');
    label.textContent=pitchNames[i];
    find('.piano').append(label);
    for(let j=0;j<8;j++){
      const key=document.createElement('button');
      key.dataset.step=j;key.dataset.pitch=pitch;
      key.setAttribute('aria-label',pitchNames[i]+' 第'+(j+1)+'個八分音符');
      key.onclick=()=>{
        backup();
        const n=currentBar()*8+j;
        Tides.editNote(n,Tides.noteAt(0,n)===pitch?0:pitch);
        if(!Tides.enabled[0]){solo=-1;muted[0]=false;refreshMix();}
        renderEditor();
      };
      find('.piano').append(key);
      cells.push(key);
    }
  });
  function renderEditor(){
    const bar=currentBar();
    find('#measure').textContent='第 '+pad(bar+1)+' 小節';
    cells.forEach(cell=>{
      const j=+cell.dataset.step;
      cell.setAttribute('aria-pressed',Tides.noteAt(0,bar*8+j)===+cell.dataset.pitch);
      cell.classList.toggle('now',j===Math.floor(position)%8);
    });
    find('#undo').disabled=!history.length;
  }
  function mode(edit){
    editing=edit;
    find('.arranger').hidden=edit;
    find('.editing').hidden=!edit;
    find('#compose').setAttribute('aria-pressed',edit);
    find('#mix').setAttribute('aria-pressed',!edit);
    find('#tip').textContent=edit?'點格子寫入或清除音符':'點音符軌道跳轉　·　空白鍵播放';
    if(edit){
      renderEditor();
      if(find('.editing').getBoundingClientRect().bottom>innerHeight)
        find('.desk').scrollIntoView({block:'end',behavior:reduced.matches?'instant':'smooth'});
    }else drawScore();
  }
  find('#mix').onclick=()=>mode(false);
  find('#compose').onclick=()=>mode(true);
  find('#prev').onclick=()=>seek(currentBar()-1);
  find('#next').onclick=()=>seek(currentBar()+1);
  find('#undo').onclick=()=>{
    const prev=history.pop();
    if(!prev)return;
    Tides.arrange(scene,prev.melody);seek(prev.bar);changed();renderEditor();
  };
  find('#clear').onclick=()=>{
    backup();
    for(let i=0;i<8;i++)Tides.editNote(currentBar()*8+i,0);
    renderEditor();
  };
  find('#rewind').onclick=()=>seek(0);
  find('#loop').onclick=()=>{
    looping=!looping;seek(currentBar());updatePlayer();
    if(rings.hidden)notify(looping?'循環第 '+pad(currentBar()+1)+' 小節':'播放全部 16 小節');
  };
  start.onclick=()=>Tides.playing?pause():play();
  all('.venues button').forEach((b,i)=>b.onclick=()=>{if(scene!==i)switchScene(i);});
  all('.variants button').forEach(b=>b.onclick=()=>{
    muted=[...b.dataset.mix].map(v=>v==='0');
    bpm.value=b.dataset.tempo;
    solo=-1;changed();
    refreshMix();play();
  });
  bpm.oninput=()=>{updateTempo();changed();};
  bpm.onchange=()=>{if(playing)play();else updatePosition();};
  find('#reset').onclick=()=>{
    const before={...snapshot(),dirty};
    pause();
    switchScene(scene,{scene,notes:null,bpm:pieces[scene][3],gains:tracks.map(()=>.8),muted:tracks.map(()=>false),solo:-1});
    notify('已還原原曲　');
    const undo=document.createElement('button');
    undo.textContent='復原';
    undo.onclick=()=>{
      if(scene===before.scene&&!dirty)switchScene(before.scene,before);
      notify('已復原');
    };
    find('#toast').append(undo);
  };
  find('#midi').onclick=()=>{
    const blob=new Blob([Tides.midiFile(Number(bpm.value))],{type:'audio/midi'});
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);
    link.download=pieces[scene][5]+'-'+bpm.value+'bpm.mid';
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),3000);
  };

  const library=find('#library'),versions=find('#versions'),title=find('#version input');
  const storage='musica.studio.scores.v1';
  function read(){
    try{return JSON.parse(localStorage.getItem(storage)||'[]');}catch{return [];}
  }
  function store(records){
    try{localStorage.setItem(storage,JSON.stringify(records));return true;}
    catch{alert('瀏覽器無法儲存作品。請允許本機儲存，或下載 MIDI。');return false;}
  }
  function list(){
    const records=read();
    versions.replaceChildren();
    if(!records.length)versions.textContent='尚未儲存作品';
    records.forEach((item,i)=>{
      const row=document.createElement('div');
      row.className='version';
      row.innerHTML='<div><span></span><small></small></div><button>載入</button><button>刪除</button>';
      row.querySelector('span').textContent=item.name;
      row.querySelector('small').textContent=pieces[item.scene][0]+' · '+item.bpm+' BPM';
      const [load,remove]=row.querySelectorAll('button');
      load.onclick=()=>{
        if(cache.has(item.scene)&&item.scene!==scene&&cache.get(item.scene).dirty &&
           !confirm('取代該場景尚未儲存的編曲？'))return;
        if(item.scene===scene&&dirty&&!confirm('取代尚未儲存的編曲？'))return;
        switchScene(item.scene,item);
        library.close();notify('已載入「'+item.name+'」');
      };
      remove.onclick=()=>{
        if(confirm('刪除「'+item.name+'」？')&&store(records.filter((_,index)=>index!==i)))list();
      };
      versions.append(row);
    });
  }
  function showLibrary(save){
    list();library.showModal();
    title.value=pieces[scene][0]+' · '+(read().length+1);
    if(save){title.focus();title.select();}
  }
  find('#save').onclick=()=>showLibrary(true);
  find('#shelf').onclick=()=>showLibrary(false);
  find('.close').onclick=()=>library.close();
  find('#version').onsubmit=e=>{
    e.preventDefault();
    const name=title.value.trim();
    if(!name){title.focus();return;}
    if(store([{name,...snapshot()},...read()])){
      dirty=false;library.close();notify('作品已存入本機作品集');
    }
  };
  const rings=find('#rings'),sky=find('#sky');
  const angle=n=>Math.PI*(n/64-.5);
  // A melody cannot change during a performance. Trace it once when the
  // curtain rises, then change stroke opacity and the playhead on each frame.
  function tracePart(i){
    const radius=340-44*i,byWidth=new Map(),guide=new Path2D();
    guide.arc(0,0,radius,0,2*Math.PI);
    for(let n=0;n<128;n++){
      const pitch=Tides.noteAt(i,n);
      if(!pitch)continue;
      const width=4+pitch%10;
      if(!byWidth.has(width))byWidth.set(width,new Path2D());
      const arc=byWidth.get(width),a=angle(n);
      arc.moveTo(radius*Math.cos(a),radius*Math.sin(a));
      arc.arc(0,0,radius,a,angle(n+(i===2||i===3?6:.74)));
    }
    return {guide,byWidth};
  }
  let orbits;
  rings.onclick=e=>{
    const rect=rings.getBoundingClientRect();
    const x=(e.clientX-rect.left)/rect.width-.5,y=(e.clientY-rect.top)/rect.height-.5;
    if(Math.hypot(x,y)<.17)return;
    const phase=Math.atan2(x,-y)*8/Math.PI;
    seek(Math.floor(phase+16.025)%16,true);
  };
  rings.onkeydown=e=>{
    if(e.metaKey||e.altKey||e.ctrlKey)return;
    const bar=currentBar();
    const next={ArrowRight:bar+1,ArrowUp:bar+1,ArrowLeft:bar-1,ArrowDown:bar-1,Home:0,End:15}[e.key];
    if(next===undefined)return;
    e.preventDefault();
    seek(next);
    if(!playing)paint(0);
  };
  const dust=Array.from({length:136},()=>[Math.random(),Math.random(),.3+Math.random()]);
  function resize(){
    drawScore();
    for(const canvas of [rings,sky]){
      if(canvas.hidden) continue;
      const d=Math.min(devicePixelRatio,2,Math.sqrt(2300000/(canvas.clientWidth*canvas.clientHeight)));
      canvas.width=Math.round(canvas.clientWidth*d);
      canvas.height=Math.round(canvas.clientHeight*d);
    }
    paint(0);
  }
  function show(){
    const on=rings.hidden;
    document.body.classList.toggle('performing',on);
    orbits=on?colors.map((_,i)=>tracePart(i)):null;
    rings.hidden=!on;
    find('#show').textContent=on?'⊟　返回編曲':'⛶　展演模式';
    find('#show').setAttribute('aria-pressed',on);
    if(on&&!Tides.playing)play();
    if(!on)updatePosition();
    (on?rings:find('#show')).focus({preventScroll:true});
    resize();
    window.scrollTo(0,0);
  }
  find('#show').onclick=show;
  function paint(t){
    const c=sky.getContext('2d'),w=sky.width,h=sky.height;
    c.clearRect(0,0,w,h);
    if(reduced.matches)t=0;
    c.fillStyle='#ffe7b0';
    for(const [x,y,z] of dust){
      c.globalAlpha=.45+.34*sin(t*1.45+x*82);
      c.beginPath();
      c.arc(((x+t*.002*z)%1)*w,((y+Math.sin(x*40+t*.29)*.02-t*.017*z)%1+1)%1*h,Math.max(.6,z*w*.0008),0,Math.PI*2);
      c.fill();
    }
    if(playing&&!reduced.matches){
      const n=Math.floor(position);
      c.globalCompositeOperation='lighter';
      for(let i=0;i<5;i++){
        if(!Tides.enabled[i])continue;
        c.fillStyle=colors[i];
        // Bursts rise from the musicians on the current stage.
        for(let j=0;j<8;j++){
          const offset=(n+128-j)%128,pitch=Tides.noteAt(i,offset);
          if(!pitch)continue;
          const age=(j+position%1)/8;
          const u=(pitch*1.37+offset*6.7+i);
          c.globalAlpha=(1-age)*Tides.levels[i];
          const x=w*(.69+.064*sin(u)+age*.13*sin(u*6)),y=h*(.75-age*(.53+.16*sin(u*3)));
          c.beginPath();c.arc(x,y,(1-age)*w*.0014+.7,0,Math.PI*2);c.fill();
        }
      }
      c.globalCompositeOperation='source-over';
    }
    if(rings.hidden)return;
    const r=rings.getContext('2d'),s=rings.width;
    r.setTransform(s/800,0,0,s/800,s/2,s/2);
    r.clearRect(-400,-400,800,800);
    const glow=r.createRadialGradient(0,0,20,0,0,396);
    glow.addColorStop(0,'#020b19fa');glow.addColorStop(.87,'#050917a6');glow.addColorStop(1,'#07131a00');
    r.fillStyle=glow;r.fillRect(-400,-400,800,800);
    orbits.forEach(({guide,byWidth},i)=>{
      r.globalAlpha=Tides.enabled[i]?Tides.levels[i]:.14;
      r.strokeStyle=colors[i];r.lineWidth=1;r.stroke(guide);
      for(const [width,arc] of byWidth){r.lineWidth=width;r.stroke(arc);}
    });
    r.globalAlpha=1;r.fillStyle='#fff2ce';r.textAlign='center';
    r.font='22px Consolas,monospace';
    for(let i=0;i<16;i++){
      const a=angle(i*8),x=Math.cos(a),y=Math.sin(a);
      if(i%4===0)r.fillText(pad(i+1),372*x,372*y+7);
      else r.fillRect(362*x-2,362*y-2,4,4);
    }
    r.font='39px PMingLiU,serif';r.fillText(pieces[scene][0],0,-31);
    r.font='30px Consolas,monospace';r.fillText((looping?'↻ ':'')+pad(currentBar()+1)+' / 16',0,18);
    r.fillStyle=colors[solo]||'#f4f6ec';
    r.font='32px "Microsoft JhengHei",sans-serif';
    r.fillText(solo<0?'點圓環換小節':'獨聽 · '+Tides.names[solo],0,68,231);
    r.rotate(angle(position));r.fillRect(152,-1,215,2);
  }
  const sin=Math.sin;
  function step(time){
    if(time-lastDraw>=(reduced.matches?170:32)){
      lastDraw=time;
      if(Tides.playing){position=Tides.step;updatePosition();}
      if(playing||!reduced.matches)paint(time/1000);
    }
    requestAnimationFrame(step);
  }
  document.addEventListener('keydown',e=>{
    if(library.open||e.defaultPrevented)return;
    if(e.key==='Escape'){
      if(!rings.hidden)show();else find('#back').click();
    }
    if(e.code==='Space'&&!e.target.closest('button,input,a')){
      e.preventDefault();start.click();
    }
  });
  document.addEventListener('visibilitychange',updatePlayer);
  window.addEventListener('pageshow',updatePlayer);
  window.addEventListener('resize',resize);
  switchScene(0);resize();requestAnimationFrame(step);
})();
