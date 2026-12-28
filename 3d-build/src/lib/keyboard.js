// An octave of touchable notation. C4 is middle C on the ledger below the staff.
// One audio context with the sky, no recordings, loops or extra animation clock.
const STEPS = [0,2,4,5,7,9,11,12];
const CHANGED = [2,5,6];
const SYLLABLES = ['Do','Re','Mi','Fa','Sol','La','Si','Do'];
const NOTES = 'CDEFGABC';
const KEYS = 'ASDFGHJK';
const INTERVALS = ['同音','小二度','大二度','小三度','大三度','完全四度','增四度','完全五度','小六度','大六度','小七度','大七度','完全八度'];

// Soft hammer and a brighter, short-lived pair of partials. Keep the same
// tone in both scales so the interval alone explains the change in colour.
function strike(ctx, pitch, voices) {
  const now=ctx.currentTime;
  if (voices.size>=10) {
    const oldest=voices.values().next().value;
    oldest(now);
  }
  const freq=440*2**((pitch-9)/12);
  const out=ctx.createGain();
  out.connect(ctx.destination);
  const partials=[[1,.138,1.78],[2.002,.041,.81],[3.004,.02,.44],[5.02,.008,.14]];
  const sources=[];
  const release=(time=ctx.currentTime)=>{
    voices.delete(release);
    out.gain.setTargetAtTime(0,time,.012);
    for(const [osc,end] of sources)if(end>time+.054)osc.stop(time+.054);
  };
  voices.add(release);
  for(const [ratio,level,duration] of partials){
    const osc=ctx.createOscillator(), gain=ctx.createGain();
    osc.frequency.value=freq*ratio;
    gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(level,now+.009);
    gain.gain.exponentialRampToValueAtTime(level*.52,now+.09);
    gain.gain.exponentialRampToValueAtTime(.00001,now+duration);
    osc.connect(gain).connect(out);
    if(ratio===1)osc.onended=()=>{voices.delete(release);out.disconnect();};
    osc.start(now);
    osc.stop(now+duration+.02);
    sources.push([osc,now+duration+.02]);
  }
}

export function mountKeyboard(root,{context,response,enabled}) {
  const staff=root.querySelector('.staff');
  const message=root.querySelector('output');
  const modeButtons=[...root.querySelectorAll('[data-mode]')];
  const held=new Map(), voices=new Set(), timers=[];
  let minor=false, last=-1;
  const changed=i=>CHANGED.includes(i);
  const flat=i=>minor&&changed(i);
  const name=i=>NOTES[i]+(flat(i)?'♭':'')+(i===7?'5':'4');
  const pitch=i=>STEPS[i]-Number(flat(i));
  function play(i) {
    if (!enabled())return;
    const ctx=context();
    if(!ctx){message.textContent='此瀏覽器無法播放聲音';return;}
    if(ctx.state!=='running')ctx.resume().catch(()=>{message.textContent='請再點一下琴鍵';});
    strike(ctx,pitch(i),voices);
    last=i;
    message.textContent=name(i)+'  ·  '+INTERVALS[pitch(i)]+'  /  '+pitch(i)+' 個半音';
    response(i);
    const button=buttons[i];
    button.classList.add('struck');
    clearTimeout(timers[i]);
    timers[i]=setTimeout(()=>button.classList.remove('struck'),470);
    return true;
  }
  const buttons=STEPS.map((_,i)=>{
    const b=document.createElement('button');
    b.type='button';
    b.className='pitch';
    b.dataset.degree=i;
    b.style.setProperty('--step',i);
    b.setAttribute('aria-keyshortcuts',KEYS[i]);
    b.innerHTML='<i aria-hidden="true"></i><span></span><kbd>'+KEYS[i]+'</kbd>';
    b.onclick=e=>{if(e.detail===0)play(i);}; // keyboard / assistive click
    staff.append(b);
    return b;
  });
  function setMode(next,preview=false){
    minor=next;
    root.classList.toggle('minor',minor);
    for(const b of modeButtons)b.setAttribute('aria-pressed',String((b.dataset.mode==='minor')===minor));
    buttons.forEach((b,i)=>{
      const syllable=(flat(i)?'♭':'')+SYLLABLES[i];
      b.querySelector('span').textContent=syllable;
      b.setAttribute('aria-label',syllable+'，'+name(i)+'，與中央 Do 相距 '+pitch(i)+' 個半音');
    });
    if(preview){
      // Keep the tail of the old third out of the new one.
      for(const release of voices)release();
      for(const key of buttons)key.classList.remove('struck');
      if(play(changed(last)?last:2))
        message.textContent='第 3、6、7 音各'+(minor?'降低':'升高')+'半音';
    }
  }
  for(const b of modeButtons){
    const choose=()=>{
      const next=b.dataset.mode==='minor';
      if(next!==minor)setMode(next,true);
    };
    // Immediately after a fast glide Chrome can suppress the next synthetic
    // click. Keep native clicks for the keyboard and assistive technology.
    b.onpointerup=e=>{
      if(e.pointerType==='touch'&&document.elementFromPoint(e.clientX,e.clientY)===b)choose();
    };
    b.onclick=choose;
  }
  setMode(false);
  function pointer(e){
    const rect=staff.getBoundingClientRect();
    const i=Math.max(0,Math.min(7,Math.floor((e.clientX-rect.left)*8/rect.width)));
    if(held.get(e.pointerId)!==i){
      held.set(e.pointerId,i);
      play(i);
    }
  }
  staff.onpointerdown=e=>{
    if(e.button!==0)return;
    staff.setPointerCapture(e.pointerId);
    pointer(e);
  };
  staff.onpointermove=e=>{if(held.has(e.pointerId))pointer(e);};
  staff.onlostpointercapture=staff.onpointercancel=staff.onpointerup=e=>held.delete(e.pointerId);
  window.addEventListener('keydown',e=>{
    if(e.repeat||e.metaKey||e.altKey||e.ctrlKey||e.isComposing||!enabled())return;
    const i=KEYS.indexOf(e.key.toUpperCase());
    if(i>=0&&e.key.length===1)play(i);
  });
  return ()=>{held.clear();for(const release of voices)release();};
}
