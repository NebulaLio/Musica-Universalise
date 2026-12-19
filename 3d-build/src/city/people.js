import {poses} from './band.js';
import {cast} from './players.js';
import {keyboard} from './chamber.js';
import {tailoring,resident} from './tailor.js';
import {Kit,bronze,dark,wood,lit,gold,shade} from './kit.js';
import {random,sites,TAU,clamp} from './plan.js';

const hair=[0x352225,0x271d29,0xad6d40,0x49272a,0x211c28,0xc59155,0x4d3534];
const skin=[0xe2aa7e,0xaa6243,0xffcca3,0xf6bd93,0x874e39];
const linen=[0xede3d7,0xefb455,0xc48784,0x538888,0xbca5be,0xbfc9d8,0x9c4b51,0x444566];

// Y is up. Actors face local +Z. Boots swing in opposition to the shoulders.
function person(k,c,actor,t,wet,playing){
  const {i,x,z,yaw,pose,pace,step:s}=actor;
  const face=skin[i%5],locks=hair[i%7],jacket=pose==='lead'?(c.seed===0?0x735951:c.silk):i%3?linen[i%8]:c.silk;
  const long=i%3===1||c.seed===0, trousers=[dark,0x534052,0x3b394d,0x675862][i%4];
  const bounce=Math.abs(Math.sin(s))*.04*pace,breath=.012*Math.cos(t*1.9+i);
  const chest=.014+bounce+breath;
  const stroke=Math.sin(t*(playing?5.8:2.8)+i);
  const hat=i%4===1||i%6===3;
  const musician=pose==='cello'||pose==='bow';
  const seated=pose==='sit'||pose==='cello';
  const shift=seated?-.41:0;
  const y=c.level(z);
  k.at(x,y,z,yaw,()=>{
    // Elliptical contact shade, also visible without dynamic shadows.
    k.ball(0x765960,0,.018,.02,.69,.025,.44);
    for(const sign of [-1,1]){
      const a=Math.sin(s)*.36*pace*sign;
      const foot=seated?.48:a;
      const lift=seated?.06:.067+Math.max(0,sign*Math.cos(s))*.113*pace;
      const rx=sign*.119,kn=seated?.47:foot*.49+.073;
      k.rod(trousers,rx,.88+shift+bounce,0,rx,.49,kn,.105);
      k.rod(trousers,rx,.51,kn,rx,lift,foot,.081);
      k.ball(0x34202b,rx,lift,foot+.043,.18,.144,.298);
      k.pole(wood,rx,lift+.1,foot,.083,.13);
    }
    k.at(0,chest+shift,0,0,()=>{
      if(long&&!seated)k.put('hem',shade(jacket,.76),0,.633,0,.75,.82,.63);
      k.ball(jacket,0,1.04,0,.48,.49,.32);
      k.put('hem',jacket,0,1.228,0,.55,.404,.416,Math.PI);
      k.ball(jacket,0,1.399,0,.55,.157,.35);
      k.pole(c.seed===0?bronze:trousers,0,1.01,0,.238,.083);
      k.box(gold,0,1.016,.22,.088,.069,.036);
      k.pole(face,0,1.488,0,.081,.172);
      k.ball(face,0,1.64,.024,.31,.381,.312);
      k.ball(locks,0,1.714,-.026,.357,.32,.34);
      k.ball(locks,0,1.763,.067,.327,.151,.23);
      if(long||hat)k.ball(locks,0,1.58,-.16,.292,.366,.221);
      for(const sign of [-1,1]){
        k.dot(locks,.146*sign,1.69,.032,.065,.174,.118);
        k.ball(face,.141*sign,1.62,.025,.062,.083,.07);
        k.dot(0x39282a,.063*sign,1.644,.166,.028,.034,.018);
      }
      k.dot(face,0,1.607,.173,.042,.054,.049);
      k.ball(0x9c5240,0,1.565,.156,.066,.015,.016);
      for(const sign of [-1,1]){
        k.dot(0xffc2a1,sign*.092,1.607,.138,.036,.016,.024);
        k.ball(locks,sign*.062,1.679,.16,.061,.012,.021);
        if(i%2)k.ball(locks,.118*sign,1.706,.101,.099,.152,.076);
      }
      if(!long && pose!=='walk'){
        for(let j=0;j<3;j++)k.dot(gold,0,1.1+.098*j,.197,.026);
      }
      if(hat){
        k.pole(0xe5b676,0,1.796,0,.315,.031);
        k.put('hem',0xffd390,0,1.865,0,.38,.174,.38);
        k.pole(c.silk,0,1.828,0,.197,.052);
      }
      k.pole(i%2?c.silk:0xf7dea6,0,1.445,0,.174,.071);
      if(pose==='walk'){
        k.box(wood,0,1.145,-.192,.343,.398,.183);
        k.box(bronze,0,1.23,-.277,.345,.148,.09);
        k.box(gold,0,1.16,-.332,.051,.069,.028);
      }
      for(const side of [-1,1]){
        const a=-Math.sin(s)*.245*pace*side;
        let hx=.27*side,hy=.866,hz=a+.047,ey=1.14,ez=a*.44;
        if(musician){
          hx=side===1?.32:.08+stroke*.134;
          hy=pose==='bow'?(side===1?1.36:1.22+stroke*.09):(side===1?1.27:.89);
          hz=side===1?.33:.46;
          ey=hy+.015;ez=.15;
        }else if(pose==='lead' || seated){
          hy=(seated?.98:1.215)+.071*stroke*side;
          hx=.156*side;hz=.312;ez=.13;
        }
        k.rod(jacket,side*.226,1.378,0,.305*side,ey,ez,.091);
        k.ball(jacket,.3*side,ey,ez,.165);
        k.rod(0xffe0bc,.306*side,ey,ez,hx,hy,hz,.065);
        k.ball(face,hx,hy,hz,.109,.135,.121);
      }
      if(pose==='lead'){
        if(i===0||i===1||i===4) k.rod(gold,.15,1.22+stroke*.071,.31,.34,1.69+stroke*.12,.43,.013);
        else k.box(0xf7ddb1,0,1.25,.36,.393,.24,.051,-.42);
        k.put('hoop',gold,0,1.31,.216,.067,.067,.067);
      }
      if(musician){
        const h=pose==='bow'?1.319:.874;
        k.ball(0xb15929,.079,h,.327,.258,.282,.147);
        k.ball(0xd47a37,.206,h+.05,.331,.194,.237,.14);
        if(pose==='cello')k.ball(wood,.042,.58,.377,.521,.67,.284);
        k.rod(dark,.135,h,.34,.386,h+.262,.339,.041);
        k.rod(gold,.1,h+.008,.406,.43,h+.335,.34,.01);
        k.rod(dark,stroke*.24-.04,h-.257,.474,.27+stroke*.24,h+.32,.474,.014);
      }
    });
  });
}

