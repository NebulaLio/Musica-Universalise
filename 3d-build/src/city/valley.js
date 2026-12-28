import * as T from 'three';
import {shade,wood,bronze} from './kit.js';
import {TAU,random} from './plan.js';

// The terraces end in a country valley to the east. Each ridge is a continuous
// surface behind the preceding one, with a cut across the saddle for the river.
export function valley(k,c){
  // Keep the full number and shading of the lavender blossoms. Their tiny
  // stems do not need the closed 10-sided column used for building supports.
  k.geos.sprig=new T.CylinderGeometry(.46,.5,1,4,1,true);
  k.geos.bud=new T.OctahedronGeometry(.56).rotateY(.54).rotateZ(.28);
  k.geos.wicker=new T.TorusGeometry(1,.032,4,18);
  const rand=random(455);
  const g=new T.PlaneGeometry(356,356,176,176).rotateX(-Math.PI/2);
  const p=g.attributes.position,tint=[];
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i),r=Math.hypot(x,z),a=Math.atan2(z,x);
    const furrow=.8*Math.cos(x*.37+z*.42)+.33*Math.sin(x*1.1+z*.4);
    const y=-10+Math.max(0,r-42)*.19+
      (8*Math.sin(r*.13+3*Math.sin(a*5))+5*Math.sin(x*.22+z*.06)+3*Math.sin(z*.26)+furrow)*Math.min(1,Math.max(0,r-39)/24);
    p.setY(i,y);
    const color=shade(y>9?0x896180:furrow>.44?0xad7677:furrow<-.55?0x745887:0xb18686,.83+.3*rand());
    tint.push(color.r,color.g,color.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(tint,3));g.computeVertexNormals();
  k.scene.add(new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true})));
  // A broken line of hilltop arches across the valley.
  k.at(64,-1,-48,-.97,()=>{
    k.box(0x795069,0,1.5,0,29,5,8);
    for(let i=-3;i<=3;i++){
      k.box(0xbc8678,3.8*i,6.85,0,.78,6.7,1.65);
      if(i===3)break;
      for(let j=0;j<16;j++){
        const a=(j+.5)*Math.PI/16;
        k.box(0xddaa97,3.8*i+1.9+1.9*Math.cos(a),10+1.9*Math.sin(a),0,.8,.47,1.6,0,0,a);
      }
    }
  });
  for(let j=0;j<230;j++){
    const a=rand()*TAU,r=48+rand()*30;
    const x=r*Math.sin(a),z=r*Math.cos(a),h=4+rand()*8;
    if(x>19 && rand()>.25)continue;
    k.pole(0x644456,x,-9,z,.14,20);
    k.ball(shade(0x563956,.71+rand()*.8),x,-1,z,1+rand(),h,1.55);
  }
  // Small cypresses, lavender and fragments of fallen petals at street level.
  for(let i=0;i<1600;i++){
    const z=27-rand()*58,x=(i%2?1:-1)*(2.48+rand()*2.49);
    k.put('bud',i%4?0xc579b1:0xffd295,x,c.level(z)+.015,z,.018+rand()*.055,.014,.055);
  }
  for(let i=-4;i<=4;i++){
    const z=7.4*i;
    k.pole(wood,32.7,c.level(z)+1,z,.15,2.3);
    k.put('hem',0x674f52,32.7,c.level(z)+1.3,z,.38,2.6,.38);
    for(let n=0;n<39;n++){
      const dy=rand()*3.4;
      const w=1.13-dy*.208;
      k.ball(shade(0x4b3c4c,.68+rand()*.84),32.7+w*(rand()-.5),c.level(z)+1.38+dy,z+w*(rand()-.5),w,w*1.5,w*.8);
    }
  }
}

export function lavender(k,len){
  const r=k.random;
  for(let j=0;j<len*33;j++){
    const x=(r()-.5)*(len-.22),z=(r()-.5)*.51,h=.23+.56*r();
    const dx=(r()-.5)*.29,dz=(r()-.5)*.34;
    k.rod(j%2?0x61744a:0x475341,x,.47,z,x+dx,.46+h,z+dz,.008,false,'sprig');
    k.put('bud',j%2?0x596e47:0x81935a,x+dx*.27,.56,z+dz*.27,.065,.32,.086,dz*4,1,-dx*5);
    const col=[0x7f4895,0xa74fbb,0xc172c4,0x8d65ba,0xf4c6e3][j%5];
    for(let n=0;n<4;n++){
      k.put('bud',shade(col,.62+n*.22),x+dx*(1+n*.06),.46+h+n*.045,z+dz*(1+n*.06),.082-n*.013,.087,.066);
    }
  }
}

