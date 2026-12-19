import {festival} from './festival.js';
import {halls,belvedere} from './halls.js';
import {drape,climbers,bouquets} from './valley.js';
import {workshop} from './workshops.js';
import {lotus} from './water.js';
import {hall} from './square.js';
import * as T from 'three';
import {TAU,sites,rows,random} from './plan.js';
import {V,gold,bronze,dark,lit,wood,paint,shade} from './kit.js';
import {arch,lantern,tree,planter} from './streets.js';

function instrument(k,id){
  if(id==='piano'){
    k.box(dark,0,1,-.26,2.14,.5,1.48);
    for(const x of [-.87,.87])for(const z of [-.85,.38])k.pole(wood,x,.46,z,.061,.91);
    k.box(dark,0,1.68,-.32,2.14,.096,1.44,-.51);
    k.rod(gold,.91,1.17,.15,.91,2.02,.27,.03);
    for(let i=0;i<35;i++){
      const x=i*.057-.98;
      k.box(0xffebca,x,1.06,.61,.055,.08,.39);
      if(i%7!==2 && i%7!==6)k.box(dark,x+.03,1.128,.55,.032,.056,.19);
    }
  }else if(id==='bell'){
    k.put('hem',bronze,0,2.74,0,1.4,1.26,1.4);
    k.ball(gold,0,3.3,0,.87,.74,.87);
    k.hoop(gold,0,2.16,0,.71,true);
    k.pole(gold,0,2.16,0,.1,.42);
    k.ball(bronze,0,1.95,0,.27);
    k.pole(wood,0,3.92,0,.05,.92);
  }else if(id==='organ'){
    for(let i=-10;i<=10;i++){
      const h=3+Math.abs(i)*.29+.5*Math.cos(i);
      const x=i*.31;
      k.pole(gold,x,h/2,0,.14,h);
      k.pole(bronze,x,.92,0,.153,.22);
      k.pole(lit,x,h-.17,0,.143,.14,true);
    }
    k.box(wood,0,.4,0,7,.8,1.1);
  }else if(id==='drum'){
    k.pole(wood,0,.61,0,.67,1.22);
    k.pole(0xffe8b0,0,1.23,0,.71,.08);
    for(let j=0;j<14;j++)k.rod(gold,.67*Math.cos(.45*j),.14,.67*Math.sin(.45*j),.67*Math.cos(.45*j+.29),1.18,.67*Math.sin(.45*j+.29),.023);
  }else if(id==='scope'){
    k.rod(dark,-.73,1.21,0,1,2.24,0,.27);
    k.rod(gold,.68,2.05,0,1.16,2.34,0,.31);
    for(let i=0;i<3;i++)k.rod(bronze,0,1.66,0,Math.cos(i*2)*.74,0,Math.sin(i*2)*.74,.056);
  }
}

function banner(k,c,x,y,z,x2,y2,z2,drop,w){
  const sign=Math.sign(x2-x);
  let last;
  for(let j=0;j<=24;j++){
    const f=j/24,a=x+(x2-x)*f,b=y+(y2-y)*f-drop*Math.sin(f*Math.PI),q=z+(z2-z)*f;
    if(j){
      const [px,py,pz]=last;
      k.rod(gold,px,py,pz,a,b,q,.023);
      if(w){
        const angle=Math.atan2(b-py,Math.abs(a-px));
        k.box(shade(c,.84+.18*Math.sin(j)),(px+a)/2,(py+b)/2-.049,(pz+q)/2,
             Math.hypot(b-py,a-px)*1.09,.065,w,0,0,sign*angle);
      }
      if(j%4===0){
        k.ball(lit,a,b-.14,q,.116,.17,.116,true);
        k.glow(a,b-.14,q,.94);
      }
    }
    last=[a,b,q];
  }
}

