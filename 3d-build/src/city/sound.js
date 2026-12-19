import {noteAt} from './band.js';
import {phrase} from './chamber.js';
import {clamp,sites} from './plan.js';

// Six eight-step parts. A nearby player is audible before they join the score.
const parts=[
  [12,0,19,0,16,0,19,0],[0,7,0,14,0,12,0,9],
  [-12,0,0,0,-5,0,0,0],[24,0,0,19,0,0,16,0],
  [4,0,0,0,7,0,0,0],[0,0,12,0,0,14,16,19]
];
const modes=[
  [0,0,-2,-5],[0,5,7,0],[0,-2,-4,-5],[0,5,0,7],
  [0,-4,-5,3],[0,2,-2,5],[0,-5,2,-3]
];

export class CitySound{
  constructor(city){
    this.city=city;
    this.on=false;
    this.beat=30/(city.bpm||[66,79,102,94,72,86,90][city.seed]);
  }
  start(){
    if(!this.ac){
      const ac=this.ac=new AudioContext();
      const limit=ac.createDynamicsCompressor();
      limit.threshold.value=-15;
      limit.connect(ac.destination);
      this.bus=ac.createGain();this.bus.gain.value=.45;this.bus.connect(limit);
      this.roomBus=ac.createGain();this.roomBus.gain.value=0;this.roomBus.connect(this.bus);
      this.wind=ac.createGain();this.wind.gain.value=0;this.wind.connect(this.bus);
      const noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
      const samples=noise.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
      const loop=ac.createBufferSource();loop.buffer=noise;loop.loop=true;
      this.low=ac.createBiquadFilter();this.low.frequency.value=350;
      loop.connect(this.low).connect(this.wind);loop.start();
      this.lanes=parts.map(()=>{
        const gain=ac.createGain(),pan=ac.createStereoPanner();
        gain.gain.value=0;gain.connect(pan).connect(this.bus);return {gain,pan};
      });
      this.next=0;this.step=0;
    }
    this.setPlayback(true);
  }
  stop(){this.setPlayback(false);}
  async setPlayback(on){
    this.on=on;
    const ac=this.ac;
    if(!ac)return;
    try{
      if(on)await ac.resume();else await ac.suspend();
    }catch(error){
      // Leaving during a journal transition cancels pending audio commands.
      if(this.ac===ac||error.name!=='InvalidStateError')throw error;
    }
  }
  dispose(){
    const ac=this.ac;
    this.on=false;
    this.ac=null;
    ac?.close();
  }
  note(out,key,at,length,level,wave='sine'){
    const ac=this.ac,tone=ac.createOscillator(),amp=ac.createGain();
    tone.type=wave;tone.frequency.value=440*2**((key-69)/12);
    amp.gain.setValueAtTime(.00001,at);
    amp.gain.exponentialRampToValueAtTime(level,at+Math.min(.085,length*.11));
    amp.gain.exponentialRampToValueAtTime(.00001,at+length);
    tone.connect(amp).connect(out);tone.start(at);tone.stop(at+length+.01);
  }
  cue(i){
    if(!this.on)return;
    if(this.city.style==='orbit'){
      const t=this.ac.currentTime+.02;
      if(i===1){
        for(const n of [0,7,12])this.note(this.bus,38+n,t,4.1,.18,'triangle');
        return;
      }
      if(i===3||i===0){
        this.note(this.bus,69,t,.61,.18);
        this.note(this.bus,81,t+this.phase*2*this.beat/7,.53,.12);
        return;
      }
      if(i===5){
        [0,4,7,12].forEach((n,j)=>this.note(this.bus,74+n,t+j*.113,.42,.096));
        return;
      }
    }
    [0,7,12].forEach((n,j)=>this.note(this.bus,64+n+(i%3)*2,this.ac.currentTime+.02+.124*j,1.27,.145));
  }
  foot(){
    if(this.on)this.note(this.bus,36+Math.random()*3,this.ac.currentTime,.125,.077+Math.random()*.032,'triangle');
  }
  clock(){
    return this.ac ? Math.max(0,this.step*this.beat+this.ac.currentTime-this.next) : 0;
  }
  concert(i,n,root,at){
    const out=this.lanes[i].gain,part=this.city.band[i],beat=this.beat;
    const pitch=root+noteAt(n/2);
    if(part==='D'){
      if(!(n%2)){
        const kick=this.ac.createOscillator(),vol=this.ac.createGain();
        kick.frequency.setValueAtTime(131,at);
        kick.frequency.exponentialRampToValueAtTime(43,at+.12);
        vol.gain.setValueAtTime(.38,at);
        vol.gain.exponentialRampToValueAtTime(.0001,at+.31);
        kick.connect(vol).connect(out);kick.start(at);kick.stop(at+.33);
      }else this.note(out,root-12+(n%4===3?7:0),at,beat*1.31,.23,'triangle');
    }else if(part==='G'){
      const down=n%2===0;
      [0,7,12].forEach((k,j)=>this.note(out,pitch+(down?k:12-k),at+j*.016,beat*(down?2.25:1.2),down?.12:.049,'triangle'));
    }else if(!(n%2)){
      this.note(out,pitch+12,at,beat*2.24,.19,'triangle');
      this.note(out,pitch+24,at+.012,beat*1.77,part==='T'?.097:.039);
      this.note(out,pitch+31,at+.023,beat*1.58,part==='T'?.054:.02);
    }
  }
  mix(p,heard,wet){
    if(!this.on)return;
    const now=this.ac.currentTime;
    const room=this.city.roomAt(p.x,p.z);
    const hall=room?.side;
    this.roomBus.gain.setTargetAtTime(hall?1:0,now,.115);
    this.wind.gain.setTargetAtTime((.043+.133*wet)*(room ? .14 : 1),now,.55);
    this.low.frequency.setTargetAtTime(230+wet*1370,now,.55);
    const atDesk=Math.hypot(p.x-sites[3][0],p.z-sites[3][1])<10;
    this.lanes.forEach(({gain,pan},i)=>{
      const dx=sites[i][0]-p.x,dz=sites[i][1]-p.z;
      const dist=Math.hypot(dx,dz);
      const balance=(dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw))/Math.max(5,dist);
      // Keep both gate voices in earshot at the calibration desk, even after synchronising.
      const echo=this.city.style==='orbit'&&i===0&&(this.phase>0||atDesk) ? .54 : 0;
      gain.gain.setTargetAtTime((hall ? .115 : 1)*(.04+Math.max(echo,heard.has(i)?.51:0,.88*clamp(1-dist/20,0,1))),now,.14);
      pan.pan.setTargetAtTime(balance*.75,now,.1);
    });
    this.next=Math.max(this.next,now+.009);
    while(this.next<now+.13){
      const n=this.step++,seed=this.city.seed;
      if(hall&&n%2===0)phrase(this,room.site,n>>1,this.next);
      const base=48+[2,5,0,7,1,4,2][seed]+modes[seed][(n>>3)%4];
      parts.forEach((line,i)=>{
        if(this.city.band){this.concert(i,n,base,this.next);return;}
        let interval=line[(n+((i*seed)%4))%8];
        if(!interval)return;
        if((seed===0||seed===4)&&interval===16)interval--;
        this.note(this.lanes[i].gain,base+interval,this.next,[1.65,1.95,3.1,1.25,3.3,1.29][i],
          [.21,.13,.23,.086,.11,.13][i],(seed+i)%3===0?'triangle':'sine');
      });
      if(this.city.style==='orbit' && n%2===0){
        // The seven gates split a repeating phrase by up to one quarter note.
        const key=base+[19,24,21,16][(n>>1)%4];
        this.note(this.lanes[0].gain,key,this.next,.47,.13);
        this.note(this.lanes[0].gain,key+12,this.next+this.phase*2*this.beat/7,.36,.092);
      }
      this.next+=this.beat;
    }
  }
}
