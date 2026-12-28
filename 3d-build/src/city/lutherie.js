import * as T from 'three';
import {V,gold} from './kit.js';

// Bake rigid, coloured parts once per instrument. The player only moves
// the shared geometry and the finger joints during a performance.
export function instrument(){
  const pos=[],norm=[],rgb=[];
  function part(geo,color,x=0,y=0,z=0,grain=false){
    const g=geo.index?geo.toNonIndexed():geo;
    g.translate(x,y,z);
    const p=g.attributes.position,n=g.attributes.normal,c=new T.Color(color);
    for(let i=0;i<p.count;i++){
      pos.push(p.getX(i),p.getY(i),p.getZ(i));norm.push(n.getX(i),n.getY(i),n.getZ(i));
      const a=p.getX(i),b=p.getY(i);
      const tint=grain?(.91+.12*Math.sin(a*282)+.07*Math.sin(a*691+Math.sin(b*22)))*(1-.44*Math.pow(a*9,2)):1;
      rgb.push(c.r*tint,c.g*tint,c.b*tint);
    }
    g.dispose();geo.dispose();
  }
  const tube=(points,r,c,steps=14)=>part(new T.TubeGeometry(new T.CatmullRomCurve3(points),steps,r,6),c);
  const line=(p,q,r,c)=>part(new T.TubeGeometry(new T.LineCurve3(p,q),1,r,7),c);
  const oval=(x,y,z,w,h,d,c)=>part(new T.SphereGeometry(1,12,8).scale(w,h,d),c,x,y,z);
  function finish(){
    const g=new T.BufferGeometry();
    for(const [key,a] of Object.entries({position:pos,normal:norm,color:rgb}))g.setAttribute(key,new T.Float32BufferAttribute(a,3));
    return g;
  }
  return {part,tube,line,oval,finish};
}

// The violin is built in metres with the tail at y=0, the bridge at y=.158
// and the scroll at y=.59. The cello uses deeper ribs and a longer endpin.
function violin(cello){
  const ebony=0x211825,honey=0xd37a2a,cord=0xe8ce99,rose=0x81321b;
  const {part,tube,line,oval,finish}=instrument();
  function outline(){
    const s=new T.Shape();
    s.moveTo(0,0);
    s.bezierCurveTo(.081,0,.139,.058,.074,.129);
    s.lineTo(.08,.137);s.bezierCurveTo(.044,.129,.041,.222,.074,.216);
    s.lineTo(.068,.222);s.bezierCurveTo(.114,.303,.063,.356,0,.356);
    s.bezierCurveTo(-.063,.356,-.114,.303,-.068,.222);
    s.lineTo(-.074,.216);s.bezierCurveTo(-.041,.222,-.044,.129,-.08,.137);
    s.lineTo(-.074,.129);s.bezierCurveTo(-.139,.058,-.081,0,0,0);
    return s;
  }
  const depth=cello?.061:.032;
  function carve(shape,z,thickness,tint,bevel=.001,grain=false){
    const geo=new T.ExtrudeGeometry(shape,{depth:thickness,curveSegments:12,bevelSegments:2,bevelThickness:bevel,bevelSize:bevel});
    part(geo,tint,0,0,z,grain);
  }
  carve(outline(),-depth,.004,0xb84b17,.0018,true);
  // The maple ribs are a hollow sleeve. Black backing is visible through the two f-holes.
  const ribs=outline();
  const inner=new T.Path(outline().getPoints(10).map(p=>new T.Vector2(p.x*.93,.178+(p.y-.178)*.955)));
  ribs.holes.push(inner);
  carve(ribs,-depth+.004,depth-.004,rose,0,true);
  carve(outline(),-depth+.005,.001,0x230f0c,0);
  const top=outline();
  for(const s of [-1,1]){
    const f=new T.Path();
    f.moveTo(.029*s,.208);
    f.bezierCurveTo(.052*s,.218,.023*s,.12,.049*s,.132);
    f.bezierCurveTo(.059*s,.139,.046*s,.145,.046*s,.135);
    f.bezierCurveTo(.031*s,.128,.054*s,.219,.029*s,.212);
    f.bezierCurveTo(.022*s,.207,.033*s,.201,.029*s,.208);
    top.holes.push(f);
  }
  carve(top,0,.005,honey,.0008,true);
  const rim=outline().getPoints(12).map(p=>V(p.x*.96,.178+(p.y-.178)*.978,.0056));
  tube(rim,.001,0x45202a,104);
  tube(rim.map(p=>V(p.x*1.046,.178+(p.y-.178)*1.022,-.001)),.0018,0xffb950,104);
  // Neck, tapered fingerboard, tailpiece, bridge, peg box, scroll and pegs.
  line(V(0,.336,-.01),V(0,.528,.014),.014,0xe59a57);
  const taper=(a,b,wa,wb)=>new T.Shape([[-wa,a],[wa,a],[wb,b],[-wb,b]].map(v=>new T.Vector2(...v)));
  carve(taper(.222,.502,.021,.012),.017,.006,ebony);
  carve(taper(.012,.115,.006,.017),.013,.006,ebony);
  carve(taper(.15,.155,.021,.021),.007,.027,0xf2b766,.0004);
  for(const s of [-1,1])oval(s*.01,.154,.019,.004,.0018,.005,rose);
  part(new T.BoxGeometry(.023,.071,.032),rose,0,.535,.011);
  for(let j=0;j<4;j++){
    const side=j%2?1:-1,v=.511+.014*j,u=(j-1.5)/1.5;
    line(V(-.016,v,.012),V(.026*side,v,.012),.003,ebony);
    oval(.029*side,v,.012,.007,.009,.005,ebony);
    oval(.013*u,.107,.024,.0022,.0022,.003,gold);
    const bridge=V(.014*u,.155,.035);
    line(V(.013*u,.106,.021),bridge,.00078,cord);
    line(bridge,V(.008*u,.502,.027),.00069,j%2?0xe1dacf:cord);
  }
  line(V(-.017,.573,.013),V(.017,.573,.013),.015,rose);
  for(const s of [-1,1]){
    const spiral=Array.from({length:34},(_,n)=>V(.017*s,.573+Math.cos(n*.37)*n*.00048,.013+Math.sin(n*.37)*n*.00048));
    tube(spiral,.002,honey,42);
  }
  if(!cello)oval(-.048,.043,.019,.036,.024,.011,ebony);
  return finish();
}