function tower(k,city,x,y,z){
  const {stone,roof}=city;
  const base=0;
  k.at(x,y,z,0,()=>{
    k.pole(stone,0,base,0,4.72,.65);
    k.pole(roof,0,base+.39,0,4.9,.21);
    for(let i=0;i<32;i++){
      const a=i*TAU/32;
      k.pole(gold,4.61*Math.cos(a),base+1,4.61*Math.sin(a),.043,1.24);
      if(i%4===0)lantern(k,4.61*Math.cos(a),base+1.85,4.61*Math.sin(a),.67);
    }
    k.hoop(gold,0,base+1.5,0,4.63,true,false,true);
    k.put('hem',stone,0,base+3.1,0,4.95,6.14,4.95);
    for(let j=0;j<10;j++){
      k.at(0,base,0,TAU*j/10,()=>{
        k.rod(roof,0,.3,2.53,0,6.2,1.63,.18);
        k.rod(lit,0,.3,2.51,0,6.2,1.64,.069,true);
        k.pole(dark,1.51,7,0,.065,2);
      });
    }
    k.pole(roof,0,base+6,0,2.67,.36);
    k.pole(lit,0,base+7,0,1.32,2,true);
    k.glow(.2,base+7,1.53,9);
    k.put('cone',roof,0,base+8.88,0,4.51,2.34,4.51);
    k.pole(gold,0,base+10.24,0,.07,2.28);
    k.ball(lit,0,base+11.37,0,.26,.26,.26,true);
  });
  city.block(x,z,8.5,8.5);
  const beam=new T.Mesh(new T.ConeGeometry(2.4,22,24,1,true),
    new T.MeshBasicMaterial({color:0xffd77b,transparent:true,opacity:.125,depthWrite:false,blending:T.AdditiveBlending}));
  beam.rotation.z=Math.PI/2;beam.position.x=11;
  const arm=new T.Group();arm.add(beam);arm.position.set(x,y+base+7,z);k.scene.add(arm);
  return (time,pulse)=>{arm.rotation.y=time*.32;beam.material.opacity=.12+.32*pulse;};
}

function screen(k,city,x,y,z){
  k.box(dark,x,y+3.58,z,11.31,6.02,.47);
  for(const s of [-1,1]){
    k.box(wood,x+s*5.69,y+3.48,z,.22,7.08,.77);
    k.rod(gold,x+5.69*s,y+6.9,z,x+7.32*s,y,z+1.48,.075);
    lantern(k,x+s*5.65,y+6.94,z,.84);
  }
  // Project the sky, solar disc and ridges separately, so the sun can set
  // behind the hills in response to the projectionist and the film editor.
  const sky=paint(2048,1024,c=>{
    c.scale(2,2);
    const w=1024,h=512;
    const gradient=c.createLinearGradient(0,0,0,h);
    ['#2f255c','#ab6bb0','#ffb77f','#321d56'].forEach((x,i)=>gradient.addColorStop(i/3,x));
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    c.fillStyle='#fff2b6';
    const rand=random(29);
    for(let i=0;i<270;i++)c.fillRect(w*rand(),264*rand(),1+rand()*2,2);
  });
  const hills=paint(2048,1024,c=>{
    c.scale(2,2);
    const w=1024,h=512,rand=random(85);
    for(let j=0;j<4;j++){
      c.fillStyle=['#bd759d','#9362a0','#463879','#271747'][j];
      c.beginPath();c.moveTo(0,h);
      for(let i=0;i<=w;i+=4)c.lineTo(i,274+j*55+Math.sin(i*.009+j)*56+Math.sin(i*.032+j)*11+6*rand());
      c.lineTo(w,h);c.fill();
    }
    c.strokeStyle='#fffbe388';c.lineWidth=3;
    for(let j=0;j<6;j++){
      c.beginPath();for(let i=0;i<=w;i+=3)c.lineTo(i,292+j*9+Math.sin(i*.015+j*.3)*38);
      c.stroke();
    }
  });
  function layer(map,d){
    const plane=new T.Mesh(new T.PlaneGeometry(10.91,5.62),new T.MeshBasicMaterial({map,alphaTest:.24}));
    plane.position.set(x,y+3.58,z+d);k.scene.add(plane);
    return plane;
  }
  const film=layer(sky,.25);
  const sun=new T.Mesh(new T.CircleGeometry(1.06,80),new T.MeshBasicMaterial({color:0xffefb6}));
  k.scene.add(sun);
  const ridge=layer(hills,.31);
  city.block(x,z,12,1.2);
  return (time,pulse,action)=>{
    const cut=action===2?1:action===5?-1:0;
    const drift= Math.sin(.22*time)*.42-cut*Math.sin(pulse*Math.PI)*1.49;
    sun.position.set(x+1.04+Math.sin(time*.16)*.59,y+3.61+drift,z+.28);
    film.material.color.setHSL(.85+.21*drift,.6,.82+.11*drift);
    ridge.material.color.setScalar(.83+drift*.18);
  };
}

