// Between Tides · 16 bars, five independent voices. Zeros extend the last note.
(() => {
  const melody = [
    [69,0,0,76,74,0,71,0],
    [67,0,69,71,64,0,0,0],
    [0,64,67,69,72,0,71,67],
    [69,0,0,0,0,0,64,67],
    [69,0,0,76,79,0,76,0],
    [74,0,71,0,67,0,0,69],
    [71,72,74,0,76,0,74,71],
    [69,0,0,0,0,0,0,0],
    [76,0,0,81,79,0,76,74],
    [72,0,71,69,67,0,0,0],
    [0,67,71,74,76,0,74,71],
    [69,0,0,67,64,0,0,0],
    [72,0,0,76,74,0,69,0],
    [71,0,0,74,72,0,67,0],
    [64,0,67,69,71,0,67,64],
    [69,0,0,0,0,0,0,0]
  ];
  const harmony = [
    [38,57,60,64],
    [43,55,59,62],
    [36,55,60,64],
    [41,57,60,65],
    [38,53,57,60],
    [40,55,59,64],
    [43,55,59,62],
    [45,52,57,60],
    [41,53,57,60],
    [36,52,55,59],
    [43,55,59,62],
    [38,53,57,60],
    [41,57,60,64],
    [43,55,59,62],
    [40,55,59,64],
    [45,52,57,60]
  ];
  const names = ['鋼片琴','柔音鋼琴','弦樂','大提琴','鼓點'];
  const velocity = [[.78,.87,.98,.7],[.77,.79,.84,.68],[.46,.63,.85,.56],[.8,.8,.86,.7],[0,.65,.72,0]];
  const midi = key => 440*2**((key-69)/12);
  let context, master, voices, timeout, origin, step, beat, key, playing=false;
  const enabled = names.map(()=>true);
  function init() {
    if (context) return;
    const ac = context = new AudioContext();
    const limit = ac.createDynamicsCompressor();
    limit.threshold.value=-17;
    limit.ratio.value=3;
    limit.connect(ac.destination);
    master=ac.createGain();
    master.connect(limit);
    const delay=ac.createDelay();
    const echo=ac.createGain();
    echo.gain.value=.22;
    delay.delayTime.value=.59;
    master.connect(delay).connect(echo).connect(master);
    // Short stereo impulse, damped exponentially.
    const impulse=ac.createBuffer(2,Math.floor(ac.sampleRate*2.7),ac.sampleRate);
    for(let i=0;i<2;i++) {
      const data=impulse.getChannelData(i);
      for(let j=0;j<data.length;j++) data[j]=(Math.random()*2-1)*Math.exp(-j*5/data.length);
    }
    const room=ac.createConvolver(), wet=ac.createGain();
    room.buffer=impulse;
    wet.gain.value=.27;
    master.connect(room).connect(wet).connect(limit);
  }
  function voice(lane, pitch, start, duration, strength=1) {
    const ac=context;
    const level=[.083,.055,.034,.072,.064][lane]*strength;
    const envelope=ac.createGain();
    const attack=[.006,.012,.54,.17,.005][lane];
    const tail=[1.9,.94,.78,.65,.18][lane];
    const off=start+duration+tail;
    envelope.gain.setValueAtTime(0,start);
    envelope.gain.linearRampToValueAtTime(level,start+attack);
    if (lane===0 || lane===1 || lane===4) {
      envelope.gain.exponentialRampToValueAtTime(.0001,off);
    } else {
      envelope.gain.linearRampToValueAtTime(level*.78,start+duration);
      envelope.gain.exponentialRampToValueAtTime(.0001,off);
    }
    envelope.connect(voices[lane]);
    const spectrum=[
      [[1,1],[2.001,.3],[3.98,.09]], [[1,1],[2.005,.32],[3.01,.09]],
      [[.997,.66],[1.003,.63],[2,.19],[3,.08]], [[1,1],[2,.29],[3,.11]],
      [[1,1],[1.52,.21]]
    ][lane];
    for(const [multiple, volume] of spectrum) {
      const oscillator=ac.createOscillator(), gain=ac.createGain();
      gain.gain.value=volume;
      const hz=midi(pitch)*multiple;
      oscillator.frequency.setValueAtTime(hz,start);
      if (lane===4) oscillator.frequency.exponentialRampToValueAtTime(hz*.45,start+.09);
      oscillator.connect(gain).connect(envelope);
      oscillator.start(start);
      oscillator.stop(off+.03);
    }
  }
  function scheduleNote(n,t) {
    const bar=Math.floor(n/8)%16, pos=n%8;
    const [bass,a,b,c]=harmony[bar];
    const levels=velocity.map(row=>row[Math.floor(bar/4)]);
    const lead=melody[bar][pos];
    if (lead) voice(0,lead+key,t,beat*.55,levels[0]);
    const piano=[a,0,b,c,0,b,a,0][pos];
    if (piano) voice(1,piano+key,t+.013,beat*.66,levels[1]*(pos%2?.76:1));
    if (!pos) {
      voice(2,b+key,t,beat*7.7,levels[2]);
      voice(2,c+key,t+.05,beat*7.7,levels[2]);
      voice(3,bass+key,t,beat*6,levels[3]);
    }
    if (levels[4] && [0,3,4,7].includes(pos)) {
      voice(4,pos===0?47:pos===4?57:88,t,.08,levels[4]*(pos%2?.21:1));
    }
  }
  function plan() {
    if (!playing) return;
    step=Math.max(step,Math.ceil((context.currentTime-origin)/beat));
    while (origin+step*beat < context.currentTime+.22) {
      scheduleNote(step,origin+step*beat);
      step++;
    }
    timeout=setTimeout(plan,55);
  }
  function stop() {
    if (!playing) return;
    playing=false;
    clearTimeout(timeout);
    const retired=voices;
    for(const v of retired) v.gain.setTargetAtTime(0,context.currentTime,.045);
    setTimeout(()=>retired.forEach(v=>v.disconnect()),360);
  }
  function play(shift=0,bpm=76,bar=0) {
    stop();
    init();
    context.resume();
    key=shift;
    beat=30/bpm;
    step=bar*8;
    origin=context.currentTime+.055-step*beat;
    voices=names.map((_,i)=>{
      const gain=context.createGain(), pan=context.createStereoPanner();
      gain.gain.value=enabled[i]?1:0;
      pan.pan.value=[.18,-.28,.24,-.08,0][i];
      gain.connect(pan).connect(master);
      return gain;
    });
    playing=true;
    plan();
  }
  function toggle(i) {
    enabled[i]=!enabled[i];
    if (playing) voices[i].gain.setTargetAtTime(enabled[i]?1:0,context.currentTime,.035);
    return enabled[i];
  }
  // Expose note onsets for the circular score, in eighth-note units.
  function noteAt(lane,n){
    const bar=Math.floor(n/8)%16, p=n%8;
    const [bass,a,b,c]=harmony[bar];
    if(!velocity[lane][Math.floor(bar/4)])return 0;
    return [melody[bar][p],[a,0,b,c,0,b,a,0][p],p?0:b,p?0:bass,[0,3,4,7].includes(p)?47:0][lane];
  }
  // A short call or reply, harmonized to the current bar.
  function signal(lane,reply,bar) {
    const [bass,a,b,c]=harmony[bar];
    const chord=[[a+12,b+12,c+12],[a,b,c],[b,c,a+12],[bass,bass+7,bass+12],[47,69,53]][lane];
    if(reply) chord.reverse();
    for(let i=0;i<3;i++){
      const start=context.currentTime+.07+i*beat*2/3;
      voice(lane,chord[i]+key,start,lane===2?1.3:.46,1.34);
    }
  }
  // Standard MIDI file, format 1, 480 ticks per quarter. Each enabled
  // instrument is an independent editable track, with a shared tempo map.
  function midiFile(bpm) {
    const bytes=(n,size)=>Array.from({length:size},(_,i)=>(n>>>(8*(size-i-1)))&255);
    const text=s=>Array.from(s,c=>c.charCodeAt(0));
    const delta=ticks=>{
      const r=[ticks&127];
      for(let n=ticks>>>7;n;n>>>=7)r.unshift((n&127)|128);
      return r;
    };
    const tracks=[];
    function track(title,events){
      const data=[0,255,3,title.length,...text(title)];
      let tick=0;
      for(const [at,...message] of events.sort((a,b)=>a[0]-b[0])){
        data.push(...delta(at-tick),...message);
        tick=at;
      }
      data.push(...delta(128*240-tick),255,47,0);
      tracks.push([...text('MTrk'),...bytes(data.length,4),...data]);
    }
    track('Between Tides',[[0,255,81,3,...bytes(Math.round(60000000/bpm),3)],[0,255,88,4,4,2,24,8]]);
    ['Celesta','Felt piano','Chamber strings','Cello','Soft pulse'].forEach((name,i)=>{
      if(!enabled[i])return;
      const channel=i===4?9:i;
      const events=[[0,192+channel,[8,0,48,42,0][i]]];
      for(let n=0;n<128;n++){
        const pitch=noteAt(i,n);
        if(!pitch)continue;
        const notes=i===2?[pitch,harmony[n>>3][3]]:i===4?[[36,0,0,42,38,0,0,42][n%8]]:[pitch];
        const v=Math.round(velocity[i][n>>5]*[86,70,56,75,62][i]);
        let len=1;
        while(n+len<128 && !noteAt(i,n+len) && (n+len)%8)len++;
        const duration=i===4?80:i===3?1440:len*240-12;
        for(const note of notes)events.push([n*240,144+channel,note,v],[n*240+duration,128+channel,note,0]);
      }
      track(name,events);
    });
    return new Uint8Array([...text('MThd'),0,0,0,6,0,1,...bytes(tracks.length,2),1,224,...tracks.flat()]);
  }
  window.Tides={names,enabled,play,stop,toggle,noteAt,signal,midiFile,
    get playing(){return playing;},
    get step(){return playing?Math.max(0,(context.currentTime-origin)/beat)%128:0;}
  };
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) stop(); });
  window.addEventListener('pagehide',stop);
})();
