import {TAU} from './plan.js';
import {shade,wood,gold,bronze,dark,lit} from './kit.js';
import {lantern} from './streets.js';

// Local coordinates are relative to the top of the work bench.
const jobs=[
  ['script','rope','candle'],['bell','rose','violin'],['pulley','oar','organ'],
  ['violin','piano','script'],['post','scope','cloth'],['canvas','drum','sky']
];
export function workshop(k,c,i,instrument){
  const job=jobs[c.seed][i-3];
  const r=k.random;
  k.box(c.roof,0,-.51,0,5.39,.9,1.05);
  for(let j=-3;j<=3;j++)k.box(wood,j*.77,-.51,.53,.715,.86,.055);
  switch(job){
    case 'script':
    case 'post':
      k.box(wood,-.73,.74,-.24,2.61,1.63,.26);
      for(let j=0;j<14;j++){
        const h=.82+.59*r();
        k.box(j%3===1?c.silk:j%2?c.roof:bronze,-1.9+j*.181,.1+h/2,-.02,.17,h,.31);
        k.box(gold,-1.9+j*.181,.31,.144,.133,.068,.028);
      }
      for(let j=0;j<7;j++){
        k.rod(0xffebba,.02,.13+j*.109,.15,.84,.13+j*.109,.15,.087);
        k.rod(c.silk,.41,.13+j*.109,.15,.49,.13+j*.109,.15,.096);
      }
      k.pole(dark,-1.36,.2,.37,.156,.31);
      k.rod(0xfff4ce,-1.36,.23,.37,-.81,1.38,.48,.018);
      k.put('orb',0xfff3b4,-.93,1.09,.48,.17,.62,.077,0,0,-.42);
      if(job==='post')lantern(k,2.5,2.36,0,.97);
      break;
    case 'rope':case 'pulley':
      for(const s of [-1,1]){
        const x=.94*s;
        k.box(wood,x,1.59,-.14,.24,3.19,.27);
        k.hoop(bronze,x,2.23,.05,.68);
        k.hoop(wood,x,2.23,.05,.61);
        for(let n=0;n<8;n++)k.rod(wood,x,2.23,.06,x+.63*Math.cos(n*TAU/8),2.23+.63*Math.sin(n*TAU/8),.06,.041);
        k.pole(gold,x-.64,1.29,.12,.038,1.93);
        for(let n=0;n<7;n++)k.hoop(0xbd9054,x,.14+.08*n,.21,.46,true);
      }
      k.box(wood,0,3.21,0,5,.24,.32);
      if(job==='pulley')for(let j=0;j<7;j++)k.pole(c.silk,1.35+j*.19,1.67,.24,.13,3.16);
      break;
    case 'rose':
    case 'candle':
      for(let j=0;j<21;j++){
        const x=-1.62+j*.206,z=(j%2)*.33,h=.21+r()*.81;
        const wax=job==='candle';
        k.pole(wax?0xffedb9:0x365d4f,x,h/2,z,wax?.084:.024,h);
        if(wax){
          k.dot(lit,x,h+.093,z,.079,.203,.079,true);k.glow(x,h+.13,z,.74);
        }else{
          k.ball(j%4?0xf35b8f:0xffbfa0,x,h,z,.27);
          k.dot(0x4d7b46,x+.09,h*.67,z,.23,.117,.071);
        }
      }
      break;
    case 'violin':
      for(let j=0;j<3;j++)k.at(-1.6+1.01*j,0,0,0,()=>{
        k.ball(0xd68e34,0,.51,0,.91,.96,.28);
        k.ball(wood,0,1.09,0,.71,.82,.27);
        k.box(dark,0,1.62,.14,.129,1.43,.1);
        k.pole(bronze,0,2.31,.14,.12,.29);
        k.rod(lit,0,.34,.19,0,2.31,.19,.012);
        k.rod(bronze,.41,0,.16,.62,2.31,.16,.026);
      });
      break;
    case 'oar':
      for(let n=0;n<4;n++)k.at(-1.3+n*.67,0,0,0,()=>{
        k.pole(wood,0,1.32,0,.051,2.42);k.ball(bronze,0,2.24,0,.43,1.29,.17);
      });
      k.hoop(0xffe3aa,-1.18,.74,.36,.61);
      break;
    case 'organ':
      for(let j=0;j<14;j++){
        const h=1.72+.9*Math.sin(.64*j);
        k.pole(gold,-1.9+j*.2,h/2,0,.086,h);
        k.pole(dark,-1.9+j*.2,h*.66,0,.09,.11);
      }
      break;
    case 'cloth':
      k.box(wood,0,2.99,0,6.82,.16,.14);
      for(let j=0;j<6;j++){
        const x=-1.83+j*.68;
        k.hoop(gold,x,2.75,0,.26);
        k.put('hem',j%2?c.silk:c.roof,x,1.61,0,.85,2.12,.53);
        k.hoop(gold,x,1.46,0,.3,true);
      }
      break;
    case 'canvas':
    case 'sky':
      k.box(wood,-.57,1.32,-.28,3.1,2.42,.19);
      k.box(job==='sky'?0x2f294e:0x62aab0,-.57,1.32,-.13,2.92,2.22,.16);
      for(let j=0;j<58;j++){
        const x=-1.95+r()*2.74;
        if(job==='sky')k.dot(lit,x,.29+r()*1.99,.04,.046,.046,.046,true);
        else k.dot(j%4?0x50804c:0xffbdb2,x,.29+r()*1.76,.04,.31,.12,.036);
      }
      if(job==='sky')k.hoop(gold,-.57,1.32,.06,.85);
      break;
    default:
      k.at(-.65,job==='bell'?-1.1:.09,0,0,()=>instrument(k,job));
      if(job==='bell')k.box(wood,0,3.21,0,6.89,.28,.33);
  }
}