function kiosk(k,c,x,y,z,i){
  const w=7,material=i===4?c.roof:c.silk;
  for(const s of [-1,1])for(const dir of [-1,1]){
    k.pole(bronze,x+3.45*s,y+2.22,z+dir*1.96,.089,4.5);
    if(dir>0)lantern(k,x+3.46*s,y+3.52,z+2.1,1);
    c.block(x+3.45*s,z+dir*1.96,.24,.24);
  }
  for(let j=0;j<14;j++){
    const dx=j*.55-3.58,a=Math.atan2(dx,7);
    k.box(j%2?material:shade(material,1.32),x+dx,y+4.86-dx*dx*.05,z,.58,.18,4.8,0,0,-a);
    k.dot(j%2?gold:material,x+dx,y+4.72-dx*dx*.05,z+2.32,.57,.51,.22);
  }
  const top=y+.98;
  k.box(wood,x,top,z,w-.95,.15,1.28);
  for(const s of [-1,1])k.box(bronze,x+s*2.76,y+.47,z,.16,.96,1.16);
  k.box(gold,x,y+.95,z+.65,6.17,.061,.06);
  c.block(x,z,6.11,1.3);
  for(let n=0;n<12;n++){
    const bx=x+2.34-k.random()*.16;
    k.box(n%2?c.silk:0xfbe7bd,bx,top+.11+.073*n,z,.57,.068,.39,0,k.random()-.5);
  }
  k.box(0xf3ddb6,x-.18,top+.12,z+.22,1.26,.04,.72,0,-.11);
  lantern(k,x-2.28,top+.51,z+.24,.87);
  k.at(x,top+.08,z,0,()=>workshop(k,c,i,instrument));
}

function stage(k,c,x,y,z,id){
  const style=c.style;
  const curtain=style==='canal'||style==='castle';
  k.box(c.roof,x,y+.19,z,11.7,.41,4.92);
  if(z!==0)c.block(x,z,11.7,4.95);
  for(let j=0;j<3;j++)k.box(j%2?c.stone:gold,x,y+.067+j*.122,z+3.22-.3*j,6,.13,.55);
  for(let i=-2;i<=2;i++){
    const dx=x+i*2.6;
    k.pole(c.stone,dx,y+3,z-1.7,.26,6);
    k.pole(gold,dx,y+5.63,z-1.7,.36,.25);
    if(i!==2)arch(k,c,dx+1.3,y+3,z-1.7,1.3,1.7,.22);
  }
  k.box(c.stone,x,y+6.41,z-1.6,11.8,.41,1.1);
  if(style==='palace'||style==='garden'||style==='lake'){
    k.ball(c.roof,x,y+6.61,z-1.5,9.74,6.41,7);
    k.pole(gold,x,y+10.02,z-1.5,.21,1.8);
  }
  for(const s of [-1,1]){
    if(curtain)for(let j=0;j<8;j++){
      k.pole(shade(c.silk,.55+.5*(j%2)),x+s*(5.37-j*.245),y+3.46,z+.44,.26,6.23);
      k.pole(gold,x+s*(5.37-j*.245),y+2.37,z+.44,.27,.16);
    }
    k.pole(c.stone,x+s*5.52,y+2.51,z+1.74,.29,5.05);
    lantern(k,x+s*5.52,y+5.2,z+1.74);
  }
  k.at(x,y+.4,z+.36,0,()=>instrument(k,id));
}

