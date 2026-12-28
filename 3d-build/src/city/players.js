import {costume,patterns} from './costume.js';
import {playBand} from './band.js';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {V} from './kit.js';
import {strings} from './lutherie.js';
import {keyX,keys} from './chamber.js';

const library=[],loader=new GLTFLoader();
export function preloadCast(){
  return Promise.all(Array.from({length:8},(_,i)=>{
    if(!library[i]){
      library[i]=loader.loadAsync('assets/cast/'+i+'.glb').catch(error=>{
        console.warn('Actor unavailable',i,error);library[i]=null;return null;
      });
    }
    return library[i];
  }));
}

// Imported joints use the model's axes in their rest pose. Work in that frame
// so the bridge, hand and fingertip targets are independent of the camera.
const Q=()=>new T.Quaternion();
function orient(b){
  const q=b.quaternion.clone();
  while(b.parent?.isBone){b=b.parent;q.premultiply(b.quaternion);}
  return q;
}
function point(b){
  const p=b.position.clone();
  while(b.parent?.isBone){b=b.parent;p.applyQuaternion(b.quaternion).add(b.position);}
  return p;
}
function turn(b,q){
  if(b.parent?.isBone)q.premultiply(orient(b.parent).invert());
  b.quaternion.copy(q);
}
function aim(b,rest,delta){
  turn(b,Q().setFromUnitVectors(rest.clone().normalize(),delta.normalize()));
}
// Law-of-cosines elbow/knee. The bend pole stays in an anatomical plane,
// including at the outer end of a long up-bow.
function reach(a,b,c,target,pole){
  const start=point(a),axis=target.clone().sub(start);
  const l=b.position.length(),r=c.position.length();
  const d=T.MathUtils.clamp(axis.length(),Math.abs(l-r)+.001,l+r-.0005);
  axis.normalize();
  const h=(l*l-r*r+d*d)/(2*d);
  const lift=pole.addScaledVector(axis,-pole.dot(axis)).normalize();
  const elbow=lift.multiplyScalar(Math.sqrt(Math.max(0,l*l-h*h))).addScaledVector(axis,h);
  aim(a,b.position,elbow.clone());
  aim(b,c.position,axis.multiplyScalar(d).sub(elbow));
}
function basis(forward,across){
  const z=forward.clone().normalize(),y=z.clone().cross(across).normalize();
  return Q().setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z),y,z));
}
function handFrame(b,side,forward,index){
  const finger=side+'Finger';
  return basis(forward,index).multiply(basis(b[finger+'2'].position,
    b[finger+'1'].position.clone().sub(b[finger+'4'].position)).invert());
}
function arm(b,s,wrist,frame,pole){
  const p=s>0?'L_':'R_';
  reach(b[p+'UpperArm'],b[p+'Forearm'],b[p+'Hand'],wrist,pole);
  if(frame){
    // Share the axial roll between forearm and wrist instead of pinching the cuff.
    const forearm=b[p+'Forearm'],hand=b[p+'Hand'];
    const axis=hand.position.clone().normalize();
    const rel=orient(forearm).invert().multiply(frame);
    const vector=axis.clone().multiplyScalar(axis.dot(V(rel.x,rel.y,rel.z)));
    const twist=new T.Quaternion(vector.x,vector.y,vector.z,rel.w).normalize();
    forearm.quaternion.multiply(Q().slerp(twist,.76));
    const desired=orient(forearm).invert().multiply(frame);
    const bend=axis.angleTo(axis.clone().applyQuaternion(desired));
    hand.quaternion.identity().slerp(desired,Math.min(1,1.04/Math.max(.001,bend)));
  }
  else b[p+'Hand'].quaternion.identity();
}
// Curve each phalanx from the knuckle towards its contact, using a separate
// thumb target. The last phalanx ends just above the board on released notes.
function finger(b,side,n,tip,arch){
  const root=side+'Finger'+n;
  const a=b[root],mid=b[root+'1'],end=b[root+'2'];
  const v=tip.clone().sub(point(a));
  const d=Math.max(.005,v.length()),thumb=n===0;
  const length=mid.position.length()+end.position.length()+.018;
  const curve=Math.sqrt(Math.max(0,length*length-d*d))*.49;
  const lift=arch.clone().addScaledVector(v,-arch.dot(v)/(d*d)).normalize();
  // Solve the proximal joint once. The hinge at each following knuckle
  // bends toward the palm and cannot turn a missed target into a U-turn.
  const palm=orient(a.parent);
  const forward=mid.position.clone().normalize();
  const dir=v.clone().addScaledVector(lift,curve).normalize().applyQuaternion(palm.clone().invert());
  const base=Q().setFromUnitVectors(forward,dir);
  a.quaternion.identity().slerp(base,Math.min(1,(thumb?.91:1.06)/Math.max(.001,Q().angleTo(base))));
  const lead=forward.applyQuaternion(orient(a));
  const goal=tip.clone().sub(point(mid)).normalize();
  const normal=lead.clone().cross(lift).normalize().negate();
  const curl=T.MathUtils.clamp(Math.atan2(lead.clone().cross(goal).dot(normal),lead.dot(goal)),.07,1.67);
  const local=normal.applyQuaternion(orient(a).invert());
  // The rest pose already curves the phalanges. Limit the final joint angle
  // in the plane of motion, taking the bend in the source mesh into account.
  const rest=mid.position.angleTo(end.position);
  mid.quaternion.setFromAxisAngle(local,Math.min(curl*.77,Math.max(0,1.365-rest)));
  end.quaternion.setFromAxisAngle(local,curl*.41+.085);
}
const pulseOf=beat=>Math.sin(beat*Math.PI);
function bowed(k,a,b,t,beat){
  const cello=a.pose==='cello';
  const chin=point(b.Head);
  const origin=cello?V(.014,.255,.53):chin.add(V(.048,-.047,.142));
  const phraseBeat=beat/(cello?2:1);
  const score=keys(beat)[cello?0:1];
  const digit=1+(score%4);
  const position=(score-(cello?14:28));
  const last=keys((Math.floor(phraseBeat)+(cello?7:15))*(cello?2:1))[cello?0:1]-(cello?14:28);
  const shift=T.MathUtils.lerp(last,position,T.MathUtils.smoothstep(phraseBeat%1,0,.12));
  const {at,X,Y,Z,size,bow,sign}=strings(k,a.pose,beat,null,{origin});
  const stop=(cello?.394:.443)-shift*.005+.00148*Math.sin(beat*22.5+.45);
  const up=cello?V(-.26,.27,.78):Z.clone().multiplyScalar(.92).addScaledVector(X,.28).addScaledVector(Y,.12);
  const grip=cello?at(.026,stop,.023):at(.044,stop,-.001);
  const left=handFrame(b,'L_',up,Y);
  const wrist=grip.clone().addScaledVector(up.clone().normalize(),-.092);
  arm(b,1,wrist,left,cello?V(.43,-1,.34):V(-.23,-1,.29));
  const release=T.MathUtils.smoothstep(phraseBeat%1,.83,1);
  for(let i=1;i<=4;i++){
    const lift=i===digit?.012*release:.013+.005*Math.cos(beat*Math.PI*2+i);
    const contact=at(cello?.003:-.002,stop+(2.5-i)*.017/size,.029+lift/size);
    finger(b,'L_',i,contact,Z.clone().addScaledVector(X,.83));
  }
  finger(b,'L_',0,at(-.013,stop+.016,-.002),Z);
  const stick=X.clone().multiplyScalar(-sign);
  const forward=cello?V(.26+.18*pulseOf(beat),-.45,.81):V(.32,-.21+.085*pulseOf(beat),.87);
  forward.addScaledVector(stick,.23).normalize();
  const right=handFrame(b,'R_',forward,stick);
  arm(b,-1,bow.clone().addScaledVector(forward,-.107).addScaledVector(Z,.032),right,V(-1,-.59,-.22));
  for(let i=1;i<=4;i++){
    const target=bow.clone().addScaledVector(stick,(2.6-i)*.017).addScaledVector(Z,-.008);
    finger(b,'R_',i,target,Z.clone().addScaledVector(Y,.59));
  }
  finger(b,'R_',0,bow.clone().addScaledVector(Z,-.013),Y);
}
function piano(b,beat){
  for(const s of [-1,1]){
    const side=s>0?'L_':'R_';
    const tick=beat/(s>0?2:1),phase=tick%1,idx=s>0?0:1;
    const selected=keys(beat)[idx],next=keys(beat+(s>0?2:1))[idx];
    const fingerOn=1+(Math.floor(tick)*3+idx)%4;
    const anticipation=T.MathUtils.smoothstep(phase,.61,1);
    const u=T.MathUtils.lerp(-keyX(selected),-keyX(next),anticipation);
    const lift=Math.sin(phase*Math.PI)**2;
    const offset=(2.5-fingerOn)*.017*s;
    const frame=handFrame(b,side,V(0,-.27,1),V(-s,0,0));
    arm(b,s,V(u+offset,.864+.022*lift,.254),frame,V(.46*s,-1,-.35));
    for(let j=0;j<=4;j++){
      const key=j===0?u-.059*s:u+offset+(j-2.5)*s*.017;
      const h=j===fingerOn?.756+.023*lift:.788+.01*Math.sin(beat*3+j);
      finger(b,side,j,V(key,h,j===0?.348:.411-.006*Math.abs(2-j)),V(0,1,0));
    }
  }
}
function posture(state,k,a,t,beat,active){
  const {b,base,hip}=state;
  const seated=!a.band&&['cello','sit','piano'].includes(a.pose);
  const musician=a.band||['cello','bow','piano'].includes(a.pose);
  const work=a.pose==='work',lead=a.pose==='lead';
  const pulse=Math.sin(beat*Math.PI+(a.pose==='cello'?.22:0));
  const sway=Math.sin(t*1.44+a.phase),breath=Math.sin(t*2.16+a.phase);
  hip.position.copy(base);
  if(seated)hip.position.y=.569;
  else hip.position.x+=(musician?.023:.013)*sway;
  hip.position.y+=.003*breath;
  b.Spine1.rotation.set((work?.143:musician?.09:.018)+.013*breath,.03*sway,musician?.046*pulse:.021*sway);
  b.Spine2.rotation.set(musician?.037+.026*pulse:.019,lead?.06*sway:.016*breath,-.019*sway);
  b.Head.rotation.set((musician||work?.216:.021)+.025*breath,a.pose==='bow'?.54+.046*breath:musician?.064*pulse:.17*sway,
    (a.pose==='bow'?-.128:0)+.027*sway);
  if(a.pose==='scribe'||a.pose==='paint'){
    b.Spine1.rotation.x+=.112;
    b.Head.rotation.x+=.341+.032*Math.sin(beat*1.4);
    b.Head.rotation.y=-.247+.144*Math.sin(beat*Math.PI*.38);
  }else if(a.pose==='chant'){
    b.Head.rotation.x+=.084+.095*Math.cos(beat*1.18+a.phase);
  }
  const speak=Math.max(0,Math.min(1,((a.speechUntil||0)-t)*4));
  const syllable=Math.max(speak,['chant','sing','voice'].includes(a.pose)?.82:0)*(.52+.28*Math.sin(t*23)+.2*Math.sin(t*32));
  b.MJaw.rotation.x=syllable*.106;
  b.MBottomLip.position.y=state.lip-.004*syllable;
  b.Head.rotation.x+=speak*.044*Math.sin(t*6);
  for(const s of [-1,1]){
    const p=s>0?'L_':'R_';
    const leg=seated?(a.pose==='cello'?.244:.124):.126;
    const target=V(leg*s,.096,seated?.427:-.045+s*.045);
    reach(b[p+'Thigh'],b[p+'Calf'],b[p+'Foot'],target,V(s*(a.pose==='cello'?.28:.042),0,1));
    turn(b[p+'Foot'],Q().setFromAxisAngle(V(0,1,0),s*.068));
    b[p+'Clavicle'].rotation.z=s*(musician?.036*pulse:.012*breath);
    const blink=(t+a.phase)%4.49;
    b[(s>0?'L':'R')+'EyeBlinkTop'].position.y=state.eye[s]-.008*Math.max(0,1-Math.abs(blink-.087)/.086);
  }
  if(a.pose==='bow'||a.pose==='cello')bowed(k,a,b,t,beat);
  else if(a.pose==='piano'&&!a.band)piano(b,beat);
  else if(a.band)playBand(k,a.pose,beat,point(b.Head),state.cityId,(s,wrist,dir,index,pad)=>{
    const p=s>0?'L_':'R_';
    arm(b,s,wrist,handFrame(b,p,dir,index),['guitar','lute','electric','bass'].includes(a.pose)&&s<0?V(-1,.16,.58):V(.53*s,-1,-.34));
    const arch=['guitar','lute','electric','bass','sax'].includes(a.pose)?V(0,0,1):V(0,1,0);
    for(let i=0;i<=4;i++)finger(b,p,i,pad(i),arch);
  },a.note);
  else for(const s of [-1,1]){
    const p=s>0?'L_':'R_';
    const gesture=lead&&(s<0||active);
    const wrist=work?V(s*.17+.063*sway,1.105+.028*Math.sin(t*3+s),.327):
      gesture?V(s*(.225+.067*breath),1.086+.078*pulse+(active?.12:0),.276):
      seated?V(.164*s,.73+.019*breath,.274):V(.234*s,.884+.015*sway,.042+.018*breath);
    const f=work||seated?V(0,-.56,1):gesture?V(-s*.36,.39,1):V(-s*.16,-1,.19);
    const palm=work||seated?V(-s,0,0):gesture?V(0,1,0):V(0,0,1);
    arm(b,s,wrist,handFrame(b,p,f,palm),V(.61*s,-.77,-.63));
    for(let i=1;i<=4;i++){
      b[p+'Finger'+i+'1'].rotation.z=-s*(.31+.073*i+.08*breath);
      b[p+'Finger'+i+'2'].rotation.z=-s*.243;
    }
  }
}

