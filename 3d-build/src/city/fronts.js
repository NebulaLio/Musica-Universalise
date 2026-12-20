import {TAU} from './plan.js';
import {gold,lit,bronze,wood,dark,shade} from './kit.js';
import {tree,lantern} from './streets.js';

const ivory=0xffeac5,black=0x191420,iron=0x36374b;
export function frontage(k,c,r){
  const {id,stone,roof,flower,silk}=c;
  const {form:f,h,site}=r,w=r.w*.5,z=r.d*.5+.458;
  const sides=[-1,1];
  const family=list=>list.split(' ').includes(f);
  // Only the part in front of the load-bearing wall is a shopfront.
  // Residential storeys and the roof remain separate from the public room.
  function pilasters(color,count,top){
    for(const s of sides)for(let i=0;i<count;i++){
      const x=s*(r.gate+.169+(w-r.gate-.33)*i/(count-1));
      k.pole(color,x,top/2,z,.162,top);
      for(const y of [.27,top-.253]){
        k.pole(gold,x,y,z,.201,.076);
        k.box(color,x,y+.137,z,.428,.195,.464);
      }
    }
  }
  function cornice(y,depth,color){
    for(const [i,v] of [color,gold,color].entries())k.box(v,0,y+i*.114,z-.46+depth*.45,2*w+.165*i,.116,depth+.078*i);
  }
  function gable(y,rise,color){
    for(const s of sides)k.box(color,s*w*.52,y+rise*.5,z,Math.hypot(w*1.04,rise),.164,.55,0,0,-s*Math.atan2(rise,w*1.04));
    for(let j=-15;j<=15;j++){
      const height=rise*(1-Math.abs(j)/16);
      k.box(shade(color,.77+j%2*.056),j*w/16,y+height/2,z-.19,w/16+.003,height,.26);
    }
  }
  function record(x,y,z,r){
    k.put('pole',black,x,y,z,r*2,.12,r*2,Math.PI/2);
    for(const a of [.42,.61,.74,.85,.96])k.hoop(0x976961,x,y,z+.076,a*r,false,false,true);
    k.put('pole',silk,x,y,z+.089,r*.774,.031,r*.774,Math.PI/2);
    k.ball(gold,x,y,z+.121,r*.15,r*.15,.05,true);
  }
  function reel(x,y,z,r){
    k.put('pole',gold,x,y,z,2*r,.129,2*r,Math.PI/2);
    for(let j=0;j<6;j++)k.ball(black,x+.624*r*Math.cos(TAU*j/6),y+.624*r*Math.sin(TAU*j/6),z+.061,r*.422,r*.422,.053);
    k.hoop(bronze,x,y,z+.069,.887*r);
    k.ball(black,x,y,z+.061,r*.229,r*.229,.041);
  }
  function apartment(count,tint){
    for(let j=0;j<count;j++){
      const y=h+.52+j*2.93;
      k.box(tint,0,y+1.467,-.32,w*2-.15,2.936,2*z-.61);
      for(let n=-3;n<=3;n++){
        k.box(iron,n*1.038,y+1.37,z-.574,.859,1.741,.131);
        for(let m=0;m<4;m++)k.box((j+n+m)%3?lit:dark,n*1.038,y+.837+m*.357,z-.491,.748,.302,.041,0,0,0,!!((j+n+m)%3));
      }
      k.box(roof,0,y+2.66,z-.331,w*2+.122,.18,.788);
    }
  }
  function digital(x,y,z,n,accent){
    for(let j=0;j<n;j++){
      const color=[0xff5fc3,0x4340e6,accent,0x22f7ee][j%4];
      k.box(color,x+(j-(n-1)/2)*.143,y,z,.114,.241+.94*Math.abs(Math.sin(j*.638)),.105,0,0,0,true);
    }
  }
  function archway(x,y,z,r,color){
    for(let i=0;i<22;i++){
      const a=Math.PI*(i+.5)/22;
      k.box(color,x+r*Math.cos(a),y+r*Math.sin(a),z,.166,r*.153,.356,0,0,a);
    }
  }
  if(id==='medieval'){
    for(const s of sides){
      if(f==='market')continue;
      for(let j=0;j<13;j++){
        const x=s*(w-.655);
        k.box(shade(0xad8c83,.74+.38*k.random()),x,.183+j*.361,z,.359,.346,.429);
      }
      if(site<3)for(let j=0;j<7;j++)k.box(0xb59687,s*(w-.764),4.37+j*.226,z,.628-j*.083,.227,.48-j*.045);
      if(site===0||site===2){
        k.box(silk,s*2.497,h-.886,z,.558,2.53,.099);
        k.box(gold,s*2.497,h-.871,z+.072,.033,1.882,.041);
        k.box(gold,s*2.497,h-.539,z+.072,.35,.041,.053);
      }
    }
    if(f==='belfry')for(const s of sides){
      archway(s*1.04,h-1.13,z,.921,bronze);
      k.put('hem',gold,s*1.04,h-1.043,z,.903,.719,.903);
      k.ball(inkMetal,s*1.04,h-1.418,z,.167);
    }
  }
  if(id==='renaissance'&&!r.open){
    cornice(h-.239,.713,stone);
    for(const s of sides){
      archway(s*2.761,2.741,z,.792,stone);
      k.box(wood,s*2.76,.839,z+.089,1.53,.412,.53);
      for(let n=0;n<41;n++)k.dot(n%3?0x953957:0xfda4ab,2.762*s+k.random()*1.387-.69,.947+.446*k.random(),z+.188+k.random()*.192,.167,.224,.178);
    }
  }
  if(id==='classical'&&!r.open){
    pilasters(ivory,3,h-.117);cornice(h-.245,1.01,ivory);gable(h+.084,1.214,ivory);
    k.hoop(gold,0,h+.53,z+.19,.386);
  }
  if(id==='baroque'&&!r.open){
    cornice(h-.423,.814,stone);
    for(const s of sides){
      for(let i=0;i<10;i++){
        const x=s*(w-.048-.073*i);
        k.put('hem',shade(0x921d37,.86+.37*Math.cos(i*2)),x,h*.456,z+.063,.181,h*.912,.374);
      }
      for(let j=0;j<12;j++){
        const x=s*(.156+.308*j),y=h-.657-.591*Math.sin(j*.283);
        k.ball(0x93172b,x,y,z+.082,.775,1.262,.378);
        k.ball(gold,x,y-.534,z+.18,.389,.223,.277);
      }
    }
    archway(0,3.659,z,1.285,gold);
  }
  if(id==='romantic'||id==='blues'){
    if(family('chalet lodge cabin tavern')){
      gable(h,1.76,roof);
      for(const s of sides){
        for(let i=0;i<12;i++)k.box(shade(wood,.6+i%3*.114),s*(w-.273),.197+i*.331,z,.387,.319,.414);
        k.box(id==='romantic'?0xf2e3ff:wood,s*w*.546,h+.87,z+.087,w*1.18,.197,1.34,0,0,-s*.38);
        if(id==='romantic'){tree(k,c,3.822*s,0,z+1.26,4.15,true);c.block(r.x+3.822*s,r.z+z+1.26,.482,.48);}
      }
      k.box(wood,0,h+.626,z+.042,.86,.915,.226);
      k.box(lit,0,h+.632,z+.162,.648,.716,.024,0,0,0,true);
    }
  }
  if(family('brick loft plant shop broadcast cafe warehouse apartment')&&!r.open){
    const urban=['hiphop','tv','internet','electronic','cassette'].includes(id);
    if(urban)apartment(id==='hiphop'?3:2,shade(roof,1.17));
    if(id==='hiphop'){
      for(const s of sides){
        for(let j=0;j<9;j++)k.box(0x873e38,s*2.809,j*.411+.298,z,1.896,.375,.099);
        for(let j=0;j<19;j++){
          const u=(j-9)*.086;
          k.box(j%3===0?flower:0x41633c,s*2.843+u,1.891+.473*Math.sin(u*5),z+.117,.195,.453,.089,0,0,.57);
        }
      }
      for(let j=0;j<3;j++){
        const y=h+j*2.93;
        k.box(black,0,y,z,5.99,.119,1.376);
        for(let n=0;n<16;n++)k.box(iron,-2.51+n*.31,y+n*.182,z+.482,.349,.093,.583);
        k.rod(black,-2.49,y+.647,z+.817,2.466,y+3.502,z+.817,.048);
      }
    }
  }
  if(family('radio lounge ship')||id==='radio'){
    for(const s of sides){
      k.pole(iron,3.467*s,h*.76,z,.065,h*1.51);
      for(let j=0;j<5;j++)k.box(bronze,s*3.467,h+.48+j*.287,z,1.68-j*.265,.045,.059);
    }
    for(let j=1;j<=3;j++)archway(0,h-.36,z,.421*j,flower);
  }
  if(id==='soul'){
    for(const s of sides){
      for(let i=0;i<8;i++)k.box(shade(gold,.62+i*.06),s*(w-.16-i*.091),1.87,z+.013*i,.07,3.77-.146*i,.25);
    }
    for(let j=-11;j<=11;j++){
      const a=1.531+j*.113;
      k.rod(gold,.51*Math.cos(a),3.52+.51*Math.sin(a),z,1.83*Math.cos(a),3.52+1.83*Math.sin(a),z,.046);
    }
  }
  if(id==='jazz'||id==='soul'||id==='blues')for(const s of sides){

    for(let n=0;n<9;n++){
      const x=s*(.23+n*.403);
      k.rod(gold,x,4.66-.72*Math.sin(n*.374),z,x+s*.34,4.66-.72*Math.sin((n+1)*.374),z,.012);
      k.box(n%2?flower:silk,x,4.472-.72*Math.sin(n*.374),z,.242,.368,.028,.121,.21*n);
    }
  }
  if(id==='pop'){
    for(const s of sides){
      k.pole(silk,s*(w-.159),2,z,.074,4.05);
      for(let n=0;n<7;n++){
        k.ball(n%2?flower:ivory,s*(w-.31)+k.random()*.35,.791+n*.521,z,.441,.491,.417);
      }
      k.hoop(gold,s*2.67,1.832,z,.97);
      k.ball(0xffb049,s*2.67,1.832,z,.825,.825,.101);
    }
    k.hoop(flower,0,h+.44,z,.989,false,true);
    k.ball(0xffc8e1,0,h+.44,z,1.533,1.533,1.526);
  }
  if(id==='vinyl'||id==='cassette'||id==='film')for(const s of sides){
    if(id==='vinyl')record(s*2.778,1.88,z,.884);
    else if(id==='film'){
      reel(s*2.692,h-.99,z,.718);
      for(let j=0;j<3;j++){
        const y=3.695+j*.317;
        k.box(0x782130,0,y,z+.188,w*1.9,.308,.452);
        for(let n=-10;n<=10;n++)k.ball(lit,n*.338,y,z+.412,.089,.089,.089,true);
      }
    }else{
      k.box(black,s*2.767,1.674,z,1.72,1.047,.163);
      k.box(0xe5a861,s*2.767,1.698,z+.093,1.545,.862,.032);
      for(const d of sides)reel(s*2.767+d*.377,1.733,z+.147,.205);
    }
  }
  if(id==='game'&&f!=='citadel'&&f!=='throne'){
    for(const s of sides)for(let j=0;j<11;j++)for(let i=0;i<5;i++){
      const h=.147*(1+((i+8*j)%7));
      k.box((j+i)%2===0?0x4ee08c:0x483674,s*(2.14+.163*j),1.534+i*.18+h*.24,z,.155,.168,.119,0,0,0,true);
    }
  }
  if(['internet','tv','electronic'].includes(id)){
    for(const s of sides){
      if(id==='tv'){
        for(let i=0;i<4;i++)k.box([0x01d3cb,0xce53e3,0xea3364,0xe6eb6d][i],s*(2.333+i*.315),1.729,z,.274,1.89,.078,0,0,0,true);
      }else digital(s*2.707,1.852,z,11,flower);
    }
    if(id==='electronic')for(let i=0;i<9;i++)k.rod(flower,-w,h-.207*i,z,w,h-.207*i,z+.133,.014,true);
    if(id==='internet')for(let i=0;i<7;i++)k.hoop(flower,0,h+.46,z,.193+i*.154,false,true,true);
  }
}
const inkMetal=0x462d27;
