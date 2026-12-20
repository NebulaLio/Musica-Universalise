import {frontage} from './fronts.js';
import {avenue} from './avenues.js';
import * as T from 'three';
import {TAU} from './plan.js';
import {dark,bronze,gold,lit,wood,paint,shade,V} from './kit.js';
import {lantern} from './streets.js';
import {furnish} from './fixtures.js';

const has=(list,value)=>list.split(' ').includes(value);
function rib(k,x,y,z,w,h,color,depth=.22,pointed=false){
  for(let i=0;i<24;i++){
    const pt=j=>{
      const a=Math.PI*j/24;
      return [x+w*Math.cos(a),y+h*Math.sin(a)*(pointed?1-.29*Math.abs(Math.cos(a)):1)];
    };
    const [u,v]=pt(i),[s,t]=pt(i+1);
    k.box(color,(u+s)/2,(v+t)/2,z,Math.hypot(s-u,t-v)+.03,depth,depth*1.24,0,0,Math.atan2(t-v,s-u));
  }
}
function rose(k,x,y,z,r,tint){
  k.put('pole',0x402858,x,y,z,2*r,.08,2*r,Math.PI/2);
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    k.put('ball',i%2?tint:0xffb263,x+r*.62*Math.cos(a),y+r*.62*Math.sin(a),z+.05,r*.64,r*.245,.09,0,0,a,true);
    k.hoop(gold,x+r*.65*Math.cos(a),y+r*.65*Math.sin(a),z+.115,r*.166);
    k.rod(gold,x,y,z+.109,x+r*Math.cos(a+.262),y+r*Math.sin(a+.262),z+.109,.016*r);
  }
  for(const f of [1,.946,.35,.235])k.hoop(gold,x,y,z+.106,r*f);
  k.ball(lit,x,y,z+.13,.39*r,.39*r,.09,true);
  k.glow(x,y,z+.22,r*1.8);
}
function spire(k,s,height,r,c){
  k.pole(c.stone,0,height/2,0,r,height);
  for(const y of [height-1.8,height-.14,height])k.pole(s,0,y,0,r*1.17,.14);
  for(let i=0;i<8;i++)k.at(0,height-1,0,i*TAU/8,()=>{
    k.box(dark,0,0,r,.29,1.31,.081);
    k.box(lit,0,.014,r+.045,.153,1.16,.023,0,0,0,true);
  });
  k.put('cone',c.roof,0,height+1.82,0,2.72*r,3.64,2.72*r);
  k.pole(gold,0,height+3.73,0,.034,.81);k.ball(gold,0,height+3.64,0,.18);
}

function sign(k,r,color,top){
  const map=paint(1024,184,(ctx,w,h)=>{
    ctx.fillStyle=new T.Color(color).getStyle();ctx.fillRect(0,0,w,h);
    ctx.lineWidth=4;ctx.strokeStyle='#e8b971';ctx.strokeRect(9,9,w-18,h-18);
    ctx.fillStyle='#ffebbd';ctx.font='bold 101px serif';ctx.textAlign='center';
    ctx.fillText(r.title.split('').join(' '),w/2,126,w-36);
  });
  const m=new T.Mesh(new T.PlaneGeometry(2.47,.445),new T.MeshBasicMaterial({map}));
  const [x,z]=r.point(0,r.d/2+.413);
  m.position.set(x,r.y+top,z);m.rotation.y=r.yaw;k.scene.add(m);
  k.box(wood,0,top,r.d/2+.294,2.55,.52,.227);
}

