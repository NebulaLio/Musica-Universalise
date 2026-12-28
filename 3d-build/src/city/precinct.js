import {lit,shade,wood,gold,dark,bronze} from './kit.js';
import {arch,lantern,tree} from './streets.js';
import {banner} from './printworks.js';

function monastery(k,c,r){
  const church=r.site===2;
  const w=r.w*.5,d=r.d*.5,rock=0xaa8f86;
  const tower=(x,z,h,width)=>{
    k.at(x,0,z,0,()=>{
      k.box(rock,0,h*.5-4,0,width,h+8,width);
      for(const y of [0,3.63,h-3.67,h-.42,h])k.box(c.stone,0,y,0,width+.27,.225,width+.27);
      for(let i=0;i<4;i++)k.at(0,0,0,i*Math.PI/2,()=>{
        const z=width/2+.07;
        k.box(c.roof,0,h-2,z,width*.77,2.47,.176);
        for(const s of [-1,1]){
          k.box(0xffbe6a,s*.221*width,h-2.08,z+.092,.198*width,1.918,.093,0,0,0,true);
          k.box(rock,s*.422*width,h*.5,z,.27,h+.34,.31);
        }
        for(let j=0;j<4;j++)k.box(bronze,0,h-2.69+j*.43,z+.16,width*.745,.066,.067);
        for(let j=0;j<4;j++)k.box(c.stone,0,h+.32+j*.21,0,width*(1.19-.06*j),.23,width*(1.19-.06*j));
      });
      k.put('cone',c.roof,0,h+3.76,0,width*1.45,6.11,width*1.45,0,Math.PI/8);
      for(let i=0;i<8;i++){
        const a=i*.7854+.3927;
        k.rod(bronze,.74*width*Math.sin(a),h+.72,.74*width*Math.cos(a),0,h+6.83,0,.036);
      }
      k.pole(gold,0,h+7.2,0,.047,1.34);k.box(gold,0,h+7.4,0,.77,.082,.086);
    });
  };
  for(const s of [-1,1]){
    tower(s*(w-.41),-d-.82,church?13.1:9.4,church?2.41:1.97);
    // Buttresses step up to a glazed clerestory behind the entrance bay.
    for(let j=0;j<4;j++){
      const z=-d+.1+j*1.59;
      k.box(rock,s*(w+.12),1.67,z,.85,4.29,.493);
      k.rod(c.stone,s*(w+.59),3.65,z,s*(w-.54),6.86,z,.227);
      k.put('cone',c.roof,s*(w+.15),4.09,z,.92,1.01,.91);
    }
    k.box(c.roof,s*1.91,7.98,-.04,5.13,.201,7.11,0,0,-s*.67);
    for(let i=0;i<18;i++){
      const x=.213*i,y=9.43-.17*i;
      k.box(shade(c.roof,.85+k.random()*.52),s*x,y,-.04,.286,.087,7.13,0,0,-s*.67);
    }
  }
  for(let j=0;j<17;j++)k.box(rock,0,5.985+j*.2,0,7.83-j*.453,.2,6.41);
  const z=d+.07;
  for(let i=-2;i<=2;i++){
    const h=2.17-.54*Math.abs(i);
    k.box(dark,i*.668,6.24+h*.5,z,.607,h+.16,.15);
    k.box(0xffbf73,i*.668,6.24+h*.5,z+.088,.451,h,.064,0,0,0,true);
    k.box(wood,i*.668,6.24+h*.5,z+.133,.046,h,.06);
    k.box(wood,i*.668,6.79,z+.137,.5,.042,.06);
  }
  // Cloister on the hill, climbing vines and the lower choir gallery.
  if(!church)for(const s of [-1,1]){
    for(let j=0;j<4;j++){
      const x=s*(6.62+j*3.31);
      k.box(rock,x,-4,-3.5,3.32,8.02,4.46);
      k.box(rock,x,2.54,-5.05,3.32,5.1,.46);
      arch(k,c,x,0,-1.7,1.54,2.52,.294);
      k.box(c.roof,x,4.75,-3.41,3.34,.21,4.13,.27);
      k.box(lit,x,2.4,-4.81,.838,2.85,.09,0,0,0,true);
      lantern(k,x,2.94,-1.89,.81);
      for(let n=0;n<10;n++){
        const xx=x+1.5-3*k.random(),l=.57+k.random()*1.37;
        for(let i=0;i<7;i++)k.dot(i<2?0x475635:0xa769ad,xx,4.34-i*l/7,-1.38,.35-.033*i,.39,.265);
      }
    }
  }
}
function stall(k,c,x,y,z,yaw){
  k.at(x,y,z,yaw,()=>{
    k.box(wood,0,.31,0,3.39,1.19,1.33);
    k.box(0xb98257,0,.943,0,3.51,.137,1.57);
    for(const s of [-1,1]){
      k.pole(wood,1.594*s,1.17,0,.081,3.43);
      lantern(k,1.42*s,2.21,.43,.62);
    }
    for(let i=-7;i<=7;i++){
      const hue=i%2?0xe6b370:0x863051;
      k.box(hue,i*.257,2.79,0,.258,.062,2.76,.225);
      k.ball(hue,i*.257,2.459,1.319,.264,.311,.114);
    }
    for(let n=0;n<32;n++){
      const u=-1.43+n%12*.25,v=.48-.34*Math.floor(n/12),h=.14+.38*k.random();
      k.pole(0xf4d4b0,u,1.023+h*.5,v,.086,h);
      k.ball(0xffb247,u,1.1+h,v,.059,.146,.06,true);
    }
  });
}
function transit(k,c,e){
  const {a,b,len}=e,h=c.id==='hiphop'?8:6;
  k.at((a[0]+b[0])/2,Math.max(a[2],b[2])+h,(a[1]+b[1])/2,Math.atan2(e.dx,e.dz),()=>{
    k.box(dark,0,0,0,4,.66,len+.37);
    for(const s of [-1,1]){
      k.box(bronze,s*1.91,.49,0,.09,.47,len);
      for(let u=5;u<len-4;u+=12){
        k.pole(c.roof,s*3.62,-6,u-len/2,.433,13);
        k.rod(c.roof,s*3.61,-3,u-len/2,s*1.42,-.28,u-len/2,.39);
      }
    }
    if(len<18||c.id==='hiphop')return;
    k.box(c.silk,0,1.97,0,3,3.21,15.26);
    for(const s of [-1,1])for(let j=-5;j<=5;j++)k.box(lit,s*1.52,2.25,j*1.297,.088,1.13,1.09,0,0,0,true);
  });
}
export function precinct(k,c){
  if(c.id==='medieval'){
    for(const i of [0,2]){
      const r=c.rooms[i];k.at(r.x,r.y,r.z,r.yaw,()=>monastery(k,c,r));
    }
    k.box(wood,5,1.769,35.22,21.56,.444,4.32);
    for(let i=-5;i<=15;i++){
      k.box(0x876043,i,1.98,35.22,.978,.053,4.32);
      if(i%2===0)k.pole(wood,i,-.42,33.33,.217,4.79);
    }
    for(let i=0;i<4;i++){
      const x=-2.5+i*5,z=35.05;
      stall(k,c,x,2,z,0);
      c.block(x,z,3.54,1.62);
    }
    for(const s of [-1,1]){
      stall(k,c,25+s*4.7,2,40.32,-s*.63);
      c.block(25+s*4.7,40.32,3.83,2.83);
    }
  }
  for(const [i,e] of c.net.edges.entries()){
    if(e.span)continue;
    const {district}=c.net;
    const a=e.dx/e.len,b=e.dz/e.len,yaw=Math.atan2(a,b);
    if(['rail','tram','viaduct'].includes(district)&&(i===1||i===2))transit(k,c,e);
    for(let d=8;d<e.len-7;d+=11){
      const x=e.a[0]+a*d,z=e.a[1]+b*d,y=e.grade(d/e.len);
      if(district==='roses'||district==='allée'){
        k.at(x,y,z,yaw,()=>{
          arch(k,c,0,0,0,e.width+.22,3.1,.37);
          for(let m=0;m<32;m++){
            const t=m/31*Math.PI,r=e.width+.46;
            k.ball(m%2?c.leaves:c.flower,r*Math.cos(t),3.1+r*Math.sin(t),0,.52,.66,.54);
          }
        });
      }else if(['cloud','broadcast','runway','laser','cinema','groove'].includes(district)){
        k.at(x,y,z,yaw,()=>{
          if(district==='laser'||district==='groove')k.put('hoop',c.flower,0,2.1,0,4.58,4.58,3,0,0,0,true);
          else for(const s of [-1,1]){
            k.box(c.roof,(e.width+.37)*s,2.71,0,.44,5.62,.46);
            k.box(c.flower,(e.width+.37)*s,2.71,.24,.089,5.47,.087,0,0,0,true);
            if(district==='broadcast'||district==='cinema'){
              k.box(dark,s*1.82,4.45,0,1.382,1.71,.09);
              banner(k,s*1.82,4.45,0,1.34,1.67,2*Math.floor((d-8)/11)+(s>0?1:0));
            }
            k.rod(gold,(e.width+.37)*s,5.42,0,0,5.18,0,.066);
          }
        });
      }else if(['forest','alpine','lilies'].includes(district)){
        for(const s of [-1,1]){
          const u=x-b*s*4.75,v=z+a*s*4.75;
          if(c.terrain.edge(u,v)>.6)tree(k,c,u,c.height(u,v)-.15,v,7+k.random()*6,true);
        }
      }
    }
  }
}
