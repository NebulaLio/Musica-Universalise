// Match taps to the nearest audible quarter-note pulse. This is feedback
// for listening practice, not a measurement of the player's reaction time.
export class BeatPractice {
  constructor(desk){
    this.desk=desk;
    this.transport=desk.transport;
    this.repeat=desk.find('repeat');
    this.tap=desk.find('tap');
    this.label=desk.find('timing');
    this.repeat.onclick=()=>{
      const t=this.transport;
      t.repeat(t.loop===null);
      this.reset();
    };
    this.tap.onpointerdown=e=>{if(e.button===0)this.hit(e.timeStamp);};
    this.tap.onclick=e=>{if(!e.detail)this.hit(e.timeStamp);};
    this.reset();
  }
  reset(){
    this.streak=0;
    this.last=null;
    this.label.textContent='跟著拍子點';
    this.tap.removeAttribute('data-timing');
  }
  sync(){
    const t=this.transport;
    if(this.desk.mode==='practice')this.repeat.setAttribute('aria-pressed',String(t.loop!==null));
    else this.repeat.removeAttribute('aria-pressed');
    this.repeat.disabled=this.tap.disabled=!t.take||this.desk.mode!=='practice';
    if(!t.wanted)this.reset();
  }
  hit(stamp){
    const t=this.transport;
    if(this.tap.disabled||this.desk.mode!=='practice')return;
    if(!t.playing){t.play();return;}
    const when=t.heardAt(stamp);
    const interval=t.span/4;
    const fraction=t.positionAt(when)/interval;
    const offset=fraction-Math.round(fraction);
    // Allow for human feel and the device, at most 90 ms. Count consecutive
    // beats, not repeated taps on the same beat or taps several bars apart.
    const tolerance=Math.min(.09,interval*.13);
    const gap=this.last===null?Infinity:when-this.last;
    if(gap<interval*.42)return;
    const on=Math.abs(offset*interval)<=tolerance;
    this.streak=on?(Math.abs(gap-interval)<2*tolerance?this.streak:0)+1:0;
    this.last=when;
    this.tap.dataset.timing=on?'on':offset<0?'early':'late';
    this.label.textContent=on?(this.streak>1?'連續 '+this.streak+' 拍':'合拍'):offset<0?'稍早，等一點':'稍晚，提早點';
  }
}
