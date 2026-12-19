import {valley,lavender} from './valley.js';
import {basin} from './water.js';
import * as T from 'three';
import {Kit,shade,paint,gold,bronze,wood,dark,lit,V} from './kit.js';
import {TAU,sites,rows,roads,random} from './plan.js';

function paving(){
  const r=random(13);
  const map=paint(1024,1024,(c,w,h)=>{
    c.fillStyle='#806869';c.fillRect(0,0,w,h);
    for(let i=0;i<12;i++)for(let j=-1;j<8;j++){
      const y=i*h/12,x=j*128+(i%2)*64;
      c.fillStyle='hsl(29 25% '+(65+23*r())+'%)';
      c.beginPath();c.roundRect(x+1.5,y+1.5,125,h/12-3,r()*8);c.fill();
      c.fillStyle='#fff5';c.fillRect(x+4,y+2,118,2);
      for(let n=0;n<26;n++){
        c.fillStyle=r()<.5?'#88574210':'#fff2';
        c.fillRect(x+110*r(),y+76*r(),1+r()*14,1+r()*4);
      }
    }
    for(let i=0;i<90000;i++){
      c.fillStyle=r()<.5?'#ffc6a521':'#75483222';c.fillRect(w*r(),h*r(),r()*3,2);
    }
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;map.repeat.set(10,10);map.anisotropy=4;
  return map;
}
function ground(k,city){
  const {level,water,style}=city;
  const g=new T.PlaneGeometry(68,72,68,72);
  g.rotateX(-Math.PI/2);
  const pos=g.attributes.position,cols=[];
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),z=pos.getZ(i),dx=Math.min(...roads.map(v=>Math.abs(v-x))),dz=Math.min(...rows.map(v=>Math.abs(v-z)));
    const grade=dx>5 && dz>5?.61:dx>=4||dz>=4?.89:1.05;
    const c=shade(style==='castle'?0xe1e5fc:style==='orbit'?0xfff1fb:0xffead6,grade*(.89+.14*k.random()));
    cols.push(c.r,c.g,c.b);
    const room=city.roomAt(x,z);
    const roomEdge=style==='orbit'&&x>=-19&&x<=-6&&(z>=4&&z<=16||z>=-22&&z<=-9);
    const ceiling=roomEdge?city.rooms[z<0?1:0].y-.048:room?room.y-.026:Infinity;
    const h=Math.min(level(z),ceiling);
    pos.setY(i,h);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(cols,3));g.computeVertexNormals();
  const ground=new T.Mesh(g,new T.MeshStandardMaterial({map:paving(),vertexColors:true,roughness:.68}));
  if(style==='orbit'){
    ground.material.bumpMap=ground.material.map;ground.material.bumpScale=.045;
  }
  ground.receiveShadow=true;k.scene.add(ground);
  // Sunken garden blocks between the three streets. The western side is residential.
  for(const x of [-25,0,25])for(let z=-34;z<34;z++){
    const a=level(z),b=level(z+1);
    for(const s of [-1,1]){
      const line=x+s*3.48;
      k.box(0x885958,line,.014+(a+b)/2,z+.5,.27,.025,Math.hypot(a-b,1),Math.atan(a-b));
      k.box(gold,line,.03+(a+b)/2,z+.5,.065,.018,Math.hypot(a-b,1),Math.atan(a-b));
    }
  }
  for(const x of roads)for(const z of rows){
    const y=level(z)+.042;
    k.hoop(gold,x,y,z,3.13,true,false,true);
    k.hoop(bronze,x,y-.008,z,3.04,true,false,true);
    for(let i=0;i<12;i++){
      const a=TAU*i/12;
      k.box(gold,x+Math.sin(a)*2.84,y,z+Math.cos(a)*2.84,.09,.01,i%3?.24:.53,0,a);
    }
  }
  k.box(0x967368,0,-6,0,67.9,11.94,71.9);
  city.pools=[];
  for(const z of [9.5,-15.5]){
    const y=level(z);
    if(water||style==='bells'){
      k.box(0x98786d,12.5,y-.18,z,13.7,.7,13.7);
      basin(k,city,12.5,y+.2,z,13.3,13.3);
      for(let i=0;i<64;i++){
        const x=6.1+12.4*k.random(),q=z-6.3+12.6*k.random();
        k.box(i%3?0x6bb9bd:0xffefca,x,y+.212,q,.08+.55*k.random(),.008,.025);
        if(style==='lake'&&i%3===1){
          k.pole(0x537955,x,y+.22,q,.29,.04);
          k.dot(0xff9dba,x,y+.32,q,.23,.34,.23);
        }
      }
      if(style==='canal'){
        k.ball(wood,12,y+.32,z,2,1,6);
        k.ball(dark,12,y+.51,z,1.9,.8,5.4);
        for(let i=-1;i<=1;i++)k.box(bronze,12,y+.86,z+i,1.7,.13,.46);
        k.rod(wood,11.4,y+.29,z-2,12.9,y+1.5,z+2,.06);
      }
    }
    for(const side of [-1,1]){
      if(style==='orbit' && side<0)continue;
      const x=side*12.5;
      k.box(city.stone,x,y-1.7,z,14.4,3.4,14.4);
      for(const s of [-1,1]){
        k.box(city.stone,x+6.98*s,y+.18,z,.5,.36,14.3);
        k.box(city.stone,x,y+.18,z+6.98*s,14.3,.36,.5);
      }
    }
  }
  return ground.material;
}

