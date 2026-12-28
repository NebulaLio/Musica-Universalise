import {routes} from './routes.js';
const clamp=x=>Math.max(0,Math.min(1,x));
const cache=new Map();

// The seven-gate arcade has a bespoke set of rooms, stairway and collision hull.
const arcade={
  nodes:[[0,27.92],[-1.5,2.92],[0,-22.08],[-25,27.92],[25,2.92],[-25,-22.08],
    [-19.75,20],[-19.75,0],[-19.75,-24],[19.75,20],[19.75,0],[19.75,-24],[0,0],[0,-6],[0,20],[-25,25.5],[0,-24],[-25,-24],[20.5,2.92],[-19.75,25.5]],
  lines:['0 14 1 12 13 2','14 6 19 15 3','6 7 8 17 5','2 16 8','16 11 10 18 4','14 9 10 12','7 12']
};
export const arcadeSites=[[0,22],[0,-3],[0,-28],[-25,22],[25,-3],[-25,-28]];
export const terrace=z=>1.1*(clamp((15-z)/11)+clamp((-10-z)/11));

export function network(id){
  if(cache.has(id))return cache.get(id);
  const orbit=id==='contemporary',spec=orbit?arcade:routes[id];
  const {lines,river,district}=spec;
  const nodes=spec.nodes.map(([x,z,y,side])=>[x,z,orbit?terrace(z):y,side]);
  const edges=[],adj=nodes.map(()=>[]);
  for(const line of lines){
    const ids=line.split(' ').map(Number);
    for(let k=1;k<ids.length;k++){
      const i=ids[k-1],j=ids[k],a=nodes[i],b=nodes[j];
      if(adj[i].some(s=>s.to===j))continue;
      const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      const axis=river?.[0]==='x'?0:1;
      const span=!!river&&(a[axis]-river[1])*(b[axis]-river[1])<0;
      const low=!orbit&&i<6?5:0,high=!orbit&&j<6?5:0;
      const rise=a[2]-b[2];
      const grade=t=>orbit?terrace(a[1]+t*dz):a[2]-rise*clamp((len*t-low)/(len-low-high));
      const width=span?2.22:district==='runway'||district==='allée'?4:district==='alpine'?2.1:2.66;
      const e={a,b,i,j,span,dx,dz,len,grade,width};
      edges.push(e);
      const length=low+high+Math.hypot(len-low-high,rise);
      adj[i].push({to:j,length});adj[j].push({to:i,length});
    }
  }
  // All-pairs shortest walks between the authored junctions, including climbs.
  const paths=nodes.map((_,start)=>{
    const best=nodes.map(()=>({length:Infinity,via:[]}));
    best[start]={length:0,via:[start]};
    const queue=new Set(nodes.keys());
    while(queue.size){
      let u;
      for(const i of queue)if(u===undefined||best[i].length<best[u].length)u=i;
      queue.delete(u);
      for(const {to,length} of adj[u]){
        const total=best[u].length+length;
        if(total<best[to].length)best[to]={length:total,via:[...best[u].via,to]};
      }
    }
    return best;
  });
  const net={nodes,lines,edges,paths,district,river};
  cache.set(id,net);return net;
}

export const distances=id=>network(id).paths.slice(0,6).map(row=>row.slice(0,6).map(p=>Math.round(p.length)));

export function projection(x,z,e){
  const t=clamp(((x-e.a[0])*e.dx+(z-e.a[1])*e.dz)/(e.len*e.len));
  const u=e.a[0]+t*e.dx,v=e.a[1]+t*e.dz;
  return {t,x:u,z:v,d:Math.hypot(x-u,z-v)};
}

// Distances in the guide follow the lane, even if a second stop is nearer
// as the crow flies on the other bank. Connect an arbitrary starting spot
// to the lane via a short local search when leaving a furnished interior.
export function directions(c,p){
  const {edges,nodes,paths}=c.net;
  const clear=([x,z],[u,v])=>{
    const n=Math.ceil(Math.hypot(x-u,z-v)*9);
    for(let i=1;i<=n;i++)if(!c.passable(x+(u-x)*i/n,z+(v-z)*i/n))return false;
    return true;
  };
  const source=[p.x,p.z],join=[];
  let closest=Infinity;
  for(const e of edges){
    const q=projection(...source,e);
    closest=Math.min(q.d,closest);
    join.push({...q,e});
  }
  const entries=[];
  for(const {d,x,z,e} of join.sort((a,b)=>a.d-b.d)){
    if(d>closest+(closest<.05?.05:3.7)&&entries.length)break;
    if(!clear(source,[x,z]))continue;
    for(const i of [e.i,e.j])entries.push({i,path:[source,[x,z],nodes[i]]});
  }
  if(!entries.length){
    const key=(x,z)=>Math.round(x*4)*2048+Math.round(z*4);
    const queue=[source],back=new Map([[key(...source),null]]);
    // Find a line of sight to a junction (not through walls or over water).
    for(let head=0;head<queue.length&&head<14000&&!entries.length;head++){
      const pt=queue[head],[x,z]=pt;
      for(let i=0;i<nodes.length;i++){
        const a=nodes[i];
        if(Math.hypot(a[0]-x,a[1]-z)>15||!clear(pt,a))continue;
        const path=[a];
        for(let q=pt;q;q=back.get(key(...q)))path.push(q);
        path.reverse();
        const short=[source];
        for(let j=0;j<path.length-1;){
          let end=path.length-1;
          while(end>j+1&&!clear(path[j],path[end]))end--;
          short.push(path[end]);j=end;
        }
        entries.push({i,path:short});break;
      }
      for(const q of [[x+.5,z],[x,z+.5],[x-.5,z],[x,z-.5]]){
        if(back.has(key(...q))||!clear(pt,q))continue;
        back.set(key(...q),pt);queue.push(q);
      }
    }
  }
  return nodes.slice(0,6).map((_,end)=>{
    let best={metres:Infinity,way:[]};
    for(const {i,path} of entries){
      const full=[...path,...paths[i][end].via.slice(1).map(j=>nodes[j])];
      const way=full.filter(([x,z],j)=>!j||Math.hypot(x-full[j-1][0],z-full[j-1][1])>.001);
      let metres=0;
      for(let j=1;j<way.length;j++)metres+=distance(c,...way[j-1].slice(0,2),...way[j].slice(0,2));
      if(metres<best.metres)best={metres,way};
    }
    return best;
  });
}
export function distance(c,x,z,u,v){
  const n=Math.ceil(Math.hypot(u-x,v-z)),step=Math.hypot(u-x,v-z)/n;
  let d=0,y=c.height(x,z);
  for(let i=1;i<=n;i++){
    const h=c.height(x+(u-x)*i/n,z+(v-z)*i/n);
    d+=Math.hypot(step,h-y);y=h;
  }
  return d;
}
