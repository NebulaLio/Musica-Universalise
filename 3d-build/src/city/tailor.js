import {keys,keyX} from './chamber.js';
import * as T from 'three';
import {V,paint,shade,gold,wood,bronze} from './kit.js';
import {strings} from './lutherie.js';
import {TAU} from './plan.js';

// Horizontal cross sections, measured up from the soles. Flatten the front
// of the face and gather cloth around the waist, keeping a continuous normal.
function loft(sections,folds=0){
  const N=28,verts=[],index=[];
  sections.forEach(([y,rx,rz,oz=0],j)=>{
    for(let n=0;n<N;n++){
      const a=TAU*n/N,b=1+folds*Math.sin(11*a+.55*y);
      verts.push(rx*b*Math.sin(a),y,oz+rz*b*Math.cos(a));
      if(!j)continue;
      const p=(j-1)*N+n,q=(j-1)*N+(n+1)%N;
      index.push(p,q,p+N,q,q+N,p+N);
    }
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  g.setIndex(index);g.computeVertexNormals();
  return g;
}

export function tailoring(k){
  k.geos.head=loft([[1.445,.03,.029,.054],[1.465,.059,.061,.038],[1.51,.084,.091,.015],
    [1.562,.09,.1,.009],[1.592,.086,.096,.009],[1.609,.089,.103,.01],[1.656,.091,.102],
    [1.692,.078,.085],[1.725,.049,.059],[1.733,.001,.001]]);
  k.geos.bodice=loft([[.802,.125,.088],[.89,.164,.115],[1.01,.139,.095],[1.056,.136,.098],
    [1.179,.166,.115],[1.24,.177,.134,.018],[1.316,.189,.119],[1.362,.203,.093],
    [1.393,.169,.078],[1.427,.071,.069]],.021);
  k.geos.skirt=loft([[.143,.27,.277],[.204,.269,.26],[.48,.239,.21],[.81,.184,.146],[.925,.171,.126],[1.057,.136,.11]],.051);
  k.geos.contact=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const spot=paint(96,96,ctx=>{
    const radial=ctx.createRadialGradient(48,48,0,48,48,48);
    radial.addColorStop(0,'#140b19dd');radial.addColorStop(.5,'#150b164b');radial.addColorStop(1,'#150b1600');
    ctx.fillStyle=radial;ctx.fillRect(0,0,96,96);
  });
  k.contact=new T.MeshBasicMaterial({map:spot,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  k.geos.ball=new T.SphereGeometry(.5,8,6);
  k.geos.orb=new T.SphereGeometry(.5,6,4);
  k.solid=new T.MeshStandardMaterial({roughness:.77});
}

const coats=[0x4a3758,0xeee1c8,0x985f76,0x525c61,0x704f72,0xb37359,0xe4cca5,0x2d394a,0x876692];
const tones=[0xbd805f,0xf1b38a,0x915c44,0xe4ad87,0xa56a4b,0xf0bea0];
const hairs=[0x271822,0x49231c,0x23171c,0x714028,0x44303b,0x382021,0x241419];

export function resident(k,c,a,t,beat,cue){
  const {x,z,yaw,i,pose,step,pace}=a;
  const playing=pose==='bow'||pose==='cello';
  const sitting=['sit','cello','piano'].includes(pose),work=pose==='work';
  const long=i%3!==2,skirt=!sitting&&long&&i%2===0;
  const skin=tones[i%tones.length],hair=hairs[i%hairs.length];
  const cloth=coats[i%coats.length],trim=shade(cloth,.47);
  const shift=sitting?-.389:0;
  const walk=Math.sin(step)*pace;
  const breath=.008*Math.sin(t*2+i),rise=.034*Math.abs(walk)+breath;
  const swing=Math.sin(beat*Math.PI+i);
  const height=c.height(x,z)+(a.lift||0);
  k.at(x,height,z,yaw,()=>{
    const pants=long?0x503645:0x373240;
    const surface=c.roomAt(x,z) ? .048 : .026;
    k.put('contact',0xffffff,0,surface,.011,1.46,1,1.16);
    for(const s of [-1,1]){
      const foot=sitting?.456:s*.293*walk;
      const knee=sitting?.396:s*.15*walk+.058;
      const u=(pose==='cello'?.235:.105)*s,v=sitting?.497:.467;
      const lift=sitting?0:.124*Math.max(0,s*Math.cos(step))*pace;
      k.rod(pants,s*.093,.858+shift+rise,.004,u,v,knee,.087);
      k.rod(pants,u,v,knee,u,.111+lift,foot,.063);
      k.ball(pants,u,v,knee,.151,.156,.167);
      k.put('contact',0xffffff,u,surface+.003,foot+.051,.36,1,.493);
      k.ball(0x321e22,u,.065+lift,foot+.044,.133,.107,.256);
      k.ball(0x20171b,u,.024+lift,foot+.044,.135,.04,.257);
      k.pole(wood,u,.108+lift,foot,.073,.115);
    }
    k.at(0,shift+rise,0,0,()=>{
      k.put('bodice',cloth,0,0,0,1,1,1);
      if(skirt){
        k.put('skirt',shade(cloth,.76),0,0,0,1,1,1,-walk*.098);
        k.put('hoop',gold,0,.183,-.018*walk,.273,.276,.273,Math.PI/2-walk*.098);
      }
      if(!skirt)k.ball(pants,0,.841,0,.306,.193,.238);
      k.ball(trim,0,1.024,0,.297,.092,.227);
      k.box(bronze,0,1.028,.116,.064,.043,.012);
      k.pole(skin,0,1.44,0,.061,.176);
      // Lapels, collar lining, seams and fasteners.
      for(const s of [-1,1]){
        k.rod(trim,.071*s,1.403,.058,0,1.237,.151,.023);
        k.rod(0xeee0c5,.068*s,1.397,.052,.014*s,1.317,.128,.017);
      }
      for(let n=0;n<4;n++)k.ball(gold,0,1.086+n*.042,.105+.013*n,.012);
      for(const s of [-1,1]){
        k.rod(shade(cloth,.74),.121*s,1.083,.067,.082*s,1.223,.116,.004);
        k.rod(gold,.052*s,1.4,.089,0,1.3,.143,.003);
      }
      k.ball(gold,0,1.291,.147,.019,.031,.013);
      if(a.route){
        k.rod(wood,.14,1.375,.06,-.133,.977,.085,.019);
        k.box(wood,-.159,.911,.033,.118,.195,.217);
        k.box(bronze,-.218,.949,.033,.019,.09,.211);
        k.box(gold,-.234,.917,.033,.014,.052,.029);
      }
      k.at(.01*Math.sin(t+i),0,0,playing?.32:Math.sin(t*.61+i)*.093,()=>{
        const nod=pose==='piano'?.238+.052*swing:playing?.209+.037*swing:work?.28+.056*swing:sitting?.098:.019*Math.sin(t*1.6+i);
        const root=k.root;
        k.root=root.clone().multiply(new T.Matrix4().makeTranslation(0,1.45,0)).multiply(new T.Matrix4().makeRotationX(nod)).multiply(new T.Matrix4().makeTranslation(0,-1.45,0));
        k.put('head',skin,0,0,0,1,1,1);
        k.ball(hair,0,1.636,-.029,.209,.23,.219);
        if(long){
          k.ball(hair,0,1.535,-.09,.205,.252,.106);
          k.ball(hair,0,1.653,-.138,.153,.139,.148);
          k.hoop(gold,0,1.649,-.147,.074);
        }
        const blink=(t+i*.27)%4.4<.124;
        for(const s of [-1,1]){
          k.ball(skin,s*.089,1.549,.002,.036,.066,.044);
          if(long)k.put('hoop',gold,s*.098,1.501,.022,.019,.029,.019,0,s*.6);
          k.ball(0x5a342d,s*.036,1.582,.099,.038,blink?.004:.014,.009);
          if(!blink){
            k.ball(0xffe4c5,s*.036,1.581,.101,.029,.009,.009);
            k.ball(0x24141a,s*.035,1.581,.105,.012,.012,.006);
            k.ball(0xffedd3,s*.035,1.584,.108,.0036);
          }
          k.rod(hair,s*.018,1.604,.112,s*.059,1.603,.092,.005);
          k.put('ball',hair,s*.068,1.662,.077,.089,.151,.064,.28,s*.32,s*.46);
          k.ball(hair,s*.093,1.596,-.007,.031,.119,.098);
          for(let j=0;j<4;j++){
            const h=1.71-.022*j;
            k.put('ball',shade(hair,.84+j*.19),s*(.02+.019*j),h,.069,.069,.066,.095,.23,0,s*.49);
          }
        }
        k.rod(skin,0,1.593,.101,0,1.543,.123,.011);
        k.ball(skin,0,1.539,.121,.029,.022,.029);
        if(!long)k.ball(hair,0,1.477,.067,.109,.064,.082);
        k.ball(0x863f39,0,1.507,.106,.047,.009,.012);
        k.ball(0xc36f5e,0,1.5,.106,.035,.009,.011);
        if(i%4===1){
          for(let j=0;j<9;j++){
            const angle=j*.62-2.5;
            k.ball(shade(hair,1.17),.078*Math.sin(angle),1.671-.037*Math.cos(j*3),.073*Math.cos(angle),.068,.095,.084);
          }
        }
        if(i%6===3||a.route&&i%4===1){
          k.pole(0xc6905a,0,1.714,0,.211,.018);
          k.put('hem',0xe0ad78,0,1.76,0,.257,.114,.247);
          k.pole(cloth,0,1.732,0,.128,.026);
        }
        k.root=root;
      });
      const hands=playing?strings(k,pose,beat,skin):null;
      for(const s of [-1,1]){
        const f=pose==='piano',isLead=pose==='lead';
        const wrist=hands?hands[(s+1)/2]:f?V(-keyX(keys(beat)[s===1?0:1]),1.177+.014*Math.sin(beat*6.28+s),.401):
          work?V(.129*s+.06*Math.sin(t*2+s),1.063+.068*Math.cos(t*2+s),.41):
          isLead?V(.146*s,1.154+.043*swing*s+(cue?.12:0),.296):
          sitting?V(.129*s,1.164+.021*Math.sin(t*2+i),.335):V(.239*s,.863,.062-.217*walk*s);
        const arm=playing||f||isLead||sitting||work;
        const elbow=V(s*(arm?.285:.228),arm?1.048:1.082,arm?.129:.017-.101*walk*s);
        if(f)elbow.x=wrist.x*.68+s*.148;
        if(playing){
          elbow.x=(s<0?Math.min(-.243,wrist.x-.077):.312);
          elbow.y=Math.max(1.023,wrist.y-.206);
          elbow.z=wrist.z*.47;
        }
        if(pose==='cello'&&s<0){elbow.x=Math.min(-.34,wrist.x-.16);elbow.y=1.118;}
        k.rod(cloth,.169*s,1.338,0,...elbow.toArray(),.072);
        k.ball(cloth,.169*s,1.338,0,.15,.15,.156);
        k.ball(cloth,...elbow.toArray(),.146);
        const cuff=elbow.clone().lerp(wrist,.69);
        k.rod(skin,...elbow.toArray(),...wrist.toArray(),.039);
        k.rod(cloth,...elbow.toArray(),...cuff.toArray(),.06);
        k.rod(trim,...cuff.toArray(),...cuff.clone().lerp(wrist,.18).toArray(),.062);
        k.ball(skin,...wrist.toArray(),.079,.085,.072);
        if(playing&&s<0){
          for(let n=0;n<4;n++){
            const dx=(n-1.5)*.014;
            k.rod(skin,wrist.x+dx,wrist.y+.021,wrist.z+.016,wrist.x+dx-.01,wrist.y-.017,wrist.z+.049,.009);
            k.rod(skin,wrist.x+dx-.01,wrist.y-.017,wrist.z+.049,wrist.x+dx-.016,wrist.y-.032,wrist.z+.03,.008);
          }
        }
        if(!playing){
          for(let n=0;n<4;n++){
            const p=wrist.clone();p.x+=(n-1.5)*.014;
            k.rod(skin,...p.toArray(),p.x,p.y-(arm?.028:.067),p.z+(arm?.068:.021),.0074);
          }
        }
        if(isLead&&s>0)k.rod(gold,...wrist.toArray(),wrist.x-.089,wrist.y+.312,wrist.z+.14,.005);
      }
    });
  });
}