export function lantern(k,x,y,z,size=1){
  k.pole(bronze,x,y+.33*size,z,.19*size,.08*size);
  k.pole(bronze,x,y-.33*size,z,.19*size,.08*size);
  k.pole(lit,x,y,z,.155*size,.64*size,true);
  for(let i=0;i<4;i++)k.pole(dark,x+Math.cos(i*TAU/4)*.14*size,y,z+Math.sin(i*TAU/4)*.14*size,.013*size,.61*size);
  k.put('cone',gold,x,y+.48*size,z,.44*size,.26*size,.44*size);
  k.glow(x,y,z,2.7*size);
}
export function tree(k,city,x,y,z,h,pine=false){
  k.pole(wood,x,y+h*.33,z,.115,h*.66);
  const snow=city.style==='castle';
  if(snow||pine){
    for(let i=0;i<4;i++){
      const w=h*(4-i)*.093;
      k.put('cone',shade(city.leaves,.49+i*.17),x,y+h*(.43+i*.15),z,w,h*.46,w);
      if(snow)k.put('cone',0xe3ddf6,x,y+h*(.49+i*.15),z,w*.73,h*.36,w*.73);
    }
  }else for(let i=0;i<9;i++){
    const a=i*2.4,r=.11*h*Math.sqrt(i/5);
    const tx=x+Math.sin(a)*r,tz=z+Math.cos(a)*r,ty=y+h*(.72+.26*k.random());
    k.rod(wood,x,y+h*.42,z,tx,ty,tz,.067);
    k.dot(shade(i%3?city.leaves:city.flower,.57+k.random()*.53),tx,ty,tz,h*.32,h*.32,h*.33);
    for(let j=0;j<4;j++){
      k.dot(shade(city.flower,.7+k.random()*.5),tx+.5*Math.sin(j*4),ty-h*.115,tz+.6*Math.cos(j*4),.52,.75+k.random(),.56);
    }
  }
}

export function planter(k,city,x,y,z,len=2.8,side=false){
  k.at(x,y,z,side?Math.PI/2:0,()=>{
    k.box(city.stone,0,.24,0,len,.48,.78);
    k.box(gold,0,.39,0,len+.07,.06,.82);
    k.box(city.leaves,0,.46,0,len-.13,.08,.62);
    if(city.style==='orbit'){lavender(k,len);return;}
    for(let i=0;i<len*10;i++){
      const a=(k.random()-.5)*(len-.25),b=(k.random()-.5)*.55,h=.24+k.random()*.42;
      k.dot(i%3?0x416252:0x838961,a,.59,b,.27,h,.25);
      k.dot(shade(i%6?city.flower:0xffe1af,.93+k.random()*.35),a,.57+h*.7,b,.105,.25,.105);
    }
  });
  city.block(x,z,side?.8:len,side?len:.8);
}

