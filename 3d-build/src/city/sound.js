import {noteAt} from './band.js';
import {phrase} from './chamber.js';
import {clamp} from './plan.js';
import {ValleyScore} from './score.js';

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
  constructor(city,scoreButton){
    this.city=city;
    this.scoreButton=scoreButton;
    this.on=false;
    this.beat=30/(city.bpm||[66,79,102,94,72,86,90][city.seed]);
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
      let instruments=this.bus;
      if(this.city.id==='medieval'&&this.scoreButton){
        instruments=ac.createGain();
        instruments.gain.value=0;
        instruments.connect(this.bus);
        this.score=new ValleyScore(ac,this.bus,instruments,this.scoreButton);
      }
      this.lanes=parts.map(()=>{
        const gain=ac.createGain(),pan=ac.createStereoPanner();
        gain.gain.value=0;gain.connect(pan).connect(instruments);return {gain,pan};
      });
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
    try{
      if(on)await ac.resume();else await ac.suspend();
    }catch(error){
      // Leaving the walk cancels pending audio commands.
      if(this.ac===ac||error.name!=='InvalidStateError')throw error;
    }
  }
  dispose(){
    const ac=this.ac;
    this.on=false;
    this.score?.dispose();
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
  sustained(out,pitch,at,length,shape){
    const ac=this.ac,env=ac.createGain(),v=ac.createOscillator();
    this.waves??={};
    const harmonics={
      chant:[1,.51,.1,.055,.18,.095,.023,.012],flute:[1,.12,.024],
      trumpet:[1,.78,.54,.43,.22,.08],sax:[1,.71,.24,.22,.37,.09],
      organ:[1,.81,.04,.55,.018,.13],bow:[1,.52,.36,.23,.19,.116,.07],
      synth:[1,.18,.51,.06,.27,.01,.08]
    };
    const a=harmonics[shape]||harmonics.chant;
    this.waves[shape]??=ac.createPeriodicWave(new Float32Array(a.length+1),Float32Array.from([0,...a]));
    v.setPeriodicWave(this.waves[shape]);v.frequency.value=440*2**((pitch-69)/12);
    env.gain.setValueAtTime(.0001,at);
    env.gain.linearRampToValueAtTime(.137,at+Math.min(.165,length*.23));
    env.gain.linearRampToValueAtTime(.102,at+length*.79);
    env.gain.exponentialRampToValueAtTime(.0001,at+length);
    v.connect(env).connect(out);v.start(at);v.stop(at+length+.012);
  }
  concert(i,n,root,at){
    const out=this.lanes[i].gain,room=this.city.rooms[i],beat=this.beat;
    const role=room.voice;
    const med=this.city.id==='medieval';
    const pitch=med?50+[0,2,3,5,7,5,3,2][(n>>2)%8]:root+noteAt(n/2);
    if(role==='rope'){
      if(n%12===0)this.chime(out,50+(n%24===0?0:7),at,.164);
    }else if(role==='chant'||role==='voice'||role==='sing'){
      if(n%4===0){
        this.sustained(out,pitch,at,beat*4.08,'chant');
        this.sustained(out,pitch+(i===0?12:7)+.045,at+.037,beat*4.08,'chant');
      }
    }else if(role==='drum'||role==='decks'||role==='dance'){
      if(!(n%2)){
        const kick=this.ac.createOscillator(),vol=this.ac.createGain();
        kick.frequency.setValueAtTime(role==='drum'?202:131,at);
        kick.frequency.exponentialRampToValueAtTime(role==='drum'?77:43,at+.12);
        vol.gain.setValueAtTime(.38,at);
        vol.gain.exponentialRampToValueAtTime(.0001,at+.31);
        kick.connect(vol).connect(out);kick.start(at);kick.stop(at+.33);
      }else this.note(out,root-12+(n%4===3?7:0),at,beat*1.31,.23,'triangle');
    }else if(['guitar','electric','bass','lute','harp','piano'].includes(role)){
      const bass=role==='bass',pluck=role==='lute'||role==='harp';
      const p=pitch+(pluck?[0,7,12,7][n%4]:bass?-12:0);
      this.note(out,p,at,beat*(pluck?3.44:2.56),.194,role==='harp'?'sine':'triangle');
      this.note(out,p+12,at+.012,beat*1.36,.062);
      if(!bass&&!pluck&&n%2===0)this.note(out,p+7,at+.026,beat*2.57,.088);
    }else if(!(n%2)){
      this.sustained(out,pitch+(role==='organ'?0:12),at,beat*2.14,role);
    }
  }
  mix(p,heard,wet){
    if(!this.on)return;
    const now=this.ac.currentTime;
    const room=this.city.roomAt(p.x,p.z);
    if(this.score){
      this.score.locate(p,this.city.sites,room);
      this.score.update();
    }
    const hall=room?.side;
    const isolated=this.focus!=null;
    this.roomBus.gain.setTargetAtTime(hall&&!isolated?1:0,now,.115);
    this.wind.gain.setTargetAtTime(isolated?0:(.043+.133*wet)*(room ? .14 : 1),now,isolated?.1:.55);
    this.low.frequency.setTargetAtTime(230+wet*1370,now,.55);
    const sites=this.city.sites;
    const atDesk=Math.hypot(p.x-sites[3][0],p.z-sites[3][1])<10;
    this.lanes.forEach(({gain,pan},i)=>{
      if(isolated){
        const full=this.focus===-1;
        gain.gain.setTargetAtTime(full?.59:this.focus===i?1:0,now,.12);
        pan.pan.setTargetAtTime(full?(i-2.5)*.18:0,now,.12);
        return;
      }
      const r=this.city.rooms[i],source=r?.form?r.point(-.96,.74):sites[i];
      const dx=source[0]-p.x,dz=source[1]-p.z;
      const dist=Math.hypot(dx,dz,r?.form?r.y-this.city.height(p.x,p.z):0);
      const balance=(dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw))/Math.max(5,dist);
      // Keep both gate voices in earshot at the calibration desk, even after synchronising.
      const echo=this.city.style==='orbit'&&i===0&&(this.phase>0||atDesk) ? .54 : 0;
      gain.gain.setTargetAtTime((hall?.115:room?.form&&room.site!==i?.24:1)*(.04+Math.max(echo,heard.has(i)?.51:0,.88*clamp(1-dist/20,0,1))),now,.14);
      pan.pan.setTargetAtTime(balance*.75,now,.1);
    });
    this.next=Math.max(this.next,now+.009);
    while(this.next<now+.13){
      const n=this.step++,seed=this.city.seed;
      if(hall&&n%2===0)phrase(this,room.site,n>>1,this.next);
      if(this.score && this.score.ensemble.target===0 && this.score.ensemble.gain.value===0){
        // Keep the performers' clock running without synthesising muted parts.
        this.next+=this.beat;
        continue;
      }
      const base=48+[2,5,0,7,1,4,2][seed]+modes[seed][(n>>3)%4];
      parts.forEach((line,i)=>{
        if(this.city.style!=='orbit'){this.concert(i,n,base,this.next);return;}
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