export function strings(k,pose,beat,skin,rig){
  const cello=pose==='cello',size=cello?2.09:1;
  const id=cello?'cello':'violin';
  k.geos[id]??=violin(cello);
  // A shared basis places the neck, finger pads, bow hair and both wrists.
  const Y=cello?V(.13,.96,-.25):V(.74,-.12+Math.sin(beat*.85)*.035,.664);
  Y.normalize();
  const X=Y.clone().cross(cello?V(0,0,1):V(-.22,.84,.48)).normalize();
  const Z=X.clone().cross(Y).normalize();
  const origin=rig?.origin||(cello?V(0,.644,.523):V(.048,1.453,.105));
  const at=(x,y,z)=>origin.clone().addScaledVector(X,x*size).addScaledVector(Y,y*size).addScaledVector(Z,z*size);
  const root=k.root;
  k.root=new T.Matrix4().makeBasis(X,Y,Z).setPosition(origin).premultiply(root);
  k.put(id,0xffffff,0,0,0,size,size,size);
  if(cello)k.rod(0x282128,0,0,-.049,0,-.254,.018,.009);
  const sign=cello?-1:1;
  const phase=beat*Math.PI*(cello?.5:1);
  const slide=rig?Math.asin(.942*Math.cos(phase+.036*Math.sin(phase*2)))/1.229:Math.sin(phase);
  const grip=sign*(rig?(cello?.29:.324)+slide*(cello?.152:.105):.302+slide*.162)/size;
  const end=grip-sign*(cello?.683:.727)/size;
  const y=.183+.004*Math.cos(beat*Math.PI),z=.035;
  k.rod(0xffeac5,grip*size,y*size,z*size,end*size,y*size,z*size,.0026);
  k.rod(0x442028,grip*size+.055*sign,y*size,z*size+.019,end*size,y*size,z*size+.012,.0049);
  k.box(0x160f17,grip*size,y*size,z*size+.011,.048,.014,.024);
  k.box(gold,end*size,y*size,z*size+.007,.015,.011,.016);
  k.root=root;
  if(rig){
    return {at,X,Y,Z,size,sign,bow:at(grip,y,z+.012/size)};
  }
  const stop=.413+.019*Math.sin(beat*1.57);
  const left=at(.016,stop,-.009),right=at(grip,y,z+.013/size);
  for(let j=0;j<4;j++){
    const along=stop+(j-1.5)*.014/size;
    const lifted=(Math.floor(beat*2)%4===j?0:.011)/size;
    const knuckle=at(.031,along,.016);
    const tip=at(.004,along,.031+lifted);
    k.rod(skin,...left.toArray(),...knuckle.toArray(),.009);
    k.rod(skin,...knuckle.toArray(),...tip.toArray(),.008);
  }
  return [right,left];
}

