import * as T from 'three';
import {cabinet,exhibit} from './exhibits.js';
import {dark,bronze,gold,lit,wood,shade,V} from './kit.js';
import {TAU} from './plan.js';
const ink=0x20182a,cream=0xf5d7a0;
const ribbon=[0xe66c60,0x4fb4c3,0xc185af,0xffc978,0x95d581,0x7981db];

function candle(k,x,y,z,h=.26){
  k.pole(0xffe5b4,x,y+h/2,z,.043,h);
  k.ball(0xffc051,x,y+h+.055,z,.048,.129,.048,true);
  k.glow(x,y+h+.067,z,.55);
}
export function page(k,x,y,z,s){
  k.box(0x533128,x,y,z,.51*s,.025,.337*s);
  for(const dir of [-1,1]){
    k.box(cream,x+dir*.12*s,y+.019,z,.234*s,.024,.322*s);
    k.box(gold,x+dir*.214*s,y+.033,z,.009*s,.004,.281*s);
    k.box(0x8b242b,x+dir*.175*s,y+.034,z-.104*s,.046*s,.005,.046*s);
    k.box(gold,x+dir*.175*s,y+.037,z-.104*s,.028*s,.003,.031*s);
    k.box(0x433564,x+dir*.175*s,y+.039,z-.104*s,.016*s,.003,.021*s);
    for(const r of [-1,1])k.box(0x8b242b,x+dir*.119*s,y+.034,z+r*.14*s,.193*s,.003,.003*s);
    for(let j=0;j<3;j++)for(let i=0;i<4;i++){
      const v=z+(-.069+j*.081+i*.009)*s;
      k.box(0x793e2f,x+dir*.112*s,y+.033,v,.173*s,.002,.0019*s);
      k.box(ink,x+dir*(.044+i*.037+((i+2*j)%3)*.008)*s,y+.034,v,.011*s,.003,.012*s);
    }
  }
}
function bench(k,x,z,w,h=.91){
  k.box(wood,x,h,z,w,.098,.71);
  for(const s of [-1,1])for(const u of [-1,1])k.box(bronze,x+s*(w/2-.087),h/2,z+u*.258,.081,h,.081);
}
function plants(k,x,z,color,n){
  k.pole(0x955846,x,.297,z,.33,.59);
  for(let j=0;j<n;j++){
    const h=.54+k.random()*.63,u=x+k.random()*.86-.43,v=z+k.random()*.72-.36;
    k.rod(0x4b5531,x,.45,z,u,h,v,.014);
    k.put('orb',0x547244,(x+u)*.5,h-.22,v,.111,.342,.101,.5,j,j*.47);
    for(let i=0;i<3;i++)k.dot(shade(color,.61+i*.23),u,h+i*.043,v,.134-.022*i,.111,.133);
  }
}
function curtains(k,w,h,z,tint){
  for(const s of [-1,1])for(let j=0;j<9;j++){
    const x=s*(w-.32-j*.148);
    k.put('hem',shade(tint,.73+j%2*.33),x,h*.5,z,.37,h,.44);
    k.hoop(gold,x,h*.37,z,.206,true);
  }
  for(let j=-18;j<=18;j++){
    const y=h-.26-.45*Math.abs(Math.cos(j*.27));
    k.ball(tint,j*w/20,y,z,.63,1.34,.54);
    k.ball(gold,j*w/20,y-.549,z+.19,.18,.224,.204);
  }
}
function wheel(k,x,y,z,r,tint,n=8){
  k.hoop(tint,x,y,z,r);k.hoop(tint,x,y,z,r*.895);
  for(let i=0;i<n;i++)k.rod(tint,x,y,z,x+r*Math.sin(i*TAU/n),y+r*Math.cos(i*TAU/n),z,r*.048);
  k.ball(tint,x,y,z,r*.37,r*.37,r*.18);
}
function plates(k,x,y,z,n){
  for(let j=0;j<n;j++){
    k.box(ribbon[j%6],x+j*.076,y+.21,z,.059,.425+k.random()*.12,.341);
    k.box(gold,x+j*.076,y+.32,z+.173,.059,.029,.01);
  }
}
function screens(k,x,y,z,n,rows,bars=false){
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const u=x+1.09*(i-(n-1)*.5),v=y+j*.786;
    k.box(ink,u,v,z,1.048,.744,.38);
    for(let a=0;a<7;a++){
      const t=(a+j+i)%6;
      k.box(bars?ribbon[t]:shade(ribbon[(i+j)%6],.22+.42*Math.sin(a*.54)),u+.134*(a-3),v,z+.208,.132,bars?.595:.18+.36*Math.abs(Math.sin(a+j)),.05,0,0,0,true);
    }
  }
}
function bell(k,r,effects,u,z){
  // Bell and clapper have separate pivots. A tug at the rope starts a decaying swing.
  const y=r.h-.54;
  const node=new T.Group(),profile=[[.09,0],[.26,-.092],[.346,-.369],[.415,-.724],[.563,-.934],[.554,-.998],[.45,-.975],[.359,-.74],[.278,-.403],[.196,-.134],[.075,-.051]];
  const metal=new T.MeshStandardMaterial({color:0xce9049,roughness:.36,metalness:.28,side:T.DoubleSide});
  const shell=new T.Mesh(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),42),metal);
  shell.castShadow=true;node.add(shell);
  const hammer=new T.Mesh(new T.SphereGeometry(.11,16,12),metal);
  hammer.position.y=-.98;node.add(hammer);
  for(const v of [-.38,-.75,-.924]){
    const band=new T.Mesh(new T.TorusGeometry(v===-.38?.35:v===-.75?.43:.56,.023,6,48),metal);
    band.position.y=v;band.rotation.x=Math.PI/2;node.add(band);
  }
  const [bx,bz]=r.point(u,z);node.position.set(bx,r.y+y,bz);node.rotation.y=r.yaw;k.scene.add(node);
  k.rod(wood,u-.82,y,z,u+.82,y,z,.14);
  for(const s of [-1,1])k.pole(wood,u+s*.74,y+.23,z,.082,.58);
  effects.push([r.site,(time,pulse)=>{
    node.rotation.z=(.039+.58*pulse)*Math.sin(time*3.72+u);
    hammer.position.x=-node.rotation.z*.374;
  }]);
}
export function furnish(k,c,r,effects){
  const {fixture:f,h,form,site}=r,w=r.w/2,d=r.d/2,back=-d+.46;
  const stop=(x,z,width,depth)=>r.block(x,z,width,depth);
  const is=list=>list.split(' ').includes(f);
  const med=c.id==='medieval',t=c.flower;
  exhibit(k,r,back);
  if(med||['garden','palace'].includes(c.style)||is('lilies roses falls')){
    for(const s of [-1,1]){
      plants(k,s*(w-.78),d+.53,t,36);
      stop(s*(w-.78),d+.53,.62,.62);
      for(let i=0;i<28;i++){
        const x=s*(w-.11-k.random()*1.74),z=d+.39+k.random()*.24;
        const y=3.51+.43*k.random(),l=.46+k.random()*.86;
        k.rod(0x755735,x,y,z,s*(w-.15),3.63,d,.028);
        for(let j=0;j<10;j++)k.dot(shade(j<3?0x435631:t,.44+.64*k.random()),x,y-j*l*.095,z,.241-j*.019,.18,.191-j*.014);
      }
    }
  }
  if(is('choir rose candles manuscript bells winch')){
    for(const s of [-1,1]){
      const x=s*(w-.75);
      bench(k,x,.19,1.04);stop(x,.19,1.08,.75);
      if(s<0&&f!=='candles')page(k,x,.981,.19,1.37);
      for(let j=0;j<(f==='candles'?24:5);j++)candle(k,x-.389+j%6*.132,.962,-.039+Math.floor(j/6)*.138,.127+k.random()*.48);
      for(let j=0;j<8;j++)candle(k,s*(w-.54),.055,-d+.48+j*.19,.22+.22*k.random());
    }
    if(f==='bells'||f==='winch'){
      bell(k,r,effects,-.96,1.07);bell(k,r,effects,1.32,.08);
    }
    if(f==='winch'||f==='bells'){
      k.at(0,0,back+.27,0,()=>{
        for(const s of [-1,1])k.box(wood,s*1.43,.72,0,.28,1.45,.34);
        k.rod(bronze,-1.83,1.14,0,1.83,1.14,0,.23);
        for(let n=-16;n<=16;n++)k.put('hoop',n%2?0xd29e61:bronze,n*.07,1.14,0,.398,.398,1.41,0,Math.PI/2);
        wheel(k,1.61,1.35,.52,.94,wood);
      });
    }
    if(f==='choir'||f==='rose')for(let j=-10;j<=10;j++){
      k.pole(wood,j*.237,.56,back,.086,1.12);candle(k,j*.237,1.126,back,.218+Math.cos(j*.48)*.109);
    }
  }
  if(is('manuscript post records phones desktops')){
    for(let j=0;j<5;j++){
      const y=.189+j*.668;
      k.box(wood,0,y,back,6.75,.086,.58);
      for(let x=-3;x<=2;x++)plates(k,x,y+.05,back,9);
    }
    for(const s of [-1,1])k.box(wood,s*3.29,1.72,back,.136,3.44,.63);
    if(f==='manuscript'){bench(k,-2.59,-1.08,1.13,.79);stop(-2.59,-1.08,1.12,.69);}
    if(f==='manuscript')for(let i=0;i<8;i++)k.rod(cream,-3,.88+i*.123,-1.05,-2.35,.88+i*.123,-1.05,.063);
  }
  if(is('organ orchestra bellows brass')){
    for(let j=-14;j<=14;j++){
      const y=1.15+Math.abs(Math.cos(j*.31))*.94+Math.abs(j)*.077;
      k.pole(j%2?gold:0xd4aa75,j*.196,y/2+.64,back,.088,y);
      k.pole(ink,j*.196,.81,back,.095,.108);
    }
    k.box(wood,0,.42,back,6.38,.81,.81);
    if(f==='bellows')for(let j=0;j<10;j++)k.box(j%2?wood:dark,1.74,.33+j*.104,back+.46,2.03,.092,.86,0,0,j*.028);
  }
  if(is('watch orrery dish mast boom')){
    for(let i=0;i<4;i++)k.put('ring',gold,0,2.13,back,1.38,1.38,1.38,i*.77,i*.51,0,true);
    k.ball(gold,0,2.13,back,.72);
    k.at(2.83,0,1.43,0,()=>{
      for(let i=0;i<3;i++)k.rod(wood,0,1.32,0,.41*Math.cos(i*2.094),.02,.41*Math.sin(i*2.094),.048);
      k.rod(bronze,-.39,1.148,.38,.53,1.68,-.37,.134);
      k.rod(gold,.43,1.61,-.28,.62,1.76,-.451,.182);
    });stop(2.83,1.43,.84,.82);
    if(is('dish mast')){
      for(const s of [-1,1])k.rod(dark,s*1.53,h,-1,0,h+5.5,-1,.093);
      for(let j=0;j<12;j++)k.box(t,0,h+.3+j*.41,-1,3-j*.23,.066,.09,0,0,0,true);
    }
  }
  if(is('stacks amps samples cabinets servers boards patch switch')){
    for(let j=-2;j<=2;j++){
      const x=j*1.17;
      k.box(ink,x,1.46,back,1.115,2.89,.713);
      if(is('stacks amps'))for(const v of [.73,1.77]){
        k.hoop(gold,x,v,back+.383,.427);
        k.ball(0x474453,x,v,back+.36,.798,.798,.126);
        k.ball(ink,x,v,back+.409,.328,.328,.11);
      }else if(f==='cabinets'){
        cabinet(k,r,x,back+.395,j+2,ribbon[j+2]);
        k.box(dark,x,1.07,back+.57,1.079,.083,.614);
        k.pole(gold,x-.23,1.219,back+.637,.035,.233);
        k.ball(t,x-.23,1.344,back+.637,.138);
      }else for(let u=0;u<21;u++){
        k.box(0x54435b,x,.26+u*.119,back+.37,.924,.076,.041);
        for(let i=0;i<4;i++)k.dot(ribbon[(i+u)%6],x-.374+i*.133,.26+u*.119,back+.409,.047,.047,.047,true);
      }
    }
  }
  if(is('screens bars holo camera wave video mural awards posters')){
    screens(k,0,1.273,back,6,3,f==='bars');
    if(f==='holo')for(let j=0;j<6;j++)k.hoop(t,0,2.11,back+.61,1+j*.22,false,true,true);
  }
  if(is('projector reels tape gramophone press wireless jukebox')){
    if(is('projector reels')){k.box(cream,0,2.278,back-.11,5.71,2.6,.11);curtains(k,w,h,back+.056,c.silk);}
    if(is('wireless jukebox')){
      k.box(wood,0,1.34,back,2.9,2.52,.849);
      for(let j=-9;j<=9;j++)k.box(j%2?gold:bronze,j*.126,1.208,back+.438,.082,1.31,.061);
      k.box(t,0,2.137,back+.438,2.22,.237,.04,0,0,0,true);
    }
    for(const s of [-1,1]){
      const x=2.87*s,z=.75;
      bench(k,x,z,1.257);stop(x,z,1.26,.71);
      k.box(ink,x,1.25,z,1.047,.523,.44);
      if(f==='gramophone'){
        k.pole(ink,x,1.541,z,.398,.03);
        k.rod(gold,x,1.47,z,x,2.17,z-.07,.051);
        k.put('hem',gold,x,2.28,z+.109,.79,.56,.79,-1.24);
        k.hoop(lit,x,2.376,z+.392,.398);
      }else for(const b of [-1,1])wheel(k,x+.281*b,1.618,z+.258,.267,bronze,6);
    }
  }
  if(is('curtains booth mirror steps flags throne')||form==='diner'){
    curtains(k,w,h,back,c.silk);
    for(let i=0;i<7;i++)k.box(i%2?gold:cream,0,.08+i*.096,back+.69-i*.127,4.92,.128,.23,0,0,0,i%2===0);
    if(f==='mirror'||f==='steps'){
      k.pole(ink,0,h-.331,0,.023,.689);k.ball(gold,0,h-1.078,0,1.247);
      for(let i=0;i<88;i++){
        const y=2*i/87-1,a=i*2.4,r=.631*Math.sqrt(1-y*y);
        k.ball(i%2?lit:t,r*Math.cos(a),h-1.078+y*.63,r*Math.sin(a),.111,.101,.078,true);
      }
    }
    if(f==='booth')for(let j=-10;j<=10;j++)k.box(0x342335,j*.197,2.065,back+.349,.163,2.88,.157,0,.47);
  }
  if(is('gondola boat train water')){
    k.box(0x235064,0,.089,back,6.8,.127,1.47);
    if(f==='train'){
      k.box(c.silk,0,1.425,back,7.49,2.71,.941);
      for(let j=-3;j<=3;j++){k.box(lit,j,1.83,back+.495,.79,.886,.044,0,0,0,true);wheel(k,j,.44,back+.51,.382,dark);}
    }else for(let j=-12;j<=12;j++){
      k.box(wood,j*.25,.512+j*j*.003,back,.26,.353,1.05-j*j*.0062);
      if(!(j%3))k.box(bronze,j*.25,.72,back,.16,.13,.88);
    }
  }
  if(is('strings wheels skins piano')){
    for(const s of [-1,1])for(let j=0;j<3;j++){
      const x=s*(.66+j*.965);
      if(is('skins wheels'))wheel(k,x,1.754,back,.431,bronze);
      else{
        k.ball(wood,x,1.43,back,.586,.647,.17);
        k.ball(wood,x,1.783,back,.478,.543,.16);
        k.box(ink,x,2.165,back+.098,.063,1.014,.054);
        k.ball(ink,x,1.568,back+.08,.161,.161,.046);
      }
    }
  }
  if(is('roses lilies fire sand falls ice')){
    for(let j=-5;j<=5;j++){
      const x=j*.56;
      if(is('roses lilies'))plants(k,x,back,t,29);
      else if(f==='fire'){
        k.ball(0x693938,x,.292,back,.74,.54,.629);
        k.ball(j%2?0xea531c:lit,x,.743,back,.297,.33+k.random(),.181,true);k.glow(x,.714,back+.24,1.38);
      }else k.put('hem',f==='sand'?0xd49e6d:j%2?t:0x4c91c9,x,1.04,back,.76,1.27+k.random()*2,.61);
    }
  }
  if(f==='hoop'){
    k.pole(ink,0,1.83,back,.109,3.68);k.box(cream,0,3.118,back,1.82,1.2,.148);
    k.hoop(0xdc5428,0,2.844,back+.36,.292,true);
  }
  if(f==='easel'){
    k.box(wood,0,1.877,back,3.51,2.416,.155);
    for(let j=0;j<35;j++)k.box(ribbon[Math.floor(k.random()*6)],k.random()*2.62-1.31,.94+1.97*k.random(),back+.139+j*.002,.694,.179,.027,0,0,k.random());
  }
  // Keep the crossing beams on the back wall, clear of both rows of players.
  if(f==='laser'||f==='wave')for(let j=-5;j<=5;j++){
    k.rod(j%2?t:ribbon[1],j*.61,h-.45,-d+.44,-j*.65,.236,-d+.82,.009,true);
  }
  stop(0,back,w*1.8,.66);
  const lamp=new T.PointLight(med?0xffaa5c:t,0,6.5);
  const [lx,lz]=r.point(0,1.1);lamp.position.set(lx,r.y+2.64,lz);k.scene.add(lamp);
  effects.push([site,(time,pulse)=>{lamp.intensity=4.3+pulse*(18+3*Math.sin(time*7))}]);
}
