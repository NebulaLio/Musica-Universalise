// One half-metre height field for meshes, residents, the player and picking.
export function relief(id,net,rooms){
  const {nodes,edges,river}=net;
  const xs=nodes.map(p=>p[0]),zs=nodes.map(p=>p[1]);
  const left=Math.min(...xs)-24,top=Math.min(...zs)-24;
  const width=(Math.max(...xs)-left+24)*2+1,depth=(Math.max(...zs)-top+24)*2+1;
  const size=width*depth;
  const y=new Float32Array(size),road=new Float32Array(size).fill(100);
  const weight=new Float32Array(size),span=new Uint8Array(size);
  const axis=river?.[0]==='x'?0:1;
  const waterline=river?.[3]??-22;
  function coast(x,z){return river?Math.abs((axis?z:x)-river[1])-river[2]:100;}
  function stamp(a,b,h,r,bridge=false){
    const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz;
    const x1=Math.max(0,(Math.min(a[0],b[0])-left-22)*2|0),x2=Math.min(width-1,(Math.max(a[0],b[0])-left+22)*2|0);
    const z1=Math.max(0,(Math.min(a[1],b[1])-top-22)*2|0),z2=Math.min(depth-1,(Math.max(a[1],b[1])-top+22)*2|0);
    for(let j=z1;j<=z2;j++)for(let i=x1;i<=x2;i++){
      const k=j*width+i,x=left+i/2-a[0],z=top+j/2-a[1];
      const t=l?Math.max(0,Math.min(1,(x*dx+z*dz)/l)):0;
      const d=Math.sqrt((x-dx*t)**2+(z-dz*t)**2),g=d-r;
      const w=1/(.2+d*d)**2;
      weight[k]+=w;y[k]+=h(t)*w;
      if(g<road[k])road[k]=g;
      if(bridge&&d<r+.35)span[k]=1;
    }
  }
  for(const e of edges)stamp(e.a,e.b,e.grade,e.width,e.span);
  rooms.forEach((r,i)=>{
    const a=nodes[i],b=[r.x,r.z];
    stamp(a,b,()=>a[2],5.9);stamp(a,a,()=>a[2],6.25);
  });
  const mountain=id==='medieval'||id==='romantic'||id==='game';
  const detail=(x,z)=>Math.sin(.48*x+.23*z)*.32+Math.sin(.16*x-.32*z)*.36+Math.cos(.11*z+.08*x)*.71;
  for(let j=0;j<depth;j++)for(let i=0;i<width;i++){
    const k=j*width+i,x=left+i/2,z=top+j/2,bank=coast(x,z);
    const d=Math.max(0,road[k]),noise=detail(x,z);
    let h=weight[k]?y[k]/weight[k]:0;
    if(road[k]<5)for(const r of rooms){
      if(Math.abs(x-r.x)>14||Math.abs(z-r.z)>14)continue;
      const [u,v]=r.local(x,z);
      const edge=Math.max(Math.abs(u)-r.w/2-.75,-r.d/2-v-.55,v-9.2,Math.hypot(x-nodes[r.site][0],z-nodes[r.site][1])-15);
      if(edge<1)h+=(r.y-h)*Math.min(1,1-edge);
    }
    const slope=mountain?Math.min(1.36,.35+Math.max(0,h-2)*.075):.138;
    h+=Math.min(1,d/3)*noise*(mountain?1.63:.62)-slope*Math.max(0,d-.7);
    if(bank<2.6&&!span[k]){
      const a=Math.min(1,Math.max(0,(2.6-bank)/2.6));
      h+=(waterline-1-h)*a;
      if(bank<1.3)road[k]=Math.max(road[k],1.3-bank);
    }
    if(id==='medieval'&&x>=-5.5&&x<=15.5&&z>=33.5&&z<=37.5){
      h=2;road[k]=Math.min(road[k],-.55);
    }
    y[k]=h;
  }
  function sample(data,x,z){
    const u=(x-left)*2,v=(z-top)*2;
    if(u<0||v<0||u>=width-1||v>=depth-1)return data===road?100:-24;
    const i=u|0,j=v|0,k=i+width*j,a=u-i,b=v-j;
    return (data[k]*(1-a)+data[k+1]*a)*(1-b)+(data[k+width]*(1-a)+data[k+width+1]*a)*b;
  }
  const edge=(x,z)=>sample(road,x,z);
  const height=(x,z)=>sample(y,x,z);
  const bridge=(x,z)=>river&&coast(x,z)<2.75&&sample(span,x,z)>.8;
  const access=(x,z,pad)=>{
    if(river&&coast(x,z)<2.7){
      if(!bridge(x,z))return false;
      return edge(x,z)<-.43-pad;
    }
    return edge(x,z)<-.14-pad;
  };
  return {edge,height,access,bridge,coast,left,top,width,depth,waterline,y,road,span};
}
