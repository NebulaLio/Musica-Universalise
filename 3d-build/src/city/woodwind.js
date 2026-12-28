import * as T from 'three';
import {V} from './kit.js';
import {instrument} from './lutherie.js';

const pearl=0xfff4d3,black=0x241c22,brass=0xe5a546,rim=0xffdc78;
const neck=V(-.016,-.114,.148),heel=V(-.105,-.602,.268);
const keyAt=i=>neck.clone().lerp(heel,.182+i*.064+(i>2?.133:0));
const fluteAt=i=>V(-.144-.039*i-(i>2?.08:0),-.027-.009*i,.074+.014*i);

function build(sax){
  const {part,tube,line,finish}=instrument();
  function taper(a,b,r1,r2,color){
    const axis=b.clone().sub(a),mid=a.clone().lerp(b,.5);
    const cylinder=new T.CylinderGeometry(r2,r1,axis.length(),12);
    cylinder.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),axis.normalize()));
    part(cylinder,color,mid.x,mid.y,mid.z);
  }
  if(sax){
    taper(V(),V(-.007,-.018,.065),.006,.014,black);
    taper(V(-.004,-.013,.044),V(-.006,-.016,.052),.014,.014,rim);
    tube([V(-.007,-.018,.062),V(-.018,-.027,.118),V(-.012,-.069,.146),neck],.011,brass,10);
    taper(neck,heel,.014,.032,brass);
    tube([heel,V(-.115,-.673,.314),V(-.117,-.683,.385),V(-.12,-.646,.438),V(-.124,-.599,.457)],.032,brass);
    // Hollow, forward-facing bell. The rolled edge and darker inner bore
    // remain visible from both the street and the portrait camera.
    const mouth=V(-.124,-.599,.457),tip=V(0,.202,.114);
    const bell=(profile,color)=>{
      const geo=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),20);
      part(geo.rotateX(.514),color,...mouth.toArray());
    };
    bell([[.032,0],[.037,.13],[.049,.19],[.061,.217],[.077,.231],[.079,.233],[.074,.233]],brass);
    bell([[.074,.233],[.059,.217],[.044,.188],[.031,.116],[.002,.064]],0xa46323);
    part(new T.TorusGeometry(.077,.0034,5,20).rotateX(.514-Math.PI/2),rim,...mouth.add(tip).toArray());
    for(const side of [-1,1]){
      const off=V(.026*side,0,.015);
      line(keyAt(-1).add(off),keyAt(7).add(off),.0028,rim);
    }
    for(let i=0;i<8;i++){
      const p=keyAt(i),s=i<3?1:-1;
      line(p.clone().add(V(.026*s,0,.014)),p.clone().add(V(-.012*s,0,.029)),.003,rim);
      taper(p,p.clone().add(V(-.009*s,0,.03)),.009,.014,0x946132);
      taper(p.clone().add(V(-.009*s,0,.03)),p.clone().add(V(-.009*s,0,.035)),.01,.01,pearl);
    }
    line(V(-.073,-.502,.23),V(-.121,-.504,.527),.006,brass);
    for(const y of [-.154,-.575]){
      const p=neck.clone().lerp(heel,(-y-.114)/.488);
      part(new T.TorusGeometry(y<-.5?.032:.016,.0035,5,12).rotateX(1.33),rim,...p.toArray());
    }
  }else{
    const shaft=0xcebe97;
    taper(V(.089,.02,-.012),V(-.562,-.123,.23),.011,.009,shaft);
    line(V(-.02,0,.024),V(.018,.008,.01),.014,pearl);
    line(fluteAt(-1).add(V(0,.01,0)),fluteAt(7).add(V(0,.01,0)),.002,rim);
    for(let i=0;i<7;i++){
      const p=fluteAt(i);
      taper(p,p.clone().add(V(0,.015,.006)),.008,.01,i%2?pearl:rim);
    }
  }
  return finish();
}

export function woodwind(k,pose,beat,head,hold,note){
  const sax=pose==='sax',lip=head.clone().add(V(0,-.022,sax?.125:.113));
  k.geos[pose]??=build(sax);
  k.put(pose,0xffffff,...lip.toArray(),1,1,1);
  const at=i=>lip.clone().add(sax?keyAt(i):fluteAt(i));
  for(const s of [1,-1]){
    const base=s>0?0:3;
    const wrist=at(base+1).add(sax?V(.124*s,-.034,-.042):V(.04*s,-.112,-.074));
    const open=(note?.key??Math.floor(beat*2))%6;
    hold(s,wrist,sax?V(-s,.22,.47):V(-s*.41,.75,.49),sax?V(0,1,0):V(1,.22,-.36),n=>{
      if(!n)return at(base+1).add(sax?V(.007*s,.012,-.027):V(-.014,-.01,0));
      const lift=(base+n+open)%5<2?.014:0;
      return at(base+n-1).add(sax?V(-.009*s,0,.035+lift):V(0,.016+lift,.006));
    });
  }
}
