// The road theme is followed by the six entrance courts in map order.
export const titles=[
  'Stone and Valley','Hillside Chants','Echoes Across Stone','Night Over the Citadel',
  'Scriptorium Call','Valle Doria','Mountain Chimes'
];
const modes=['隨行','山城主題','城市合奏'];

// Stream at most two recordings. Decoding the full set into AudioBuffers would
// cost over 340 MiB at 48 kHz. Leave footsteps, wind and actions on the FX bus.
export class ValleyScore{
  constructor(ac,bus,ensemble,button){
    this.ac=ac;
    this.ensemble=ensemble;
    this.button=button;
    this.mode=0;
    this.serial=0;
    this.zone=0;
    this.failed=new Set();
    this.offsets=new Map();
    this.decks=[0,1].map(()=>{
      const audio=new Audio();
      audio.loop=true;
      const gain=ac.createGain();
      gain.gain.value=0;
      const source=ac.createMediaElementSource(audio);
      source.connect(gain).connect(bus);
      const deck={audio,source,gain,id:-1};
      audio.onplaying=()=>{deck.ready=true;};
      audio.onerror=()=>this.fail(deck);
      return deck;
    });
    button.onclick=()=>{
      this.mode=(this.mode+1)%modes.length;
      this.failed.clear();
      this.update();
    };
  }
  locate(p,sites,room){
    // Hysteresis keeps the theme stable when turning at a gate.
    let zone=room?room.site+1:0;
    if(!room)for(let i=0;i<sites.length;i++){
      const [x,z]=sites[i];
      if(Math.hypot(x-p.x,z-p.z)<(this.zone===i+1?17:12)){zone=i+1;break;}
    }
    // The riverside chapel and the candle market share one short bridge.
    // Cross directly between their songs instead of inserting 3s of road music.
    const [x,chapel]=sites[2],market=sites[5][1];
    if(!zone&&Math.abs(p.x-x)<5&&p.z>chapel&&p.z<market){
      const middle=(chapel+market)/2;
      const boundary=middle+(this.zone===3?2:this.zone===6?-2:0);
      zone=p.z<boundary?3:6;
    }
    this.zone=zone;
  }
  enable(on){
    this.on=on;
    this.button.hidden=!on;
    for(const d of this.decks){
      if(!on)d.audio.pause();
      else if(d.id>=0)this.play(d);
    }
    if(on)this.update();
  }
  play(d){
    const token=++this.serial;
    d.token=token;
    d.audio.play().catch(error=>{
      if(this.on&&d.token===token&&error.name!=='AbortError')this.fail(d);
    });
  }
  fail(d){
    if(d.id<0)return;
    this.failed.add(d.id);
    this.release(d);
  }
  release(d){
    if(d.id<0)return;
    const {audio,id}=d;
    if(audio.currentTime>0)this.offsets.set(id,audio.duration-audio.currentTime>3?audio.currentTime:0);
    d.id=-1;d.token=null;d.ready=false;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
  }
  load(d,id){
    d.id=id;
    d.gain.target=0;
    d.gain.gain.cancelScheduledValues(this.ac.currentTime);
    d.gain.gain.setValueAtTime(0,this.ac.currentTime);
    d.audio.src='audio/medieval/'+titles[id].toLowerCase().replaceAll(' ','-')+'.mp3';
    const position=this.offsets.get(id)||0;
    if(position)d.audio.currentTime=position;
    this.play(d);
  }
  fade(node,value,seconds){
    if(node.target===value&&node.end<=this.ac.currentTime+seconds)return;
    const param=node.gain,t=this.ac.currentTime;
    const start=param.value;
    param.cancelScheduledValues(t);
    param.setValueAtTime(start,t);
    param.linearRampToValueAtTime(value,t+seconds);
    node.target=value;
    node.end=t+seconds;
  }
  update(){
    if(!this.on)return;
    const id=this.isolated?-1:this.mode===0?this.zone:this.mode===1?0:-1;
    const failed=this.failed.has(id);
    const label=this.isolated?'現場聲部':failed?'暫用城市合奏':modes[this.mode]+(id>=0?' · '+titles[id]:'');
    this.button.hidden=!!this.isolated;
    if(this.button.textContent!==label){
      this.button.textContent=label;
      this.button.title='切換至'+modes[(this.mode+1)%modes.length];
      this.button.setAttribute('aria-label',label+'，'+this.button.title);
    }
    const want=failed?-1:id;
    for(const d of this.decks){
      if(d.id!==want&&d.gain.target===0&&d.gain.gain.value<.0001)this.release(d);
    }
    let next=want<0?null:this.decks.find(d=>d.id===want);
    if(want>=0&&!next){
      const free=this.decks.find(d=>d.id<0);
      if(!free){
        // A third destination during a transition. Fade the quieter voice first.
        const [a,b]=this.decks;
        const soft=a.gain.gain.value<b.gain.gain.value?a:b;
        this.fade(soft.gain,0,.18);
        return;
      }
      this.load(free,want);
      next=free;
    }
    if(next&&!next.ready)return;
    const duration=this.current===undefined ? .55 : 1.8;
    this.current=want;
    this.fade(this.ensemble,next?0:1,duration);
    for(const d of this.decks)this.fade(d.gain,d===next?1:0,duration);
  }
  dispose(){
    this.on=false;
    this.button.onclick=null;
    for(const d of this.decks){
      d.audio.onerror=d.audio.onplaying=null;
      this.release(d);
      d.source.disconnect();
      d.gain.disconnect();
    }
  }
}
