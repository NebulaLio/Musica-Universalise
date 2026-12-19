// Streets, terraces and music stations use the same coordinate system in metres.
export const sites=[[0,22],[0,-3],[0,-28],[-25,22],[25,-3],[-25,-28]];
export const roads=[-25,0,25], rows=[22,-3,-28];
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const profiles={
  medieval:     ['暮鐘山城',0xb99e99,0x403355,0x713a65,0x503d77,0xc49add,0x46345e,'bells',1.6,0,0],
  renaissance:  ['薔薇水庭',0xffd2ab,0xb65f40,0xa44269,0x874454,0xff99ab,0x516b91,'garden',.75,1,1],
  baroque:      ['金潮港',0xefad82,0x563b4d,0x963044,0x444254,0xff9661,0x474988,'canal',.3,2,2],
  classical:    ['日輪宮苑',0xffebcf,0x67818b,0x46758a,0x49684e,0xffedbf,0x4d8dca,'palace',.65,1,3],
  romantic:     ['緋雪王城',0xb2948b,0x513546,0x972639,0x324853,0xffb794,0x675176,'castle',2.4,0,4],
  modern:       ['十二星谷',0xd3c7ad,0x354761,0xb34c38,0x216865,0x94e6ed,0x327db0,'lake',1.3,2,5],
  contemporary: ['暮光環城',0xf3d5c6,0x5a516d,0x945490,0x583979,0xcc83ff,0x65569a,'orbit',1.1,1,6]
};
export function plan(id){
  const [name,stone,roof,silk,leaves,flower,sky,style,rise,water,seed]=profiles[id];
  const level=z=>rise*(clamp((15-z)/11,0,1)+clamp((-10-z)/11,0,1));
  const boxes=[];
  function block(x,z,w,d){boxes.push([x,z,w/2+.26,d/2+.26]);}
  // Ground-floor workshops face south, the two music rooms open onto the arcade.
  const rooms=style!=='orbit'?[]:[
    {x:-12,z:10.15,w:10.1,d:12,site:0,title:'紫藤弦樂廳',side:true},
    {x:-12,z:-15.5,w:10.3,d:12,site:2,title:'暮光琴房',side:true},
    ...sites.slice(3).map(([x,z],i)=>({x,z:z-1,w:9.45,d:8,site:i+3,title:['回環測量所','雲下氣象艙','草坡剪輯室'][i]}))
  ];
  for(const r of rooms){
    r.y=level(r.z);
    r.local=(x,z)=>r.side?[r.z-z,x-r.x]:[x-r.x,z-r.z];
    r.point=(u,v)=>r.side?[r.x+v,r.z-u]:[r.x+u,r.z+v];
  }
  const roomAt=(x,z)=>rooms.find(r=>Math.abs(x-r.x)<(r.side?r.d:r.w)/2&&Math.abs(z-r.z)<(r.side?r.w:r.d)/2);
  const gallery=(x,z)=>style==='orbit'&&Math.hypot(x-13.8,z+10)<4.9;
  const bridge=(x,z)=>style==='orbit'&&x>5.18&&x<13.85&&Math.abs(z+6)<1.1;
  const doors=style==='orbit'?[
    {site:0,name:'紫藤弦樂廳',x:-2.65,z:10.15,yaw:-Math.PI/2},
    {site:2,name:'暮光琴房',x:-2.65,z:-15.5,yaw:-Math.PI/2},
    {site:1,name:'燈塔棧橋',x:2.36,z:-6,yaw:Math.PI/2}
  ]:[];
  function height(x,z){
    if(style!=='orbit')return level(z);
    if(bridge(x,z))return level(-6)+clamp((x-5.2)/5.6,0,1)*2.6;
    if(gallery(x,z))return level(-6)+2.6;
    const room=roomAt(x,z);
    if(room)return room.y;
    if(x>=-6 && x< -5.1 && (Math.abs(z-10.15)<1.6||Math.abs(z+15.5)<1.6)){
      const y=rooms[z<0?1:0].y;
      return y+(level(z)-y)*(x+6)/.9;
    }
    return level(z);
  }
  function passable(x,z,pad=0){
    if(Math.abs(x)>30.8||z < -33.4||z>32.3)return false;
    if(style==='orbit'){
      // A balustrade separates the elevated promenade from the canal path.
      if(x>5.18 && x<19.56 && z< -4.72 && z> -15.4){
        if(bridge(x,z)&&Math.abs(z+6)<.82-pad)return true;
        if(gallery(x,z))return Math.hypot(x-13.8,z+10)<4.58-pad && !boxes.some(([a,b,w,d])=>Math.abs(x-a)<w+pad&&Math.abs(z-b)<d+pad);
        return false;
      }
      for(const room of rooms){
        const [u,v]=room.local(x,z),a=Math.abs(u),b=Math.abs(v);
        if(a>room.w/2+.34+pad||b>room.d/2+1.1)continue;
        if(a<1.19-pad&&v>room.d/2-.65)return true;
        if(b<room.d/2+.34+pad){
          if(a>room.w/2-.43-pad||b>room.d/2-.43-pad)return false;
          return !boxes.some(([cx,cz,w,d])=>Math.abs(x-cx)<w+pad && Math.abs(z-cz)<d+pad);
        }
      }
    }
    // Each street has a continuous promenade through the gardens and over the canal.
    if(!roads.some(c=>Math.abs(x-c)<5.4-pad) && !rows.some(c=>Math.abs(z-c)<5.45-pad))return false;
    return !boxes.some(([cx,cz,w,d])=>Math.abs(x-cx)<w+pad && Math.abs(z-cz)<d+pad);
  }
  return {id,name,stone,roof,silk,leaves,flower,sky,style,rise,water,seed,level,block,passable,height,rooms,roomAt,gallery,bridge,doors};
}
export function random(seed){
  let n=(seed+1)*48271;
  return ()=>((n=n*16807%2147483647)/2147483647);
}
export const TAU=Math.PI*2;
