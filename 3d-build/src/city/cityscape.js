import * as T from 'three';
import {paint,dark,bronze,shade} from './kit.js';
import {venues} from './venues.js';
import {color} from './joinery.js';
import {random} from './plan.js';

// A continuous row of windows turns each corner of the distant blocks.
// One repeating canvas and a single batch cover all four sides of the city,
// even when the player is downhill staring up at the foundations.
export function skylineBlocks(k,c){
  const {id,band,roof,flower}=c, [base,second,metal,light,ink]=venues[id];
  const is=list=>list.split(' ').includes(id);
  const deco=is('jazz film radio vinyl soul'),screen=is('internet electronic pop tv');
  const game=id==='game',bricks=is('hiphop rock cassette blues');
  const rand=random(813+c.seed);
  const positions=[],tex=[],colors=[],indices=[];
  function masonry(g,w,h){
    const box=(tint,x,y,a,b)=>{g.fillStyle=tint;g.fillRect(x,y,a,b)};
    box(color(base),0,0,w,h);
    box(color(ink)+(screen?'cc':game?'a9':deco?'83':bricks?'6f':'61'),0,0,w,h);
    const glow=color(light);
    const sx=screen?32:bricks?64:80;
    for(let y=0;y<h;y+=144){
      const litFloor=rand()>.58;
      if(bricks||!band){
        for(let j=0;j<12;j++){
          for(let i=-1;i<10;i++){
            box(rand()>.6?'#ffffff0e':'#08051812',(i+(j%2)*.5)*32,y+j*12,31,11);
          }
        }
      }
      box('#19142a77',0,y,w,10);box(color(ink),0,y+139,w,5);
      if(deco||screen||game)box(color(second),0,y+118,w,17);
      if(screen&&rand()>.45)box(glow+'b9',0,y+132,w,3);
      for(let x=0;x<w;x+=sx){
        const on=rand()<(litFloor?.64:.21);
        const pane=on?(rand()>.56?glow:'#ffdfae'):'#251f34';
        const glass=game?32:screen?29:deco?34:36;
        const u=x+(sx-glass)/2,v=y+(game?36:screen?23:31),height=game?50:screen?84:69;
        if(deco){
          box(color(ink),x,y,10,144);
          box(color(metal)+'87',x,y,4,144);
          if(x===80||x===240)box(glow+'ac',x+2,y,2,144);
        }
        box('#171727',u-4,v-4,glass+8,height+9);
        box(pane,u,v,glass,height);
        box('#00001f46',u,v,glass,7+Math.floor(rand()*25));
        if(!game)box('#211729c4',u,v+height*.39,glass,5);
        if(!screen&&!game){
          box(color(ink),u+glass/2-1.5,v,3,height);
          box(color(metal),u-7,v+height+3,glass+14,4);
        }
        if(!band){
          g.beginPath();g.arc(u+glass/2,v,glass/2,Math.PI,Math.PI*2);g.fillStyle=pane;g.fill();
        }
        if(game&&on){
          box(color(ink),u+6,v+21,6,12);box(color(ink),u+20,v+21,6,12);
        }
      }
    }
  }
  function tower(x,y,z,height,n){
    const top=y+height,bottom=y-24,depth=top-bottom;
    const start=rand();
    for(let side=0;side<4;side++){
      const dx=[1,0,-1,0][side],dz=[0,-1,0,1][side];
      const first=positions.length/3,shade=(side%2?.77:.96)*(.8+.27*rand());
      for(const [p,q] of [[0,0],[1,0],[1,1],[0,1]]){
        positions.push(x-3*dz+(p-.5)*6*dx,bottom+depth*q,z+3*dx+(p-.5)*6*dz);
        tex.push(p,Math.floor(start*8)/8+(q-1)*depth/(8*2.83));
        const value=shade*(q?1:.58);colors.push(value,value,value);
      }
      indices.push(first,first+1,first+2,first+2,first+3,first);
    }
    if(!band)return;
    k.box(roof,x,top+.1,z,6.28,.24,6.28);
    if(game){
      // A crenellated skyline echoes the pixel battlements of the arcade.
      for(const s of [-1,1])for(const r of [-2.4,0,2.4]){
        k.box(second,x+r,top+.67,z+s*2.72,1.13,1.01,.76);
        k.box(n%2?flower:0xff71ac,x+r,top+1.21,z+s*2.72,1.13,.116,.79,0,0,0,true);
        if(!r)k.box(second,x+2.72*s,top+.7,z,.76,1,1.15);
      }
      if(n%3===0){
        k.pole(dark,x,top+2.7,z,.071,5.45);
        k.box(flower,x+1,top+4.79,z,2,1.17,.1,0,0,0,true);
        k.box(flower,x+2.32,top+4.23,z,.66,.49,.1,0,0,0,true);
      }
    }else if(deco||screen){
      const steps=1+n%3;
      for(let i=0;i<steps;i++){
        const w=5-i*1.38;
        k.box(shade(second,1.19),x,top+1+i*1.67,z,w,1.78,w);
        k.box(screen?flower:light,x,top+1.59+i*1.67,z,w+.16,.081,w+.16,0,0,0,true);
      }
      if(id==='radio'||id==='tv'||n%4===0){
        const t=top+1.67*steps;
        k.put('cone',metal,x,t+3,z,.35,6,.35);
        k.dot(0xff6077,x,t+6,z,.23,.23,.23,true);
        if(id==='radio')for(let i=0;i<3;i++)k.hoop(light,x,t+3+i*.62,z,1.47-i*.29,true,true,true);
      }
    }else if(n%3!==0){
      // Timber tanks above the walk-ups, vent stacks in the garage district.
      if(id==='hiphop'||id==='blues'){
        k.pole(ink,x,top+.84,z,.92,1.61);
        k.pole(bronze,x,top+2.41,z,1.54,2.56);
        k.put('cone',roof,x,top+4.27,z,3.74,1.39,3.74);
        for(const i of [1.49,3.23])k.hoop(dark,x,top+i,z,1.56,true);
      }else{
        k.box(second,x,top+1,z,3.1,1.86,4.12);
        for(let i=0;i<2;i++)k.pole(i?ink:metal,x+1.7*i-1,top+2.11,z,.34,2.5+i*.9);
      }
    }
  }
  function finish(){
    if(!positions.length)return;
    const map=paint(320,1152,masonry);
    map.wrapT=T.RepeatWrapping;
    map.anisotropy=4;
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(tex,2));
    geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    const blocks=new T.Mesh(geometry,new T.MeshBasicMaterial({map,vertexColors:true}));
    blocks.castShadow=true;
    k.scene.add(blocks);
  }
  return {tower,finish};
}
