(() => {
  const find=s=>document.querySelector(s);
  const all=s=>[...document.querySelectorAll(s)];
  const pad=n=>String(n).padStart(2,'0');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const colors=['#88e0cb','#ebc585','#8fbde4','#d3ace2','#ed957b'];
  const listening=[
    '鋼片琴的高音很快亮起，再慢慢消散。試著哼出第一句。',
    '柔音鋼琴把和弦拆開彈奏。聽聽它在哪幾拍留白。',
    '弦樂從輕到重拉出兩個長音。聽聽下一小節換了哪個音。',
    '大提琴在每小節的第一拍進入。跟著低音的高低起伏走一遍。',
    '試著邊聽邊拍四下。留意整拍之間較輕的鼓點。'
  ];
  const pieces=[
    ['潮汐之間','BETWEEN TIDES','從第 5 小節開始，鼓點加入。試著關掉它，再聽一次。',76,'#88e0cb','Between-Tides'],
    ['月落花影','MOON GARDEN','按下鋼片琴旁的 S 獨奏，聽三個音怎麼慢慢往下走。',64,'#d6b7ee','Moon-Garden'],
    ['破曉協奏曲','DAYBREAK','先聽大提琴的低音，再把弦樂加回來。和聲有什麼變化？',96,'#ebc585','Daybreak']
  ];
  const bpm=find('#bpm'),start=find('#start'),score=find('#notes');
  const cache=new Map(),history=[];
  const pitches=[81,79,77,76,74,72,71,69,67,65,64,62,60];
  const pitchNames=['A5','G5','F5','E5','D5','C5','B4','A4','G4','F4','E4','D4','C4'];
  let scene=0,position=0,looping=false,editing=false,solo=-1,dirty=false,exporting=false;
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
    const [name,en,,tempo,theme]=track;
    document.body.style.setProperty('--accent',theme);
    all('.venues button').forEach((el,i)=>el.setAttribute('aria-pressed',i===id));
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
    else {updatePosition();paint();}
  }
  function updatePlayer(){
    playing=Tides.playing;
    start.setAttribute('aria-pressed',playing);
    start.setAttribute('aria-label',playing?'暫停':'播放');
    start.querySelector('path').setAttribute('d',playing?'M5 4h5v16H5zm9 0h5v16h-5z':'M6 3v18l14-9Z');
    find('#loop').setAttribute('aria-pressed',looping);
    find('#loop').title=looping?'取消單節循環':'循環目前小節';
    updatePosition();
    paint();
  }
  function updateTempo(){
    const n=Number(bpm.value);
    find('output[for=bpm]').textContent=n+' BPM';
    bpm.style.setProperty('--percent',(n-56)/.6+'%');
  }
  function updateExport(){
    const silent=!Tides.enabled.some((on,i)=>on&&Tides.levels[i]&&(i!==0||Tides.melody.some(Boolean)));
    find('#midi').disabled=silent;
    find('#wav').disabled=silent||exporting;
  }
  function refreshMix(){
    tracks.forEach(({button,s,slider,value},i)=>{
      const on=solo<0?!muted[i]:solo===i;
      if(Tides.enabled[i]!==on)Tides.toggle(i);
      button.setAttribute('aria-pressed',on);
      s.setAttribute('aria-pressed',solo===i);
      slider.value=Math.round(Tides.levels[i]*100);
      slider.style.setProperty('--percent',slider.value+'%');
      value.textContent=slider.value;
    });
    const drumHint=['從第 5 小節起，用手輕拍四下。哪些鼓聲落在兩拍之間？','每小節只有兩下鼓聲，分別在第 1 拍和第 3 拍。'][scene];
    find('#story').textContent=solo===4&&drumHint?drumHint:solo<0?pieces[scene][2]:listening[solo];
    updateExport();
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
      if(!enabled){
        const drumBreak=i===4&&scene===0&&(currentBar()<4||currentBar()>11);
        if(drumBreak||!Tides.playing)play(drumBreak?32:Math.floor(position));
      }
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
    return {button,s,slider,value};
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
      bars.forEach((b,i)=>b.setAttribute('aria-current',bar===i));
      find('#position').textContent=pad(bar+1);
      if(editing)renderEditor();
    }
    if(lastTick!==n){
      lastTick=n;
      if(editing)cells.forEach(cell=>cell.classList.toggle('now',+cell.dataset.step===n%8));
    }
    const sec=Math.floor(position*30/Number(bpm.value));
    find('#clock').textContent=pad(Math.floor(sec/60))+':'+pad(sec%60);
    find('#head').style.left=position*100/128+'%';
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
    updateExport();
    paint();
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
    notify(looping?'循環第 '+pad(currentBar()+1)+' 小節':'播放全部 16 小節');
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
  function download(blob,name){
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);
    link.download=name;
    link.click();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
  }
  const filename=()=>pieces[scene][5]+'-'+bpm.value+'bpm';
  find('#midi').onclick=()=>{
    download(new Blob([Tides.midiFile(Number(bpm.value))],{type:'audio/midi'}),filename()+'.mid');
  };
  find('#wav').onclick=async()=>{
    const name=filename()+'.wav',button=find('#wav');
    exporting=true;
    button.disabled=true;
    button.textContent='匯出中';
    notify('正在製作 16 小節的 WAV 音訊…');
    try{
      const blob=await Tides.wavFile(Number(bpm.value));
      download(blob,name);
      notify('已匯出 '+name);
    }catch{
      notify('無法製作 WAV，請重試或下載 MIDI。');
    }finally{
      exporting=false;
      button.textContent='WAV ↓';
      updateExport();
    }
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
           !confirm('取代該曲尚未儲存的編曲？'))return;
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
  const rings=find('#rings'),paths=find('#paths');
  const tau=Math.PI*2;
  function resize(){
    drawScore();
    for(const canvas of [rings,paths]){
      if(!canvas.clientWidth)continue;
      const d=Math.min(devicePixelRatio,2,Math.sqrt(3300000/(canvas.clientWidth*canvas.clientHeight)));
      canvas.width=Math.round(canvas.clientWidth*d);
      canvas.height=Math.round(canvas.clientHeight*d);
    }
    paint();
  }
  function show(){
    const on=rings.hidden;
    document.body.classList.toggle('performing',on);
    rings.hidden=!on;
    find('#show').textContent=on?'↙　返回編曲':'環形樂譜　↗';
    find('#show').setAttribute('aria-pressed',on);
    if(on&&!Tides.playing)play();
    resize();
    window.scrollTo(0,0);
  }
  find('#show').onclick=show;

  // Five continuous pitch contours. Every bead marks an actual onset in
  // the score. The ordinate and curvature follow the instrument's register.
  function contours(){
    if(!paths.clientWidth)return;
    const c=paths.getContext('2d'),w=paths.clientWidth,h=paths.clientHeight;
    const d=paths.width/w;
    c.setTransform(d,0,0,d,0,0);
    c.clearRect(0,0,w,h);
    const p=position/128,phase=reduced.matches?0:p*tau;
    const ox=w*.04,width=w*.92;
    const size=Math.min(w/680,h/270);
    const x=n=>ox+width*n/128;
    const bloom=(a,b,r,color,k)=>{
      const light=c.createRadialGradient(a,b,0,a,b,r);
      light.addColorStop(0,color);light.addColorStop(1,color+'00');
      c.fillStyle=light;c.globalAlpha=k;c.fillRect(a-r,b-r,r*2,r*2);
    };
    c.strokeStyle='#a3dfce';
    c.lineWidth=.9;
    for(let j=0;j<=16;j++){
      c.globalAlpha=j%4===0?.19:.055;
      const n=x(j*8);
      c.beginPath();
      c.moveTo(n,h*.21);c.lineTo(n,h*.78);
      c.stroke();
      if(j%4===0){
        c.fillStyle='#b3d7cb';c.globalAlpha=.62;
        c.beginPath();c.arc(n,h*.21,1.6*size,0,tau);c.fill();
      }
    }
    c.globalCompositeOperation='lighter';
    for(let i=4;i>=0;i--){
      const color=colors[i];
      const level=Tides.enabled[i]?Tides.levels[i]:0;
      const points=[];
      for(let j=0;j<128;j++){
        const pitch=Tides.noteAt(i,j);
        if(!pitch)continue;
        const delta=i===4?(j%4===0?.10:-.15):(pitch-[71,58,57,40][i])*.014;
        points.push([j,delta]);
      }
      if(!points.length)continue;
      let prev=0;
      const profile=[];
      for(let j=0;j<=256;j++){
        const n=j*.5,t=j/256;
        while(prev+1<points.length&&points[prev+1][0]<=n)prev++;
        const a=points[prev],b=points[(prev+1)%points.length];
        const u=Math.max(0,(n-a[0])/((prev===points.length-1?128:b[0])-a[0]));
        const note=a[1]+(b[1]-a[1])*(.5-.5*Math.cos(Math.PI*u));
        const swell=Math.sin(Math.PI*t)**.93;
        const curl=Math.sin((t*(1.05+i*.13+scene*.1)+i*.22)*tau-phase*.62);
        const offset=(i-2)*.051+.18*curl-.52*note;
        profile.push(h*(.49+offset*(.21+swell*.79)));
      }
      c.strokeStyle=color;
      for(let line=-8;line<=8;line++){
        c.lineWidth=size*(line===0?1.35:.78);
        c.globalAlpha=(line===0?.86:.23)*(level+.065);
        c.beginPath();
        profile.forEach((y,j)=>{
          const t=j/256;
          const spread=.032+.083*Math.sin(t*tau*2.3+phase+i);
          const v=y+h*spread*Math.sin(Math.PI*t)*line/8;
          if(!j)c.moveTo(x(0),v);else c.lineTo(x(j/2),v);
        });
        c.stroke();
      }
      for(const [n] of points){
        const acute=playing&&position>=n&&position-n<2;
        const a=x(n),b=profile[n*2];
        if(acute||i===0&&n%8===0)bloom(a,b,(acute?36:19)*size,color,level*(acute?.42:.22));
        c.fillStyle=acute?'#fff6da':color;c.globalAlpha=(n%4?.66:1)*(level+.045);
        c.beginPath();c.arc(a,b,(acute?3.5:n%4?1.1:2)*size,0,tau);c.fill();
      }
    }
    c.globalCompositeOperation='source-over';
    if(playing||position>0){
      c.globalAlpha=.88;c.fillStyle='#ffe6b8';
      c.fillRect(x(position),h*.2,Math.max(1,size),h*.6);
    }
    c.globalAlpha=1;
  }
  function paint(){
    if(rings.hidden){contours();return;}
    const r=rings.getContext('2d'),s=rings.width;
    r.setTransform(s/800,0,0,s/800,s/2,s/2);
    r.clearRect(-400,-400,800,800);
    const glow=r.createRadialGradient(0,0,12,0,0,395);
    glow.addColorStop(0,'#102a2b');glow.addColorStop(1,'#07141600');
    r.fillStyle=glow;r.fillRect(-400,-400,800,800);
    const angle=n=>Math.PI*(n/64-.5);
    for(let i=0;i<128;i++){
      r.save();r.rotate(angle(i));r.globalAlpha=i%8?.24:.8;
      r.fillStyle='#f4e9c3';r.fillRect(360,-.9,i%8?4:13,1.8);
      r.restore();
    }
    colors.forEach((color,i)=>{
      const radius=340-44*i;
      r.globalAlpha=Tides.enabled[i]?Tides.levels[i]:.14;
      r.strokeStyle=color;r.lineWidth=1;r.beginPath();r.arc(0,0,radius,0,tau);r.stroke();
      for(let n=0;n<128;n++){
        const pitch=Tides.noteAt(i,n);
        if(!pitch)continue;
        r.beginPath();r.lineWidth=4+pitch%10;
        r.arc(0,0,radius,angle(n),angle(n+([2,3].includes(i)?6:.74)));r.stroke();
      }
    });
    r.globalAlpha=1;r.fillStyle='#fff2ce';r.textAlign='center';
    r.font='39px PMingLiU,serif';r.fillText(pieces[scene][0],0,0);
    r.font='22px Consolas';r.fillText(pad(currentBar()+1)+' / 16',0,49);
    r.rotate(angle(position));r.fillRect(142,-1,234,2);
  }
  function step(time){
    if(time-lastDraw>=(reduced.matches?170:32)){
      lastDraw=time;
      if(Tides.playing){position=Tides.step;updatePosition();}
      if(playing)paint();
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
