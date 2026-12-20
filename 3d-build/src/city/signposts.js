import * as T from 'three';
import {wood,gold,bronze,lit,paint} from './kit.js';
import {lantern} from './streets.js';

// Fingerposts sit outside the clear walking width. Their blades point down the
// first leg of each route and carry the distance from this junction.
export function posts(k,c){
  const {nodes,edges,paths}=c.net;
  const {coast,edge}=c.terrain;
  const plans=[];
  for(let i=6;i<nodes.length;i++){
    const [x,z,h]=nodes[i];
    const next=edges.filter(e=>e.i===i||e.j===i);
    if(next.length<3||coast(x,z)<3)continue;
    const exits=new Set(),arrows=[];
    const choices=paths[i].slice(0,6).map((p,j)=>({...p,j})).sort((a,b)=>a.length-b.length);
    for(const {via,length,j} of choices){
      if(exits.has(via[1]))continue;
      exits.add(via[1]);
      const [u,v]=nodes[via[1]];
      arrows.push({yaw:Math.atan2(z-v,u-x),label:districtFor(c.id,j).name+'  '+Math.round(length)+' m'});
      if(arrows.length===3)break;
    }
    let candidate;
    for(const radius of [4.6,5.6,6.4]){
      for(let n=0;n<32;n++){
        const a=n*Math.PI/16,u=x+radius*Math.sin(a),v=z+radius*Math.cos(a);
        const d=edge(u,v),y=c.height(u,v);
        if(d<.11||d>.94||Math.abs(y-h)>1.1||coast(u,v)<3.6)continue;
        if(c.rooms.some(r=>Math.hypot(r.x-u,r.z-v)<6))continue;
        candidate={x:u,y,z:v,arrows};break;
      }
      if(candidate)break;
    }
    if(candidate)plans.push(candidate);
  }
  if(!plans.length)return;
  const rows=plans.length*3;
  const map=paint(768,rows*96,ctx=>{
    let index=0;
    for(const post of plans){
      for(let n=0;n<3;n++){
        const label=post.arrows[n]?.label,y=index++*96;
        if(!label)continue;
        ctx.fillStyle=c.band?'#192443':'#3c2433';ctx.fillRect(0,y,768,96);
        ctx.strokeStyle='#c8995b';ctx.lineWidth=3;ctx.strokeRect(6,y+6,756,84);
        ctx.font='bold 53px "Microsoft JhengHei", sans-serif';ctx.fillStyle='#ffe6ad';
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,384,y+50);
      }
    }
  });
  map.anisotropy=8;
  const pos=[],uv=[],indices=[];
  plans.forEach(({x,y,z,arrows},i)=>{
    k.pole(wood,x,y+1.32,z,.081,3.62);
    k.pole(bronze,x,y+.22,z,.136,.61);
    lantern(k,x,y+3.38,z,.68);
    arrows.forEach(({yaw},j)=>{
      const h=y+2.85-.353*j;
      k.at(x,h,z,yaw,()=>{
        k.box(wood,1.13,0,0,2.31,.33,.072);
        for(const s of [-1,1])k.box(gold,2.368,.069*s,0,.251,.064,.072,0,0,-s*.68);
      });
      const a=(i*3+j)/rows,b=(i*3+j+1)/rows;
      for(const side of [-1,1]){
        const base=pos.length/3;
        for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
          const dx=1.18+u*side*1.09,dz=side*.042;
          pos.push(x+Math.cos(yaw)*dx+Math.sin(yaw)*dz,h+.15*v,z-Math.sin(yaw)*dx+Math.cos(yaw)*dz);
          uv.push((u+1)*.5,1-(v>0?a:b));
        }
        indices.push(base,base+1,base+2,base,base+2,base+3);
      }
    });
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(indices);
  k.scene.add(new T.Mesh(g,new T.MeshBasicMaterial({map})));
}