// The left tile contains the clothes. Mask by joint influence as well as UV
// to leave hands, neckline, hair and the separately packed face untouched.
function wardrobe(mesh,c,a){
  const {geometry,material,skeleton}=mesh;
  if(!geometry.getAttribute('fabric')){
    const {skinIndex,skinWeight}=geometry.attributes;
    const mask=new Float32Array(skinIndex.count);
    for(let i=0;i<mask.length;i++){
      for(let j=0;j<4;j++){
        const joint=skeleton.bones[skinIndex.getComponent(i,j)];
        if(/Spine|Clavicle|UpperArm|Forearm/.test(joint.name))mask[i]+=skinWeight.getComponent(i,j);
      }
    }
    geometry.setAttribute('fabric',new T.BufferAttribute(mask,1));
  }
  const dye=new T.Color(patterns[c.id][1+(a.i%3===1?1:0)]).multiplyScalar(a.i%5===2?2.11:1.18);
  material.onBeforeCompile=shader=>{
    shader.uniforms.dye={value:dye};
    shader.vertexShader='attribute float fabric; varying float cloth;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\ncloth=fabric;');
    shader.fragmentShader='varying float cloth; uniform vec3 dye;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
      float coat=1.-smoothstep(.558,.572,vMapUv.x);
      coat*=smoothstep(.48,.92,cloth);
      coat*=1.-smoothstep(.045,.12,diffuseColor.r-diffuseColor.b);
      float luma=dot(diffuseColor.rgb,vec3(.21,.72,.07));
      vec3 weave=mix(diffuseColor.rgb,dye*(.91*sqrt(luma)+1.32*luma),.89);
      diffuseColor.rgb=mix(diffuseColor.rgb,weave,coat);
    `);
  };
}
export function cast(scene,c,actors){
  const cache=new Map();
  let disposed=false,pending=true;
  const ready=preloadCast().then(all=>{
    if(disposed)return;
    pending=false;
    let violin=0,cello=0;
    for(const a of actors){
      let slot=(a.i*5+c.seed)%8;
      if(a.pose==='bow')slot=[0,2,6,4][violin++%4];
      if(a.pose==='piano')slot=3;
      if(a.band&&a.pose!=='bow'){
        slot=(a.i*3+1+c.seed)%8;
        if(['sing','dance','gardener'].includes(a.pose))slot=[4,0,2,6][a.i%4];
        if(slot===5&&['medieval','blues','jazz','hiphop'].includes(c.id))slot=3;
      }
      if(c.id==='medieval'&&a.i<6)slot=[7,3,1,4,7,2][a.i];
      if(a.pose==='cello')slot=[3,1,7][cello++%3];
      if(a.pose==='lead')slot=[4,1,6,3,2,7][a.i];
      if(a.pose==='sit'&&slot===0)slot=2;
      const gltf=all[slot]||all.find(Boolean);
      if(!gltf)continue;
      const body=clone(gltf.scene),b={};
      let mesh;
      body.traverse(o=>{
        if(o.isBone)b[o.name]=o;
        if(o.isSkinnedMesh){
          mesh=o;mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;
          mesh.material=o.material.clone();
          mesh.material.map.anisotropy=4;
          wardrobe(mesh,c,a);
        }
      });
      const hip=b.Root||b.Pelvis;
      const rig=a.rig={cityId:c.id,b,body,mesh,hip,lip:b.MBottomLip.position.y,base:hip.position.clone(),eye:{1:b.LEyeBlinkTop.position.y,'-1':b.REyeBlinkTop.position.y}};
      rig.suit=costume(mesh,c,a,slot,cache);
      if(a.route){
        posture(rig,null,a,0,0,false);
        rig.weight=0;
        rig.mixer=new T.AnimationMixer(body);
        rig.clip=gltf.animations[0];
        rig.action=rig.mixer.clipAction(rig.clip).play();
      }
      if(a.route)body.scale.multiplyScalar(.94+.09*(.5+.5*Math.sin(a.phase*7)));
      body.visible=false;scene.add(body);
    }
  });
  function update(k,a,t,beat,active,d,visible){
    const state=a.rig;
    if(!state)return pending&&t<1.5;
    const {mesh,body}=state;
    body.visible=visible;
    if(!visible)return true;
    mesh.castShadow=state.suit.castShadow=d<22;
    const x=a.x+(a.ox||0),z=a.z+(a.oz||0),y=c.height(x,z)+(c.terrain?.bridge(x,z)?.016:0);
    body.position.set(x,y,z);body.rotation.y=a.yaw;
    k.at(x,y,z,a.yaw,()=>{
      if(k.contact)k.put('contact',0xffffff,0,c.roomAt(a.x,a.z)?.side?.048:.026,.016,1.33,1,.89);
      if(a.route){
        const dt=Math.max(0,t-(state.last??t));
        state.last=t;
        state.weight=T.MathUtils.damp(state.weight,t>0?a.pace:0,13,dt);
        state.action.setEffectiveWeight(state.weight);
        state.mixer.setTime((a.step/6.28+a.phase)*state.clip.duration);
        if(!a.pace&&state.weight<.01)posture(state,k,a,t,beat,false);
      }else posture(state,k,a,t,beat,active);
    });
    return true;
  }
  function dispose(){
    disposed=true;
    for(const a of actors)if(a.rig){
      a.rig.mesh.skeleton.dispose();
      a.rig.mixer?.stopAllAction();
    }
  }
  return {ready,update,dispose};
}
