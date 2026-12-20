import {TAU} from './plan.js';
import {gold,lit,bronze,wood,dark,shade} from './kit.js';
import {lantern,tree} from './streets.js';

// Outdoor companions to the buildings. Keep the middle and both ends of
// the promenade clear for pedestrians and the approach to the entrance.
const ink=0x20192b;
export function avenue(k,c,r){
  const {id,flower:t}=c,{form,site,fixture}=r;
  const d=r.d/2,w=r.w/2,side=[-1,1],h=r.h;
  const has=list=>list.split(' ').includes(form);
  function rail(x,y,z,width){
    for(const v of [0,.21,.91])k.box(ink,x,y+v,z,width,.047,.06);
    for(let i=0;i<width*4;i++){
      const u=x-width/2+i*.25;
      k.pole(ink,u,y+.47,z,.019,.95);
      k.hoop(bronze,u+.125,y+.596,z,.121);
    }
  }
  function rig(x,z,h){
    for(const s of side)k.pole(ink,x+s*.19,h/2,z,.044,h);
    for(let j=0;j<h-.58;j+=.52)k.box(bronze,x,j+.26,z,.045,.653,.04,0,0,j%1>.49?.64:-.64);
  }
  function lampString(x,z,y,span,count){
    for(let i=0;i<count;i++){
      const u=i/count,v=(i+1)/count;
      const sag=p=>y-.63*Math.sin(Math.PI*p);
      k.rod(ink,x+span*u,sag(u),z,x+span*v,sag(v),z,.012);
      k.ball(i%3?t:lit,x+span*u,sag(u)-.085,z,.105,.176,.103,true);
      k.glow(x+span*u,sag(u)-.087,z,.79);
    }
  }
  if(id==='medieval'){
    // Cloister bays with clustered stone piers, tracery, star bosses and votive lamps.
    const quarry=0x95766b;
    for(const s of side){
      for(let j=0;j<3;j++){
        const z=(j-1)*d*.824,x=(w-.257)*s;
        for(const a of [-1,0,1])k.pole(shade(quarry,1+a*.173),x-s*.157,h*.49,z+a*.169,.119,h*.98);
        for(const y of [.351,h*.53,h-.43])k.pole(gold,x-s*.137,y,z,.313,.102);
        if(j<2)k.at(x-s*.167,0,z+.415*d,Math.PI/2,()=>{
          for(let i=0;i<17;i++){
            const a=(i+.5)*Math.PI/17;
            k.box(quarry,Math.cos(a)*d*.408,h-1.49+Math.sin(a)*1.29,0,.334,.209,.275,0,0,a+Math.PI/2);
          }
        });
      }
      for(let j=0;j<9;j++){
        const y=.24+j*.37;
        for(let i=0;i<3;i++)k.box(shade(quarry,.84+.31*k.random()),s*(w-.19),y,(i-1)*d*.635,.089,.347,1.984);
      }
      if(site!==3)k.at(s*2.87,0,-d+.214,0,()=>{
        for(let j=-1;j<=1;j++){
          k.box(ink,j*.411,h*.52,0,.41,h*.694,.104);
          for(let i=0;i<11;i++)k.box(i%2===0?0xffb860:0x925cbc,j*.411,.98+i*.256,.065,.339,.212,.019,0,0,0,true);
        }
        for(let i=-1;i<=1;i++)k.hoop(gold,i*.281,h-.883,.135,.301);
      });
      if(site===2)for(let j=0;j<4;j++){
        k.box(wood,s*2.687,.52,-.77+j*.757,1.24,.109,.31);
        k.box(wood,s*2.687,.718,-.89+j*.757,1.24,.598,.067);
        for(const a of side)k.pole(bronze,s*2.687+a*.46,.263,-.77+j*.757,.051,.523);
      }
    }
    if(site===2)for(const s of side)c.block(r.x+s*2.687,r.z+.4,1.28,2.77);
    if(site===0||site===2){
      for(const s of side){
        k.box(0x541942,s*1.966,2.556,-d+.352,.648,3.32,.109);
        k.box(gold,s*1.966,2.72,-d+.427,.071,1.642,.043);
        k.box(gold,s*1.966,3.017,-d+.427,.449,.059,.044);
        for(let j=0;j<5;j++)k.box(gold,s*1.966+(j-2)*.117,.837,-d+.374,.038,.219,.027);
      }
      for(let j=0;j<93;j++){
        const x=(k.random()-.5)*r.w*.87;
        k.dot(lit,x,h-.25,k.random()*r.d-d,.043,.074,.046,true);
      }
      k.hoop(bronze,0,h-1.68,0,1.04,true);
      for(let j=0;j<14;j++){
        const a=TAU*j/14,x=1.04*Math.cos(a),z=1.04*Math.sin(a);
        k.rod(bronze,x,h-1.68,z,0,h,0,.012);
        k.pole(cream,x,h-1.54,z,.046,.277);
        k.ball(lit,x,h-1.347,z,.057,.133,.057,true);
        k.glow(x,h-1.37,z,.78);
      }
    }
    if(site===3){
      for(const s of side){
        k.at(2.85*s,0,1.43,-s*.33,()=>{
          k.box(wood,0,.95,0,1.38,.133,.72);
          for(const u of side)k.box(wood,u*.55,.49,0,.154,.938,.49);
          for(let i=0;i<4;i++)k.box(i%2?bronze:dark,0,1.066+i*.098,0,.619,.091,.46,0,i*.119);
          lantern(k,-.452,1.299,0,.63);
        });
        c.block(r.x+2.85*s,r.z+1.43,1.39,.836);
      }
    }
    if(site===5)for(const s of side)for(let j=0;j<16;j++){
      const z=d+.31+j*.266,x=s*1.94;
      k.box(quarry,x,.189,z,.47,.378,.264);
      k.pole(cream,x,.493,z,.052,.23);
      k.ball(lit,x,.666,z,.053,.129,.042,true);
      k.glow(x,.696,z,.517);
    }
  }
  if(has('pergola fountain bridge jungle')){
    for(let j=-4;j<=4;j++){
      k.box(wood,j*.9,h,0,.151,.209,d*2+.4);
      for(let i=0;i<10;i++){
        const u=j*.9+k.random()-.5,z=(k.random()-.5)*r.d;
        k.dot(c.leaves,u,h,z,.76,.478,.619);
        k.dot(t,u,h-.25,z,.458,.411,.414);
        k.dot(t,u,h-.56*k.random()-.319,z,.225,.297,.263);
      }
    }
    for(let j=0;j<3;j++)lampString(-3.93,(j-1)*d*.79,h-.34,7.86,17);
  }
  if(has('palazzo balcony hotel shop station diner tavern ship')||id==='jazz'){
    const y=h-.44;
    k.box(c.roof,0,y,d+.579,w*2+.29,.214,1.57);
    rail(0,y+.121,d+1.227,w*2);
    for(let j=-3;j<=3;j++){
      k.box(wood,j*1.07,y-.21,d+.31,.101,.112,1.13,.48);
      if(form==='balcony'||id==='jazz'){
        k.box(bronze,j*1.07,y+.174,d+1.118,.78,.288,.362);
        for(let n=0;n<15;n++)k.dot(n%2?t:c.leaves,j*1.07+k.random()*.82-.41,y+.127+k.random()*.5,d+1.28,.219,.312,.238);
      }
    }
    if(id==='jazz'){
      k.box(c.stone,0,h+1.56,-.01,w*2,3.17,d*2);
      for(let i=-2;i<=2;i++){
        k.box(ink,i*1.5,h+1.35,d+.08,1.12,2.378,.18);
        k.box(lit,i*1.5,h+1.35,d+.21,.823,2.124,.041,0,0,0,true);
      }
      k.box(c.roof,0,h+3.115,0,w*2+.58,.324,2*d+.77);
    }
  }
  if(has('diner garage')){
    for(const s of side){
      const x=s*2.65;
      for(let j=0;j<5;j++){
        k.box(j%2?cream:0xce344a,x,1.235+j*.271,d+.222,1.971,.212,.14);
      }
      k.hoop(0xff392d,x,1.921,d+.329,1.032,false,true);
    }
    for(let i=-3;i<=3;i++)k.box(i%2?cream:0xe72645,0,h+.122+i*.144,d+.239,w*2+.449,.076,.24,0,0,0,true);
  }
  if(has('chalet lodge cabin dock ship market')){
    for(const s of side){
      for(let i=0;i<17;i++)k.rod(shade(wood,.735+.22*k.random()),s*(w-.274),.23+i*.204,-d,s*(w-.274),.23+i*.204,d+.173,.116);
      for(let j=0;j<3;j++){
        const x=s*(2.52+j*.481),z=d+.522;
        k.pole(wood,x,.38,z,.218,.753);
        for(const v of [.102,.286,.568,.691])k.hoop(gold,x,v,z,.217,true);
      }
      c.block(r.x+s*3,r.z+d+.52,1.52,.505);
    }
    lampString(-w,d+.96,3.54,w*2,23);
  }
  if(has('arena stands warehouse factory rig disco plant broadcast vault arcade video boulevard glass prism')){
    for(const s of side){
      rig(s*3.87,d+.263,h+1.45);
      for(let j=0;j<6;j++){
        k.box(j%2?c.silk:t,s*(w-.403-j*.222),1.597,d+.31,.117,2.19+.541*Math.sin(j*1.44),.078,0,0,0,true);
      }
    }
    for(let j=0;j<4;j++){
      const z=d-.53*j;
      k.rod(t,-w,h+.198,z,w,h+.198,z,.03,true);
      if(has('arcade disco vault arena'))k.hoop(t,0,2.575,z,2.91-j*.071,false,true);
    }
  }
  if(has('dune roof court')){
    for(const s of side)rig(s*3.32,-d+.057,4.91);
    lampString(-3.32,-d+.057,4.91,6.67,12);
  }
  if(id==='film'||id==='baroque'||id==='classical'||id==='pop'){
    for(const s of side)for(let j=0;j<14;j++){
      const x=s*(r.gate+.427);
      k.ball(j%3?lit:t,x,.24+j*.204,d+.302,.094,.094,.094,true);
      if(!(j%3))k.glow(x,.24+j*.204,d+.341,.41);
    }
  }
  if(id==='blues'||id==='jazz'||id==='pop'||id==='soul'||id==='vinyl'||id==='cassette'||id==='radio'){
    lampString(-w,d+.65,h-.337,w*2,20);
  }
}
const cream=0xffdbab;

