import {arc,frame,lamp,plate,wheel,sides} from './joinery.js';
import {gold,bronze,lit,wood} from './kit.js';

const black=0x191827,red=0xb33c47,ivory=0xffe0b5;

// A monophonic game channel: a chord represented as three quick steps.
// The five cabinets sing in different registers under the same pulse.
export function cabinet(k,r,x,z,j,color){
  const y=1.55;
  frame(k,x,y,z,.933,.776,black,color);
  for(let n=0;n<9;n++){
    const v=(n+j*2)%3;
    lamp(k,r,n+j,x+(n-4)*.088,y+.151*(v-1),z+.045,.075,.061,.02,color);
  }
  for(let i=-2;i<=2;i++)k.box(0x232744,x+i*.15,y,z+.017,.013,.66,.019);
  k.box(color,x,2.42,z-.045,.98,.27,.14,0,0,0,true);
  for(let n=0;n<5+j;n++)k.box(black,x-.36+n*.09,2.419,z+.035,.048,.09,.02);
  for(const s of sides){
    k.box(color,x+s*.51,1.55,z,.042,2.66,.062);
    k.box(black,x+s*.38,2.16,z,.23,.133,.071);
    for(let i=-2;i<=2;i++)k.box(0x504862,x+s*.38+i*.037,2.16,z+.044,.016,.109,.02);
    k.pole(s===1?red:gold,x+.207+s*.082,1.128,z+.216,.061,.048);
  }
  frame(k,x,.51,z,.41,.56,0x121424,0x444051);
  k.box(red,x,.611,z+.046,.185,.119,.053,0,0,0,true);
  k.box(black,x,.611,z+.08,.109,.026,.019);
}

// Mounted hardware sits flush with the rear wall so the front aisle stays free.
function recordRoom(k,r,z){
  for(const s of [-1,0,1]){
    const x=s*2.015,type=s===0?'lp':s===1?'single':'shellac';
    frame(k,x,2.16,z,1.86,1.9,0x36192c,gold);
    plate(k,x,2.17,z+.056,.829,gold);
    wheel(k,r,x,2.17,z+.096,.795,type,s===0?1:s===1?1.35:2.34);
    k.hoop(bronze,x,2.17,z+.125,.827);
    k.box(gold,x,1.075,z,.88,.123,.151);
    for(let n=0;n<4;n++)lamp(k,r,4*s+n,x+(n-1.5)*.195,1.073,z+.087,.13,.051,.012);
  }
  k.box(wood,0,.4,z,6.42,.81,.622);
  for(let i=-34;i<=34;i++){
    k.box([0x632c30,0x4a363e,0xb88351,0x3a4849,0x683e34][Math.abs(i)%5],i*.088,.445,z+.318,.078,.626,.091);
    k.box(ivory,i*.088,.617,z+.368,.052,.048,.011);
  }
}
function tapeDeck(k,r,z){
  frame(k,0,1.96,z,5.4,2.739,0x553548,bronze);
  frame(k,0,2.32,z+.065,4.94,1.784,black,ivory);
  for(const s of sides){
    const x=s*1.39;
    plate(k,x,2.33,z+.144,.79,ivory);
    wheel(k,r,x,2.33,z+.18,.768,'reel',s>0?1.58:1.01);
    plate(k,x,2.33,z+.21,.111,gold);
    k.rod(black,s*2.135,2.28,z+.153,s*1.066,1.29,z+.153,.039);
    plate(k,s,1.39,z+.189,.159,bronze);
    plate(k,s,1.39,z+.22,.085,ivory);
  }
  k.box(black,0,1.25,z+.176,2.08,.052,.023);
  k.box(gold,0,1.36,z+.09,.89,.191,.32);
  for(let j=0;j<8;j++){
    const x=(j-3.5)*.438;
    k.box(black,x,.922,z+.049,.38,.287,.18);
    lamp(k,r,j,x,1.005,z+.153,.289,.063,.029,j?ivory:0xfe5648);
  }
  for(const s of sides)plate(k,s*2.2,.954,z+.173,.2,ivory);
}
function jukebox(k,r,z){
  z+=.5;
  const v=1.89;
  plate(k,0,v,z,1.347,0x641629);
  wheel(k,r,0,v+.148,z+.073,.824,'single',2.7);
  for(const [i,tint] of [gold,red,ivory,red].entries()){
    const radius=1.39-i*.11;
    arc(k,0,v,z+.116,radius,radius,tint,.096,.13,0,Math.PI,i===2);
    for(const s of sides)k.box(tint,s*radius,1,z+.116,.1,1.8,.13,0,0,0,i===2);
  }
  k.box(0x551929,0,1.296,z+.17,2.18,.418,.248);
  for(let i=0;i<8;i++){
    const x=(i-3.5)*.236;
    k.box(gold,x,1.307,z+.315,.203,.251,.068);
    lamp(k,r,i,x,1.309,z+.359,.147,.19,.021,i%4===2?0xff645d:lit);
  }
  for(const s of sides)for(let i=1;i<=5;i++){
    k.rod(bronze,i*.2*s,.36,z+.09,(i*.2-.52)*s,1.14,z+.09,.021);
  }
}
function receiver(k,r,z){
  z+=.507;
  frame(k,0,2.035,z,2.638,.672,0x192a31,gold);
  for(let j=0;j<47;j++){
    const x=(j-23)*.05;
    k.box(lit,x,2.186,z+.058,.012,j%4?.127:.242,.022,0,0,0,true);
  }
  k.box(0xff493e,-.477,2.027,z+.112,.03,.579,.031,0,0,0,true);
  for(const s of sides){
    plate(k,s*.887,1.239,z,.318,black);
    plate(k,s*.887,1.239,z+.041,.251,gold);
    k.box(black,s*.898,1.371,z+.076,.033,.163,.03,0,0,-.21);
  }
  for(let i=0;i<8;i++)lamp(k,r,i,(i-3.5)*.285,1.93,z+.073,.201,.052,.022);
}
export function exhibit(k,r,z){
  const f=r.fixture;
  if(f==='gramophone'||f==='press')recordRoom(k,r,z);
  if(f==='tape')tapeDeck(k,r,z);
  if(f==='wireless')receiver(k,r,z);
  if(f==='jukebox')jukebox(k,r,z);
  if(f==='organ'||f==='orchestra'){
    for(let i=0;i<29;i++){
      const x=(i-14)*.136;
      k.box(ivory,x,.83,z+.4,.127,.048,.44);
      if(![2,6].includes(i%7)&&i!==28)k.box(black,x+.067,.878,z+.311,.079,.061,.28);
    }
    for(const x of [-2.52,2.52]){
      for(let i=0;i<4;i++)for(let j=0;j<3;j++){
        k.rod(black,x+(i-1.5)*.153,.31+j*.159,z+.374,x+(i-1.5)*.153,.31+j*.159,z+.51,.059);
        plate(k,x+(i-1.5)*.153,.31+j*.159,z+.513,.05,gold);
      }
    }
  }
}
