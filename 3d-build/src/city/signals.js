import * as T from 'three';
import {Kit,gold,bronze,dark,lit,wood} from './kit.js';
import {sites,TAU} from './plan.js';

// A pair of travelling lights follows the same delay as the two ostinati.
export function signals(scene,c,beat){
  const lights=[];
  let ship;
  const beacons=[];
  if(c.style==='orbit'){
    for(let i=0;i<7;i++)for(const side of [-1,1]){
      const ball=new T.Mesh(new T.IcosahedronGeometry(.155,1),
        new T.MeshBasicMaterial({color:side===-1?0xffd18a:0xb0fffa}));
      const z=22-i*3.37;
      ball.position.set(4.24*side,c.level(z)+1.7,z);
      scene.add(ball);
      lights.push(ball);
    }
    ship=new T.Group();
    const k=new Kit(ship,12);
    k.ball(0xedb479,0,0,0,10,3.6,3.65);
    for(let j=-3;j<=3;j++){
      const radius=1.81*Math.sqrt(1-j*j/25);
      k.put('hoop',bronze,j,0,0,radius,radius,radius,0,Math.PI/2);
    }
    k.box(wood,0,-2.59,0,3.72,.84,1.12);
    for(const s of [-1,1]){
      k.rod(dark,s*2.6,-1,0,s*1.61,-2.54,0,.06);
      for(let j=-2;j<=2;j++)k.box(lit,j*.61,-2.5,s*.57,.38,.31,.04,0,0,0,true);
      k.box(0x9c4550,4.36,s*1.04,0,2.01,1.46,.18,0,0,s*.44);
    }
    for(const side of [-1,1]){
      const lamp=new T.Mesh(new T.SphereGeometry(.17,10,8),new T.MeshBasicMaterial({color:side<0?0xff6041:0x84fff1}));
      lamp.position.set(side*5,0,0);
      beacons.push(lamp);ship.add(lamp);
    }
    k.finish();
    ship.children.forEach(o=>o.castShadow=false);
    scene.add(ship);
  }
  // The expanding sound front marks the resident who answered, not the camera.
  const front=new T.Mesh(new T.RingGeometry(.95,1,64),new T.MeshBasicMaterial({
    color:0xffdf90,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide
  }));
  scene.add(front);front.rotation.x=-Math.PI/2;
  return (time,clock,phase,pulse,i,leads,reduced)=>{
    if(ship){
      ship.position.set(9+Math.sin(time*.064)*18,15+.81*Math.cos(time*.35),-26+4*Math.cos(time*.064));
      ship.rotation.y=Math.sin(time*.064)*.36;
      if(i===1)ship.position.y-=pulse*2;
      for(const b of beacons)b.scale.setScalar(i===1?1+pulse*(2+Math.sin(time*9)):1);
      lights.forEach((obj,j)=>{
        const when=clock/beat-Math.floor(j/2)-(j%2?phase*2/7:0);
        const turn=(when%4+4)%4;
        obj.scale.setScalar(reduced?1:.51+Math.exp(-turn*2.5)*1.72);
      });
    }
    front.visible=pulse>0&&!reduced;
    if(front.visible){
      const {x,z}=leads[i];
      front.position.set(x,c.level(z)+.093,z);
      front.scale.setScalar(.52+((1-pulse)*14)%4);
      front.material.opacity=.79*pulse;
    }
  };
}
