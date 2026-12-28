// A part can be heard from several sites without synthesising it more than once.
// Each row follows this planet's actual six venues, in the same order as the map.
const seats={
  renaissance:'cantus answer cantus answer cantus answer',
  baroque:'treble viol ground treble viol ground',
  classical:'pipe piano pipe pipe piano piano',
  romantic:'piano viol piano viol viol piano',
  modern:'pluck kick mallet pluck kick mallet',
  blues:'overdrive electric bass kick noise overdrive',
  jazz:'reed reed electric reed noise bass',
  rock:'overdrive kick overdrive snare bass noise',
  soul:'electric kick bass snare pluck noise',
  hiphop:'brass noise bass kick snare brass',
  electronic:'synth kick synth bass kick synth',
  pop:'pad lead kick harmony noise bass',
  vinyl:'electric noise bass glass electric glass',
  radio:'reed bass reed kick noise reed',
  cassette:'electric pipe pad glass pipe pad',
  tv:'brass electric kick brass bass noise',
  film:'piano viol pad piano viol pad',
  game:'high low high high low low',
  internet:'kick synth glass noise bass electric'
};

const names={
  cantus:'高聲部',answer:'模仿聲部',treble:'裝飾音旋律',ground:'大鍵琴伴奏',
  viol:'弦樂',pipe:'長笛',piano:'鋼琴',pluck:'撥弦',mallet:'木琴',kick:'大鼓',
  overdrive:'電吉他',electric:'電鋼琴',bass:'貝斯',noise:'打擊聲',reed:'薩克斯風',
  snare:'小鼓',brass:'銅管',synth:'合成器',pad:'和弦',lead:'主旋律',harmony:'疊唱',
  glass:'高音旋律',low:'低聲部',high:'高聲部'
};
export function seatName(id,i){
  if(!seats[id])return '';
  const tag=seats[id].split(' ')[i];
  return id==='vinyl'&&tag==='noise'?'唱片雜音':names[tag];
}

// Measured trims in dB for the neutral six-site mix. Keep a single trim per
// city so changing version or distance still changes the balance naturally.
const trim={
  renaissance:-4,baroque:2,classical:-1,modern:6,jazz:1,rock:1,soul:3,hiphop:2,
  electronic:1,vinyl:4,radio:3,cassette:-4,tv:2,film:-4,game:-3,internet:3
};

function part(id,m){
  if(id==='renaissance')return m.pan>0?'answer':'cantus';
  if(id==='baroque'&&m.voice==='cembalo')return m.pan>0?'treble':'ground';
  if(id==='game')return m.key>=67?'high':'low';
  if(id==='pop'&&m.voice==='synth')return m.pan===0?'lead':'harmony';
  if(id!=='modern'&&m.voice==='mallet')return 'snare';
  return m.part||m.voice;
}

export class Ensemble{
  constructor(ac,lesson,noise,bus,lanes){
    this.ac=ac;
    this.lesson=lesson;
    this.play=lesson.kit(ac,noise);
    this.pulses=new Float32Array(8);
    this.patches=new Map();
    const row=this.row=seats[lesson.id].split(' ');
    lanes.forEach(({gain},i)=>{
      const tag=row[i];
      if(!this.patches.has(tag))this.patches.set(tag,[]);
      this.patches.get(tag).push(gain);
    });
    this.counts=row.map(tag=>this.patches.get(tag).length);
    // Use the existing six panners. Only two studies need a filter on the mix.
    this.master=ac.createGain();
    this.master.gain.value=.48*10**((trim[lesson.id]||0)/20);
    let out=this.master;
    if(lesson.id==='radio'){
      this.high=ac.createBiquadFilter();
      this.high.type='highpass';this.high.Q.value=-3;
      out=out.connect(this.high);
    }
    if(lesson.id==='radio'||lesson.id==='electronic'){
      this.low=ac.createBiquadFilter();
      this.low.Q.value=this.high?-3:2;
      out=out.connect(this.low);
    }
    out.connect(bus);
    for(const lane of lanes)lane.pan.connect(this.master);
  }
  select(value){
    if(this.value===value)return;
    const {events,fx}=this.lesson.write(value);
    this.value=value;
    // Schedule in eighth-note buckets, retaining fractional attack times
    // (swing, ornaments, rubato and chip arpeggios) inside each bucket.
    this.groups=Array.from({length:this.lesson.beats*2},()=>[]);
    this.active=new Set();
    for(const event of events){
      const partName=part(this.lesson.id,event);
      const tag=this.patches.has(partName)?partName:'noise';
      this.active.add(tag);
      event.out=this.patches.get(tag);
      this.groups[Math.floor(event.t*2)]?.push(event);
    }
    const t=this.ac.currentTime;
    if(this.high){
      this.high.frequency.setTargetAtTime(fx.band?.[0]??28,t,.035);
      this.low.frequency.setTargetAtTime(fx.band?.[1]??17300,t,.035);
    }
    if(fx.sweep){
      this.cutoff=this.groups.map((_,i)=>{
        const j=fx.sweep.findIndex(([beat])=>beat>i/2);
        const [a,lo]=fx.sweep[j-1],[b,hi]=fx.sweep[j];
        return lo*(hi/lo)**((i/2-a)/(b-a));
      });
    }
    if(fx.drift||this.drift){
      this.drift??=fx.drift.map(([hz])=>{
        const osc=this.ac.createOscillator(),amp=this.ac.createGain();
        osc.frequency.value=hz;amp.gain.value=0;
        osc.connect(amp);osc.start();return amp;
      });
      this.drift.forEach((amp,i)=>amp.gain.setTargetAtTime(fx.drift?.[i][1]??0,t,.04));
    }
  }
  audible(i){
    return this.active.has(this.row[i]);
  }
  step(n,at,interval){
    const i=n%this.groups.length;
    if(this.cutoff){
      const f=this.low.frequency;
      f.setValueAtTime(this.cutoff[i],at);
      f.exponentialRampToValueAtTime(this.cutoff[(i+1)%this.groups.length],at+interval);
    }
    for(const event of this.groups[i]){
      this.play(event,at+(2*event.t-i)*interval,event.out,this.drift);
    }
  }
  // A note snapshot for the player's gesture. Search just the current and
  // preceding beat, and leave the generic resting pose between long rests.
  note(beat,site){
    const n=Math.floor(beat*2),count=this.groups.length;
    const patch=this.patches.get(this.row[site]);
    if(!patch)return;
    for(let j=n;j>=Math.max(0,n-2);j--){
      const i=j%count;
      let last;
      for(const e of this.groups[i]){
        if(e.out===patch&&e.key&&e.t+(j-i)/2<=beat&&(!last||e.t>=last.t))last=e;
      }
      if(last)return last;
    }
  }
  lights(beat){
    const n=Math.floor(beat*2),count=this.groups.length;
    const slots=this.pulses;
    slots.fill(0);
    for(let j=n;j>=Math.max(0,n-2);j--){
      const i=j%count;
      for(const event of this.groups[i]){
        const lag=beat-(j-i)/2-event.t;
        if(lag<0||lag>.63)continue;
        slots[i%8]=Math.max(slots[i%8],Math.min(1,event.level)*(1-lag/.63));
      }
    }
    return slots;
  }
}