export function climbers(k,z,y,index){
  const r=k.random;
  for(let j=0;j<45;j++){
    const u=r()*2.25,x=-4.65+u,q=z+.32+r()*.82;
    const h=y+4.45+Math.sqrt(u)*1.72;
    const length=.38+1.69*r()*(1-u*.35);
    const shadeOfLeaf=j%2?0x657043:0x49442d;
    k.rod(shadeOfLeaf,x,h,q,x+.117,h-length,q-.08,.009,false,'sprig');
    for(let i=0;i<6;i++){
      k.put('bud',shade(shadeOfLeaf,.58+r()),x+r()*.3-.15,h-.48*r(),q+r()*.21,.197,.46,.097,r(),i,r()*2-1);
    }
    for(let n=0;n<12;n++){
      const a=n*2.4,w=.17*(1-n/15);
      k.put('bud',shade(n%3?0xb94eaa:0xe190c7,.57+r()*.74),x+.04*Math.sin(a)+n*.008,h-.31-length*n/12,q+.048*Math.cos(a),w,.113,w);
    }
  }
  if(index>0)return;
  for(let i=0;i<8;i++){
    let x=-5.97,q=z+2.7,h=0;
    for(let j=0;j<10;j++){
      const a=-5.85+j*(.11+i*.058),b=h+.71+r()*.38,d=q+(i-2.7)*.095;
      k.rod(wood,x,h,q,a,b,d,.145-j*.012);
      if(j>=4)for(let n=0;n<25;n++){
        k.put('bud',n%4?0x624468:0xc771b6,a+r()-.5,b-r()*.77,d+r()-.5,.26,.22,.26);
      }
      x=a;h=b;q=d;
    }
  }
}

// Baskets of cut lavender along the cafe terraces.
export function bouquets(k,c){
  const r=random(241);
  for(const sign of [-1,1])for(const [x,z,size] of [[3.33,25.93,1],[3.91,26.05,.76],[3.63,17,.87],[4.19,7.4,.91]]){
    const height=c.level(z);
    k.at(sign*x,height,z,0,()=>{
      const radius=size*.294,h=size*.517;
      k.put('hem',0xad6b47,0,h*.5,0,radius*2,h,radius*2,Math.PI);
      for(let j=0;j<12;j++){
        const rad=radius*(.62+j*.036);
        k.put('wicker',j%3?0xa2684c:0xdda76e,0,(j+.5)*h/12,0,rad,rad,rad,Math.PI/2);
      }
      for(let u=0;u<13;u++){
        const a=u*TAU/13,p=Math.sin(a)*radius,q=Math.cos(a)*radius;
        k.rod(0x653326,.61*p,.008,.61*q,p,h,q,.01);
      }
      for(let j=0;j<84;j++){
        const a=r()*TAU,w=radius*Math.sqrt(r()),dx=Math.sin(a)*w,dz=Math.cos(a)*w;
        const top=(.94+.52*r()-w*.8)*size;
        k.rod(j%2?0x466442:0x58774c,dx*.56,h*.72,dz*.56,dx*1.5,top,dz*1.5,.004,false,'sprig');
        k.put('bud',0x626347,dx,h+.092,dz,.061,.41,.044,dz*3,-a,-dx*3);
        for(let n=0;n<6;n++){
          const s=1.43+n*.028;
          k.put('bud',shade([0x8052ae,0xd483cd,0x9d73df,0x994790][j%4],.67+n*.17),dx*s,top+n*.034,dz*s,.061-.005*n,.061,.05);
        }
      }
    });
    c.block(sign*x,z,.52*size,.53*size);
  }
}

