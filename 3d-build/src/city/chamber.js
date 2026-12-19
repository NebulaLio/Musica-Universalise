// The same four bars drive the pianist's hand positions, the key dips and the oscillators.
// Values are white-key indices from A0, including the two pickup notes.
const right=[28,30,32,31,29,27,28,30,26,28,30,28,27,26,25,27];
const left=[14,17,12,15,10,14,11,15];
const offsets=[0,2,3,5,7,8,10];
export const keys=beat=>[left[Math.floor(beat/2)%left.length],right[Math.floor(beat)%right.length]];
export const keyX=index=>(index-25.5)*.0266;
const midi=index=>21+12*Math.floor(index/7)+offsets[index%7];

export function keyboard(k,beat,piano){
  const [lo,hi]=keys(beat);
  k.at(...piano,()=>{
    for(let i=0;i<52;i++){
      const phase=i===hi?beat%1:i===lo?beat%2:2;
      const dip=phase<.67?.012*Math.min(1,phase*17,(.67-phase)*8):0;
      k.box(0xfff4de,keyX(i),.721-dip,.742,.0254,.041,.206,dip*4);
    }
  });
}

// A bow stroke has a slow onset, sustained partials and a little vibrato.
// Piano overtones decay more quickly than the fundamental.
export function phrase(sound,site,n,at){
  const ac=sound.ac,[low,high]=keys(n);
  const piano=site===2,interval=sound.beat*2;
  const voice=(pitch,span,level,hammer=piano)=>{
    const tone=ac.createOscillator(),env=ac.createGain();
    tone.frequency.value=440*2**((pitch-69)/12);
    if(hammer){
      tone.type='sine';
      sound.note(sound.roomBus,pitch+12,at,.41,.043);
      sound.note(sound.roomBus,pitch+19,at,.215,.018);
    }else{
      sound.bowWave??=ac.createPeriodicWave(new Float32Array(12),Float32Array.from([0,1,.62,.51,.19,.16,.09,.12,.048,.025,.052,.023]));
      tone.setPeriodicWave(sound.bowWave);
      const lfo=ac.createOscillator(),amount=ac.createGain();
      lfo.frequency.value=4.9;amount.gain.value=9;
      lfo.connect(amount).connect(tone.detune);lfo.start(at);lfo.stop(at+span);
    }
    env.gain.setValueAtTime(.0001,at);
    env.gain.linearRampToValueAtTime(level,at+(hammer?.014:.092));
    if(!hammer)env.gain.linearRampToValueAtTime(level*.77,at+span-.155);
    env.gain.exponentialRampToValueAtTime(.0001,at+span);
    tone.connect(env).connect(sound.roomBus);tone.start(at);tone.stop(at+span+.01);
  };
  voice(midi(high),interval*(piano?2.85:1.12),piano?.215:.126);
  if(piano&&n%2===0)voice(midi(high)-5,interval*2.07,.073,false);
  if(n%2===0)voice(midi(low),interval*(piano?4.5:2.07),piano?.211:.147);
}
