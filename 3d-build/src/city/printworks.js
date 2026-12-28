import * as T from 'three';
import {paint,dark,bronze} from './kit.js';
import {venues} from './venues.js';
import {color} from './joinery.js';

// Painted tavern signs, record shops and the suspended film leaders all
// share one small sheet per neighbourhood. Nothing is fetched at runtime.
function poster(g,id,variant){
  const [,,metal,light,ink,,,style,trade]=venues[id];
  const gold=color(metal),glow=color(light),shadow=color(ink);
  const classic=['nave','loggia','loge','salon','lodge','pond'].includes(style);
  const night=variant===1?'#442044':variant===2?'#18323b':shadow;
  const paper=classic?'#ffe2ab':'#ffefd6';
  const hot=[glow,'#ffd896','#fd9293',glow][variant];
  const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  const circle=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()};
  const line=(c,w,...xy)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(xy[0],xy[1]);
    for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
    g.stroke();
  };
  function ring(x,y,r,c,b=5,from=0,to=2*Math.PI){
    g.strokeStyle=c;g.lineWidth=b;g.beginPath();g.arc(x,y,r,from,to);g.stroke();
  }
  function text(word,y,size,c,f='Georgia'){
    g.font='bold '+size+'px '+f;g.textAlign='center';g.fillStyle=c;g.fillText(word,160,y,256);
  }
  rect(night,0,0,320,400);
  g.lineCap='round';g.lineJoin='round';
  if(id==='film'){
    rect('#261926',0,0,320,400);
    for(let i=0;i<10;i++)for(const x of [9,281])rect(paper,x,i*40+6,30,24);
    rect(variant%2?'#f8cb79':'#eed5ac',47,11,226,378);
    const deep='#2d1926';
    line(deep,2,160,11,160,389);line(deep,2,47,200,273,200);
    ring(160,200,103,deep,3);ring(160,200,97,paper,3);
    line(deep,4,160,200,160+Math.sin(variant*1.4)*94,200-Math.cos(variant*1.4)*94);
    text(String(4-variant),259,168,deep);
    text('PICTURE',62,29,deep);text('SOUND',365,29,deep);
    return;
  }
  if(id==='tv'){
    rect('#1c1b31',10,11,300,378);
    text('ON  AIR',76,50,'#ffb8ab','Arial');
    const bars=['#ffedad','#ffd445','#5cd9c3','#54bd72','#d257a7','#f66d66','#4151ba'];
    bars.forEach((c,i)=>{rect(c,20+i*40,108,40,141);rect(bars[(i+variant+2)%7],20+i*40,250,40,19)});
    for(let i=0;i<14;i++)rect(i%2?paper:'#040419',20+20*i,269,20,17);
    text('CH   0'+(variant+1),359,42,glow,'Consolas');return;
  }
  for(const w of [9,20]){g.lineWidth=w===9?6:2;g.strokeStyle=gold;g.strokeRect(w,w,320-w*2,400-w*2)}
  if(classic){
    for(const x of [31,289])for(const y of [31,369]){circle(x,y,11,gold);circle(x,y,4,shadow)}
    ring(160,173,115,gold,3);ring(160,173,105,glow,1);
    g.save();g.translate(160,173);
    for(let i=0;i<16;i++){
      g.rotate(Math.PI/8);
      line(gold,3,-5,-115,0,-122,5,-115,0,-108,-5,-115);
    }
    g.restore();
  }else{
    line(hot,4,42,49,117,49);line(hot,4,203,49,278,49);
    for(let j=0;j<3;j++)circle(142+j*18,49,j===1?7:4,paper);
  }
  let label=trade;
  if(id==='medieval'){
    for(let i=0;i<4;i++)line('#e49a85',4,78,146+i*23,242,146+i*23);
    for(const [x,y] of [[84,181],[112,169],[141,146],[168,157],[196,181],[225,169]]){
      line(paper,13,x,y,x+12,y-4);line(paper,4,x+12,y-5,x+12,y-28);
    }
    text('✦',121,28,gold);
  }else if(['renaissance','blues','romantic'].includes(id)){
    g.save();g.translate(158,172);g.rotate(.69);
    const bowl=id==='renaissance';
    circle(0,42,48,gold);circle(0,13,bowl?36:40,gold);
    if(!bowl){for(const x of [-42,42])circle(x,22,13,night)}
    rect(paper,-9,-84,18,106);rect(gold,-12,-100,24,33);
    for(let i=0;i<3;i++)for(const x of [-16,16])circle(x,-93+i*10,4,paper);
    circle(0,25,17,night);ring(0,25,21,paper,2);rect(night,-18,62,36,7);
    for(const x of [-5,0,5])rect(glow,x,-67,1.5,131);
    g.restore();
  }else if(id==='modern'){
    for(const t of [-1,-.5,0,.5,1]){
      g.save();g.translate(160,202);g.rotate(t*1.12);g.fillStyle=t===0?paper:Math.abs(t)===1?glow:gold;
      g.beginPath();g.ellipse(0,-49,20,53,0,0,2*Math.PI);g.fill();g.restore();
    }
    for(let i=0;i<3;i++)line(glow,4,95+i*18,215+i*11,225-i*18,215+i*11);
  }else if(id==='baroque'||id==='classical'){
    for(const s of [-1,1]){
      ring(160,165,61,gold,12,s===1?-.65:1.57,s===1?1.57:3.79);
      circle(160+s*57,118,15,gold);circle(160+s*57,118,6,shadow);
    }
    line(gold,9,102,128,218,128);line(gold,13,134,235,186,235);
    for(let j=-3;j<=3;j++)line(paper,3,160+j*14,128,160+j*11,221-j*j);
  }else if(id==='jazz'){
    // Trumpet, bell and three piston valves.
    g.save();g.translate(155,180);g.rotate(-.39);
    line(hot,12,-102,-21,49,-21);line(hot,7,-108,-31,-108,-10);
    ring(16,8,29,hot,10,-Math.PI/2,Math.PI/2);ring(-41,8,29,hot,10,Math.PI/2,Math.PI*1.5);
    line(hot,10,-40,37,21,37);
    for(let i=0;i<3;i++){const x=-27+i*21;line(paper,8,x,-44,x,46);line(paper,6,x-6,-46,x+6,-46)}
    for(let i=0;i<12;i++)rect(hot,38+i*5,-30-i*i*.29,7,20+i*i*.58);
    line(paper,7,97,-64,97,24);g.restore();
  }else if(id==='rock'){
    for(const y of [142,200])line(hot,12,67,y,253,y);
    for(let i=0;i<6;i++)line(paper,5,76+i*28,146,90+i*28,196,104+i*28,146);
    for(const s of [-1,1])line(paper,7,160+75*s,81,160-35*s,134);
    for(let j=0;j<4;j++)circle(88+j*48,251,j%2?15:6,j%2?hot:paper);
    label='2    +    4';
  }else if(id==='soul'||id==='pop'){
    rect(hot,124,120,72,59);circle(160,120,36,hot);circle(160,179,36,hot);
    for(let i=0;i<5;i++)rect(night,136,120+i*14,48,5);
    ring(160,174,55,paper,7,0,Math.PI);line(paper,7,160,231,160,262);line(paper,9,121,264,199,264);
  }else if(id==='vinyl'||id==='hiphop'){
    circle(158,175,99,'#131221');
    for(let i=0;i<12;i++)ring(158,175,42+i*5,i%3===0?gold:'#5c5061',2);
    circle(158,175,36,hot);circle(158,175,6,night);
    if(id==='hiphop')line(paper,9,248,99,234,170,198,209);
    else label=variant%2?'45 RPM':'33 ⅓';
  }else if(id==='cassette'){
    rect(paper,53,103,214,142);rect(gold,62,112,196,124);
    rect(night,71,145,178,63);
    for(let i=0;i<2;i++){circle(106+i*108,176,23,paper);circle(106+i*108,176,11,night)}
    rect('#b13963',71,217,178,10);
    label=variant%2?'SIDE  B':'SIDE  A';
  }else if(id==='radio'||id==='internet'){
    for(let i=0;i<4;i++)ring(160,218,36+i*26,hot,10,3.95,5.48);
    circle(160,221,17,paper);
    if(id==='radio')line(paper,6,126,274,160,215,194,274);
  }else if(id==='game'){
    const keys=['0111000','1000100','1000100','0111000','0010000','0011111','0010101'];
    for(let i=0;i<7;i++)for(let j=0;j<7;j++)if(keys[i][j]==='1')rect(hot,62+j*28,82+26*i,28,26);
    label='1 UP';
  }else{
    for(let i=0;i<15;i++){
      const h=26+123*Math.pow(Math.cos(i*.28+variant),2);
      rect(i%4===0?paper:hot,46+i*15.5,177-h/2,10,h);
    }
  }
  text(label,350,42,paper,classic?'Georgia':'Consolas');
}