// A double-sided catenary of pleated organza. The sewn selvedge follows the folds.
export function drape(k,x,y,z,w,sag,seed){
  const g=new T.PlaneGeometry(1,1,56,16),p=g.attributes.position;
  const colors=[];
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)+.5,v=p.getY(i)+.5,a=u*Math.PI;
    const wave=Math.sin(v*26+u*5+seed);
    const h=y-sag*Math.sin(a)+v*.74+.089*wave+(.67-seed*.104)*Math.cos(a);
    const q=z+v*1.26+wave*.111+Math.sin(u*7)*.39;
    p.setXYZ(i,x+w*(u-.5),h,q);
    const color=shade(v===0||v===1?0xffda9c:seed%4?0xad72b6:0xd999ca,.95+wave*.28);
    colors.push(color.r,color.g,color.b);
  }
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();
  const veil=new T.Mesh(g,new T.MeshLambertMaterial({side:T.DoubleSide,transparent:true,vertexColors:true,opacity:.51,depthWrite:false}));
  veil.receiveShadow=true;k.scene.add(veil);
  for(let s of [-1,1])k.rod(bronze,x+s*w/2,y-.8,z,x+s*w/2,y+1.4,z+1.45,.047);
}

// Triplanar mineral grain shared by stonework, lintels and carved trim.
// World coordinates keep the grain at the same scale across instanced blocks.
export function stoneFinish(k,c){
  const finish={
    medieval:'QUARRY',renaissance:'QUARRY',classical:'QUARRY',modern:'PANEL',
    hiphop:'BRICK',rock:'BRICK',jazz:'BRICK',soul:'OAK',romantic:'OAK',blues:'OAK',
    cassette:'OAK',vinyl:'OAK',radio:'OAK',game:'PANEL',tv:'PANEL',electronic:'PANEL',internet:'PANEL'
  }[c.id];
  if(finish)k.solid.defines={...k.solid.defines,[finish]:1};
  k.solid.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 masonry; varying float stoneWall; varying vec2 course;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n masonry=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz; course=vec2(position.x*length(instanceMatrix[0].xyz)+position.z*length(instanceMatrix[2].xyz),masonry.y); stoneWall=step(1.45,length(instanceMatrix[1].xyz))*step(1.32,max(length(instanceMatrix[0].xyz),length(instanceMatrix[2].xyz)));');
    shader.fragmentShader=`varying vec3 masonry; varying float stoneWall; varying vec2 course;
      float hashStone(vec3 p){
        p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);
      }
      float stoneNoise(vec3 p){
        vec3 a=floor(p),w=fract(p);w=w*w*(3.-2.*w);
        vec3 e=vec3(1,0,0);
        return mix(mix(mix(hashStone(a),hashStone(a+e),w.x),mix(hashStone(a+e.yxz),hashStone(a+e+e.yxz),w.x),w.y),
          mix(mix(hashStone(a+e.zyx),hashStone(a+e+e.zyx),w.x),mix(hashStone(a+e.yxz+e.zyx),hashStone(a+1.),w.x),w.y),w.z);
      }
      `+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 pStone=masonry*vec3(1.7,2.5,1.7);
        float mineral=stoneNoise(pStone)+stoneNoise(pStone*5.2)*.45+stoneNoise(pStone*22.)*.34;
        diffuseColor.rgb*=.69+mineral*.33;
        #if defined(QUARRY) || defined(BRICK)
        if(stoneWall>.5){
          #ifdef BRICK
            vec2 brick=course*vec2(2.8,6.7);
          #else
            vec2 brick=course*vec2(1.36,3.41);
          #endif
          brick.x+=floor(brick.y)*.51;
          brick+=mineral*.03;
          vec2 grout=abs(fract(brick)-.5);
          float seam=smoothstep(.456,.494,max(grout.x,grout.y));
          float weathering=hashStone(vec3(floor(brick),.31));
          float lod=1.-smoothstep(.06,.52,fwidth(brick.y));
          diffuseColor.rgb*=mix(1.,.85+.31*weathering-.34*seam,lod);
        }
        #elif defined(OAK)
        if(stoneWall>.5){
          float panel=course.y*4.3;
          float grain=sin(panel*13.2+mineral*4.+2.*sin(course.x*3.+course.y*12.));
          float seam=smoothstep(.444,.496,abs(fract(panel)-.5));
          float fade=1.-smoothstep(.04,.26,fwidth(panel));
          diffuseColor.rgb*=mix(1.,.93+.18*fract(floor(panel)*.618)+.072*grain-.42*seam,fade);
        }
        #elif defined(PANEL)
        if(stoneWall>.5){
          vec2 tile=course*vec2(.62,1.11);
          vec2 d=abs(fract(tile)-.5);
          float fade=1.-smoothstep(.012,.12,fwidth(tile.y));
          diffuseColor.rgb*=mix(1.,.95+.15*hashStone(vec3(floor(tile),.5))-.48*smoothstep(.481,.499,max(d.x,d.y)),fade);
        }
        #endif
      `);
  };
}
