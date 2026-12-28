import {festival} from './festival.js';
import {halls,belvedere} from './halls.js';
import {drape,climbers,bouquets} from './valley.js';
import * as T from 'three';
import {random} from './plan.js';
import {V,gold,bronze,dark,lit,wood,paint,shade} from './kit.js';
import {arch,lantern,tree,planter} from './streets.js';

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

import {lamp} from './joinery.js';
export function landmarks(k,c){
  if(c.style!=='orbit')return festival(k,c);
  const {level}=c;
  const effects=[];
  halls(k,c);
  {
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
        // Each gate advances the right-hand chimes by an additional half beat.
        const rack={site:0,venue:{light:side===1?0xffbf71:0x8ce6ff}};
        k.rod(bronze,side*3.482,level(z)+3.908,z,side*4.431,level(z)+3.908,z,.054);
        for(let j=0;j<4;j++){
          const x=side*(3.562+.184*j),len=1.217+.274*Math.cos(j+1+i*.673);
          k.pole(gold,x,level(z)+3.903-len/2,z,.049,len);
          lamp(k,rack,j*2+(side===1?i:0),x,level(z)+3.873-len,z,.133,.214,.13);
        }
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
  }
  for(const z of [22,-28]){
    const x=0;
    const y=level(z);
    for(const s of [-1,1]){
      const px=x+s*3.86,pz=z+2.43;
      k.pole(wood,px,y+.42,pz,.089,.81);
      k.pole(bronze,px,y+.84,pz,.66,.1);
      lantern(k,px,y+1.16,pz,.53);
      for(const sign of [-1,1]){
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
  return effects;
}