// Concert grand with a bent rim, raised lid, duplex stringing, full keyboard
// and three pedals. The keyboard faces local +Z.
export function grand(k){
  const black=0x160f1c;
  const body=new T.Shape();
  body.moveTo(-.76,.61);body.lineTo(.76,.61);body.lineTo(.76,.26);
  body.bezierCurveTo(.78,-.44,.29,-.24,.245,-1.13);
  body.bezierCurveTo(.22,-1.75,-.75,-1.72,-.76,-1.19);body.closePath();
  k.geos.pianoCase??=new T.ExtrudeGeometry(body,{depth:.057,curveSegments:20,bevelSize:.007,bevelThickness:.006,bevelSegments:3}).rotateX(Math.PI/2);
  k.put('pianoCase',black,0,.824,0,1,3.9,1);
  k.put('pianoCase',0xb97a3f,0,.831,0,.963,.2,.967);
  k.put('pianoCase',black,-.18,1.42,0,1,1,1,0,0,.68);
  k.rod(gold,.62,.84,.19,.31,1.789,.19,.017);
  for(let j=0;j<68;j++){
    const x=-.68+j*.02;
    k.rod(j<17?gold:0xffdaa7,x,.856,.49,x,.856,-.13-1.28*Math.min(1,(.7-x)*1.1),.003);
  }
  for(const x of [-.66,-.23,.16,.62])k.rod(brass,x,.88,.53,x,.88,x<0?-1.23:-.27,.024);
  for(const [x,z] of [[-.67,.53],[.67,.53],[-.27,-1.27]]){
    k.put('hem',black,x,.36,z,.145,.65,.145,Math.PI);
    k.pole(gold,x,.073,z,.055,.091);k.ball(brass,x,.036,z,.088);
  }
  k.box(black,0,.676,.72,1.53,.067,.34);
  k.box(brass,0,.795,.635,1.51,.023,.043);
  for(let j=0;j<52;j++){
    const x=(j-25.5)*.0266;
    // White keys are animated in the performer batch.
    if([0,2,3,5,6].includes(j%7)&&j<51)k.box(black,x+.013,.753,.699,.014,.04,.123);
  }
  k.box(black,0,.32,.319,.167,.59,.072);
  for(let i=-1;i<=1;i++)k.box(brass,i*.076,.074,.449,.046,.02,.22);
  k.box(black,0,1.032,.44,.667,.38,.034,-.26);
  for(const s of [-1,1]){
    k.box(0xffebc7,.145*s,1.06,.463,.285,.338,.012,-.26);
    for(let staff=0;staff<4;staff++){
      const y=.936+staff*.073;
      const depth=b=>.477-(b-1.06)*.266;
      for(let n=0;n<5;n++){
        const h=y+n*.008;
        k.box(0x7c6352,.145*s,h,depth(h),.236,.001,.004);
      }
      for(let j=-4;j<=4;j++){
        const x=.145*s+j*.025,h=y+.016+.004*((j*7+staff)%5);
        k.ball(0x29202a,x,h,depth(h)+.003,.01,.007,.004);
        k.box(0x29202a,x+.003,h+.011,depth(h+.011)+.003,.0017,.024,.002,-.26);
      }
    }
  }
}
const brass=0xc3994e;
