import * as T from 'three';
import {paint,wood,gold,bronze,dark,lit,shade} from './kit.js';
import {random} from './plan.js';
import {lantern,tree} from './streets.js';
import {quays} from './quays.js';
import {quarter} from './quarters.js';
import {posts} from './signposts.js';
import {precinct} from './precinct.js';
import {shop,hangPrints} from './printworks.js';
import {skylineBlocks} from './cityscape.js';

function leaves(k){
  const rng=random(475);
  const spray=paint(256,256,ctx=>{
    const stem=(x,y,r,t,level)=>{
      const u=x+Math.sin(t)*r,v=y-Math.cos(t)*r;
      ctx.strokeStyle='#978376';ctx.lineWidth=level*.86;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
      if(level>1){
        for(const a of [-.55,.46,.1])stem(u,v,r*(.63+rng()*.205),t+a+.3*(rng()-.5),level-1);
      }else for(let j=0;j<12;j++){
        const col=141+Math.floor(rng()*110);
        ctx.fillStyle='rgb('+col+','+col+','+col+')';
        ctx.beginPath();ctx.ellipse(u+rng()*37-18,v+rng()*41-20,rng()*5+2,11,rng()*3,0,Math.PI*2);
        ctx.fill();
      }
    };
    stem(128,250,65,-.077,5);
  });
  k.geos.spray=new T.PlaneGeometry(1,1);
  k.spray=new T.MeshLambertMaterial({map:spray,side:T.DoubleSide,alphaTest:.42});
}
function grove(k,c,x,h,z){
  const r=k.random;
  const height=4.25+3*r();
  k.rod(wood,x,h-.6,z,x+.21,h+height*.63,z+.11,.144);
  for(let j=0;j<11;j++){
    const a=j*2.39,radius=r()*1.37+.51,dy=h+height*(.62+.28*r());
    const tx=x+radius*Math.cos(a),tz=z+radius*Math.sin(a);
    k.rod(wood,x+.1,h+.41*height,z,tx,dy,tz,.054);
    for(let n=0;n<5;n++){
      const hue=j%4===0?c.flower:0x546439;
      k.put('spray',shade(hue,.72+r()),tx,dy+.37,tz,2.1,2.62,1,.3+r()*.65,n*1.256+j,.35);
    }
  }
}
function cobbles(c){
  const r=random(c.seed+45);
  const map=paint(1024,1024,(ctx,w)=>{
    ctx.fillStyle='#726061';ctx.fillRect(0,0,w,w);
    for(let j=0;j<16;j++){
      const step=c.band?128:64+(j%2)*64;
      for(let i=-1;i<1024/step;i++){
        const x=i*step+j%3*21,y=j*64,value=56+27*r();
        ctx.beginPath();ctx.roundRect(x+1,y+2,step-2,61,c.band?1:5+8*r());
        ctx.fillStyle='hsl('+(22+15*r())+' 14% '+value+'%)';ctx.fill();
        ctx.lineWidth=2;ctx.strokeStyle='#ffefd055';ctx.stroke();
        for(let n=0;n<50;n++){
          ctx.fillStyle=r()>.4?'#fff6e514':'#4528390f';
          ctx.fillRect(x+step*r(),y+60*r(),r()*19,r()*6);
        }
      }
    }
    const image=ctx.getImageData(0,0,w,w);
    for(let i=0;i<image.data.length;i+=4){
      const n=(r()-.5)*33;
      for(let j=0;j<3;j++)image.data[i+j]+=n;
    }
    ctx.putImageData(image,0,0);
  });
  map.anisotropy=8;map.wrapS=map.wrapT=T.RepeatWrapping;
  return map;
}
function surface(k,c){
  const {width:w,depth:d,top,left,y,road,span,coast,waterline}=c.terrain;
  const geo=new T.PlaneGeometry((w-1)/2,(d-1)/2,w-1,d-1);
  const pos=geo.attributes.position,uv=geo.attributes.uv;
  const color=new Float32Array(w*d*3),tint=new T.Color();
  const base=c.style==='castle'?0xe1edff:c.band?0xb9b4bf:0xffebce;
  const grass=c.style==='castle'?0xe4e1fe:c.net.district==='canyon'?0xae624b:c.band?0x6b695d:0x56643f;
  for(let j=0;j<d;j++)for(let i=0;i<w;i++){
    const l=j*w+i,x=i/2+left,z=j/2+top;
    const cut=coast(x,z)<.78,edge=road[l];
    const h=span[l]&&cut?waterline-1:y[l];
    const rock=edge>2&&Math.abs((y[l+1]||h)-h)>.21;
    tint.set(edge<-.42?base:edge<.21?c.stone:rock?0x796369:grass);
    tint.multiplyScalar((edge>0?.7:1)*(.92+.12*k.random()));
    tint.toArray(color,l*3);
    pos.setXYZ(l,x,h-.024,z);
    uv.setXY(l,x/4.7,z/4.7+h/7);
  }
  geo.setAttribute('color',new T.BufferAttribute(color,3));
  geo.computeVertexNormals();
  const map=cobbles(c);
  const mat=new T.MeshStandardMaterial({vertexColors:true,map,bumpMap:map,bumpScale:.034,roughness:.78});
  // Share the smooth normal field and vertex buffers between tiles. Only
  // their indices and bounding volumes differ, avoiding seams in low light.
  const stride=80,point=new T.Vector3(),index=geo.index.array;
  for(let j=0;j<d-1;j+=stride)for(let i=0;i<w-1;i+=stride){
    const lastI=Math.min(i+stride,w-1),lastJ=Math.min(j+stride,d-1);
    const tile=new T.BufferGeometry(),box=new T.Box3();
    const indices=new index.constructor((lastI-i)*(lastJ-j)*6);
    for(const [name,attribute] of Object.entries(geo.attributes))tile.setAttribute(name,attribute);
    for(let row=j;row<=lastJ;row++){
      for(let col=i;col<=lastI;col++)box.expandByPoint(point.fromBufferAttribute(pos,row*w+col));
      if(row===lastJ)break;
      const offset=row*(w-1)+i;
      indices.set(index.subarray(offset*6,(offset+lastI-i)*6),(row-j)*(lastI-i)*6);
    }
    tile.setIndex(new T.BufferAttribute(indices,1));
    tile.boundingSphere=box.getBoundingSphere(new T.Sphere());
    const mesh=new T.Mesh(tile,mat);
    mesh.receiveShadow=true;
    k.scene.add(mesh);
  }
  return mat;
}

