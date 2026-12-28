export let volume=.66;
export class Transport{
  constructor(lesson,client){
    this.lesson=lesson;this.client=client;
    this.cache=new Map();
    this.loop=null;
    this.offset=0;this.intent=0;
    this.wanted=true;
    this.connect();
  }
  connect(){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    try{
      this.ctx=new Audio();
      this.master=this.ctx.createGain();
      this.master.gain.value=volume;
      this.master.connect(this.ctx.destination);
      this.resume();
    }catch{this.ctx=null}
  }
  resume(){
    if(!this.ctx)return;
    this.ctx.resume().then(()=>{
      if(!this.disposed&&this.current)this.client.draw();
    },()=>{if(!this.disposed)this.client.error()});
  }
  sound(level){
    volume=level;
    if(this.ctx)this.master.gain.setTargetAtTime(level,this.ctx.currentTime,.014);
  }
  // Position is on the original score, even in four-beat repeat. The audio
  // device clock drives the loop, canvas, lighting and the tap exercise.
  positionAt(time){
    if(!this.current)return this.offset;
    const start=this.loop??0;
    const length=this.loop===null?this.lesson.duration:this.span;
    return start+(this.offset-start+Math.max(0,time-this.at))%length;
  }
  get span(){return 4*this.lesson.duration/this.lesson.beats}
  get position(){return this.current?this.positionAt(this.ctx.currentTime):this.offset}
  get beat(){return this.position*this.lesson.beats/this.lesson.duration}
  get playing(){return !!this.current&&this.ctx.state==='running'}
  // DOM events report performance time. getOutputTimestamp ties it to the
  // audible frame. Older devices report approximate output latency instead.
  heardAt(stamp){
    const now=performance.now(),ctx=this.ctx;
    if(!stamp||Math.abs(now-stamp)>1500)stamp=now;
    const point=ctx.getOutputTimestamp?.();
    if(point?.performanceTime>0&&Math.abs(now-point.performanceTime)<1000)
      return point.contextTime+(stamp-point.performanceTime)/1000;
    return ctx.currentTime-(ctx.baseLatency||0)-(ctx.outputLatency||0)+(stamp-now)/1000;
  }
  stop(){
    clearTimeout(this.seam);
    if(!this.current)return;
    this.offset=this.position;
    const {source,amp}=this.current,when=this.ctx.currentTime;
    const level=amp.gain.value;
    amp.gain.cancelScheduledValues(when);
    amp.gain.setValueAtTime(level,when);
    amp.gain.linearRampToValueAtTime(0,when+.024);
    source.stop(when+.027);
    this.current=null;
  }
  measure(){
    return Math.min(this.lesson.beats/4-1,Math.floor(this.offset/this.span+1e-9))*this.span;
  }
  repeat(on){
    this.stop();
    this.loop=on?this.measure():null;
    this.start();
    this.client.sync();this.client.draw();
  }
  // A loop may cut through a sustained note. Smooth the join on the gain
  // node, without cutting another buffer or changing the WAV export.
  join(amp,at){
    const now=this.ctx.currentTime;
    if(at<now+.026)at+=Math.ceil((now+.026-at)/this.span)*this.span;
    amp.gain.setValueAtTime(1,at-.005);
    amp.gain.linearRampToValueAtTime(0,at);
    amp.gain.linearRampToValueAtTime(1,at+.006);
    this.seam=setTimeout(()=>this.join(amp,at+this.span),Math.max(100,(at-now)*1000+55));
  }
  start(offset){
    this.stop();
    if(offset!==undefined){
      this.offset=offset%this.lesson.duration;
      if(this.loop!==null)this.loop=this.measure();
    }
    if(!this.take||!this.wanted||this.disposed||document.hidden)return;
    const ctx=this.ctx,source=ctx.createBufferSource(),amp=ctx.createGain();
    source.buffer=this.take.buffer;
    source.loop=true;source.connect(amp).connect(this.master);
    source.onended=()=>{source.disconnect();amp.disconnect()};
    this.at=ctx.currentTime;
    if(this.loop!==null){
      source.loopStart=this.loop;
      source.loopEnd=Math.min(this.loop+this.span,this.lesson.duration);
      this.join(amp,this.at+source.loopEnd-this.offset);
    }
    amp.gain.setValueAtTime(0,this.at);
    amp.gain.linearRampToValueAtTime(1,this.at+.023);
    source.start(this.at,this.offset);
    this.current={source,amp};
  }
  pause(){this.wanted=false;this.stop();this.client.sync();this.client.draw()}
  play(start){
    this.wanted=true;
    if(!this.ctx)this.connect();
    this.resume();
    if(!this.take)this.select(this.value,start);
    else this.start(start);
    this.client.sync();this.client.draw();
  }
  load(value){
    const {a,b}=this.lesson.control;
    if(value!==a&&value!==b){
      // An OfflineAudioContext cannot be cancelled. Keep only the last
      // slider intent behind an in-flight custom take.
      const token=this.intent;
      const render=()=>{
        if(token!==this.intent||this.disposed)return;
        const task=this.lesson.render(value);
        this.custom=task;
        const done=()=>{if(this.custom===task)this.custom=null;};
        task.then(done,done);
        return task;
      };
      return this.custom?this.custom.then(render,render):render();
    }
    if(!this.cache.has(value))this.cache.set(value,this.lesson.render(value));
    return this.cache.get(value);
  }
  async select(value,start){
    const token=++this.intent;
    this.value=value;
    const {a,b}=this.lesson.control;
    clearTimeout(this.timer);
    this.client.busy(true);
    try{
      if(!this.ctx)throw Error('Audio unavailable');
      const take=await this.load(value);
      if(token!==this.intent||this.disposed)return;
      this.take=take;
      this.start(start);
      this.client.ready(take);
      if(value===a&&!this.cache.has(b)){
        // A fast skip on the map should not render the second take in the background.
        clearTimeout(this.warm);
        this.warm=setTimeout(()=>{
          if(!this.disposed&&this.wanted&&!document.hidden&&!this.cache.has(b))
            this.load(b).catch(()=>{if(token===this.intent)this.cache.delete(b)});
        },360);
      }
    }catch{
      if(token===this.intent&&!this.disposed){
        this.cache.delete(value);this.stop();this.client.error();
      }
    }
  }
  adjust(value){
    this.intent++;clearTimeout(this.timer);
    this.client.busy(true);
    this.timer=setTimeout(()=>this.select(value),80);
  }
  // Changing planets keeps the unlocked device, not the old score or its timers.
  clear(){
    this.intent++;
    clearTimeout(this.timer);
    clearTimeout(this.warm);
    this.stop();this.cache.clear();this.take=null;
  }
  retune(lesson){
    this.clear();
    this.lesson=lesson;
    this.loop=null;this.offset=0;
    this.value=lesson.control.a;
  }
  dispose(){
    this.disposed=true;
    this.clear();
    this.ctx?.close().catch(()=>{});
  }
}