export function landmarks(k,c){
  if(c.band)return festival(k,c);
  const {level,style,stone}=c,r=k.random;
  const effects=[];
  if(style==='orbit')halls(k,c);
  else for(let i=0;i<3;i++){
    const [x,z]=sites[i+3];
    kiosk(k,c,x,level(z),z-2.8,i+3);
  }
  if(style==='orbit'){
    bouquets(k,c);
    // A seven-beat arcade, then an observatory hovering above the canal.
    for(let i=0;i<7;i++){
      const z=22-i*3.37;
      arch(k,c,0,level(z),z,4.64,4.05,.66,true);
      if(!(i%2)){
        for(const s of [-1,1])if(s>0||i!==4)planter(k,c,s*4.66,level(z),z+1.61,2.1,true);
        drape(k,0,level(z)+6.33,z,9.35,1.52,i);
      }
      for(const side of [-1,1]){
        k.pole(bronze,side*4.26,level(z)+1.55,z,.105,.087);
        k.rod(gold,side*4.28,level(z)+1.53,z,side*4.51,level(z)+1.32,z,.029);
        k.hoop(gold,side*4.24,level(z)+1.7,z,.209);
      }
      climbers(k,z,level(z),i);
    }
    k.box(wood,-2.2,level(-28)+.43,-27.54,.51,.117,.45);
    for(const s of [-1,1])k.pole(bronze,-2.2+s*.193,level(-28)+.21,-27.54,.051,.44);
    c.block(-2.2,-27.54,.53,.47);
    k.box(wood,-2.8,.43,18.37,.51,.117,.45);
    for(const s of [-1,1])k.pole(bronze,-2.8+s*.193,.21,18.37,.051,.44);
    c.block(-2.8,18.37,.53,.47);
    effects.push([1,belvedere(k,c)]);
    effects.push([2,screen(k,c,0,level(-28),-33)]);
    for(const side of [-1,1]){
      banner(k,c.silk,side*5.62,level(-28)+6.85,-32.78,side*12,level(-28)+3.87,-31,1.33,2.45);
      tree(k,c,7*side,level(-28),-31,5.83);
      planter(k,c,4.81*side,level(-28),-30,2.55,true);
    }
    for(let i=0;i<2;i++){
      k.box(wood,0,level(-28)+.38,-30.6+i*1.12,4.64,.16,.57);
      for(const s of [-1,1])k.box(dark,1.99*s,level(-28)+.19,-30.6+i*1.12,.18,.4,.41);
      c.block(0,-30.6+i*1.12,4.6,.57);
    }

    for(const s of [-1,1]){
      planter(k,c,s*5.55,0,25.1,3.4,true);
    }
  }else{
    if(style!=='lake')hall(k,c,stage,instrument);else lotus(k,c);
    if(style==='bells'||style==='garden'||style==='palace'){
      for(let i=0;i<3;i++){
        const z=15-i*4.56;
        arch(k,c,0,level(z),z,4.94,3.85,.58,true);
        for(const s of [-1,1]){
          if(style==='bells'&&i>0)k.at(s*3.4,level(z),z,0,()=>instrument(k,'bell'));
          else tree(k,c,s*5.53,level(z),z+2.5,4.91,style==='palace');
        }
      }
      if(style==='bells'){
        for(const s of [-1,1])k.at(s*2.6,level(-3),-3.6,0,()=>{instrument(k,'bell');k.rod(wood,0,4.3,0,-s*2.58,4.3,0,.1);});
        arch(k,c,0,level(-3),-3.6,3.66,3.17,.57,true);
      }
      if(style==='garden')for(let i=0;i<22;i++){
        const a=i*TAU/22;tree(k,c,7.1+Math.cos(a)*3.53,level(-3),-3+Math.sin(a)*4.71,3.4+r());
      }
      if(style==='palace')k.at(2.4,level(-3),-4,-.31,()=>instrument(k,'piano'));
      stage(k,c,0,level(-28),-32,style==='bells'?'organ':'piano');
    }else if(style==='canal'||style==='castle'){

      if(style==='canal')stage(k,c,0,level(-28),-32,'organ');
      else{
        for(const s of [-1,1]){
          k.pole(stone,5*s,level(-28)+6,-32,2.56,12);
          k.put('cone',c.roof,5*s,level(-28)+14.85,-32,6.5,7,6.5);
          for(let j=1;j<11;j+=3)k.box(lit,5*s,level(-28)+j,-29.44,.67,2,.12,0,0,0,true);
        }
        arch(k,c,0,level(-28),-32,3.08,5,.97,true);
      }
      effects.push([1,tower(k,c,9,level(-3),-5)]);
    }else{
      stage(k,c,0,level(-28),-32,'scope');
      for(const s of [-1,1])for(let i=0;i<4;i++){
        const x=s*(3.37+(i%2)*.83),z=-3-i*1.31;
        k.at(x,level(z),z,0,()=>instrument(k,'drum'));c.block(x,z,1.3,1.3);
      }
      for(let i=-4;i<=4;i++){
        const x=i*1.24+12.51;
        k.box(c.silk,x,.6+Math.cos(.3*i),9.5,1.26,.24,2.4,0,0,-Math.sin(i*.3)*.24);
        k.pole(c.silk,x,1+Math.cos(.3*i),10.5,.067,.86);
      }
    }
    for(const s of [-1,1]){
      if(s===1)tree(k,c,s*5.3,0,25,6.2);
      if(style!=='lake')planter(k,c,s*4.9,0,22,3.1,true);
    }
  }
  for(let i=0;i<9;i++){
    const [x,z]=[roadsX(i),rows[Math.floor(i/3)]];
    const y=level(z);
    if(style==='orbit'&&i!==1&&i!==7)continue;
    if(style!=='orbit')banner(k,c.silk,x-6,y+5.31,z+4.8,x+6,y+4.56,z+4.8,1.63,0);
    if(i!==4 && (i!==1||style==='orbit'))for(const s of [-1,1]){
      const px=x+s*3.86,pz=z+2.43;
      k.pole(wood,px,y+.42,pz,.089,.81);
      k.pole(bronze,px,y+.84,pz,.66,.1);
      lantern(k,px,y+1.16,pz,.53);
      if(style==='orbit')for(const sign of [-1,1]){
        k.pole(0xfce4cc,px+.2*sign,y+.911,pz+.322*sign,.109,.022);
        k.pole(0xb58f79,px+.2*sign,y+.97,pz+.322*sign,.068,.119);
        k.pole(0x593223,px+.2*sign,y+1.032,pz+.322*sign,.061,.006);
        k.hoop(bronze,px+.276*sign,y+.982,pz+.322*sign,.038);
      }
      for(let j=-1;j<=1;j+=2){
        k.pole(wood,px,y+.24,pz+.93*j,.35,.47);
        k.pole(c.silk,px,y+.48,pz+.93*j,.39,.095);
      }
      c.block(px,pz,1.32,2.38);
    }
  }
  if(style!=='orbit')for(const z of [22,-3,-28]){
    for(const x of [-12,12]){
      const y=level(z);
      for(const s of [-1,1]){
        for(const dir of [-1,1])k.pole(bronze,x+dir*4.62,y+1.27,z+s*4,.04,2.61);
        banner(k,c.silk,x-4.6,y+2.6,z+s*4,x+4.6,y+2.6,z+s*4,1.17,0);
      }
    }
  }
  return effects;
}
function roadsX(i){return [-25,0,25][i%3];}
