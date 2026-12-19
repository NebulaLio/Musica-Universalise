import {arch,tree,lantern,planter} from './streets.js';
import {gold,bronze,wood,lit,dark,shade} from './kit.js';
import {TAU} from './plan.js';

// West wing, looking back over the crossing. The north-south road stays open.
export function hall(k,c,stage,instrument){
  const {stone,roof,style}=c;
  k.at(-9.33,0,22,Math.PI/2,()=>{
    if(style==='castle'){
      for(let j=0;j<17;j++)k.rod(j%3?wood:bronze,-5.48,j*.26,-1,5.48,j*.26,-1,.158);
      for(const s of [-1,1]){
        for(const x of [1.35,4.93])k.box(dark,x*s,2,-.77,.26,4,.31);
        k.box(wood,3.1*s,2.13,-.86,2.44,2.27,.35);
        k.box(0xffb146,3.1*s,2.13,-.62,2.19,1.96,.1,0,0,0,true);
        k.glow(3.1*s,2.13,-.47,5);
        for(const q of [-1,0,1]){
          k.box(dark,(3.1+q*.52)*s,2.13,-.53,.066,1.98,.11);
          k.box(dark,3.1*s,2.13+q*.51,-.53,2.22,.07,.11);
        }
        k.pole(wood,s*4.6,1.99,2.54,.17,4);
        k.rod(wood,s*4.6,2.57,2.54,s*3.31,4,2.54,.128);
        lantern(k,s*3.62,2.85,2.54);
        k.box(wood,s*3.1,5.3,.07,7.4,.49,7.38,0,0,-s*.439);
        k.box(0xffecf6,s*3.1,5.63,.07,7.46,.26,7.45,0,0,-s*.439);
      }
      k.box(wood,0,1.46,-.66,2.23,2.91,.25);
      k.ball(gold,.72,1.37,-.46,.17);
      k.put('cone',wood,0,5.5,-.9,15,3,.73,0,Math.PI/8);
      k.box(roof,3.68,5.51,0,1,4.87,1.09);
      k.box(stone,3.68,7.96,0,1.24,.43,1.29);
      k.box(wood,0,.23,1.2,10.9,.45,4.67);
      k.at(-2.64,.48,.88,.28,()=>instrument(k,'piano'));
    }else if(style==='bells'){
      k.box(0x553f55,0,5,-1.1,12,10,2.2);
      for(let j=-2;j<=2;j++){
        const x=j*2.2;
        k.pole(stone,x-1.1,4.65,.18,.22,9.31);
        for(let i=0;i<10;i++){
          for(let n=0;n<3;n++)k.box([0xeb884e,0xa24669,0x495699,0xffc671][(i+n+j+4)%4],
            x+(n-1)*.54,1.34+i*.59,.13,.47,.51,.14,0,0,0,true);
        }
        k.hoop(gold,x,7.82,.28,.86);
        if(j%2===0){
          k.put('cone',roof,x,12,0,3.06,6,3.06);
          k.pole(gold,x,15,0,.056,1.65);
        }
      }
      arch(k,c,0,0,1.79,4.54,4.46,.72);
      k.at(0,0,1.74,0,()=>instrument(k,'organ'));
      for(const s of [-1,1])for(let j=0;j<5;j++){
        k.pole(0xffddb3,s*(4-j*.37),.66,2.86,.074,1.28);
        k.dot(lit,s*(4-j*.37),1.4,2.86,.1,.32,.1,true);
        k.glow(s*(4-j*.37),1.4,2.86,.88);
      }
    }else{
      stage(k,c,0,0,0,style==='canal'?'piano':style==='garden'?'organ':'piano');
      for(let i=-6;i<=6;i++){
        const h=6.48+Math.cos(i*.46)*.46;
        k.rod(gold,i*.86,h,1.17,i*.86,5.04,1.17,.028);
        k.dot(lit,i*.86,5.02,1.17,.17,.31,.17,true);
        k.glow(i*.86,5.02,1.17,1.44);
        if(style==='canal'){
          k.ball(c.silk,i*.85,6.25+.28*Math.cos(i*1.8),1.16,2.31,1.59,.79);
          k.ball(gold,i*.85,5.63+.28*Math.cos(i*1.8),1.21,.26,.22,.18);
        }
      }
      if(style==='palace'){
        k.put('cone',stone,0,7.35,1.28,16.1,2.48,4.34,0,Math.PI/8);
        for(const s of [-1,1])for(let j=0;j<2;j++)k.pole(stone,s*(4.38+j*.9),3.38,1.96,.32,6.61);
        k.box(gold,0,6.22,2.66,12.51,.24,.43);
        k.hoop(lit,0,4.27,0,1.75,true,true);
        for(let i=0;i<16;i++)k.pole(gold,1.74*Math.cos(i*TAU/16),4.61,1.74*Math.sin(i*TAU/16),.05,.77);
      }
      if(style==='garden'){
        k.ball(roof,0,10,-1,4.18,1.77,4.18);
        k.pole(bronze,0,10.91,-1,.2,2);
        for(let i=0;i<64;i++){
          const s=i%2?1:-1;
          k.dot(i%3===0?0xff7799:0x536746,s*(4.88+k.random()),.4+k.random()*4.8,2.82,.72);
        }
      }
    }
  });
  for(const s of [-1,1]){
    tree(k,c,-5.67,0,22+s*5.36,6.38);
    tree(k,c,-7.52,0,22+s*6.03,7.63);
    planter(k,c,-5.4,0,22+s*3.56,2.5,true);
  }
  c.block(-9.33,22,6.21,11.58);
}