export function banner(k,x,y,z,w,h,i){
  const {positions,tex,indices}=k.printwork??={positions:[],tex:[],indices:[]};
  // Two separately oriented faces keep lettering readable from both ways.
  for(const side of [-1,1]){
    const first=positions.length/3;
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
      const p=new T.Vector3(x+side*(u-.5)*w,y+(v-.5)*h,z+.054*side).applyMatrix4(k.root);
      positions.push(p.x,p.y,p.z);
      tex.push(((i%4)+.004+.992*u)/4,v);
    }
    indices.push(first,first+1,first+2,first+2,first+3,first);
  }
}
export function shop(k,c,x,z,w,h){
  if(['film','tv','electronic','internet'].includes(c.id))return;
  const n=Math.abs(Math.round(41*x+39*z));
  if(n%5>=(c.band?3:2))return;
  const side=n%2?1:-1;
  const u=side*(w*.5-.29),size=c.band?1.41:1.085;
  const bottom=Math.min(h-.14,c.band?2.65:2.44);
  const top=bottom+1.25*size+.19;
  k.pole(dark,u,(bottom+top)/2-.24,2.705,.06,top-bottom+.67);
  k.rod(dark,u,top,2.68,u,top,2.99+size,.052);
  k.rod(bronze,u,top-.54,2.69,u,top,3.16,.043);
  for(const t of [.12,.88])k.rod(dark,u,top,2.86+t*size,u,top-.214,2.86+t*size,.022);
  k.at(u,bottom+size*.625,2.86+size*.5,Math.PI*.5,()=>{
    k.box(dark,0,0,0,size+.06,1.25*size+.06,.091);
    banner(k,0,0,0,size,size*1.25,Math.floor(n/3));
  });
}

export function hangPrints(k,c){
  if(!k.printwork)return;
  const {positions,tex,indices}=k.printwork;
  const map=paint(1280,400,g=>{
    for(let i=0;i<4;i++){
      g.save();g.translate(i*320,0);
      g.beginPath();g.rect(0,0,320,400);g.clip();poster(g,c.id,i);g.restore();
    }
  });
  map.anisotropy=4;
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
  geo.setIndex(indices);
  k.scene.add(new T.Mesh(geo,new T.MeshBasicMaterial({map})));
  k.printwork=null;
}