export function arch(k,city,x,y,z,r,h,thick=.58,litArch=false){
  const {stone,style}=city;
  for(const s of [-1,1]){
    const px=x+s*r;
    k.box(stone,px,y+h/2,z,thick,h,thick*1.36);
    for(const v of [.18,h-.19]){
      k.box(shade(stone,.83),px,y+v,z,thick*1.42,.33,thick*1.72);
      k.box(gold,px,y+v+.15,z,thick*1.5,.065,thick*1.78);
    }
    if(litArch){
      city.block(px,z,thick*1.4,thick*1.7);
      k.box(lit,px,y+h*.48,z+thick*.69,.042,h*.68,.04,0,0,0,true);
      k.rod(bronze,px,y+h-.15,z,px-s*.68,y+h-.15,z,.04);
      k.pole(bronze,px-s*.68,y+h-.57,z,.022,.8);
      lantern(k,px-s*.68,y+h-1.12,z,.85);
    }
  }
  for(let i=0;i<21;i++){
    const a=Math.PI*(i+.5)/21;
    const width=TAU*r/42;
    k.box(shade(stone,.88+k.random()*.17),x+Math.cos(a)*r,y+h+Math.sin(a)*r,z,
          thick*(i===10?1.43:1),width*1.08,thick*1.35,0,0,a);
    if(litArch){
      const q=r-thick*.43;
      k.box(style==='orbit'?lit:gold,x+Math.cos(a)*q,y+h+Math.sin(a)*q,z+thick*.68,.055,width,.05,0,0,a,true);
    }
  }
}

function facade(k,city,x,y,z,yaw,w,h,spire){
  const {stone,roof,style}=city;
  const fill=shade(stone,.66+k.random()*.38);
  const gothic=['bells','castle'].includes(style);
  k.at(x,y,z,yaw,()=>{
    k.box(fill,0,h/2,0,w,h,6.7);
    k.box(shade(stone,.72),0,.42,0,w+.19,.84,6.84);
    k.box(roof,0,h+.14,0,w+.55,.29,7.25);
    k.box(wood,0,1.23,-3.43,1.55,2.46,.24);
    k.box(roof,0,2.63,-3.85,2.51,.17,1.28);
    for(const side of [-1,1])k.box(gold,side*.76,1.29,-3.58,.08,2.55,.11);
    {
      for(let j=0;j<3;j++){
        const front=3.61;
        k.box(j%2?bronze:dark,(j-1)*.51,1.24,front,.47,2.45,.11);
        if(j===2)k.ball(gold,.42,1.11,front+.09,.11);
      }
      for(let j=0;j<3;j++){
        const a=(j-1)*2.07;
        k.box(roof,a,4.69,-3.39,1.12,1.93,.19);
        k.box(j%2?lit:0x6b4c63,a,4.69,-3.52,.94,1.71,.092,0,0,0,j%2);
        k.box(dark,a,4.69,-3.59,.056,1.71,.054);
      }
    }
    if(spire||gothic){
      k.put('cone',roof,0,h+2.1,0,w*1.35,4.1,w*1.35,0,Math.PI/8);
      k.pole(gold,0,h+4.27,0,.055,1.46);
      k.ball(lit,0,h+5,0,.21,.21,.21,true);
    }else if(style==='garden'||style==='palace'){
      k.ball(roof,0,h+.19,0,w*.9,w*.93,w*.9);
      k.pole(gold,0,h+w*.51,0,.15,1.48);
    }else{
      k.box(roof,0,h+.76,0,w-.94,1.47,5.7);
      k.box(gold,0,h+1.54,0,w-.62,.14,6.1);
    }
    for(let f=0;f<h-2.36;f+=3.2){
      k.box(stone,0,f+2.94,0,w+.3,.18,6.99);
      for(let i=-1;i<=1;i++){
        if(f===0&&i===0)continue;
        const dx=w*.31*i,wy=f+1.64;
        const c=k.random()<.62?0xffcf88:0x432e4d;
        k.box(roof,dx,wy,3.4,1.25,1.97,.18);
        k.box(c,dx,wy,3.51,1.04,1.73,.075,0,0,0,c!==0x432e4d);
        k.ball(c,dx,wy+.83,3.55,1.05,1,.1,c!==0x432e4d);
        k.box(dark,dx,wy+.15,3.61,.069,2.3,.064);
        k.box(dark,dx,wy+.17,3.61,1.12,.058,.075);
        k.box(stone,dx,wy-.92,3.61,1.43,.16,.47);
        if(f===0)k.put('box',city.silk,dx,wy+1.2,4,1.97,.1,1.38,.36);
      }
    }
    for(const s of [-1,1])k.pole(stone,s*(w/2-.15),h/2,3.39,.22,h);
    if(h>5)k.box(gold,0,h-.14,3.36,w+.26,.087,.32);
  });
}