// Compute each loop once on a half-metre grid. The shortcuts use the same
// clearance as the player so people can walk diagonally across a plaza.
function promenade(c,stops){
  const key=([x,z])=>(x+33)*300+z*2;
  function clear([x,z],[u,v]){
    const n=Math.ceil(Math.hypot(u-x,v-z)*12);
    for(let i=1;i<n;i++){
      if(!c.passable(x+(u-x)*i/n,z+(v-z)*i/n,.06))return false;
    }
    return true;
  }
  const loop=[];
  for(let i=0;i<stops.length;i++){
    const start=stops[i],goal=stops[(i+1)%stops.length];
    if(clear(start,goal)){loop.push(start);continue;}
    const queue=[start],prev=new Map([[key(start),null]]);
    for(let n=0;n<queue.length&&!prev.has(key(goal));n++){
      const [x,z]=queue[n];
      for(const p of [[x+.5,z],[x-.5,z],[x,z+.5],[x,z-.5]]){
        if(prev.has(key(p))||!c.passable(...p,.06)||!clear(queue[n],p))continue;
        prev.set(key(p),queue[n]);queue.push(p);
      }
    }
    if(!prev.has(key(goal)))throw Error('Unreachable promenade in '+c.id+' at '+goal);
    const path=[];
    for(let p=goal;p;p=prev.get(key(p)))path.push(p);
    for(let n=path.length-1;n>0;){
      loop.push(path[n]);
      let next=0;
      while(next<n-1&&!clear(path[n],path[next]))next++;
      n=next;
    }
  }
  return loop;
}

