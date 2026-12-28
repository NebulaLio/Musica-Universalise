import {woodwind} from './woodwind.js';
import {craft} from './craft.js';
import * as T from 'three';
import {V,lit,gold,dark,bronze} from './kit.js';
import {TAU} from './plan.js';

const black=0x191622,ivory=0xffedc8;

const line=[0,3,5,7,5,10,7,3,0,3,5,8,7,3,5,3];
export const noteAt=beat=>line[Math.floor(beat)%16];

function body(){
  const contour=new T.Shape();
  contour.moveTo(-.38,0);
  contour.bezierCurveTo(-.38,.16,-.225,.228,-.12,.16);
  contour.bezierCurveTo(.026,.071,-.02,.173,.09,.141);
  contour.bezierCurveTo(.203,.108,.203,-.108,.09,-.141);
  contour.bezierCurveTo(-.02,-.173,.026,-.071,-.12,-.16);
  contour.bezierCurveTo(-.225,-.228,-.38,-.16,-.38,0);
  return new T.ExtrudeGeometry(contour,{depth:.085,curveSegments:17,bevelSize:.006,bevelThickness:.005,bevelSegments:3});
}
function guitar(k,beat,hold,pose){
  const lute=pose==='lute',electric=pose==='electric'||pose==='bass';
  const phase=beat*Math.PI,brush=Math.sin(phase-.12*Math.sin(2*phase));
  const root=k.root,m=new T.Matrix4().makeRotationZ(.29+.023*Math.sin(phase*.5));
  m.setPosition(-.008,1.026+.009*Math.sin(phase),.196);
  const at=(x,y,z)=>V(x,y,z).applyMatrix4(m);
  k.root=root.clone().multiply(m);
  if(lute){
    k.geos.lute??=new T.SphereGeometry(1,32,16);
    k.put('lute',0x93491f,-.132,0,.016,.261,.181,.087);
    k.put('lute',0xe7a959,-.132,0,.082,.249,.172,.017);
    for(let n=0;n<8;n++)k.rod(gold,-.33,(n-4)*.02,.036,-.016,(n-4)*.03,.037,.002);
  }else{
  k.geos.guitar??=body();
  k.put('guitar',0x803218,0,0,0,1,1,1);
  k.put('guitar',electric?0xab342c:0xe3a158,0,0,.087,1,1,.06);
  }
  if(electric){
    for(const x of [-.143,-.032,.055])k.box(ivory,x,0,.103,.029,.096,.013);
    for(let i=0;i<3;i++)k.ball(gold,-.159+i*.05,-.113,.103,.024);
  }else{
  k.put('pole',black,-.069,0,.095,.112,.005,.112,Math.PI/2);
  for(const r of [.057,.063,.071])k.hoop(r>.06?bronze:ivory,-.069,0,.098,r);
  if(lute)for(let n=0;n<8;n++){
    const a=n*Math.PI/4;
    k.hoop(gold,-.069+.031*Math.cos(a),.031*Math.sin(a),.107,.021);
  }
  }
  k.box(black,-.245,0,.103,.04,.144,.016);
  k.box(ivory,-.238,0,.113,.006,.074,.007);
  k.box(0x451e10,.346,0,.064,.52,.063,.062);
  k.box(0x21151a,.321,0,.099,.58,.057,.012);
  k.box(0x602f1a,lute?.64:.674,0,lute?.023:.079,.14,.071,.04,0,lute?1.06:0);
  for(let j=0;j<20;j++){
    const x=.604-.843*(1-2**(-j/12));
    k.box(j?gold:ivory,x,0,.107,.0026,.057,.004);
    if([3,5,7,9,12,15].includes(j))k.dot(ivory,x+.011,0,.106,.008);
  }
  const strings=pose==='bass'?4:lute?10:6;
  for(let j=0;j<strings;j++){
    const h=(j-(strings-1)/2)*.048/strings;
    k.rod(ivory,-.24,h*1.37,.118,.607,h,.112,.00088);
    const s=j<strings/2?-1:1;
    if(lute){
      const v=(j%5)*.026,x=.61+v*.49,z=.089-v*.88;
      k.rod(ivory,.607,h,.112,x,.01*s,z,.001);
      k.rod(black,x,s*.016,z,x,s*.049,z,.004);
      k.ball(black,x,.057*s,z,.016,.018,.013);
      continue;
    }
    const x=.627+(j%(strings/2))*.043;
    k.rod(gold,.607,h,.112,x,.018*s,.102,.001);
    k.rod(gold,x,s*.016,.103,x,s*.047,.103,.003);
    k.ball(ivory,x,.052*s,.1,.019,.014,.011);
  }
  k.root=root;
  for(const s of [-1,1]){
    const peg=at(s===1?.149:-.365,.047,0);
    k.rod(0x563531,...peg.toArray(),.163*s,1.444,-.016,.018);
  }
  const fret=beat=>.604-.843*(1-2**(-(noteAt(beat)*.5+3)/12))-.015;
  const pos=T.MathUtils.lerp(fret(beat),fret(beat+1),T.MathUtils.smoothstep(beat%1,.81,1));
  hold(1,at(pos,-.109,.107),V(-.18,1,.13),V(1,.27,0),n=>
    n?at(pos+(.025*(2.5-n)),(n%3-1)*.016,.116+.012*(n===4?1:0)):at(pos,.026,.038));
  hold(-1,at(-.211,.118+.064*brush,.172),V(.87,-.63,-.34),V(0,0,-1),n=>
    at(-.086-n*.004,.076*brush-.011*n,.119+Math.max(0,n-1)*.014));
}
function trumpet(k,beat,head,hold,note){
  const lip=head.add(V(.004,-.018,.133));
  const at=(x,y,z)=>lip.clone().add(V(x,y,z));
  const key=note?.key??noteAt(beat);
  const stroke=n=>((key+n)%3===0||!key)?0:.012*Math.min(1,(beat%1)*9,(1-beat%1)*7);
  k.at(...lip.toArray(),0,()=>{
    k.rod(ivory,0,0,0,0,0,.042,.012);
    k.rod(gold,0,0,.031,0,0,.387,.008);
    for(let i=0;i<2;i++){
      const dz=i?.103:.384,dy=i?-.082:0;
      let p=V(0,dy,dz);
      for(let j=1;j<=16;j++){
        const a=Math.PI*j/16,q=V(0,dy+.041*(Math.cos(a)-1)*(i?-1:1),dz+.041*Math.sin(a)*(i?-1:1));
        k.rod(gold,...p.toArray(),...q.toArray(),.009);p=q;
      }
    }
    k.rod(gold,0,-.082,.1,0,-.082,.385,.009);
    k.rod(gold,.024,.013,.1,.024,.013,.374,.011);
    k.geos.bell??=new T.LatheGeometry([[.011,0],[.014,.055],[.023,.096],[.038,.122],[.064,.14],[.068,.141],[.061,.136],[.033,.118],[.021,.095],[.011,.053],[.009,0]].map(([x,y])=>new T.Vector2(x,y)),40);
    k.put('bell',gold,.024,.013,.369,1,1,1,Math.PI/2);
    k.hoop(lit,.024,.013,.51,.067);
    for(let n=1;n<=3;n++){
      const z=.156+n*.027;
      k.pole(bronze,.008,-.037,z,.012,.155);
      k.pole(ivory,.008,.05-stroke(n),z,.004,.034);
      k.pole(ivory,.008,.069-stroke(n),z,.011,.005);
    }
  });
  hold(1,at(.126,-.114,.23),V(-1,.48,.07),V(0,0,-1),n=>at(n?-.022:.025,n?-.051:-.01,.166+n*.02));
  hold(-1,at(-.131,.014,.207),V(1,.5,0),V(0,0,-1),n=>
    n===0?at(.006,-.039,.136):at(.008,.075-stroke(n),.156+n*.027));
}
function decks(k,beat,hold){
  k.box(black,0,.956,.418,1.21,.116,.433);
  for(const s of [-1,1]){
    k.box(dark,.42*s,.452,.44,.079,.907,.338);
    k.pole(bronze,.348*s,1.018,.424,.194,.011);
    k.pole(black,.348*s,1.032,.424,.179,.016);
    k.pole(s===1?0xf69861:0x6cbbbc,.348*s,1.043,.424,.062,.007);
    const f=Math.sin(beat*Math.PI-.47),a=s>0?beat*2.4:f*1.92;
    k.hoop(gold,.348*s,1.044,.424,.143,true,false,true);
    k.rod(ivory,.348*s+.094*Math.cos(a),1.043,.424+.094*Math.sin(a),.348*s+.169*Math.cos(a),1.043,.424+.169*Math.sin(a),.003);
    k.rod(gold,.558*s,1.077,.573,.447*s,1.047,.41,.008);
    for(let n=0;n<7;n++){
      k.pole(n===Math.floor(beat*2)%7?lit:bronze,.113*s,1.034,.258+n*.046,.016,.032,true);
      k.box(s<0?0xff7043:0x7ae8f9,.031*s,1.019,.49+n*.016,.04,.012,.009,0,0,0,true);
    }
    const x=s<0?-.276-.042*Math.cos(a):.122,z=s<0?.415+.068*f:.398+.094*Math.sin(beat*TAU*.25);
    hold(s,V(x,1.132+.019*Math.sin(beat*TAU+s),z-.117),V(0,-.38,1),V(-s,0,0),n=>V(x+s*(n-2)*.018,1.052+(n===0?.019:.003*n),z-.005*(n-2)**2));
  }
}
export function playBand(k,pose,beat,head,cityId,hold,note){
  if(pose==='flute'||pose==='sax')woodwind(k,pose,beat,head,hold,note);
  else if(pose==='trumpet')trumpet(k,beat,head,hold,note);
  else if(['guitar','lute','electric','bass'].includes(pose))guitar(k,beat,hold,pose);
  else if(pose==='decks')decks(k,beat,hold);
  else craft(k,pose,beat,head,cityId,hold);
}