function ridge(k,c){
  const med=c.id==='medieval',snow=c.style==='castle';
  // Multi-layered ridgelines form the end of the valley, beyond both banks.
  for(let ring=0;ring<3;ring++){
    const g=new T.PlaneGeometry(1,1,512,12),p=g.attributes.position;
    for(let i=0;i<=512;i++){
      const a=i/512*Math.PI*2,b=(ring+1)*1.7;
      const top=(c.band?10:19)+(Math.sin(a*7+b)+Math.sin(a*13)+Math.sin(a*27+b))*(med||snow?4.5:2.9)+ring*11+
        Math.cos(a*52+b)*1.32+Math.cos(a*142)*.513+Math.sin(a*191)*.31;
      for(let j=0;j<=12;j++){
        const m=(i===512||i===0?0:k.random()-.5);
        const r=119+ring*25-j*2.8+m*4;
        p.setXYZ(i+j*513,r*Math.sin(a),top*(1-j/12)-j*1.31+m*(j?8.9:1.93),r*Math.cos(a));
      }
    }
    const col=[];
    for(let j=0;j<=12;j++)for(let i=0;i<=512;i++){
      const s=.57+.73*Math.sin(.54+j*.327)+.159*Math.sin(i*.129+j*.64)+.18*k.random();
      col.push(s,s,s*1.081);
    }
    g.setAttribute('color',new T.Float32BufferAttribute(col,3));
    g.computeVertexNormals();
    const ridge=new T.Mesh(g,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,flatShading:true,color:ring?0x645379:0x36324c}));
    ridge.material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 summit;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsummit=position;');
      shader.fragmentShader='varying vec3 summit;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec3 m=summit;
        float t=m.x*.27+m.z*.38;
        float veil=smoothstep(0.,1.,1.-abs(m.y-11.-sin(t)-1.2*cos(t*2.06))/14.);
        diffuseColor.rgb+=vec3(.48,.42,.54)*veil*veil;
        diffuseColor.rgb*=.83+.18*cos(t*2.9+m.y*.4);
      `);
    };
    k.scene.add(ridge);
  }
}

function house(k,c,x,y,z,yaw,w,h){
  const timber=c.id==='medieval'||c.id==='romantic',hip=c.net.district==='bayou',old=!c.band||hip;
  const roof=c.roof,wall=shade(c.stone,.62+.55*k.random()),beam=timber?0x502f32:c.roof;
  k.at(x,y,z,yaw,()=>{
    k.box(0x554b51,0,-8,0,w,16,4.9);
    k.box(wall,0,h/2,0,w,h,4.9);
    k.box(roof,0,h,0,w+.54,.25,5.41);
    if(old){
      const rise=w*(timber?.51:.28);
      for(const s of [-1,1]){
        const slope=Math.atan2(rise,w*.5);
        k.box(roof,s*w*.25,h+rise*.5,0,Math.hypot(w*.5,rise)+.47,.23,5.72,0,0,-s*slope);
        k.rod(beam,0,h+rise,2.67,s*w*.53,h,2.67,.089);
      }
      for(let j=0;j<11;j++)k.box(wall,0,h+rise*(j+.45)/11,0,w*(1-j/11),rise/10,4.88);
      k.box(wall,-w*.26,h+1.37,-.76,.59,3.23,.57);
      k.box(beam,-w*.26,h+2.99,-.76,.78,.21,.76);
    }else{
      k.box(roof,0,h+.54,0,w*.58,1.05,3.91);
      k.box(c.flower,0,h+.14,2.56,w+.25,.07,.24,0,0,0,true);
    }
    for(let j=0;j<h-2;j+=2.91){
      k.box(beam,0,j+.06,0,w+.16,.215,5.04);
      for(const s of [-1,1]){
        if(timber){
          k.box(beam,s*(w*.5-.06),j+1.44,2.51,.16,2.89,.18);
          k.rod(beam,s*(w*.5-.1),j+.08,2.519,s*(w*.5-1.24),j+1.05,2.519,.075);
        }
        for(const a of [-1,1]){
          const u=w*.263*s;
          k.box(beam,u,j+1.62,a*2.485,1.04,1.47,.14);
          k.box(k.random()>.34?lit:0x643843,u,j+1.62,a*2.562,.814,1.25,.03,0,0,0,true);
          k.box(beam,u,j+1.62,a*2.596,.054,1.27,.061);
          k.box(beam,u,j+1.79,a*2.596,.87,.054,.061);
          k.box(roof,u,j+.918,a*2.61,1.19,.113,.37);
        }
      }
    }
    if(timber){
      // Window hoods on the gable ends, iron shutters on the return walls.
      for(const s of [-1,1]){
        for(const t of [-1,1]){
          const z=t*1.21;
          for(let j=1.54;j<h;j+=2.91){
            k.box(beam,s*(w*.5+.043),j,z,.081,1.41,1.07);
            k.box(j>2||t<0?lit:0x5c4c60,s*(w*.5+.096),j,z,.058,1.18,.81,0,0,0,true);
            k.box(beam,s*(w*.5+.153),j,z,.079,1.21,.043);
            k.box(beam,s*(w*.5+.118),j+.05,z,.079,.065,.96);
            k.box(roof,s*(w*.5+.149),j-.71,z,.37,.069,1.22);
          }
        }
        k.box(roof,s*(w*.5+.19),h-.19,0,.202,.14,5.56);
        k.box(beam,0,h+.883,s*2.482,.76,1.27,.09);
        k.box(lit,0,h+.883,s*2.551,.45,.9,.065,0,0,0,true);
      }
    }
    k.box(beam,0,1.1,2.54,1.17,2.2,.18);
    k.box(roof,0,2.31,2.86,1.76,.12,1.18,.26);
    quarter(k,c,w,h);
    shop(k,c,x,z,w,h);
    if(timber)lantern(k,.849,2.02,2.81,.53);
  });
}
function blocks(k,c){
  const {edge,coast}=c.terrain,placed=[];
  const green=['roses','alpine','lilies','forest','allée','cloister'].includes(c.net.district);
  const safe=(x,z,r)=>coast(x,z)>r&&edge(x,z)>r&&placed.every(([u,v,s])=>(x-u)**2+(z-v)**2>(r+s)**2);
  for(const e of c.net.edges){
    if(e.span)continue;
    const a=e.dx/e.len,b=e.dz/e.len;
    for(let d=5;d<e.len-2;d+=5.8+k.random()*3)for(const s of [-1,1]){
      const u=e.a[0]+a*d,v=e.a[1]+b*d,off=e.width+4.1+k.random();
      const x=u-b*s*off,z=v+a*s*off,y=e.grade(d/e.len);
      if(safe(x,z,3.72)&&k.random()>(c.id==='medieval'?.39:green?.68:.19)){
        const h=2.91*(1+Math.floor(k.random()*(c.band?4:2)));
        house(k,c,x,y-.27,z,Math.atan2(s*b,-s*a),5.45,h);
        placed.push([x,z,3.72]);
      }else if(safe(x,z,1.7)){
        const h=c.height(x,z);
        if(c.id==='medieval'||(green&&k.random()<.45))grove(k,c,x,h,z);
        else if(green)tree(k,c,x,h-.35,z,3+k.random()*4,true);else grove(k,c,x,h,z);
        placed.push([x,z,1.6]);
      }
    }
    // Follow the contour rather than placing scenery on a repeating block grid.
    for(let d=3.7;d<e.len;d+=1.25)for(const s of [-1,1]){
      const t=d/e.len,r=e.width+.19;
      const x=e.a[0]+e.dx*t-b*s*r,z=e.a[1]+e.dz*t+a*s*r;
      if(edge(x,z)<.05||coast(x,z)<2.5)continue;
      const y=c.height(x,z);
      if(Math.abs(d%10-3.7)<.1){
        k.pole(dark,x,y+1.32,z,.051,2.87);
        lantern(k,x,y+2.86,z,.76);
      }
      if(green){
        for(let n=0;n<6;n++){
          const q=x+.76*k.random()-.38,p=z+.75*k.random()-.375,h=c.height(q,p);
          k.put('spray',shade(c.leaves,.62+k.random()),q,h+.175,p,.65,.69,1,.261,n*1.36);
          k.put('spray',n%4?c.flower:lit,q,h+.31,p,.34,.48,1,.315,n*1.7);
        }
      }else k.box(c.roof,x,y+.041,z,.35,.124,1.34,0,Math.atan2(a,b));
    }
  }
  if(c.id==='medieval'){
    // Terraced homes step up from the lower quays. Keep the two bridge axes clear.
    for(let j=0;j<250;j++){
      const x=-74+k.random()*140,z=-62+k.random()*115;
      if(!safe(x,z,3.7))continue;
      let best=Infinity,direction=0,floor=0;
      for(const e of c.net.edges){
        const t=Math.max(0,Math.min(1,((x-e.a[0])*e.dx+(z-e.a[1])*e.dz)/(e.len*e.len)));
        const dx=e.a[0]+e.dx*t-x,dz=e.a[1]+e.dz*t-z;
        if(Math.hypot(dx,dz)<best){
          best=Math.hypot(dx,dz);direction=Math.atan2(dx,dz);floor=e.grade(t);
        }
      }
      if(best>20)continue;
      const y=Math.max(-.81,floor-Math.max(0,best-7)*.29);
      house(k,c,x,y,z,direction,4.9,2.91*(k.random()<.51?1:2));
      placed.push([x,z,3.7]);
    }
  }
  const skyline=skylineBlocks(k,c);
  for(let i=0;i<168;i++){
    const x=k.random()*184-92,z=k.random()*184-92;
    if(!safe(x,z,5.4)||Math.hypot(x,z)>108)continue;
    const h=2.5+k.random()**2*(c.band?31:12);
    const y=Math.max(c.height(x,z),0);
    if(c.id==='medieval'&&Math.hypot(x,z)<83){
      house(k,c,x,y-1.5,z,Math.atan2(-x,-z),5.77,2.91*(1+Math.floor(k.random()*3)));
      placed.push([x,z,4]);continue;
    }
    skyline.tower(x,y,z,h,i);
    if(!c.band){
      k.box(c.roof,x,y+h,z,6.56,.52,6.56);
      k.put('cone',c.roof,x,y+h+1.8,z,8.9,4.4,8.9,0,Math.PI/8);
      if(i%5===0){
        k.box(c.stone,x+1.83,y+h+2,z,1.54,6.37,1.54);
        k.put('cone',c.roof,x+1.83,y+h+7,z,2.55,4.33,2.55);
      }
    }
    placed.push([x,z,4]);
  }
  skyline.finish();
}
export function landscape(k,c){
  c.pools=[];
  leaves(k);
  const ground=surface(k,c);
  ridge(k,c);
  blocks(k,c);
  if(c.net.river)quays(k,c);
  precinct(k,c);
  hangPrints(k,c);
  posts(k,c);
  return ground;
}
