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
  // Each piece has its own harmony, pulse and editable melody.
  const scores=[
    {melody,harmony,rhythm:[0,3,4,7],piano:[1,0,2,3,0,2,1,0]},
    {
      melody:[
        [81,0,76,0,0,72,0,0],[74,0,0,76,0,0,69,0],
        [71,0,72,0,74,0,0,0],[69,0,0,0,0,64,67,0],
        [76,0,0,79,0,0,74,0],[72,0,0,71,0,0,69,0],
        [67,0,0,0,74,0,71,0],[76,0,0,0,0,0,0,0],
        [79,0,81,0,0,79,76,0],[77,0,0,76,0,0,72,0],
        [74,0,76,0,79,0,0,0],[71,0,0,0,0,0,67,0],
        [69,0,0,72,0,0,76,0],[74,0,0,71,0,0,67,0],
        [64,0,67,0,71,0,72,0],[69,0,0,0,0,0,0,0]
      ],
      harmony:[
        [45,52,60,64],[41,53,57,62],[43,55,59,62],[45,52,57,60],
        [36,55,60,64],[41,53,57,60],[43,55,59,62],[40,52,55,59],
        [45,57,60,64],[41,53,57,60],[38,53,57,62],[43,55,59,62],
        [41,53,57,60],[43,55,59,62],[40,52,55,59],[45,52,57,60]
      ],rhythm:[0,4],piano:[1,2,3,0,2,1,0,3]
    },
    {
      melody:[
        [60,67,0,69,0,67,64,0],[65,69,72,0,74,0,72,0],
        [67,71,0,74,0,71,67,0],[72,0,0,67,64,0,67,0],
        [69,72,0,76,0,72,69,0],[65,69,72,77,0,76,72,0],
        [74,0,71,67,74,0,79,0],[76,0,0,72,0,67,69,71],
        [72,76,79,0,81,0,79,76],[77,0,72,69,77,0,76,72],
        [74,77,0,81,0,77,74,0],[79,0,74,71,67,0,69,71],
        [72,76,0,79,0,76,72,0],[77,0,72,69,65,69,72,0],
        [67,71,74,0,79,0,74,71],[72,0,0,0,0,0,0,0]
      ],
      harmony:[
        [36,52,55,60],[41,53,57,60],[43,55,59,62],[36,55,60,64],
        [45,52,57,60],[41,53,57,60],[43,55,59,62],[36,55,60,64],
        [45,57,60,64],[41,53,57,60],[38,53,57,62],[43,55,59,62],
        [36,55,60,64],[41,53,57,60],[43,55,59,62],[36,55,60,64]
      ],rhythm:[0,2,3,4,6,7],piano:[1,0,3,2,0,1,2,3]
    }
  ];
  const levels=names.map(()=>.8);
  let piece=scores[0],lead=piece.melody.flat(),loop=null,firstStep=0;
  function arrange(index,edits){
    piece=scores[index];
    lead=edits?edits.slice():piece.melody.flat();
  }
  function amplitude(lane,bar){
    const v=velocity[lane][bar>>2];
    if(lane===4 && piece!==scores[0])return piece===scores[2] ? .64 : .31;
    return v;
  }
  function volume(lane,value){
    levels[lane]=Math.max(0,Math.min(1,value));
    if(playing) voices[lane].gain.setTargetAtTime(enabled[lane]?levels[lane]/.8:0,context.currentTime,.035);
  }
  function mapped(n){return loop===null?n%128:loop*8+n%8;}
  function editNote(step,pitch){
    lead[step]=pitch;
    if(!pitch)return;
    init();
    context.resume();
    voice(0,pitch,context.currentTime+.01,.28,.76,master);
  }
  function init() {
    if (context) return;
    context=new AudioContext();
    master=mixer(context);
  }
  function mixer(ac) {
    const limit = ac.createDynamicsCompressor();
    limit.threshold.value=-17;
    limit.ratio.value=3;
    limit.connect(ac.destination);
    const master=ac.createGain();
    master.connect(limit);
    const delay=ac.createDelay();
    const echo=ac.createGain();
    echo.gain.value=.22;
    delay.delayTime.value=.59;
    master.connect(delay).connect(echo).connect(master);
    // Short stereo impulse, damped exponentially.
    const impulse=ac.createBuffer(2,Math.floor(ac.sampleRate*2.7),ac.sampleRate);
    let seed=105813;
    for(let i=0;i<2;i++) {
      const data=impulse.getChannelData(i);
      for(let j=0;j<data.length;j++){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        data[j]=(seed/2147483648-1)*Math.exp(-j*5/data.length);
      }
    }
    const room=ac.createConvolver(), wet=ac.createGain();
    room.buffer=impulse;
    wet.gain.value=.27;
    master.connect(room).connect(wet).connect(limit);
    return master;
  }
  function channels(output){
    const ac=output.context;
    return names.map((_,i)=>{
      const gain=ac.createGain(),pan=ac.createStereoPanner();
      gain.gain.value=enabled[i]?levels[i]/.8:0;
      pan.pan.value=[.18,-.28,.24,-.08,0][i];
      gain.connect(pan).connect(output);
      return gain;
    });
  }
  function voice(lane, pitch, start, duration, strength=1,output=voices[lane]) {
    const ac=output.context;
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
    envelope.connect(output);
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
  function scheduleNote(n,t,outputs,beat,key) {
    const bar=Math.floor(n/8)%16, pos=n%8;
    const [bass,,,c]=piece.harmony[bar];
    function emit(lane,pitch,delay,duration,accent=1){
      if(pitch)voice(lane,pitch+key,t+delay,duration,amplitude(lane,bar)*accent,outputs[lane]);
    }
    const note=noteAt(0,n);
    emit(0,note,0,beat*.55);
    const piano=noteAt(1,n);
    emit(1,piano,.013,beat*.66,pos%2?.76:1);
    if (!pos) {
      emit(2,noteAt(2,n),0,beat*7.7);
      emit(2,c,.05,beat*7.7);
      emit(3,bass,0,beat*6);
    }
    if (noteAt(4,n)) {
      emit(4,pos===0?47:pos===4?57:88,0,.08,pos%2?.21:1);
    }
  }
  function plan() {
    if (!playing) return;
    step=Math.max(step,Math.ceil((context.currentTime-origin)/beat));
    while (origin+step*beat < context.currentTime+.22) {
      scheduleNote(mapped(step),origin+step*beat,voices,beat,key);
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
    step=firstStep=bar*8;
    origin=context.currentTime+.055-step*beat;
    voices=channels(master);
    playing=true;
    plan();
  }
  function toggle(i) {
    enabled[i]=!enabled[i];
    if (playing) voices[i].gain.setTargetAtTime(enabled[i]?levels[i]/.8:0,context.currentTime,.035);
    return enabled[i];
  }
  // Expose note onsets for the circular score, in eighth-note units.
  function noteAt(lane,n){
    const bar=Math.floor(n/8)%16, p=n%8;
    const chord=piece.harmony[bar];
    if(!amplitude(lane,bar))return 0;
    return [lead[n],piece.piano[p]?chord[piece.piano[p]]:0,p?0:chord[2],p?0:chord[0],piece.rhythm.includes(p)?47:0][lane];
  }
  // A short call or reply, harmonized to the current bar.
  function signal(lane,reply,bar) {
    const [bass,a,b,c]=piece.harmony[bar];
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
    track(['Between Tides','Moon Garden','Daybreak'][scores.indexOf(piece)],[[0,255,81,3,...bytes(Math.round(60000000/bpm),3)],[0,255,88,4,4,2,24,8]]);
    ['Celesta','Felt piano','Chamber strings','Cello','Soft pulse'].forEach((name,i)=>{
      if(!enabled[i] || !levels[i])return;
      const channel=i===4?9:i;
      const events=[[0,192+channel,[8,0,48,42,0][i]]];
      for(let n=0;n<128;n++){
        const pitch=noteAt(i,n);
        if(!pitch)continue;
        const notes=i===2?[pitch,piece.harmony[n>>3][3]]:i===4?[[36,42,42,42,38,42,42,42][n%8]]:[pitch];
        const v=Math.max(1,Math.round(amplitude(i,n>>3)*[86,70,56,75,62][i]*levels[i]/.8));
        let len=1;
        while(n+len<128 && !noteAt(i,n+len) && (n+len)%8)len++;
        const duration=i===4?80:i===3?1440:len*240-12;
        for(const note of notes)events.push([n*240,144+channel,note,v],[n*240+duration,128+channel,note,0]);
      }
      track(name,events);
    });
    return new Uint8Array([...text('MThd'),0,0,0,6,0,1,...bytes(tracks.length,2),1,224,...tracks.flat()]);
  }
  // Schedule the complete mix synchronously before rendering off the playback
  // clock. Subsequent edits, loop state and track changes cannot alter the file.
  async function wavFile(bpm){
    const rate=44100,unit=30/bpm,frames=Math.ceil((128*unit+2.5)*rate);
    const ac=new OfflineAudioContext(2,frames,rate);
    const outputs=channels(mixer(ac));
    for(let tick=0;tick<128;tick++)scheduleNote(tick,tick*unit,outputs,unit,0);
    const sound=await ac.startRendering();
    const left=sound.getChannelData(0),right=sound.getChannelData(1);
    const pcm=new ArrayBuffer(44+frames*4),v=new DataView(pcm);
    function id(offset,text){
      for(let i=0;i<text.length;i++)v.setUint8(offset+i,text.charCodeAt(i));
    }
    id(0,'RIFF'); v.setUint32(4,pcm.byteLength-8,true);
    id(8,'WAVEfmt '); v.setUint32(16,16,true);
    v.setUint16(20,1,true); v.setUint16(22,2,true);
    v.setUint32(24,rate,true); v.setUint32(28,rate*4,true);
    v.setUint16(32,4,true); v.setUint16(34,16,true);
    id(36,'data'); v.setUint32(40,frames*4,true);
    let peak=1;
    for(let i=0;i<frames;i++)peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
    for(let i=0;i<frames;i++){
      const factor=32767/peak*Math.min(1,(frames-i-1)/(.25*rate));
      v.setInt16(44+i*4,Math.round(left[i]*factor),true);
      v.setInt16(46+i*4,Math.round(right[i]*factor),true);
    }
    return new Blob([pcm],{type:'audio/wav'});
  }
  window.Tides={names,enabled,play,stop,toggle,noteAt,signal,midiFile,wavFile,
    levels,volume,arrange,editNote,
    get melody(){return lead.slice();},
    set loopBar(bar){loop=bar;},
    get playing(){return playing;},
    get step(){return playing?mapped(Math.max(firstStep,(context.currentTime-origin)/beat)):0;}
  };
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) stop(); });
  window.addEventListener('pagehide',stop);
})();