export function skyline(k,city){
  const {level,style,stone,roof}=city;
  const r=k.random;
  if(style==='orbit')valley(k,city);
  else for(let i=0;i<140;i++){
    const a=i*2.4,b=90+90*r(),h=26+r()*51;
    k.put('cone',i%2?0x645783:0x584975,b*Math.sin(a),h/2-26,b*Math.cos(a),45+40*r(),h,40+36*r());
  }
  if(style!=='orbit')for(let i=0;i<310;i++){
    const a=i*2.4,b=48+r()*74,h=3+Math.pow(r(),2)*19,w=2+r()*5;
    const x=b*Math.sin(a),z=b*Math.cos(a);
    k.box(shade(stone,.4+r()*.5),x,h/2-7,z,w,h+14,w);
    k.put('cone',roof,x,h+1.3,z,w*1.39,3.9,w*1.39);
    if(i%4===0){
      k.pole(roof,x,h+4.2,z,.32,5);
      k.pole(lit,x,h+6.7,z,.11,.7,true);
    }
    for(let j=0;j<5;j++)k.box(lit,x-w*.42+j*w*.2,h-1,z+Math.sign(-z)*w*.51,w*.08,.87,.06,0,0,0,true);
  }
  for(let i=-4;i<=4;i++){
    const x=8.1*i;
    if(style!=='orbit')facade(k,city,x,level(-38),-40.5,0,7.9,6.4+r()*4,i%3===1);
    if(i%2)facade(k,city,x,0,40,Math.PI,7.9,6.4,i%3===0);
    facade(k,city,-38,level(x),x,Math.PI/2,7.85,6.4*(i%2?1:2),i%4===0);
  }
  for(const z of [9.5,-15.5]){
    const y=level(z-7);
    if(style==='orbit')continue;
    for(const s of [-1,1])facade(k,city,-12.5+3.25*s,y,z,0,6.45,6.4+r()*3,s>0);
    for(const s of [-1,1]){
      tree(k,city,-8.2,y,z+s*5,4.5+r()*2);
      tree(k,city,-16.8,y,z+s*5,4+r()*2);
      tree(k,city,18,y,z+s*5,4.7,true);
    }
  }
  for(let j=0;j<11;j++){
    const z=-32+6.42*j;
    k.pole(bronze,31.5,level(z)+.65,z,.11,1.36);
    lantern(k,31.5,level(z)+1.65,z,.71);
    if(j<10)k.rod(gold,31.5,level(z)+1.08,z,31.5,level(z+6.42)+1.08,z+6.42,.065);
    if(j%2===1)tree(k,city,31.8,level(z),z,6);
  }
  for(const x of [-25,0,25])for(const z of rows)for(const s of [-1,1]){
    for(const dir of [-1,1]){
      const a=x+s*4.8,b=z+4.76*dir,y=level(b);
      if(x===0&&z===22||style==='orbit'&&x!==0)continue;
      k.pole(dark,a,y+1.39,b,.05,2.84);
      k.pole(bronze,a,y+.27,b,.133,.54);
      lantern(k,a,y+3,b,.82);
      city.block(a,b,.23,.23);
    }
    if(x!==0&&style!=='orbit')planter(k,city,x+s*5.3,level(z),z,3.6,true);
  }
  if(style!=='orbit')for(let j=0;j<12;j++){
    const x=45+Math.sin(j*.31)*5,z=-52+j*9;
    k.at(x,0,z,Math.PI/2,()=>arch(k,city,0,2,0,4.5,2.1,.87,false));
  }
  return ground(k,city);
}