// Larger landmarks sit beyond the floor plan, visible from the intervening streets.
export function surroundings(k,c){
  const {id,level,roof,stone,flower}=c;
  const art=!c.band;
  for(const z of [9.5,-15.5]){
    const y=level(z-7);
    if(id==='medieval'||id==='renaissance'||id==='modern'||id==='romantic'){
      for(let j=0;j<18;j++)tree(k,c,18.53,y,z-6+j*.687,1.43+2.1*k.random(),j%2===0);
    }
    if(!art){
      // Extra hub on the western block, with a distinctive skyline per industry.
      k.at(-12.5,y,z,0,()=>{
        if(['radio','hiphop','internet','tv'].includes(id)){
          for(let j=0;j<20;j++){
            const t=j*.822,w=2.47-j*.102;
            for(const s of [-1,1]){
              k.rod(ink,w*s,t,0,(w-.102)*s,t+.822,0,.102);
              k.rod(bronze,w*s,t,0,-(w-.102)*s,t+.822,0,.054);
            }
            k.ball(flower,0,16.347,0,.247,.247,.247,true);
          }
        }else if(['electronic','pop','game','film'].includes(id)){
          for(let j=0;j<8;j++)k.put('ring',flower,0,7.2+j*.69,0,5.2-.237*j,5.2-.237*j,5.2-.237*j,Math.PI/2,0,.29,true);
        }else{
          for(let s of [-1,1]){
            k.pole(roof,3.81*s,6,0,.62,12);
            for(let j=0;j<3;j++)k.pole(stone,3.81*s,11+j*.33,0,.72,.136);
          }
        }
      });
    }
    if(id==='medieval'||id==='baroque'||id==='jazz'||id==='cassette'||id==='blues'||id==='radio'){
      // Elevated crossing, piers and spans across the water garden.
      for(let j=0;j<4;j++){
        const x=6.54+j*3.94;
        k.box(stone,x,y+.916,z,.438,1.834,1.277);
        k.pole(bronze,x,y+2.76,z,.059,1.61);
        lantern(k,x,y+3.63,z,.76);
        if(j===3)break;
        for(let n=0;n<20;n++){
          const a=(n+.5)*Math.PI/20;
          k.box(stone,x+1.97+1.97*Math.cos(a),y+.22+1.87*Math.sin(a),z,.372,.31,1.128,0,0,a);
        }
      }
      k.box(roof,12.5,y+2.167,z,12.27,.26,1.48);
      for(const s of [-1,1])k.box(bronze,12.5,y+2.877,z+s*.697,12.27,.088,.09);
    }
  }
}