function hall(k,c,r){
  const {h,form:f,gate:v}=r,w=r.w/2,d=r.d/2;
  const old=!c.band,med=c.id==='medieval',gothic=has('abbey cathedral tower belfry fortress citadel',f);
  const glass=has('glass prism polar vault video broadcast',f);
  const rich=has('dome opera palazzo basilica rotunda salon palace foyer throne disco',f);
  const rustic=has('chalet lodge workshop atelier cabin tavern market loft mail scriptorium',f);
  const industrial=has('fly warehouse garage plant factory rig cellar lab garage press workshop brick',f);
  const flat=has('court roof jungle dune',f);
  const trim=med?0xb99270:old||rich?gold:c.flower;
  const wall=rustic?0x986350:glass?0x24425b:industrial?0x70414a:rich?0xe8ccae:c.stone;
  const accent=rustic?wood:industrial?0x282632:c.roof;
  const frame=med?0x605063:accent;
  const front=r.open?2.85:gothic?3.4:2.94;
  const lintel=front+(gothic?.83:0);
  const ceiling=flat?.0:h;
  // Inlaid floor, plinth, rear wall. The same footprint is used for the collision shell.
  k.box(frame,0,.008,0,w*2,.072,d*2);
  for(let i=0;i<18;i++){
    const z=d*((i+.5)/9-1);
    k.box(shade(rustic?0x995b3d:rich?0xe8c6a1:old?0xb39a96:0x856366,.85+.24*k.random()),0,.043,z,w*2-.03,.014,d/9-.01);
  }
  if(!r.open){
    k.box(c.silk,0,.055,0,v*1.22,.01,d*1.99);
    for(const s of [-1,1])for(const t of [.51,.57])k.box(trim,s*v*t,.063,0,.023,.005,d*1.96);
  }
  if(!flat&&!r.open)k.box(wall,0,h/2,-d,w*2,h,.24);
  if(r.open)for(const s of [-1,1]){
    k.pole(accent,s*(w-.21),h/2,-d,.151,h);
    k.box(accent,s*(w-.2),.51,0,.158,.972,r.d);
    k.box(trim,s*(w-.2),1.04,0,.208,.067,r.d);
  }
  if(ceiling){
    if(!['pergola','bridge'].includes(f))k.box(accent,0,h+.1,0,2*w+.31,.22,2*d+.45);
    for(let j=-2;j<=2;j++){
      k.box(frame,0,h-.114,j*d*.472,2*w,.22,.164);
      if(gothic)rib(k,0,h-2.18,j*d*.472,w-.22,2.12,trim,.156,true);
    }
  }
  for(const s of [-1,1]){
    if(!r.open){
      for(let n=0;n<6;n++){
        const z=(n-2.5)*(2*d-.45)/6;
        k.box(frame,s*(w-.131),1.244,z,.064,.026,1);
        k.box(frame,s*(w-.131),h-.317,z,.076,.093,1.2);
      }
      for(const u of [-.715,.715]){
        const x=u*w;
        k.box(frame,x,h*.5,-d+.142,.058,h,.089);
        k.box(frame,x,h-.292,-d+.159,2.33,.142,.128);
      }
      k.box(wall,w*s,h/2,0,.23,h,2*d);
      k.box(wall,(w+v)*s/2,lintel/2,d,w-v,lintel,.26);
      k.box(wall,(w+v)*s/2,(h+lintel)/2,d,w-v,h-lintel,.26);
      k.box(wall,s*v/2,(h+lintel)/2,d,v,h-lintel,.26);
      for(const a of [-1,1]){
        k.box(accent,w*s-a*.134,.38,0,.1,.71,d*2);
        k.box(trim,w*s-a*.141,.762,0,.14,.061,d*2);
      }
      // Recessed lights, glazing bars and surrounds on both sides of the street wall.
      for(const a of [-1,1])k.at((w+v)*s/2,1.76,d+a*.14,a>0?0:Math.PI,()=>{
        const wide=glass||industrial?1.42:.91;
        k.box(frame,0,0,0,wide+.21,1.96,.13);
        for(let j=-1;j<=1;j++)for(let q=-2;q<=2;q++){
          const col=gothic?[0xe69476,0xc792cf,0xffcd8d][(q+j+3)%3]:glass?c.flower:lit;
          k.box(col,j*wide/3,q*.341,.082,wide/3-.037,.303,.047,0,0,0,true);
        }
        k.box(trim,0,-.981,.073,wide+.35,.13,.33);
        if(gothic||rich)rib(k,0,.87,0,wide*.6,.47,trim,.104,gothic);
        if(rustic)for(const b of [-1,1])k.box(wood,b*(wide*.5+.21),0,.033,.24,1.98,.18);
      });
    }
    for(const z of [-d,0,d]){
      const x=s*(w-.17);
      if(!flat){
        k.pole(wall,x,h/2,z,.214,h);
        for(const y of [.25,h-.24])k.pole(trim,x,y,z,.278,.187);
        if(!r.open){
          k.box(frame,x,h*.5,z,.13,h,.28);
          k.box(trim,x-s*.1,h*.64,z,.077,.67,.182);
          lantern(k,x-s*.32,2.27,z,.59);
        }
      }
    }
    const x=(r.open?w-.21:v+.052)*s;
    if(!flat){
      k.pole(wall,x,front/2,d+.124,.157,front);
      for(const y of [.16,front-.14])k.pole(trim,x,y,d+.126,.217,.14);
      lantern(k,x+s*.15,2.5,d+.51,.74);
      k.rod(frame,x,2.89,d,x+s*.15,2.89,d+.56,.033);
    }
    if(industrial||rustic){
      for(let j=0;j<8;j++)k.box(shade(frame,.81),s*(w+v)/2,.125+j*.36,d+.142,w-v,.021,.018);
      k.rod(frame,s*(v+.08),h-.14,d+.19,s*w,3.02,d+.19,.094);
    }
    if(gothic){
      k.at((w-.31)*s,0,d-.397,0,()=>spire(k,frame,h+(f==='cathedral'?4.24:1.31),.562,c));
      for(let j=0;j<10;j++)k.box(shade(wall,.73+.26*k.random()),s*(v+.12),.17+j*.341,d+.22,.34,.325,.3);
    }
    if(!r.open&&med)for(let j=0;j<10;j++){
      const x=s*(v+.28+j*.127);
      k.rod(0x504330,x,3.47,d+.28,x-.12,3.08,d+.42,.024);
      for(let t=0;t<7;t++)k.dot(j%2?0xa261be:0x84347b,x-.12,3.23-t*.073*k.random(),d+.44,.154-t*.013,.133,.135);
    }
  }
  if(gothic){
    rib(k,0,front-.47,d+.24,v+.06,1.41,trim,.237,true);
    rib(k,0,front-.47,d+.222,v+.27,1.63,frame,.19,true);
    rose(k,0,h-.89,d+.176,.72,c.flower);
    if(f==='cathedral'||f==='abbey')rose(k,0,h-1.73,-d+.16,1.47,c.flower);
    k.box(frame,0,h+.16,0,w*2+.35,.15,d*2+.49);
    for(const s of [-1,1])k.box(c.roof,s*w*.51,h+1.35,0,w*1.209,.225,2*d+.56,0,0,-s*.53);
    for(let j=0;j<16;j++)k.box(wall,0,h+.127+j*.149,d,Math.max(.12,(16-j)*w/8),.167,.304);
  }else if(rich||f==='observatory'){
    k.geos.cupola??=new T.SphereGeometry(.5,36,13,0,TAU,0,Math.PI/2);
    k.put('cupola',f==='observatory'?0x5f7f91:c.roof,0,h+.166,0,6,5.47,6);
    for(let i=0;i<16;i++)k.at(0,h+.133,0,TAU*i/16,()=>{
      for(let n=0;n<9;n++){
        const a=(n+.5)*Math.PI/18;
        k.box(trim,0,2.75*Math.sin(a),3.01*Math.cos(a),.052,.537,.072,-a);
      }
    });
    k.pole(gold,0,h+3.09,0,.074,.62);
    for(let i=-5;i<=5;i++)k.pole(trim,i*.63,h-.36,d+.14,.105,.68);
  }else if(rustic||f==='tent'||f==='market'){
    for(const s of [-1,1])k.box(accent,0,h+.824,s*d*.524,2*w+.51,.18,1.176*d,.41*s);
    k.box(frame,-w*.6,h+1.06,-1,.71,2.11,.68);
  }else if(!flat){
    for(let i=-2;i<=2;i++)k.box(i===0?trim:frame,0,h+.13*i,d+.19,2*w+.35,.07,.24,0,0,0,i===0&&!old);
    if(glass||industrial)for(let i=-4;i<=4;i++)k.box(accent,i*.91,h+.48,0,.143,.963,d*2+.24);
  }
  if(['diner','balcony','tavern','shop','market','cafe','mail','pergola','press'].includes(f)){
    for(let i=0;i<17;i++)k.box(i%2?0xffddb1:c.silk,(i-8)*w/8.5,h-.87,d+.53,w/8.5,.11,1.37,.29);
  }
  if(!flat){
    for(let i=-2;i<=2;i++){
      k.pole(bronze,i*.55,h-.46,.07,.016,.96);
      lantern(k,i*.55,h-1.04,.07,.62);
    }
    sign(k,r,frame,front+.012);
  }
}

export function festival(k,c){
  const effects=[];
  for(const r of c.rooms){
    k.at(r.x,r.y,r.z,r.yaw,()=>{
      hall(k,c,r);
      avenue(k,c,r);
      frontage(k,c,r);
      furnish(k,c,r,effects);
    });
  }
  return effects;
}
