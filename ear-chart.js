// Two listening lanes, using the same attack times as the Web Audio score.
// The filtered and tape studies show timbre / pitch movement instead of inventing notes.
(() => {
  'use strict';
  const lanes = {
    medieval:m=>m.key<=55?1:0,
    renaissance:m=>m.pan>0?1:0,
    baroque:m=>m.pan<0?1:0,
    classical:m=>m.voice==='pipe'?0:1,
    romantic:m=>m.voice==='viol'?0:1,
    modern:m=>m.voice==='mallet'?0:m.voice==='kick'?1:-1,
    contemporary:m=>m.voice==='piano'?0:1,
    blues:m=>['overdrive','bass'].indexOf(m.voice),
    jazz:m=>['reed','bass'].indexOf(m.voice),
    rock:m=>['snare','kick'].indexOf(m.voice),
    soul:m=>['bass','snare'].indexOf(m.voice),
    hiphop:m=>['brass','bass'].indexOf(m.voice),
    pop:m=>m.voice!=='synth'?-1:m.pan===0?0:1,
    vinyl:m=>m.voice==='tick'?1:0,
    cassette:m=>m.voice==='pipe'?1:-1,
    tv:m=>['brass','electric'].indexOf(m.voice),
    film:m=>['piano','pad'].indexOf(m.voice),
    game:m=>m.key>=67?0:1,
    internet:m=>['glass','bass'].indexOf(m.voice)
  };
  function energy(buffer,beats){
    const input=buffer.getChannelData(0);
    const size=beats*24,n=input.length/size;
    const treble=new Float32Array(size),bass=new Float32Array(size);
    let lo=0,hi=0;
    for(let i=0;i<size;i++){
      let l=0,h=0;
      for(let j=Math.floor(n*i);j<Math.floor(n*(i+1));j++){
        const v=input[j];
        lo+=.026*(v-lo);hi+=.329*(v-hi);
        l+=lo*lo;h+=(v-hi)**2;
      }
      treble[i]=Math.min(1,Math.sqrt(h/n)*18);
      bass[i]=Math.min(1,Math.sqrt(l/n)*5);
    }
    return [treble,bass];
  }
  class Chart {
    constructor(canvas,lesson,color){
      this.el=canvas;
      this.ctx=canvas.getContext('2d');
      this.lesson=lesson;
      this.tones=[color,'#f4deb2'];
      this.lead=['medieval','renaissance','modern','contemporary','pop','vinyl','film'].includes(lesson.id)?1:0;
      this.mq=matchMedia('(prefers-reduced-motion: reduce)');
      this.width=0;
      this.part=-1;
      this.glass=new Float32Array(8);
    }
    update(take,blind){
      this.blind=blind;
      this.take=take;
      this.part=-1;
      this.values=[[],[]];this.extent=null;
      this.bands=null;
      if(!take||blind)return;
      const {id,beats}=this.lesson;
      if(!lanes[id]){
        this.bands=take.energy??=energy(take.buffer,beats);
        return;
      }
      for(const mark of take.marks)this.values[lanes[id](mark)]?.push(mark);
      this.extent=this.values.map(notes=>{
        const keys=notes.map(x=>x.key);
        return keys.length?[Math.min(...keys),Math.max(...keys)]:[0,0];
      });
    }
    // Follow real attacks, including the delayed swing upbeat and shifted
    // snare. A blind test never reveals a pattern through the scenery.
    lighting(beat){
      if(!this.take||this.blind||this.mq.matches)return null;
      const slots=this.glass,step=Math.floor(beat*2);
      slots.fill(0);
      if(this.bands){
        const bin=Math.floor(beat*24);
        slots[step%8]=.3+.7*(this.bands[0][bin]||0);
        slots[(step+4)%8]=this.bands[1][bin]||0;
      }else{
        for(let lane=0;lane<2;lane++){
          const strength=lane===this.lead?1:.29;
          for(const m of this.values[lane]){
            const lag=beat-m.t;
            if(lag<0||lag>.66)continue;
            const slot=Math.floor(m.t*2)%8;
            slots[slot]=Math.max(slots[slot],strength*Math.min(1,m.level)*(1-lag/.66));
          }
        }
      }
      return slots;
    }
    render(beat){
      const {el,ctx:g,lesson}=this;
      const w=el.clientWidth,h=el.clientHeight;
      if(!w||!h)return;
      const stride=4,start=Math.floor(beat/stride)*stride;
      const steady=this.mq.matches;
      const stamp=steady?Math.floor(beat):Math.floor(beat*28);
      if(this.part===stamp&&w===this.width&&h===this.height)return;
      this.part=stamp;
      if(w!==this.width||h!==this.height){
        this.width=w;this.height=h;
        const dpr=Math.min(2.5,devicePixelRatio||1);
        el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);
        g.setTransform(el.width/w,0,0,el.height/h,0,0);
      }
      g.clearRect(0,0,w,h);
      const size=Math.min(h*.114,w*.032),left=Math.round(size*3.72),unit=(w-left-8)/stride;
      const y=h*.215,row=h*.379;
      const down=beat-start,here=left+(steady?Math.floor(down):down)*unit;
      g.font='500 '+size+'px "Microsoft JhengHei",sans-serif';
      g.textBaseline='middle';g.textAlign='left';
      for(let n=0;n<=16;n++){
        const x=left+unit*n/4;
        g.fillStyle=n%4===0?'#fffcde28':'#fffcde0e';g.fillRect(x,y,1,row*2);
        if(n%4===0&&n<16){
          g.fillStyle=Math.floor(down)*4===n?'#fff7ec':'#c4c6d1';
          g.fillText(String(start+n/4+1),x+2,size*.97);
        }
      }
      if(steady){g.fillStyle='#e6f4ff0e';g.fillRect(here,y,unit,row*2)}
      g.fillStyle='#fffcde18';g.fillRect(left,y+row,w-left-8,1);
      for(const lane of [0,1]){
        const tone=this.tones[lane],base=y+row*lane+row/2;
        g.fillStyle=this.blind?'#f4ebd6':tone;
        if(!this.blind)g.fillText(lesson.control.lanes[lane],0,base);
        if(this.blind){
          // The hidden take must not be identifiable from the picture.
          for(let j=0;j<4;j++){
            g.globalAlpha=lane?0:.8;
            g.beginPath();g.arc(left+j*unit+unit/2,y+row,Math.floor(down)===j?6:3,0,Math.PI*2);g.fill();
          }
          g.globalAlpha=1;
          continue;
        }
        if(this.bands){
          const range=this.bands[lane];
          for(let i=0;i<24*stride;i++){
            const amp=Math.max(1,row*.85*range[start*24+i]);
            g.fillRect(left+i*unit/24,base-amp/2,Math.max(1,unit/24-1),amp);
          }
        }else if(lesson.id==='cassette'&&lane===0&&this.take){
          g.beginPath();g.strokeStyle=tone;g.lineWidth=2;
          for(let x=0;x<=unit*stride;x++){
            const t=(start+x/unit)*60/lesson.bpm;
            const excursion=(Math.sin(.72*t*2*Math.PI)+.236*Math.sin(5.6*t*2*Math.PI))*this.take.value;
            g.lineTo(left+x,base-excursion*row/148);
          }
          g.stroke();
        }else if(this.extent){
          const [low,high]=this.extent[lane];
          for(const m of this.values[lane]){
            if(m.t>=start+stride||m.t+m.span<=start)continue;
            const x=left+Math.max(0,m.t-start)*unit;
            const end=left+Math.min(stride,m.t+m.span-start)*unit;
            const pos=base-(m.key-(high+low)*.5)*row*.61/Math.max(high-low,4);
            const d=Math.min(7,Math.max(2,row*.13*m.level));
            g.globalAlpha=!steady&&m.t<=beat&&beat<m.t+m.span?1:Math.min(.88,.34+.42*m.level);
            if(m.bend){
              g.strokeStyle=tone;g.lineWidth=d;g.beginPath();g.moveTo(x,pos);
              const to=pos-row*.15*m.bend;
              g.lineTo(x+.14*(end-x),pos);g.lineTo(x+.58*(end-x),to);g.lineTo(end,to);g.stroke();
            }else{
              g.fillRect(x,pos-d/2,Math.max(2,end-x-1),d);
              g.fillRect(x,pos-d*.91,Math.min(3,d),d*1.82);
            }
          }
          g.globalAlpha=1;
        }
      }
      if(!steady){
        g.fillStyle='#fff5e8';g.fillRect(here,y-2,1.3,2*row+4);
        g.beginPath();g.arc(here,y-1,2.5,0,2*Math.PI);g.fill();
      }
    }
  }
  window.EarChart=Chart;
})();
