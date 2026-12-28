import {Ensemble} from './ensemble.js';
import {phrase} from './chamber.js';
import {clamp} from './plan.js';
import {ValleyScore} from './score.js';

// Contemporary keeps its own six eight-step parts and seven phasing gates.
const parts=[
  [12,0,19,0,16,0,19,0],[0,7,0,14,0,12,0,9],
  [-12,0,0,0,-5,0,0,0],[24,0,0,19,0,0,16,0],
  [4,0,0,0,7,0,0,0],[0,0,12,0,0,14,16,19]
];

export class CitySound{
  constructor(city,scoreButton,atlas){
    this.city=city;
    this.scoreButton=scoreButton;
    this.on=false;
    this.atlas=atlas;
    this.lesson=MusicEtudes[city.id];
    this.beat=30/this.lesson.bpm;
  }
  change(value){
    if(!this.ensemble)return;
    const {control:c,labels}=this.lesson;
    this.atlas.studyValue=value;
    this.ensemble.select(value);
    if(this.solo!=null&&!this.ensemble.audible(this.solo))this.solo=null;
    this.onChange?.();
    const caption=value===c.a?'A · '+labels[0]:value===c.b?'B · '+labels[1]:'自訂 · '+(c.kind==='scale'?c.format(value):value);
    this.scoreButton.textContent=caption;
    this.scoreButton.title='目前播放 '+caption+'，切換至 '+labels[value===c.a?1:0]+'（V）';
    this.scoreButton.setAttribute('aria-label',this.scoreButton.title);
  }
  start(player){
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
      const street=this.city.id!=='medieval'&&this.city.id!=='contemporary';
      let instruments=this.bus;
      if(this.city.id==='medieval'&&this.scoreButton){
        instruments=ac.createGain();
        instruments.gain.value=0;
        instruments.connect(this.bus);
        this.score=new ValleyScore(ac,this.bus,instruments,this.scoreButton);
      }
      this.lanes=this.city.sites.map(()=>{
        const gain=ac.createGain(),pan=ac.createStereoPanner();
        gain.gain.value=0;gain.connect(pan);
        if(!street)pan.connect(instruments);
        return {gain,pan};
      });
      if(street){
        this.ensemble=new Ensemble(ac,this.lesson,noise,this.bus,this.lanes);
        const c=this.lesson.control;
        this.change(this.atlas.studyValue??c.b);
        this.scoreButton.onclick=()=>this.change(this.ensemble.value===c.a?c.b:c.a);
      }
      this.next=0;this.step=0;
    }
    if(this.score&&player)this.score.locate(player,this.city.sites,this.city.roomAt(player.x,player.z));
    this.setPlayback(true);
  }
  stop(){this.setPlayback(false);}
  async setPlayback(on){
    this.on=on;
    const ac=this.ac;
    if(!ac)return;
    this.score?.enable(on);
    if(this.ensemble)this.scoreButton.hidden=!on;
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
    this.score?.dispose();
    if(this.scoreButton)this.scoreButton.onclick=null;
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
    if(this.ensemble){
      // Bring the resident's real part forward instead of layering an unrelated
      // arpeggio over the groove. Return to the street mix after two beats.
      this.spot=i;this.spotUntil=this.ac.currentTime+4*this.beat;
      return;
    }
    const room=this.city.rooms[i];
    if(room?.job==='rope'||room?.fixture==='bells'){
      this.chime(this.bus,50,this.ac.currentTime+.03,.28);
      this.chime(this.bus,57,this.ac.currentTime+.56,.25);
      return;
    }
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
  chime(out,key,at,volume){
    for(const [ratio,amp,len] of [[.5,.52,4.3],[1,1,3.7],[1.196,.42,2.7],[1.51,.28,1.98],[2.01,.57,2.3],[2.69,.21,.95],[4.16,.085,.48]]){
      this.note(out,key+12*Math.log2(ratio),at,len,amp*volume);
    }
  }
  chant(out,pitch,at,length){
    const ac=this.ac,env=ac.createGain(),v=ac.createOscillator();
    this.chantWave??=ac.createPeriodicWave(new Float32Array(9),Float32Array.of(0,1,.51,.1,.055,.18,.095,.023,.012));
    v.setPeriodicWave(this.chantWave);v.frequency.value=440*2**((pitch-69)/12);
    env.gain.setValueAtTime(.0001,at);
    env.gain.linearRampToValueAtTime(.137,at+Math.min(.165,length*.23));
    env.gain.linearRampToValueAtTime(.102,at+length*.79);
    env.gain.exponentialRampToValueAtTime(.0001,at+length);
    v.connect(env).connect(out);v.start(at);v.stop(at+length+.012);
  }
  abbey(i,n,at){
    const out=this.lanes[i].gain,room=this.city.rooms[i],beat=this.beat;
    const pitch=50+[0,2,3,5,7,5,3,2][(n>>2)%8];
    if(room.job==='rope'){
      if(n%12===0)this.chime(out,50+(n%24===0?0:7),at,.164);
    }else if(room.job==='chant'||room.partner==='chant'){
      if(n%4===0){
        this.chant(out,pitch,at,beat*4.08);
        this.chant(out,pitch+(i===0?12:7)+.045,at+.037,beat*4.08);
      }
    }else{
      const p=pitch+[0,7,12,7][n%4];
      this.note(out,p,at,beat*3.44,.194,room.partner==='harp'?'sine':'triangle');
      this.note(out,p+12,at+.012,beat*1.36,.062);
    }
  }
  mix(p,heard,wet){
    if(!this.on)return;
    const now=this.ac.currentTime;
    // Sub-frame pan changes are inaudible. Avoid rescheduling 15 AudioParams
    // 120 times a second and keep a comfortable look-ahead at low frame rates.
    if(now<this.updateAt)return;
    this.updateAt=now+.028;
    const room=this.city.roomAt(p.x,p.z);
    if(this.score){
      this.score.locate(p,this.city.sites,room);
      this.score.update();
    }
    const hall=room?.side;
    this.roomBus.gain.setTargetAtTime(hall?1:0,now,.115);
    this.wind.gain.setTargetAtTime((.043+.133*wet)*(room ? .14 : 1),now,.55);
    this.low.frequency.setTargetAtTime(230+wet*1370,now,.55);
    const sites=this.city.sites;
    const atDesk=Math.hypot(p.x-sites[3][0],p.z-sites[3][1])<10;
    const height=this.city.height(p.x,p.z);
    this.lanes.forEach(({gain,pan},i)=>{
      const r=this.city.rooms[i],source=r?.form?r.point(-.96,.74):sites[i];
      const dx=source[0]-p.x,dz=source[1]-p.z;
      const dist=Math.hypot(dx,dz,r?.form?r.y-height:0);
      const balance=(dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw))/Math.max(5,dist);
      // Keep both gate voices in earshot at the calibration desk, even after synchronising.
      const echo=this.city.style==='orbit'&&i===0&&(this.phase>0||atDesk) ? .54 : 0;
      const near=clamp(1-dist/20,0,1);
      const amount=this.ensemble
        ? .26/this.ensemble.counts[i]+(heard.has(i) ? .21 : 0)+.56*near
        : .04+Math.max(echo,heard.has(i) ? .51 : 0,.88*near);
      const throughWall=room?.form&&room.site!==i;
      const level=amount*(hall ? .115 : throughWall ? (this.ensemble ? .64 : .24) : 1);
      const mix=this.solo!=null ? (this.solo===i?1.15:0)
        : now<this.spotUntil ? (this.spot===i?1.15:level*.46) : level;
      gain.gain.setTargetAtTime(mix,now,this.solo!=null ? .034 : .14);
      pan.pan.setTargetAtTime(balance*.75,now,.1);
    });
    this.next=Math.max(this.next,now+.009);
    while(this.next<now+.13){
      const n=this.step++;
      if(this.ensemble){
        this.ensemble.step(n,this.next,this.beat);
        this.next+=this.beat;
        continue;
      }
      if(hall&&n%2===0)phrase(this,room.site,n>>1,this.next);
      if(this.score){
        // Keep the performers' clock running without synthesising muted parts.
        if(this.score.ensemble.target||this.score.ensemble.gain.value){
          this.lanes.forEach((_,i)=>this.abbey(i,n,this.next));
        }
        this.next+=this.beat;
        continue;
      }
      const base=50+[0,-5,2,-3][(n>>3)%4];
      parts.forEach((line,i)=>{
        const interval=line[(n+(i%2)*2)%8];
        if(!interval)return;
        this.note(this.lanes[i].gain,base+interval,this.next,[1.65,1.95,3.1,1.25,3.3,1.29][i],
          [.21,.13,.23,.086,.11,.13][i],i%3===0?'triangle':'sine');
      });
      if(n%2===0){
        // The seven gates split a repeating phrase by up to one quarter note.
        const key=base+[19,24,21,16][(n>>1)%4];
        this.note(this.lanes[0].gain,key,this.next,.47,.13);
        this.note(this.lanes[0].gain,key+12,this.next+this.phase*2*this.beat/7,.36,.092);
      }
      this.next+=this.beat;
    }
  }
}
