// An orbital clock. Twelve o'clock is the first attack in the four-beat
// window, clockwise. Each radius is one of the two voices on the desk.
const radii=[158,122];
const pt=(beat,r)=>{
  const a=beat*Math.PI/2;
  return (Math.sin(a)*r).toFixed(2)+' '+(-Math.cos(a)*r).toFixed(2);
};
function arc(from,to,r){
  if(to-from>3.99)return arc(from,from+2,r)+arc(from+2,to,r);
  return 'M'+pt(from,r)+'A'+r+' '+r+' 0 '+(to-from>2?1:0)+' 1 '+pt(to,r);
}
function stroke(beat,from,to){return 'M'+pt(beat,from)+'L'+pt(beat,to);}
function lane(chart,i,start,r){
  if(chart.blind)return '';
  const energy=chart.bands?.[i];
  let trace='',heads='';
  if(energy){
    for(let a=0;a<96;a++){
      const amp=energy[start*24+a]*12;
      trace+=stroke(a/24,r-amp,r+amp);
    }
  }else if(chart.lesson.id==='cassette'&&i===0){
    for(let a=0;a<192;a++){
      const t=(start+a/48)*60/chart.lesson.bpm;
      const bend=(Math.sin(.72*t*2*Math.PI)+.236*Math.sin(5.6*t*2*Math.PI))*chart.take.value;
      trace+=(a?'L':'M')+pt(a/48,r+bend*.24);
    }
  }else{
    for(const mark of chart.values[i]){
      const beat=mark.t-start;
      if(beat>=4||beat+mark.span<=0)continue;
      if(beat>=0)heads+=stroke(beat,r-.25,r+.25);
      const to=Math.min(4,beat+mark.span-.024),from=Math.max(0,beat);
      if(to>from)trace+=arc(from,to,r);
    }
  }
  // Batch notes into two paths. The clock hand is the only moving element.
  return '<path stroke-width="2.6" d="'+trace+'"/><path stroke-width="8.5" d="'+heads+'"/>';
}
const media=matchMedia('(min-width:901px) and (min-aspect-ratio: 11/10) and (min-height:560px)');
const svg='http://www.w3.org/2000/svg';
const ticks=Array.from({length:32},(_,i)=>stroke(i/8,175,i%8===0?187:i%2?177:180)).join('');
export class ScoreOrbit {
  constructor(atlas){
    this.host=atlas.globe;
    this.dial=document.createElementNS(svg,'svg');
    this.dial.setAttribute('class','score-orbit');
    this.dial.setAttribute('viewBox','-200 -200 400 400');
    this.dial.setAttribute('aria-hidden','true');
    this.key=document.createElement('div');
    this.key.className='score-key';
    this.key.setAttribute('aria-hidden','true');
    this.host.append(this.dial);
    atlas.find('.atlas-map').append(this.key);
    this.dial.innerHTML=`
      <circle r="199" fill="#0206173b"/>
      <g fill="none" stroke="#fffaec89" stroke-width=".8">
        <circle r="176" stroke-opacity=".5"/><path d="${ticks}"/>
        <circle r="158" stroke-opacity=".62"/><circle r="122" stroke-opacity=".62"/>
      </g>
      <g class="score-notes" fill="none" stroke-linecap="round" stroke-linejoin="round"></g>
      <g class="score-hand" fill="#fff6df">
        <path d="M0-75V-176" stroke="#fff" stroke-width="1" stroke-opacity=".84"/>
        <circle cy="-176" r="4"/><circle cy="-176" r="8" fill="none" stroke="#fff7e983"/>
      </g>`;
    this.notes=this.dial.querySelector('.score-notes');
    this.hand=this.dial.querySelector('.score-hand');
    document.body.classList.add('score-view');
    PlanetRenderer.audition(true);
  }
  render(chart,beat){
    if(!media.matches||(!chart.take&&!chart.blind))return;
    const start=Math.floor(beat/4)*4;
    if(this.start!==start||this.take!==chart.take||this.blind!==chart.blind){
      this.start=start;this.take=chart.take;this.blind=chart.blind;
      const tracks=radii.map((r,i)=>'<g stroke="var(--voice'+i+')">'+lane(chart,i,start,r)+'</g>');
      const labels=Array.from({length:4},(_,i)=>'<text transform="translate('+pt(i,192)+')" dy=".36em">'+(start+i+1)+'</text>');
      this.notes.innerHTML=tracks.join('')+'<g fill="#fff9ee" text-anchor="middle">'+labels.join('')+'</g>';
      this.key.textContent='';
      if(chart.blind)this.key.textContent='聽辨中　·　只聽聲音';
      else for(const [i,label] of chart.lesson.control.lanes.entries()){
        const tag=document.createElement('span');
        tag.textContent=(i?'內圈　':'外圈　')+label;
        this.key.append(tag);
      }
      const hint=document.createElement('small');
      hint.textContent='點選圓環換拍';
      this.key.append(hint);
    }
    const angle=chart.mq.matches?Math.floor(beat):Math.floor(beat*24)/24;
    if(angle!==this.angle){
      this.angle=angle;
      this.hand.setAttribute('transform','rotate('+(angle*90)+')');
    }
  }
  // The native dialog receives backdrop clicks. Hit test against the
  // displayed SVG, never the underlying globe's original coordinates.
  beatAt(e){
    if(!media.matches||this.start===undefined)return null;
    const b=this.dial.getBoundingClientRect();
    const x=(e.clientX-b.left)/b.width-.5,y=(e.clientY-b.top)/b.height-.5;
    const distance=Math.hypot(x,y);
    if(distance>.515||distance<.18)return null;
    const around=(Math.atan2(x,-y)*2/Math.PI+4)%4;
    const nearest=Math.round(around);
    return this.start+(Math.abs(around-nearest)<.072?nearest%4:around);
  }
  dispose(){
    this.dial.remove();this.key.remove();
    document.body.classList.remove('score-view');
    PlanetRenderer.audition(false);
  }
}
