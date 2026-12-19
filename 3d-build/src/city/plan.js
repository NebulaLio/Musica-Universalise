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
  function passable(x,z,pad=0){
    if(Math.abs(x)>30.8||z < -33.4||z>32.3)return false;
    // Each street has a continuous promenade through the gardens and over the canal.
    if(!roads.some(c=>Math.abs(x-c)<5.4-pad) && !rows.some(c=>Math.abs(z-c)<5.45-pad))return false;
    return !boxes.some(([cx,cz,w,d])=>Math.abs(x-cx)<w+pad && Math.abs(z-cz)<d+pad);
  }
  return {id,name,stone,roof,silk,leaves,flower,sky,style,rise,water,seed,level,block,passable};
}
export function random(seed){
  let n=(seed+1)*48271;
  return ()=>((n=n*16807%2147483647)/2147483647);
}
export const TAU=Math.PI*2;
