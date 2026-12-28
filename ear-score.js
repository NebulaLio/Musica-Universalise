// Original ear-training études for the 21 planets. Nothing here depends on streamed music.
// Beat coordinates are shared by both versions so a listener can switch in place.
(() => {
  'use strict';

  const rate = 44100;
  const hz = key => 440 * 2 ** ((key - 69) / 12);
  const timeAt = (beats, bpm) => Math.round(beats * 60 / bpm * rate);
  const choose = (values, i) => values[i % values.length];
  const pitch = (start, intervals) => intervals.map(x => x + start);
  const lessons = [];

  // Each control describes the *actual score parameter*. The two named examples
  // are ordinary positions on the same control. Custom settings share the clock.
  const scale=(name,lanes,values,a,b,format=String)=>({kind:'scale',name,lanes,values,a,b,format});
  const pads=(name,lanes,a,b)=>({kind:'pads',name,lanes,a,b});
  const percent=v=>Math.round(v*100)+'%';
  const cents=v=>v+' 音分';
  const controls={
    medieval:scale('持續低音',['歌聲','低音'],[0,45,48,50,53,55],0,50,v=>({0:'關閉',45:'A2',48:'C3',50:'D3',53:'F3',55:'G3'})[v]),
    renaissance:scale('第二聲部晚幾拍',['先唱','模仿'],[0,1,2,3,4,5,6,7,8],0,4,v=>v?v+' 拍':'獨奏'),
    baroque:scale('每次加幾個短音',['高聲部','伴奏'],[0,2,4,6,8],0,4,v=>v+' 個'),
    classical:scale('落在哪個和弦',['旋律','鋼琴'],[0,1,2,3],0,3,v=>['屬和弦 G','小和弦 Am','下屬和弦 F','主和弦 C'][v]),
    romantic:scale('時間伸縮幅度',['弦樂','鋼琴'],[0,.17,.34,.51,.68,.85,1.02],0,.68,v=>v.toFixed(2)+' 拍'),
    modern:pads('點亮重音',['短音','重音'],'10101010','10010010'),
    contemporary:scale('木琴最終落後',['鋼琴','木琴'],[0,.125,.25,.375,.5,.625,.75,.875,1],0,.5,v=>v+' 拍'),
    blues:scale('推弦高度',['吉他','貝斯'],[0,25,50,75,100,125,150,175,200],0,100,cents),
    jazz:scale('後半拍落點',['吹奏','貝斯'],[.5,.54,.58,.62,2/3,.71,.75],.5,2/3,v=>v===2/3?'⅔ 拍':percent(v)),
    rock:pads('點選小鼓拍點',['小鼓','大鼓'],'1010','0101'),
    soul:scale('貝斯提前量',['貝斯','小鼓'],[0,.125,.25,.375,.5,.625,.75],0,.5,v=>v+' 拍'),
    hiphop:pads('點格子換切片',['銅管','貝斯'],'1234','1332'),
    electronic:scale('濾波器開到多亮',['高頻','低頻'],[580,900,1400,2200,3500,5600,7800,9900,14000],580,9900,v=>v+' Hz'),
    pop:scale('加唱聲部的音量',['主奏','疊奏'],[0,.125,.25,.375,.5,.625,.75,.875,1],0,1,percent),
    vinyl:scale('表面雜音',['樂音','細響'],[0,.2,.4,.6,.8,1,1.2,1.4],0,1,percent),
    radio:scale('保留的頻率範圍',['高頻','低頻'],[0,1,2,3,4,5],0,4,v=>bands[v].join(' – ')+' Hz'),
    cassette:scale('慢速音高擺幅',['音高','長笛'],[0,5,10,15,22,30,40,50],0,22,cents),
    tv:scale('每隔幾拍換樂器',['銅管','電鋼琴'],[0,1,2,4,8,16],0,4,v=>v?v+' 拍':'不切換'),
    film:scale('和弦的中間音',['旋律','和弦'],[2,3,4,5],4,3,v=>['大二度','小三度','大三度','純四度'][v-2]),
    game:scale('每拍輪奏次數',['高音','低音'],[0,3,6,9,12,15],0,9,v=>v?v+' 次':'齊奏'),
    internet:scale('重複片段長度',['短句','伴奏'],[.5,1,2,3,4,6,8],8,2,v=>v+' 拍')
  };
  const bands=[[28,17300],[50,12000],[100,8000],[180,5000],[300,3000],[480,1900]];

  // Attack and decay/release in seconds, partial strengths, sustain and vibrato.
  const colours = {
    choir:   [.12, .21, [1,.62,.28,.22,.17,.13,.055,.02,.01], .88, 7],
    viol:    [.065,.17, [1,.48,.3,.21,.13,.08,.075,.06,.025,.03], .8, 6],
    pipe:    [.044,.09, [1,.13,.055,.046,.01], .87, 4],
    pluck:   [.007,.24, [1,.39,.27,.14,.04,.08,.065,.035,.02], .09, 0],
    cembalo: [.003,.11, [1,.72,.54,.29,.14,.04,.05,.09,.075,.05,.021,.025], .16, 0],
    piano:   [.006,.28, [1,.45,.2,.084,.04,.013,.02,.01], .16, 0],
    glass:   [.006,.29, [1,.028,.04,.44,.07,.02,.055,.08], .074, 0],
    mallet:  [.004,.14, [1,.016,.035,.19,.018,.011], .035, 0],
    bass:    [.008,.074,[1,.51,.12,.078,.015], .37, 0],
    electric:[.008,.28, [1,.19,.035,.019,.095,.006,.01,.015], .31, 0],
    reed:    [.025,.11, [1,.42,.35,.15,.18,.05,.08,.09,.03], .73, 11],
    overdrive:[.009,.14,[1,.086,.49,.028,.24,.02,.12,.02,.072,.011,.04], .63, 0],
    brass:   [.022,.1,  [1,.67,.44,.41,.34,.18,.12,.07,.03,.05], .71, 4],
    synth:   [.012,.106,Array.from({length:28},(_,i)=>1/(i+1)), .44, 0],
    pad:     [.096,.31, [1,.36,.21,.14,.057,.04,.027], .81, 0],
    chip:    [.002,.008,[1,0,.33,0,.2,0,.143,0,.111,0,.091,0,.077], 1, 0]
  };
  function seeded(){
    let seed = 38619;
    return () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  }

  // Write the part once. The desk renders the whole take. The street reads only
  // the next fraction of a beat, routing each event to a musician in the city.
  function arrange(score,bpm,beats,value,random=seeded()){
    const beat=60/bpm, marks=[], events=[], fx={echo:.14};
    function note(colour, key, t, span, level=1, pan=0, bend=0) {
      if (t>=beats || key===null) return;
      const event={voice:colour,key,t,span,pan,bend,level};
      marks.push(event);
      events.push(event);
    }
    function chord(colour, keys, t, span, level=.6, width=.4) {
      keys.forEach((k,i)=>note(colour,k,t,span,level,width*(2*i/(keys.length-1)-1)));
    }
    function line(colour, keys, t, step, span, level=1, pan=0) {
      keys.forEach((key,i)=>note(colour,key,t+i*step,span,level,pan));
    }
    function dust(t, seconds, freq, level, pan=0, type='highpass', part) {
      if(type==='bandpass'&&seconds<.08)marks.push({voice:'tick',t,span:.053,key:56,level});
      events.push({voice:'noise',t,seconds,freq,level,pan,type,part,offset:random()*.52});
    }
    function kick(t,level=1) {
      marks.push({voice:'kick',t,span:.24,key:36,level});
      events.push(marks[marks.length-1]);
    }
    function snare(t,level=1) {
      marks.push({voice:'snare',t,span:.18,key:55,level});
      dust(t,.224,1650,.97*level,.08,'highpass','snare');
      note('mallet',55,t,.135,level*.53,.08,-5);
    }
    function hat(t,level=.46) {
      dust(t,.105,6600,level,-.27);
    }
    function groove(t,offbeat=false) {
      kick(t);
      kick(t+(offbeat?2.5:2),.85);
      snare(t+1,.8);
      snare(t+3,.86);
      for(let i=0;i<8;i++) hat(t+i*.5,i%2 ? .33 : .21);
    }
    score({beat,note,line,chord,dust,kick,snare,hat,groove,fx,random},value);
    return {events,marks,fx,beat};
  }

  function modulation(ctx,speed,depth){
    const osc=ctx.createOscillator(), amp=ctx.createGain();
    osc.frequency.value=speed;
    amp.gain.value=depth;
    osc.connect(amp);
    osc.start();
    return amp;
  }

  // Both playback modes share the exact partials, envelopes and pitch bends.
  // Each street lane already has a panner, so avoid adding a second one there.
  function instruments(ctx,noise,beat,input=null){
    const waves=new Map();
    function place(source,pan,lane){
      const env=ctx.createGain();
      env.gain.value=0;
      source.connect(env);
      if(lane)for(const destination of lane)env.connect(destination);
      else{
        const stereo=ctx.createStereoPanner();
        stereo.pan.value=pan;
        env.connect(stereo).connect(input);
      }
      return env.gain;
    }
    function tone({voice:colour,key,span,pan,bend,level},start,lane,drift){
      const [rise,tail,partials,body,shake] = colours[colour];
      if (!waves.has(colour)) {
        const coeff = Float32Array.of(0,...partials);
        waves.set(colour,ctx.createPeriodicWave(new Float32Array(coeff.length),coeff));
      }
      const osc=ctx.createOscillator(), hold=span*beat;
      const attack = Math.min(hold*.27,rise), release = Math.min(hold*1.15,tail);
      osc.setPeriodicWave(waves.get(colour));
      osc.frequency.setValueAtTime(hz(key),start);
      if (bend) {
        osc.frequency.setValueAtTime(hz(key), start+hold*.14);
        osc.frequency.exponentialRampToValueAtTime(hz(key+bend), start+hold*.58);
      }
      if (!lane && shake && hold>.24) {
        const v=ctx.createOscillator(), depth=ctx.createGain();
        v.frequency.value = 4.48 + (key%7)*.146;
        depth.gain.setValueAtTime(0,start);
        depth.gain.linearRampToValueAtTime(shake,start+Math.min(.3,hold*.65));
        v.connect(depth).connect(osc.detune);
        v.start(start);
        v.stop(start+hold+release);
      }
      if(drift){
        for(const fluctuation of drift)fluctuation.connect(osc.detune);
        if(lane)osc.onended=()=>{
          for(const fluctuation of drift)fluctuation.disconnect(osc.detune);
        };
      }
      const gain = place(osc,pan,lane);
      gain.setValueAtTime(0,start);
      gain.linearRampToValueAtTime(level,start+attack);
      gain.exponentialRampToValueAtTime(level*body,start+hold);
      gain.exponentialRampToValueAtTime(.00002,start+hold+release);
      osc.start(start);
      osc.stop(start+hold+release+.002);
    }
    function dust({type,freq,pan,level,seconds,offset},s,lane){
      const n = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
      n.buffer=noise;
      filter.type=type;
      filter.frequency.value=freq;
      n.connect(filter);
      const gain = place(filter,pan,lane);
      gain.setValueAtTime(0,s);
      gain.linearRampToValueAtTime(level,s+.0015);
      gain.exponentialRampToValueAtTime(.00001,s+seconds);
      n.start(s,offset);
      n.stop(s+seconds);
    }
    function kick({level},start,lane){
      const osc=ctx.createOscillator();
      osc.frequency.setValueAtTime(154,start);
      osc.frequency.exponentialRampToValueAtTime(58,start+.052);
      osc.frequency.exponentialRampToValueAtTime(44,start+.24);
      const gain=place(osc,0,lane);
      gain.setValueAtTime(0,start);
      gain.linearRampToValueAtTime(1.27*level,start+.003);
      gain.exponentialRampToValueAtTime(.001,start+.32);
      osc.start(start);
      osc.stop(start+.33);
    }
    return (event,at,lane,drift)=>{
      if(event.voice==='kick')kick(event,at,lane);
      else if(event.voice==='noise')dust(event,at,lane);
      else tone(event,at,lane,drift);
    };
  }

  function session(ctx,score,bpm,beats,value){
    // A repeatable noise source keeps unmodified percussion identical across A/B.
    const random=seeded();
    const noise = ctx.createBuffer(1, rate, rate);
    const samples = noise.getChannelData(0);
    for (let i=0; i<samples.length; i++) samples[i] = 2*random()-1;
    const {events,marks,beat,fx}=arrange(score,bpm,beats,value,random);
    const input = ctx.createGain();
    const master = ctx.createGain();
    input.connect(master);
    const echoes = ctx.createGain();
    echoes.gain.value = fx.echo;
    input.connect(echoes);
    for (const [delay, pan, gain] of [[.041,-.67,1],[.067,.72,.84],[.109,-.22,.54],[.173,.45,.32],[.233,-.35,.19]]) {
      const d = ctx.createDelay(), side = ctx.createStereoPanner(), amp = ctx.createGain();
      d.delayTime.value = delay;
      side.pan.value = pan;
      amp.gain.value = gain;
      echoes.connect(d).connect(amp).connect(side).connect(master);
    }
    const high = ctx.createBiquadFilter();
    high.type = 'highpass';
    high.frequency.value = 28;
    const low = ctx.createBiquadFilter();
    low.frequency.value = 17300;
    low.Q.value = -.9;
    master.connect(high).connect(low).connect(ctx.destination);
    if(fx.band){
      [high.frequency.value,low.frequency.value]=fx.band;
      high.Q.value=low.Q.value=-3;
    }
    if(fx.sweep){
      low.Q.value=2;
      low.frequency.setValueAtTime(fx.sweep[0][1],0);
      for(const [i,hz] of fx.sweep.slice(1))low.frequency.exponentialRampToValueAtTime(hz,i*beat);
    }
    const drift=fx.drift?.map(([speed,depth])=>modulation(ctx,speed,depth));
    const play=instruments(ctx,noise,beat,input);
    for(const event of events)play(event,Math.max(0,event.t*beat),null,drift);
    return marks;
  }

  // Match sustained loudness between variants while leaving headroom for transients.
  function polish(buffer) {
    const channels=[buffer.getChannelData(0),buffer.getChannelData(1)];
    const frames=buffer.length;
    let energy=0,peak=0;
    for (const ch of channels) {
      for(let n=0;n<frames;n++){
        const sample=ch[n];
        energy+=sample*sample;
        peak=Math.max(Math.abs(sample),peak);
      }
    }
    const scale=Math.min(.113/Math.sqrt(energy/(frames*2)),.88/peak);
    const end=Math.round(rate*.09);
    for (const ch of channels) {
      for(let n=0;n<frames;n++)ch[n]*=scale;
      for(let n=0;n<end;n++)ch[frames-1-n]*=n/end;
    }
    return buffer;
  }

  function add(id,name,english,title,question,explain,labels,bpm,beats,score) {
    const frames=timeAt(beats,bpm);
    const duration=frames/rate;
    const control=controls[id];
    async function render(value=control.a) {
      const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext;
      if(!Offline)throw new Error('此瀏覽器無法合成聆聽練習。');
      const ctx=new Offline(2,frames,rate);
      const marks=session(ctx,score,bpm,beats,value);
      const buffer=polish(await ctx.startRendering());
      return {marks,buffer,value};
    }
    const write=value=>arrange(score,bpm,beats,value);
    const kit=(ctx,noise)=>instruments(ctx,noise,60/bpm);
    lessons.push({id,name,english,title,question,explain,labels,bpm,duration,beats,control,render,write,kit});
  }

  // I · Melody, counterpoint, articulation, cadences, time and phase.
  add('medieval','中世紀','Medieval','旋律下的長音',
    '跟著高音輕哼。低處多了一個不動的音，你的旋律聽起來變了嗎？',
    '先把注意力放在低處，持續低音從頭到尾停在同一個音高。上方的旋律一會兒和它靠攏，一會兒又產生摩擦。試著聽出最後兩條聲音靠在一起的時刻。',
    ['單聲旋律','加入低音'],66,20,({note,fx},value)=>{
      fx.echo=.31;
      const melody=[62,65,64,67,65,64,62,60,62,65,69,67,65,64,62];
      const spans=[1.5,.5,1,2,1,1,2,.5,1.5,1,2,1,1,1,3];
      let at=0;
      melody.forEach((k,i)=>{
        note('choir',k,at,spans[i]*.955,.93,-.06);
        at+=spans[i];
      });
      if(value)note('choir',value,0,19.88,.78,.07);
    });

  add('renaissance','文藝復興','Renaissance','誰接了下一句',
    '記住開頭的四個音。另一個聲部隔了多久才唱出相同的音形？',
    '一個聲部先走，另一個聲部晚四拍從較低的音區跟上，這種寫法叫模仿。先追著左邊的高音，再把注意力移到右邊，聽兩句旋律如何交織。',
    ['單一聲部','相隔四拍'],79,24,({note,fx},value)=>{
      fx.echo=.25;
      const tune=[72,76,74,79,76,72,71,74,72,76,74,79,76,74,72,74,69,71,72,67,72,76,74,72];
      tune.forEach((k,i)=>{
        note('pipe',k,i,.9,.82,-.38);
        if(value)note('pipe',k-12,i+value,.9,.85,.38);
      });
    });

  add('baroque','巴洛克','Baroque','音符間的花飾',
    '試著哼出高音的輪廓，多出來的小音符都圍繞著哪一個音？',
    '保持原本的旋律和低音，在幾個長音開頭加上短促的鄰音，快速離開再回到原音。這類裝飾音能把一個簡單的起音變成靈巧的手勢。',
    ['骨幹旋律','加入裝飾音'],102,32,({note,line},value)=>{
      const bass=[38,45,41,36,43,38,45,38];
      const tune=[[74,77,76,74],[73,69,71,73],[77,81,79,77],[76,79,77,76],
        [79,77,76,74],[77,74,72,69],[76,73,69,73],[74,69,65,62]];
      for(let i=0;i<8;i++) {
        const t=i*4,k=bass[i];
        note('viol',k,t,1.89,.68,-.18);
        note('viol',k+7,t+2,1.82,.56,-.18);
        line('cembalo',pitch(k,[12,19,24,19,12,24,19,24]),t,.5,.38,.38,-.28);
        tune[i].forEach((key,j)=>{
          const s=t+j;
          if(value&&(j===0||j===2)){
            const upper=key+([4,9,1].includes(key%12)?1:2);
            line('cembalo',Array.from({length:value},(_,i)=>i%2?upper:key),s,.52/value,.44/value,.87,.28);
            note('cembalo',key,s+.52,.4,.86,.28);
          }else note('cembalo',key,s,.88,.94,.28);
        });
      }
    });

  add('classical','古典','Classical','樂句的問與答',
    '哪一個結尾讓你想接著唱？哪一個聽起來可以安靜地停下？',
    '兩句的開頭相同。停在屬和弦，常會留下等待下一句的感覺。讓屬和弦走回主和弦，樂句便獲得收束。留意每句末尾，低音也在幫忙加上標點。',
    ['停在屬和弦','回到主和弦'],94,32,({line,note,chord},value)=>{
      for(let t=0;t<32;t+=8){
        const away=[43,47,50],ending=[away,[45,48,52],[41,45,48],[48,52,55]][value];
        line('piano',[60,55,64,55,60,55,64,55],t,.5,.39,.55,-.32);
        line('pipe',[72,76,79,77],t,1,.78,.73,.19);
        chord('piano',away,t+4,1.6,.64);
        line('pipe',[74,71],t+4,1,.72,.74,.19);
        chord('piano',ending,t+6,1.52,.72);
        note('pipe',[74,72,72,72][value],t+6,1.45,.75,.19);
      }
    });

  add('romantic','浪漫','Romantic','伸縮的時間',
    '輕輕打拍子，聽鋼琴在什麼地方走快，又在哪一個音前放慢？',
    '兩次演奏的音符與總長相同。彈性速度讓樂句先向前流動，再慢下來等待高音，像唱歌時換了一口氣。試著找出兩種版本重新回到同一拍的時刻。',
    ['穩定速度','彈性速度'],72,24,({note,fx},value)=>{
      fx.echo=.23;
      const place=t=>t-value*Math.sin(t*Math.PI/6);
      const keys=[[40,47,52,55,59,64],[36,43,48,52,55,60],[38,45,50,54,57,62],[35,42,47,51,54,59]];
      const theme=[67,66,64,71,72,76,74,69,71,66,63,64];
      for(let i=0;i<48;i++){
        const t=i*.5;
        note('piano',keys[Math.floor(i/6)%4][i%6],place(t),place(t+.76)-place(t),.48,-.33);
      }
      for(let i=0;i<24;i++)note('viol',choose(theme,i),place(i),place(i+.96)-place(i),.77,.25);
    });

  add('modern','現代','Modernism','重音換了位置',
    '每組都有八個短音。只跟著重音拍手，數數兩次拍手之間有幾格。',
    '先數「一二、一二、一二、一二」，再數「一二三、一二三、一二」。短音的間距始終相同，重音一移動，耳朵就會把這八個音切成長短不同的組合。',
    ['二二二二','三三二'],86,24,({note,kick},value)=>{
      for(let i=0;i<48;i++){
        const hit=value[i%8]==='1';
        const k=choose([62,62,65,62,69,65,62,60],i);
        note('mallet',k+12,i/2,.3,hit?1.04:.36,.24);
        if(hit){note('pluck',k-12,i/2,.45,.84,-.19);kick(i/2,.55);}
      }
    });

  add('contemporary','當代','Contemporary','重複中的錯位',
    '左右各有一段短句。什麼時候開始聽到一個音分成兩下？',
    '左邊的鋼琴維持固定速度，右邊的木琴逐漸落後，最後相隔半拍。兩條線各自只重複四個音。把注意力放在它們之間，聽聽錯位帶出了哪個新節奏。',
    ['兩聲部同步','逐步錯開'],90,24,({note},value)=>{
      for(let i=0;i<48;i++){
        const k=choose([69,76,74,71],i);
        note('piano',k,i/2,.36,.85,-.61);
        note('mallet',k+12,i/2+value*Math.min(1,i/36),.38,1,.61);
      }
    });

  // II · Touch, groove and production.
  add('blues','藍調','Blues','在兩個音之間',
    '同一句吉他，第三個音有沒有往上彎？它在半路停留了多久？',
    '伴奏用大三和弦加上小七度。吉他先碰到較低的小三度，再把音推高，朝和弦裡的大三度靠近。留意推弦途中那一小段音高，試著用自己的聲音滑過去。',
    ['固定音高','推弦上行'],74,24,({note,chord,kick,hat},value)=>{
      for(let t=0;t<24;t+=4){
        chord('electric',[52,56,59,62],t,2.87,.46,.33);
        note('bass',40,t,1.55,.72);
        note('bass',47,t+2,1.38,.64);
        kick(t,.56);hat(t+1,.33);hat(t+3,.4);
        note('overdrive',64,t,.58,.78,.1);
        note('overdrive',66,t+2/3,.26,.69,.1);
        note('overdrive',67,t+1,1.5,.95,.1,value/100);
        note('overdrive',t%8?64:71,t+2+2/3,1,.69,.1);
      }
    });

  add('jazz','爵士','Jazz','兩個音怎麼搖',
    '跟著低音一步一步走。每兩步之間，那個短音更靠近哪一步？',
    '低音穩穩地走在每一拍上。把每拍中間的音稍微往後挪，就會聽見一長一短的搖擺感。這裡用三連音的分法練習，實際演奏的長短比例還能變化。',
    ['平均八分音符','搖擺八分音符'],112,32,({note,hat,chord},value)=>{
      const walking=[38,41,45,44,43,47,50,49,48,47,45,43,40,41,43,37];
      const changes=[[53,60,64],[53,59,62],[52,59,62],[52,55,60]];
      const tune=[65,69,72,76,74,69,67,65,67,71,74,77,76,74,71,67,64,67,71,74,72,71,67,64,60,64,67,69,67,64,62,61];
      for(let i=0;i<32;i++){
        note('bass',choose(walking,i),i,.79,.84);
        if(!(i%2))chord('electric',changes[Math.floor(i/4)%4],i,.46,.4);
        for(let j=0;j<2;j++){
          const s=i+(j?value:0);
          note('reed',choose(tune,2*i+j),s,j ? .25 : .39,j ? .73 : .88,.15);
          hat(s,j ? .42 : .24);
        }
      }
    });

  add('rock','搖滾','Rock','小鼓踩在哪裡',
    '數著一、二、三、四，跟著那一下清脆的小鼓拍手，看看掌聲落在哪裡。',
    '低沉的大鼓落在第一和第三拍。把小鼓移到第二和第四拍，兩種鼓就會輪流應答，這種反拍重音常在搖滾中出現。吉他和低音都維持原本的節奏。',
    ['第一、三拍','第二、四拍'],124,40,({kick,hat,snare,note,chord},value)=>{
      for(let i=0;i<40;i++){
        const k=choose([40,43,38,45,36],Math.floor(i/4));
        if(!(i%2))kick(i,1.18);
        if(value[i%4]==='1')snare(i,1.49);
        hat(i,.26);hat(i+.5,.38);
        note('bass',k,i,.68,.87);
        chord('overdrive',pitch(k,[12,19,24]),i,i%4===2 ? .75 : .37,.54,.44);
        if(i%4===1||i%4===3)note('overdrive',k+19,i+.5,.34,.56,-.46);
      }
    });

  add('soul','靈魂與放克','Soul & Funk','貝斯搶先一步',
    '用腳打穩定的拍子，聽貝斯有哪幾下會趕在腳落地之前出現。',
    '貝斯把第二和第四拍上的音提前半拍，原本該響的地方便空了出來。這種切分會讓身體想往前動。切換時盯住固定的小鼓，就容易聽出兩者的距離。',
    ['落在正拍','提前半拍'],96,28,({groove,note,chord},value)=>{
      for(let t=0;t<28;t+=4){
        groove(t);
        const k=t%8?43:38;
        [0,1,2,3].forEach((step,j)=>{
          const early=j%2?value:0;
          note('bass',k+[0,12,7,10][j],t+step-early,.42,1.28,-.08);
        });
        for(const step of [1.25,2.75,3.5])chord('pluck',pitch(k,[15,19,22,26]),t+step,.164,.52,.43);
        chord('electric',pitch(k,[15,19,22]),t,1.18,.42,.24);
      }
    });

  add('hiphop','嘻哈','Hip-hop','四格取樣機',
    '把一段銅管樂句切成四格，重新排列後，哪兩格聽起來一樣？',
    '每一拍對應一格聲音。原句依序奏完四格，重排後改成第一、第三、第三、第二格。試著跟著重複的兩格點頭，感受取樣如何改變樂句的重心。',
    ['原句順序','切片重排'],91,28,({groove,note,chord},value)=>{
      const cells=[[62,65],[69,72],[70,69],[64,60]];
      for(let t=0;t<28;t+=4){
        groove(t,true);
        note('bass',38,t,1.58,.91);
        note('bass',45,t+2.5,.98,1);
        const order=Array.from(value,x=>Number(x)-1);
        order.forEach((cell,i)=>{
          const [k,l]=cells[cell];
          chord('brass',[k-7,k],t+i,cell===2 ? .19 : .36,.68,.22);
          note('brass',l,t+i+(cell===2 ? .26 : .54),.24,.78,.22);
        });
      }
    });

  add('electronic','電子','Electronic','打開濾波器',
    '同一串短音越來越亮，音符有變高嗎？試著哼住第一個音。',
    '低通濾波器先削弱高頻，讓短音只剩圓潤的核心。逐漸提高截止頻率，原本藏起來的泛音便愈來愈清楚。每輪音高都相同，變化發生在音色裡。',
    ['低通固定','逐漸打開'],128,40,({kick,note,fx},value)=>{
      fx.sweep=[[0,580],[14,value],[20,580],[34,value],[40,580]];
      for(let i=0;i<40;i++){
        kick(i,.89);
        note('bass',42,i+.5,.4,.69);
        for(let s=0;s<4;s++){
          const k=choose([54,61,64,73,57,66,71,61],i*4+s);
          note('synth',k,i+s*.25,.19,.92,s%2?-.28:.28);
        }
      }
    });

  add('pop','流行','Pop','副歌的寬度',
    '同一句副歌多疊兩層，旋律從哪裡傳來？戴耳機比較左右兩邊。',
    '主旋律一直留在正中間。第二個版本在左右各加一層，起音時間和音高都略有差異，模擬重錄同一句的效果。試著找出聲音從中央往外展開的瞬間。',
    ['單軌主奏','左右疊奏'],108,32,({note,line,chord,groove,sec},value)=>{
      const hook=[74,76,78,81,78,76,74,69,71,74,76,78,76,74,73,69];
      const harmonic=[[50,54,57],[45,49,52],[47,50,54],[43,47,50]];
      for(let t=0;t<32;t+=4){
        groove(t);
        const keys=harmonic[t/4%4];
        chord('pad',keys,t,3.71,.41,.43);
        line('bass',[keys[0]-12,keys[0]],t,2,1.1,.66);
        for(let i=0;i<4;i++){
          const k=choose(hook,t+i),span=i===3 ? .83 : .68;
          note('synth',k,t+i,span,.94,0);
          if(value){
            note('synth',k-.085,t+i+.022,span,.83*value,-.98);
            note('synth',k+.075,t+i+.046,span,.83*value,.98);
          }
        }
      }
    });

  // III · The medium itself becomes an audible variable.
  add('vinyl','黑膠','Vinyl','唱針落下之後',
    '先找樂句之間的安靜處。沒有琴聲時，你還聽見哪些細小的聲音？',
    '這裡用合成的沙沙聲與不規則的細響，模擬唱針經過有灰塵的唱片表面。留意琴音消失後仍然存在的聲音，試著分開聽演奏和播放媒介。',
    ['乾淨播放','模擬唱片雜音'],84,24,({note,chord,dust,random,beat},value)=>{
      for(let t=0;t<24;t+=4){
        const k=choose([46,43,48,41],t/4);
        note('bass',k,t,1.54,.82);
        chord('electric',pitch(k,t%8?[10,15,19]:[11,16,19]),t+.42,1.48,.52,.52);
        note('glass',k+24,t+.5,.48,.69,.16);
        note('glass',k+19,t+1.5,.69,.59,.16);
      }
      if(value){
        // One recurring mark on a 33⅓ rpm disc, plus diffuse surface noise.
        for(let s=.28;s<24*beat;s+=1.8)dust(s/beat,.026,2100,1.45*value,.16,'bandpass');
        for(let s=0;s<24*beat;s+=.095)dust(s/beat,.46,1310,.18*value,0,'bandpass');
        for(let i=0;i<115;i++)dust(random()*24,.007+random()*.025,1400+random()*3200,(.48+1.48*random())*value,random()*.9-.45,'bandpass');
      }
    });

  add('radio','廣播','Radio','收音機的邊界',
    '從樂團裡找出最低的貝斯和最高的鈸聲。轉到收音機後，哪一件最清楚？',
    '這裡把聲音限制在約三百到三千赫茲，模擬窄頻廣播的音色。鼓的重量和鈸的亮光一起退後，中音區的旋律依然突出。再切回全頻，聽聽兩端多了什麼。',
    ['全頻樂團','窄頻廣播'],99,32,({note,hat,kick,snare,fx},value)=>{
      if(value)fx.band=bands[value];
      for(let i=0;i<32;i++){
        hat(i,.5);hat(i+.5,.66);
        if(i%2)snare(i,.68);else kick(i);
        note('bass',choose([36,40,43,45,38,41,43,35],i),i,.82,1.12);
        note('reed',choose([67,64,72,69,65,69,71,62],i),i,.67,.7,.11);
      }
    });

  add('cassette','卡帶','Cassette','音高微微搖晃',
    '盯住鍵盤上方那個長音。哪個版本聽起來像有人在輕轉音高旋鈕？',
    '磁帶轉速稍微變快，音高就會升高。這段用一慢一快的音高起伏模擬轉速不穩的聽感。先跟著和弦哼一個長音，聽琴聲在你的聲音上下輕輕漂移。',
    ['音高穩定','轉速漂移'],106,32,({note,chord,fx},value)=>{
      if(value)fx.drift=[[.72,value],[5.6,value*5.2/22]];
      for(let t=0;t<32;t+=4){
        const keys=choose([[45,52,60,64],[41,48,57,60],[43,50,59,62],[40,47,55,59]],t/4);
        chord('pad',keys,t,3.63,.48,.38);
        note('electric',keys[2],t,2.85,.77,-.28);
        note('pipe',keys[3]+12,t,3.68,.72,.15);
        note('glass',keys[1]+12,t+3,.57,.41,.28);
      }
    });

  add('tv','電視','Television','用耳朵換鏡頭',
    '試著閉上眼睛數拍子，哪一拍的音色突然變了？旋律有停下來嗎？',
    '試著想像導播每四拍切一次鏡頭。相同的短句先由銅管接手，再交給電鋼琴。低音和鼓維持連續，讓前景的變化聽起來像同一場演出的兩個角度。',
    ['固定銅管','輪流領奏'],116,32,({groove,note},value)=>{
      for(let t=0;t<32;t+=4){
        groove(t);
        note('bass',39,t,1.36,.8);
        note('bass',46,t+2,1.66,.78);
        [67,70,75,72,70,65].forEach((k,i)=>{
          const start=t+[0,.5,1,2,2.5,3][i];
          note(value&&Math.floor(start/value)%2?'electric':'brass',k,start,i%3===2 ? .77 : .39,.83,0);
        });
      }
    });

  add('film','電影','Film','同一幕的兩種結局',
    '想像有人在車站等一班列車。聽這兩段配樂，你覺得列車上有誰？',
    '上方的旋律完全相同。把下方和弦的三音降低半音，大三和弦就轉成小三和弦。聽聽你腦中的故事如何改變，兩種和聲都容得下自己的解讀。',
    ['大三和弦','小三和弦'],72,20,({note,chord,fx},value)=>{
      fx.echo=.22;
      for(let t=0;t<20;t+=4){
        const k=choose([48,41,43,41,48],t/4);
        note('viol',k-12,t,3.85,.69,-.26);
        chord('pad',pitch(k,[0,value,7]),t,3.86,.77,.52);
        note('viol',k+12+value,t+.05,3.76,.6,.14);
        note('piano',k+19,t,1.17,.92,.16);
        note('piano',k+24,t+1.54,.56,.75,.16);
        note('piano',k+19,t+2.28,1.39,.88,.16);
      }
    });

  add('game','遊戲','Game','一條線藏三個音',
    '耳朵能分清三個音是一起響，還是快到像同時出現嗎？',
    '先讓三個音同時響，再用一個聲部飛快地輪流奏出它們。快速分解和弦能在聲道有限時留下和聲的印象。聽第二種做法裡那層細密的顆粒。',
    ['和弦齊奏','快速琶音'],136,40,({chord,note,fx},value)=>{
      fx.echo=0;
      for(let t=0;t<40;t+=2){
        const triad=choose([[64,67,71],[60,64,67],[62,66,69],[59,62,66]],t/2);
        if(value){
          for(let j=0;j<2*value;j++)note('chip',triad[j%3],t+j/value,.82/value,.79);
        }else chord('chip',triad,t,1.985,.57,0);
      }
    });

  add('internet','網路','Internet','兩拍的記憶',
    '聽完整句，再把開頭剪成循環。你會期待它下一次走向哪裡？',
    '原句走了八拍才回到起點。剪下最前面的兩拍反覆播放，旋律便在抵達後半句之前折返。下面的節拍仍照原樣進行，留意哪一部分最容易留在記憶裡。',
    ['八拍樂句','兩拍循環'],120,32,({note,groove,chord},value)=>{
      const tune=[76,78,83,81,73,76,69,71,73,76,80,78,76,71,73,69];
      for(let t=0;t<32;t+=4){
        groove(t,true);
        note('bass',45,t,2.34,.86);
        chord('electric',[52,59,61],t+2.5,.88,.41,.32);
      }
      for(let i=0;i<64;i++){
        const key=tune[i%(value*2)];
        note('glass',key,i*.5,.31,1,i%2 ? .23 : -.23);
        note('synth',key-12,i*.5,.28,.5);
      }
    });

  window.MusicEtudes=Object.fromEntries(lessons.map(t=>[t.id,t]));
})();
