import {titles} from './score.js';

const guide=[
  '低聲哼唱何時變得寬廣？合唱進入後，留意約一分鐘時，撥弦怎樣接過人聲的節奏。',
  '先聽短促的敲擊，再聽約九秒後出現的低聲哼唱。試著跟著唱，在哪裡換氣最舒服？',
  '留意開頭的高低敲擊。約二十秒後歌聲進來，短音的尾巴還在響嗎？',
  '先留意獨唱如何把母音拉長。約一分十二秒，唱名變得密集，同一口氣現在可以容下幾個音？',
  '跟著清脆的撥弦輕點指尖。約四十秒，哼唱的口形打開，音色變得明亮了嗎？',
  '留意低音弓弦和規律的敲擊，像兩個不同重量的鐘擺。約半分鐘後，開頭的樂句又回來了。',
  '跟著弦樂慢慢搖擺。約五十八秒，聽拍手聲如何把自由的旋律帶回清楚的節拍。'
];
const byVoice={
  chant:'試著只哼低音。較高的那條聲音是跟你一起換音，還是晚一步？',
  flute:'試著用一口氣唱完這句。短句之間的空隙，剛好夠換一次氣嗎？',
  piano:'專心聽每個音落下的瞬間。琴鍵的清脆起音和漸弱的尾音，哪個更容易抓住節拍？',
  guitar:'用指尖輕點拍子，試著把高音和低音分開聽。哪一邊比較接近你手指的節奏？',
  harp:'撥弦聲漸弱時，下一個音已經開始了。聽聽一個個短音疊在一起，怎樣變成和聲。',
  drum:'低音的重擊和輕巧的回答交替出現。試著只給重音點頭，再把中間的輕拍補回來。',
  rope:'讓一聲鐘完整地消散。試著找找同一聲鐘裡，較低的嗡鳴與上方更亮的聲音。',
  organ:'注意每次長音裡的高低兩層。旋律換音時，明亮的高音也一起移動了嗎？',
  bow:'把注意力放在長音的開頭和結尾。試著用手臂畫出每次聲音漸強、漸弱的弧線。',
  trumpet:'把同一個音輕輕吹出，再想像它更響亮。銅管的亮度如何讓旋律浮到前方？',
  sax:'留意長音尾端。當它逐漸消失，下一個音怎麼把句子接起來？',
  synth:'留意音高之外的變化。每一個音剛出現時的明亮感，和它結束時有什麼差別？'
};
const aliases={sing:'chant',voice:'chant',lute:'harp',bass:'guitar',electric:'guitar',decks:'drum',dance:'drum'};
const phases=[
  '沿路穿過七道石門。兩條琴聲從同時起音到錯開一拍，在哪一道門最容易聽見兩次起音？',
  '回應燈塔的長音後，聽聽較亮的高音與深沉的低音在哪裡重疊。',
  '將節拍想成剪接點，留意長音跨過節拍後，聽起來是否仍然有向前的推力。',
  '先從循環石門一路走到這裡，再請測量員校準。兩聲合成一聲時，節奏有變快嗎？',
  '試著切換天氣，分辨風的沙沙聲與高音的餘響。哪一種天氣最能聽清音符的邊緣？',
  '注意琴音間留出的空隙。你能在空隙裡接上一句自己的旋律嗎？'
];

function prompt(c,i){
  if(c.style==='orbit')return phases[i];
  const {voice}=c.rooms[i];
  return byVoice[aliases[voice]||voice]||byVoice.synth;
}

export function notes(street){
  const {sound,city,active,heard,soundOn}=street;
  const {find}=street.hud,site=districtFor(city.id,active);
  const score=sound.score,track=score?score.current:undefined;
  const played=track===undefined||track===-1?-1:track;
  const showing=soundOn&&played>=0&&sound.focus==null;
  const solo=sound.focus===active;
  find('notes small').textContent='聆聽手記　 /　'+String(active+1).padStart(2,'0');
  find('notes h2').textContent=site.name;
  find('now').textContent=!soundOn?'聲音已關閉':sound.focus===-1?'六部合奏':solo?'當地聲部獨奏':showing?titles[played]:'現場合奏';
  find('prompt').textContent=showing?guide[played]:prompt(city,active);
  find('listen').textContent=soundOn?'暫停聲音':'開啟聲音';
  find('solo').textContent=solo?'回到漫遊配樂':'單聽這一站';
  find('solo').setAttribute('aria-pressed',solo);
  find('instructions').textContent=heard.has(active)
    ?'已加入合奏。'+(heard.size===6?'六個聲部都到齊了，可以重聽合奏。':'試著到另一端聽聽'+site.roles[1]+'的回應。')
    :'靠近'+site.roles[0]+'交談，試著「'+site.action+'」，把這裡的聲部加入合奏。';
  find('neighbour').textContent=heard.size===6?(sound.focus===-1?'結束合奏':'聽六部合奏'):'前往'+site.neighbour+'　→';
  find('spectrum').hidden=!soundOn;
}

// Read the live master bus; extracting an analyser never changes the audible path.
export function spectrum(street){
  const sound=street.sound;
  if(!sound.on)return;
  if(!sound.meter){
    sound.meter=sound.ac.createAnalyser();
    sound.meter.fftSize=1024;
    sound.meter.smoothingTimeConstant=.74;
    sound.bus.connect(sound.meter);
    sound.bins=new Uint8Array(sound.meter.frequencyBinCount);
  }
  const {bins,meter}=sound;
  meter.getByteFrequencyData(bins);
  const canvas=street.hud.find('spectrum'),ctx=canvas.getContext('2d');
  const {width:w,height:h}=canvas;
  ctx.clearRect(0,0,w,h);
  ctx.fillStyle='#88e0cb';
  for(let i=0;i<80;i++){
    const a=Math.floor(i+i*i*.045),b=Math.floor(i+1+(i+1)*(i+1)*.045);
    let energy=0;
    for(let j=a;j<b;j++)energy=Math.max(energy,bins[j]);
    const y=Math.max(2,h*energy/255);
    ctx.fillRect(i*w/80,(h-y)/2,4,y);
  }
}
