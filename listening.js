(() => {
  'use strict';
  const songs=[
    ['stone-and-valley','石與山谷','Stone and Valley','暮鐘山城',
      '先跟著一個人輕輕哼唱。你聽見其他人在哪一刻加入了嗎？',
      '在同一座山谷裡，聲音可以近得像一口氣，也能寬得像整片天空。試著把注意力放在聲音的遠近，聽聽相同的旋律怎樣改變了空間感。',
      [[1,'低聲哼唱','先聽低音，也聽句子之間短短的呼吸。'],[29,'合唱進場','從鼻音轉向開口的長音，聲音一下子變寬了。'],[58,'弦樂接手','人聲退後，短促的撥弦留在底下，拉長的弦音走到前面。']],0,'medieval'],
    ['hillside-chants','山丘上的吟唱','Hillside Chants','霧冠修道院',
      '第一口呼吸之後，哼唱如何接住那幾顆清亮的音？',
      '想像你坐在修道院的側廊。撥出的音很快就散了，哼唱卻能持續到下一次換氣。兩者交錯，旋律之間的空白也有了節奏。',
      [[0,'清亮起音','聽第一顆音從明亮到漸漸消失。'],[8,'第一口氣','低聲哼唱在吸氣後慢慢浮現。'],[28,'張口吟唱','跟著哼一次，再張口唱同一個音，感受音色如何改變。']],0,'renaissance'],
    ['echoes-across-stone','石廊回聲','Echoes Across Stone','雙鐘迴廊',
      '讓耳朵跟著一聲敲擊，聽它怎麼從清晰的輪廓散入背景。',
      '敲擊的開頭很短，尾音卻延伸得很遠。當人聲開始時，試著在後面找回最初那一層閃亮的聲響。',
      [[0,'敲擊','注意音與音之間，上一顆音還在不在。'],[19,'歌聲靠近','聲音從模糊的背景移到清晰的前景。'],[116,'高音接唱','高處的旋律接過主角的位置，底下的律動依然清楚。']],1,'electronic'],
    ['night-over-the-citadel','城堡之夜','Night Over the Citadel','月河聖堂',
      '聽見歌者拖長一個母音後，試著和她一起呼吸。',
      '有時歌者把好幾個音串在一次呼氣裡，有時又將每一個音清楚地分開。比較這兩種唱法，哪一段聽起來更像說話？',
      [[9,'獨唱','聽一口氣能唱過幾個不同的音高。'],[43,'節拍浮現','用手指跟著鼓聲輕點，留意歌聲有沒有跟著停頓。'],[72,'唱名','一連串短音節為旋律畫出更清楚的邊界。']],2,'romantic'],
    ['scriptorium-call','抄寫坊的呼喚','Scriptorium Call','泥金抄寫坊',
      '撥弦像筆尖落在紙上。閉上眼，能跟著它點出拍子嗎？',
      '先用手指敲出最穩定的拍子。繼續聽下去，有些撥弦落在指尖敲下的瞬間，有些卻剛好填在兩次敲擊的空隙。',
      [[0,'筆尖落下','從短促的撥弦裡找一個穩定的脈動。'],[13,'哼唱','維持手指的速度，聽人聲如何跨過幾個拍子。'],[42,'聲音展開','開口唱出的長音為細碎的節奏拉出一條長線。']],3,'modern'],
    ['valle-doria','多利亞山谷','Valle Doria','西塔繩房',
      '找出低音回來的瞬間。旋律重新開始時，你先認出了哪個聲音？',
      '低弦拉出重量，敲擊留下間隙。等第二輪旋律回來，試著只追蹤底下的節奏，再把注意力移回最上面的弦樂。',
      [[0,'低弦','先記住開頭的方向，留意長音下方的短聲。'],[16,'停頓','旋律暫時讓開，聽見了幾下敲擊？'],[35,'再現','熟悉的旋律重回耳邊，這次只跟著低音走。']],4,'classical'],
    ['mountain-chimes','山間鐘語','Mountain Chimes','石橋燭市',
      '想像正在穿過橋上的人群。哪個聲音讓你開始想跟著走？',
      '先讓弦樂領路，等到有了清楚的拍手聲，試著用腳踩出重拍。回到開頭，同樣的脈動還能從弦樂裡聽出來嗎？',
      [[0,'弦樂領路','先聽弦樂高低交替的走向。'],[57,'拍手加入','拍手與低鼓交替，試著跟其中一個走。'],[88,'旋律重逢','另一層旋律加入時，仍然跟著原來的拍手聲。']],5,'rock']
  ].map(([id,title,english,place,question,explain,cues,site,study])=>({id,title,english,place,question,explain,cues,site,study,duration:TrackWaves[id].seconds,samples:TrackWaves[id].samples}));
  const lessons=window.ListeningLessons;
  const domains=['藝術音樂','流行宇宙','媒介宇宙'];
  const $=id=>document.getElementById(id), $$=s=>[...document.querySelectorAll(s)];
  const glyphs={
    play:'<path d="M6 3.8Q6 2.6 7.4 3.3L21 11.2Q22.3 12 21 12.8L7.4 20.7Q6 21.4 6 20.2Z" fill="currentColor" stroke="none"/>',
    pause:'<path d="M6 4h4v16H6zM14 4h4v16h-4z" fill="currentColor" stroke="none"/>',
    prev:'<path d="M5 5v14"/><path d="M19 5 8 12l11 7Z" fill="currentColor"/>',
    next:'<path d="M19 5v14"/><path d="M5 5l11 7-11 7Z" fill="currentColor"/>',
    repeat:'<path d="m15 2 4 4-4 4M19 6H7q-4 0-4 4v2m6 10-4-4 4-4m-4 4h12q4 0 4-4v-2"/>',
    heart:'<path d="M12 20.8 3.6 12C-2 5.4 6.6-.4 12 6.3 17.4-.4 26 5.4 20.4 12Z"/>',
    volume:'<path d="M3 9v6h4l5 4V5L7 9ZM16 8q3 4 0 8m3-11q6 7 0 14"/>',
    mute:'<path d="M3 9v6h4l5 4V5L7 9ZM16 9l6 6m-6 0 6-6"/>',
    close:'<path d="m5 5 14 14M5 19 19 5"/>',
    expand:'<path d="M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5"/>',
    arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
    lines:'<path stroke-width="2.2" d="M3 10v4m4-9v14m5-11v8m5-13v18m4-12v6"/>'
  };
  const svg=name=>'<svg viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" fill="none" aria-hidden="true">'+glyphs[name]+'</svg>';
  const icon=(el,name)=>{el.dataset.icon=name;el.innerHTML=svg(name)};
  $$('[data-icon]').forEach(el=>icon(el,el.dataset.icon));
  const time=s=>[Math.floor(s/60),Math.floor(s%60)].map(n=>String(n).padStart(2,'0')).join(':');
  const number=i=>String(i+1).padStart(2,'0');
  const key=id=>'musica.listen.'+id;
  function get(id,fallback){try{return JSON.parse(localStorage.getItem(key(id)))??fallback}catch{return fallback}}
  function save(id,value){try{localStorage.setItem(key(id),JSON.stringify(value))}catch{}}
  const favs=new Set(get('favs',[])),record=$('record'),vis=Resonance.create($('soundshape'));
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const src=t=>'audio/medieval/'+t.id+'.mp3';
  const localFile=location.protocol==='file:';
  const all=[...songs,...lessons];
  let track,index,lab,mode=0,playing=false,offset=0,since=0,epoch=0,voices=[],buffers,building;
  let ctx,master,analyser,volume=get('volume',.82),muted=false,auto=get('auto',true),loop=false;
  const activeGroup=()=>Math.floor(index/7);
  const route=x=>x.cues?'listen/'+x.id:x.id;
  function bindVolume(){
    const value=muted?0:volume;
    if(master)master.gain.setTargetAtTime(value,ctx.currentTime,.018);
    if(localFile)record.volume=value;
    $('volume').value=value;
    $('volume').style.setProperty('--vol',value*100+'%');
    icon($('mute'),value?'volume':'mute');
    $('mute').setAttribute('aria-label',value?'靜音':'取消靜音');
    $('mute').title=value?'靜音':'取消靜音';
  }
  function audioReady(){
    if(!ctx){
      ctx=new AudioContext();
      analyser=ctx.createAnalyser();analyser.fftSize=512;analyser.smoothingTimeConstant=.83;
      master=ctx.createGain();
      // Browsers mute media routed from opaque file origins into Web Audio.
      if(!localFile)ctx.createMediaElementSource(record).connect(analyser);
      analyser.connect(master).connect(ctx.destination);
      vis.source(analyser);bindVolume();
    }
    if(ctx.state!=='running')ctx.resume();
  }
  function position(){
    if(!playing)return offset;
    if(!lab)return record.currentTime;
    if(!voices.length)return offset;
    return clamp(ctx.currentTime-since,0,track.duration);
  }
  function snapshot(buffer){
    const a=buffer.getChannelData(0),hop=Math.floor(a.length/216);
    const peaks=Array.from({length:216},(_,i)=>{
      let sum=0;
      for(let t=i*hop;t<(i+1)*hop;t++)sum+=a[t]**2;
      return Math.sqrt(sum/hop);
    });
    const max=Math.max(.001,...peaks);
    return peaks.map(x=>Math.round(100*(x/max)**.74));
  }
  function prepare(){
    const item=track;
    if(building)return building;
    building=Promise.all([item.render(0),item.render(1)]).then(pair=>{
      if(track!==item)return;
      buffers=pair;
      item.peaks=pair.map(snapshot);
      refresh();
    });
    return building;
  }
  function stopSources(){
    for(const {node,gain} of voices){
      node.onended=null;
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(0,ctx.currentTime,.006);
      node.stop(ctx.currentTime+.03);
    }
    voices=[];
  }
  function startExercise(){
    stopSources();
    const start=ctx.currentTime+.032;
    since=start-offset;
    // Run the two versions on exactly the same sample clock. A switch only moves the gains.
    voices=buffers.map((buffer,i)=>{
      const node=ctx.createBufferSource(),gain=ctx.createGain();
      node.buffer=buffer;node.connect(gain).connect(analyser);
      gain.gain.value=0;
      if(i===mode)gain.gain.linearRampToValueAtTime(1,start+.008);
      if(!i)node.onended=ended;
      node.start(start,offset);
      return {node,gain};
    });
  }
  function playback(on){
    playing=on;
    vis.play(on);icon($('play'),on?'pause':'play');
    $('play').setAttribute('aria-label',on?'暫停':'播放');
    $('play').title=(on?'暫停':'播放')+'（空白鍵）';
    refresh();
  }
  function pause(){
    ++epoch;offset=position();record.pause();stopSources();playback(false);
  }
  async function play(){
    if(playing)return;
    const token=++epoch;
    if(offset>=track.duration-.05)offset=0;
    $('notice').textContent='';
    try{
      audioReady();
      playback(true);
      if(lab){
        if(!buffers){$('notice').textContent='正在準備兩個版本…';await prepare()}
        if(token!==epoch)return;
        $('notice').textContent='';startExercise();
      }else{
        if(record.getAttribute('src')!==src(track))record.src=src(track);
        if(Math.abs(record.currentTime-offset)>.05)record.currentTime=offset;
        await record.play();
      }
    }catch(error){
      if(token!==epoch)return;
      pause();building=null;
      $('notice').textContent='無法播放這一段，請再次按播放鍵或切換曲目。';
    }
  }
  function seek(to,listen=false){
    offset=clamp(to,0,track.duration);
    if(playing){
      if(lab&&voices.length)startExercise();
      if(!lab)record.currentTime=offset;
    }else if(listen)play();
    refresh();
  }
  function ended(){
    if(!playing)return;
    pause();offset=0;refresh();
    if(loop)play();else if(auto&&!lab&&index<songs.length-1)go(songs[index+1],true);
  }
  function compare(n){
    mode=n;
    $$('#compare button').forEach((b,i)=>b.setAttribute('aria-pressed',i===mode));
    voices.forEach(({gain},i)=>gain.gain.setTargetAtTime(i===n?1:0,ctx.currentTime,.012));
    refresh();
  }
  function step(d){
    const group=lab?lessons:songs;
    go(group[(index+d+group.length)%group.length],playing,true);
  }
  record.onended=ended;
  $('play').onclick=()=>playing?pause():play();
  $('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
  $('repeat').onclick=()=>{loop=!loop;$('repeat').setAttribute('aria-pressed',loop)};
  $('volume').oninput=e=>{volume=+e.target.value;muted=false;save('volume',volume);bindVolume()};
  $('mute').onclick=()=>{if(!volume){volume=.8;muted=false}else muted=!muted;bindVolume()};
  $('auto').setAttribute('aria-checked',auto);
  $('auto').onclick=()=>{auto=!auto;save('auto',auto);$('auto').setAttribute('aria-checked',auto)};
  $$('#compare button').forEach((b,i)=>b.onclick=()=>{compare(i);play()});
  bindVolume();
  const timeline=$('timelineRange'),wave=$('wave'),ink=wave.getContext('2d');
  function draw(ratio){
    const values=lab?track.peaks?.[mode]:track.samples;
    const {width:w,height:h}=wave;
    const count=clamp(Math.floor(wave.clientWidth/4.4),42,216);
    const stride=w/count;
    ink.clearRect(0,0,w,h);
    for(let i=0;i<count;i++){
      let a=0;
      if(values)for(let j=Math.round(i*216/count);j<Math.round((i+1)*216/count);j++)a=Math.max(a,values[j]);
      const bar=Math.max(2,Math.pow(a/100,1.26)*h*.94);
      ink.strokeStyle=(i/count<=ratio)?'#f2c988':lab?'#79ab9f':'#739891';
      const x=(i+.5)*stride;
      ink.beginPath();ink.lineWidth=stride*.55;ink.lineCap='round';
      ink.moveTo(x,(h-bar)*.5);ink.lineTo(x,(h+bar)*.5);ink.stroke();
    }
    if(!lab)track.cues.forEach(([s])=>{
      const x=clamp(w*s/track.duration,3,w-3);
      ink.fillStyle='#ffe3a8';ink.beginPath();ink.moveTo(x-4,0);ink.lineTo(x+4,0);ink.lineTo(x,7);ink.fill();
    });
  }
  function refresh(){
    if(!track)return;
    const t=position(),ratio=t/track.duration;
    timeline.value=t;timeline.setAttribute('aria-valuetext',time(t)+' / '+time(track.duration));
    $('elapsed').textContent=time(t);draw(ratio);vis.seek(ratio);
    if(!lab){
      const list=$$('#notes button');
      list.forEach((b,i)=>b.classList.toggle('hot',(playing||t>0)&&t>=track.cues[i][0]&&t<(track.cues[i+1]?.[0]??Infinity)));
    }
  }
  new ResizeObserver(()=>{
    const scale=Math.min(3,window.devicePixelRatio*1.5);
    wave.width=Math.round(wave.clientWidth*scale);
    wave.height=Math.round(wave.clientHeight*scale);
    refresh();
  }).observe(wave);
  timeline.oninput=e=>seek(+e.target.value);
  timeline.onpointermove=e=>{
    if(e.pointerType==='touch')return;
    const rect=timeline.getBoundingClientRect(),p=clamp((e.clientX-rect.left)/rect.width,0,1);
    const tooltip=$('hoverTime');tooltip.hidden=false;tooltip.style.left=clamp(p,.05,.95)*100+'%';tooltip.textContent=time(track.duration*p);
  };
  timeline.onpointerleave=()=>{$('hoverTime').hidden=true};
  setInterval(()=>{if(playing&&!document.hidden)refresh()},85);
  function markFavourite(){
    const on=favs.has(track.id);
    $('love').setAttribute('aria-pressed',on);
    $('love').title=on?'移出收藏':'收藏';
    $('love').setAttribute('aria-label',$('love').title);
    $('total').textContent=favs.size||'';
  }
  function toggleFavourite(id){
    if(favs.has(id))favs.delete(id);else favs.add(id);
    save('favs',[...favs]);markFavourite();
  }
  $('love').onclick=()=>toggleFavourite(track.id);
  function list(){
    const root=$('drawerContent');root.replaceChildren();
    $('drawerTitle').textContent='我的收藏';
    if(!favs.size)root.innerHTML='<p>選擇播放器旁的愛心，即可把喜歡的作品和聽感實驗留在這台裝置上。</p>';
    for(const id of favs){
      const t=all.find(item=>item.id===id);
      if(!t)continue;
      const row=document.createElement('div');row.className='drawer-row';
      row.innerHTML='<a href="#'+route(t)+'">'+t.title+'<small>'+(t.place||t.name)+'　/　'+t.english+'</small></a><button class="saved" aria-label="移除收藏 '+t.title+'">'+svg('heart')+'</button>';
      row.firstChild.onclick=e=>{e.preventDefault();$('drawer').close();go(t,true);showPlayer()};
      row.lastChild.onclick=()=>{toggleFavourite(t.id);list()};
      root.append(row);
    }
  }
  $('myList').onclick=()=>{list();$('drawer').showModal()};
  $('about').onclick=()=>{
    $('drawerTitle').textContent='音樂宇宙';
    $('drawerContent').innerHTML='<div class="prose"><p>從一段音樂開始，選一個聲音，留意它怎麼來、怎麼走。聆聽室收錄七首為「暮鐘山城」挑選的配樂，描繪想像中的中世紀山城。</p><br><p>聽感實驗的示範由瀏覽器即時合成。延伸曲目供你按曲名查找，實驗中播放的是獨立的教學練習。</p><br><p>按空白鍵播放或暫停，左右鍵快轉或倒退五秒。在實驗中按 A、B 比較兩個版本。收藏與編曲只儲存在本機瀏覽器。</p></div>';
    $('drawer').showModal();
  };
  $('close').onclick=()=>$('drawer').close();
  $('drawer').onclick=e=>{if(e.target===$('drawer')){
    const box=e.target.getBoundingClientRect();
    if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)e.target.close();
  }};
  function focusMode(){
    const active=document.body.classList.toggle('focused');
    $('focus').setAttribute('aria-pressed',active);icon($('focus').firstElementChild,active?'close':'expand');
    $('focus').lastElementChild.textContent=$('focus').title=active?'退出專注':'專注聆聽';
    $('focus').setAttribute('aria-label',$('focus').title);
  }
  $('focus').onclick=focusMode;
  document.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||$('drawer').open||e.target.matches('input'))return;
    if(e.key==='Escape'&&document.body.classList.contains('focused'))focusMode();
    else if(e.code==='Space'&&!e.target.closest('a,button')){e.preventDefault();$('play').click()}
    else if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();seek(position()+(e.key==='ArrowLeft'?-5:5))}
    else if(lab&&['a','b'].includes(e.key.toLowerCase())){compare(e.key.toLowerCase()==='a'?0:1);play()}
  });
  function info(){
    const dest=$('more');
    if(!lab){
      const item=lessons.find(x=>x.id===track.study);
      dest.innerHTML='<div><div class="eyebrow">LISTENING NOTES</div><h2>聽見什麼？</h2><p>'+track.explain+'</p>'+
        '<a class="outlink" href="#'+item.id+'">做個實驗　'+item.title+svg('arrow')+'</a>'+
        '<a class="outlink" href="'+$('walkNav').getAttribute('href')+'">走進'+track.place+svg('arrow')+'</a>'+
        '<a class="outlink" href="'+src(track)+'" download="'+track.english+'.mp3">下載這首錄音　MP3 ↓</a></div><ol></ol>';
      for(let [s,name,detail] of track.cues){
        const li=document.createElement('li');
        li.innerHTML='<button><b>'+time(s)+'</b><span><strong>'+name+'</strong>'+detail+'</span></button>';
        li.firstChild.onclick=()=>seek(s,true);dest.lastChild.append(li);
      }
    }else{
      const data=MusicGuide[track.id];
      dest.innerHTML='<div><div class="eyebrow">A / B　·　'+track.bpm+' BPM</div><h2>差別在哪裡？</h2><p>'+track.explain+'</p>'+
        '<a class="outlink" href="'+$('walkNav').getAttribute('href')+'">走進'+track.name+'的街道'+svg('arrow')+'</a><a class="outlink" href="studio.html">到創聲星試著編曲'+svg('arrow')+'</a></div>'+
        '<div><div class="eyebrow">'+data.years+'</div><h2>'+track.name+'的三個切面</h2>'+
        data.topics.map(([topic,description],i)=>{
          const [title,artist,year,note]=data.works[i];
          return '<details><summary>'+topic+'</summary><p>'+description+'</p><div class="works"><small>延伸聆聽　/　'+note+'</small><br>'+title+'<span>'+artist+'　·　'+year+'</span></div></details>'
        }).join('')+'</div>';
    }
  }
  function collection(){
    $('shelfTitle').textContent=lab?'聽感實驗':'暮鐘山城';
    $('collection').textContent=lab?'21 STUDIES':'中世紀選集　/　07 首';
    $('auto').hidden=lab;$('categories').hidden=!lab;
    const choices=lab?lessons.slice(activeGroup()*7,activeGroup()*7+7):songs;
    $$('#categories button').forEach((el,i)=>el.setAttribute('aria-pressed',i===activeGroup()));
    $('items').replaceChildren();
    choices.forEach((t,i)=>{
      const b=document.createElement('button');
      b.innerHTML='<div class="cover"><canvas aria-hidden="true"></canvas><small>'+number(i)+'</small><span class="status">'+svg(t===track?'lines':'play')+'</span></div>'+
        '<strong>'+(lab?t.name:t.title)+'</strong><em>'+(lab?t.title:t.english)+'</em>';
      b.setAttribute('aria-label',(lab?'選擇':'播放')+(lab?t.name+'　':'')+t.title);
      b.onclick=()=>{
        if(t===track)$('play').click();
        else go(t,true,true);
        showPlayer();
      };
      if(t===track)b.setAttribute('aria-current','true');
      $('items').append(b);
      Resonance.cover(b.querySelector('canvas'),lab?activeGroup()*7+i:i);
    });
    const selected=$('items').querySelector('[aria-current]');
    if(selected&&$('items').scrollWidth>$('items').clientWidth){
      $('items').scrollLeft+=selected.getBoundingClientRect().left-$('items').getBoundingClientRect().left-18;
    }
  }
  domains.forEach((d,i)=>{
    const b=document.createElement('button');b.textContent=d;
    b.onclick=()=>go(lessons[i*7],playing,true);
    $('categories').append(b);
  });
  function showPlayer(){
    if($('title').getBoundingClientRect().top<0){
      document.querySelector('.intro').scrollIntoView({block:'start'});
    }
    $('play').focus({preventScroll:true});
  }
  function select(t,run=false){
    if(track)pause();
    track=t;
    lab=!track.cues;
    index=(lab?lessons:songs).indexOf(track);
    offset=0;mode=0;buffers=building=null;
    if(record.hasAttribute('src')){record.removeAttribute('src');record.load()}
    $('notice').textContent='';
    $('listenNav').toggleAttribute('aria-current',!lab);
    $('lessonNav').toggleAttribute('aria-current',lab);
    $(lab?'lessonNav':'listenNav').setAttribute('aria-current','page');
    $(lab?'lessonNav':'listenNav').href='#'+route(track);
    $('walkNav').href='walk.html?planet='+(lab?track.id:'medieval')+'&site='+(track.site||0)+(lab?'':'#listen/'+track.id);
    document.body.classList.toggle('lab',lab);
    document.title=track.title+' · '+(lab?'聽感實驗':'聆聽室')+' · Musica Universalis';
    $('title').className=track.title.length>7?'xlong':track.title.length>4?'long':'';
    $('title').textContent=track.title;
    $('kicker').textContent=lab?domains[activeGroup()]+'　/　'+track.name:'中世紀　/　'+track.place;
    $('subtitle').textContent=track.english;
    $('lead').textContent=track.question;
    $('length').textContent=time(track.duration);
    timeline.max=track.duration;
    $('compare').hidden=!lab;
    $('notes').replaceChildren();
    if(lab){
      $$('#compare button span').forEach((el,i)=>el.textContent=track.labels[i]);
      compare(0);
      $('notes').innerHTML=svg('lines')+'播放時切換 A / B，從同一拍比較。<a href="#more">看解說 ↓</a>';
      $('notes').querySelector('a').onclick=e=>{
        e.preventDefault();
        $('more').scrollIntoView();
        $('more').focus({preventScroll:true});
      };
      prepare().catch(()=>{if(track===t){building=null;$('notice').textContent='示範尚未就緒，請按播放重試。'}});
    }else{
      for(let [s,name] of track.cues){
        const cue=document.createElement('button');
        cue.innerHTML='<b>'+time(s)+'</b>'+name;
        cue.onclick=()=>seek(s,true);
        $('notes').append(cue);
      }
    }
    loop=lab;$('repeat').setAttribute('aria-pressed',loop);
    collection();markFavourite();info();vis.theme(lab?index+1:index);
    playback(false);
    if(run)play();
  }
  function go(t,run=false,replace=false){
    const target='#'+route(t);
    if(location.hash!==target)history[replace?'replaceState':'pushState'](null,'',target);
    select(t,run);
  }
  function navigate(){
    const hash=location.hash.slice(1);
    if(hash==='more'||hash==='play')return;
    const t=hash==='learn'?lessons[0]:all.find(x=>route(x)===hash)||songs[0];
    if(track!==t)select(t);
    scrollTo(0,0);
  }
  document.querySelector('.skip').onclick=e=>{e.preventDefault();$('play').focus()};
  window.addEventListener('hashchange',navigate);
  window.addEventListener('pagehide',pause);
  if(['#play','#more'].includes(location.hash))history.replaceState(null,'','#listen');
  navigate();
})();