export function crowd(scene,c){
  const k=new Kit(scene,c.seed,true),rand=random(c.seed+58);
  const actors=[];
  const orbit=c.style==='orbit';
  tailoring(k);k.castActors=true;
  function add(x,z,yaw,pose,route=null){
    const a={x,z,pose,i:actors.length,yaw,route,pace:0,step:0,phase:rand()*TAU};
    actors.push(a);
    return a;
  }
  const leads=sites.map(([x,z],i)=>add(x+(i%2?1.47:-1.55),z+.31,i%2?-.36:.36,'lead'));
  const side=['bells','castle','canal','garden','palace'].includes(c.style);
  if(side){
    Object.assign(leads[0],{x:-.38,z:20.6,yaw:1.15});
    add(-1.89,23.92,1.92,'bow');
    add(-2.81,22.64,1.68,'bow');
  }
  if(c.style==='lake'){
    Object.assign(leads[0],{x:-1.1,z:21.21});
    add(1.1,18.56,-.46,'bow');
  }
  for(let i=0;i<6;i++){
    if(i===0&&(side||c.style==='lake')||c.style==='orbit'&&(i>=3||i===1))continue;
    const [x,z]=sites[i];
    const dir=i%2?-1:1;
    if(c.band){
      const pose=poses[c.band[i]];
      const roles=districtFor(c.id,i).roles;
      const principal=pose==='decks' ? /DJ|製作人|混音師/.test(roles[0]) :
        pose==='trumpet' ? /小號手/.test(roles[0]) :
        pose==='guitar' && /吉他手|獨奏樂手/.test(roles[0]);
      const artist=principal?leads[i]:add(x+dir*1.44,z-.64,-dir*.29,pose);
      if(principal){
        artist.pose=pose;
        artist.z=z-.64;
        add(x+dir*1.74,z-.42,-dir*.58,'listener');
      }
      Object.assign(artist,{site:i,band:true,line:{
        guitar:'你聽，指尖換到下一格，弦的餘音還留在上一拍。',
        trumpet:'我用三個活塞改變氣流走過的距離。等我換氣，把下一句接上。',
        decks:'左邊的唱片倒轉，右邊的節拍還在向前。聽到它們碰在一起了嗎？',
        bow:'等弓慢下來，跟我一起換一口氣。'
      }[pose]});
      if(pose==='decks')c.block(artist.x+.12*Math.sign(artist.yaw),z-.24,1.19,.62);
      continue;
    }
    add(x+dir*2.54,z-.81,.3-dir*.74,'bow');
    if(i===1)continue;
    add(x+dir*3.82,z+1.48,0,'sit');
    add(x+dir*3.82,z+3.36,Math.PI,i===2&&!orbit?'cello':'sit');
    if(orbit){add(x-dir*3.82,z+1.48,0,'sit');add(x-dir*3.82,z+3.36,Math.PI,'sit');}
  }
  if(orbit){
    for(const lead of leads.slice(3)){
      lead.x=sites[lead.i][0]+(lead.i%2?1:-1)*.86;
      lead.z=sites[lead.i][1]+.54;
    }
    for(const {point,yaw,pose,line} of c.staff)add(...point,yaw,pose).line=line;
    const cellist=add(-2.8,18.37,1.04,'cello');
    cellist.line='我的低音跟著第一道石門的節拍。';
    add(-2.33,16.96,.71,'bow');
    add(-2.2,-27.54,.54,'cello');
  }
  // Closed routes around the city blocks. People pause to hear a performance.
  const paths=[
    [[-1,26],[-1,-27.5],[-24,-27.5],[-24,26]],
    [[1,23],[24,23],[24,-27.5],[1,-27.5]],
    [[-26,-26],[-26,-2],[26,-2],[26,-26]],
    [[-.5,-1.5],[-25.5,-1.5],[-25.5,23.5],[-.5,23.5]]
  ];
  if(c.style==='orbit'){
    // Stay on the market streets outside the workrooms.
    paths.splice(0,4,
      [[-.5,26],[-.5,-23],[-20,-23],[-20,-1],[-.5,-1]],
      [[1,26],[20.5,26],[20.5,1],[1,1]],
      [[-19,-23],[24,-23],[24,-20],[20.5,-20],[20.5,-23],[-19,-23.5]],
      [[-1,25.5],[-24,25.5],[-24,29],[2,29],[2,-22],[-1,-22]]);
  }
  if(c.band)for(const path of paths)for(const point of path){
    if(point[1]===-27.5)point[1]=-26.5;
  }
  for(let i=0;i<paths.length;i++)paths[i]=promenade(c,paths[i]);
  if(c.style==='orbit'){
    for(let i=0;i<6;i++)add((i%3-1)*1.4,-30.6+1.12*Math.floor(i/3),Math.PI,'sit');
  }
  for(let i=0;i<(orbit?32:26);i++){
    const path=paths[i%paths.length];
    // Keep the sightline from each arrival point to the resident clear.
    let from,x,z;
    for(let attempt=0;attempt<32;attempt++){
      from=Math.floor(rand()*path.length);
      const a=path[from],b=path[(from+1)%path.length],f=rand();
      x=a[0]+(b[0]-a[0])*f;z=a[1]+(b[1]-a[1])*f;
      if(sites.some(([u,v])=>Math.abs(x-u)<2.5 && z>v-1 && z<v+7))continue;
      if(orbit&&Math.abs(x)<3.05&&z>17.8&&z<30)continue;
      if(actors.every(p=>Math.hypot(x-p.x,z-p.z)>1.6))break;
    }
    const actor=add(x,z,0,'walk',path);
    actor.goal=(from+1)%path.length;actor.speed=1.05+rand()*.45;actor.pause=0;
  }
  const company=cast(scene,c,actors);
  let warmed=false;
  function update(dt,t,weather,cue,cam,beat){
    if(orbit)keyboard(k,beat,c.piano);
    for(const a of actors){
      if(a.route){
        const path=a.route,target=path[a.goal],dx=target[0]-a.x,dz=target[1]-a.z,dist=Math.hypot(dx,dz);
        a.pause-=dt;
        a.pace=a.pause>0?0:1;
        if(a.pace){
          const stride=Math.min(dist,a.speed*(1+.5*weather.rain)*dt);
          const delta=Math.atan2(dx,dz)-a.yaw;
          a.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(a.step?1-Math.exp(-dt*14):1);
          a.x+=dx*stride/Math.max(dist,.00001);
          a.z+=dz*stride/Math.max(dist,.00001);
          a.step+=stride*4.8;
          if(dist<=stride){
            a.goal=(a.goal+1)%path.length;
            if(rand()<.32)a.pause=rand()*3.3;
          }
        }
      }
      if(a.pose==='lead'){
        const range=Math.hypot(cam.x-a.x,cam.z-a.z);
        if(range<8){
          const d=Math.atan2(cam.x-a.x,cam.z-a.z)-a.yaw;
          a.yaw+=Math.atan2(Math.sin(d),Math.cos(d))*(dt?1-Math.exp(-dt*4):1);
        }
      }
      const dx=a.x-cam.x,dz=a.z-cam.z,d=Math.hypot(dx,dz);
      const shown=d>.49&&d<43&&(d<7||dx*Math.sin(cam.yaw)-dz*Math.cos(cam.yaw)>-1.5);
      if(company.update(k,a,t,beat,cue===a.i,d,shown))continue;
      if(shown||!warmed){
        if(orbit)resident(k,c,a,t,beat,cue===a.i);
        else person(k,c,a,t,weather.rain,cue===a.i);
      }
    }
    k.finish();warmed=true;
  }
  return {update,leads,actors,ready:company.ready,dispose:company.dispose};
}
