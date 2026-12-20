import {V,bronze,wood,gold,lit,dark} from './kit.js';
import {page} from './fixtures.js';

const ink=0x211724,ivory=0xffdfab;
export function craft(k,pose,beat,head,cityId,hold){
  const phase=beat*Math.PI,pulse=Math.sin(phase),f=Math.cos(phase),sway=Math.sin(phase*.5);
  const is=names=>names.split(' ').includes(pose);

  const broadcast=cityId==='radio'||cityId==='tv';
  const mic=(x,z,h)=>{
    k.pole(ink,x,h*.5,z,.012,h);
    k.pole(bronze,x,.092,z,.148,.058);
    k.ball(0x96867b,x,h,z,.145,.234,.136);
    for(let j=-3;j<=3;j++)k.pole(j===-3?gold:ink,x,h+j*.021,z,.074-.002*j*j,.009);
    k.box(gold,x,h,z+.072,.012,.169,.006);
    for(const d of [-1,1])k.rod(bronze,x,h-.154,z,x+.097*d,h-.035,z,.008);
  };
  const deck=(x,z)=>{
    k.box(ink,x,1.108,z,.441,.133,.417);
    k.pole(0x736657,x,1.18,z,.188,.013);
    k.pole(ink,x,1.191,z,.178,.01);
    for(const r of [.093,.112,.133,.164])k.hoop(0x453443,x,1.198,z,r,true,false,true);
    k.pole(0xb94132,x,1.2,z,.059,.009);
    k.ball(gold,x+.039*Math.cos(phase),1.206,z+.039*pulse,.012);
    k.pole(ivory,x,1.208,z,.007,.016);
    k.rod(gold,x+.187,1.246,z+.131,x+.086,1.21,z-.06,.009);
    k.box(ivory,x+.083,1.213,z-.066,.036,.023,.037);
  };
  const spool=(x,y,z,r)=>{
    k.rod(ink,x,y,z-.036,x,y,z+.03,r);
    k.hoop(bronze,x,y,z+.041,r);
    for(let j=0;j<3;j++){
      const a=phase*.64+j*Math.PI/3;
      k.box(gold,x,y,z+.042,r*1.93,.017,.015,0,0,a);
    }
    k.ball(lit,x,y,z+.049,.037);
  };
  const grasp=(s,x,y,z,v=0)=>{
    const tip=V(x,y,z);
    const aim=V(-s*.42,v+.104*Math.sin(phase+s),1).normalize();
    hold(s,tip.clone().addScaledVector(aim,-.131),aim,V(0,1,0),i=>V(x+(i===0?s:-s)*.016,y+.019*(2-i),z+.016+.004*Math.cos(phase+i)));
  };
  const touch=(s,x,y,z)=>{
    hold(s,V(x+s*.023,y+.081,z-.13),V(-.159*s,-.28+.088*Math.sin(phase+s),1),V(-s,0,0),
      n=>V(x+(n-2)*.016*s,y+(n===2?.004+.004*Math.sin(phase+s):.012+.006*f),z-.007*(n-2)**2));
  };
  if(pose==='chant'){
    const y=1.196+.019*sway;
    const root=k.root;
    k.root=root.clone().multiply(root.clone().makeRotationX(-.636).setPosition(0,y,.346));
    page(k,0,0,0,.85);
    k.root=root;
    for(const s of [-1,1])grasp(s,s*.199,y-.034,.334,.31);
  }else if(pose==='rope'){
    k.rod(bronze,0,.58,.332,0,4.429,.332,.018);
    for(let j=0;j<24;j++)k.pole(0xddad6b,0,.658+.073*j,.332,.021,.021);
    for(const s of [-1,1])grasp(s,.012*s,1.276+.158*pulse+s*.104,.336,.47);
    k.ball(wood,0,.592,.332,.089,.12,.089);
  }else if(pose==='harp'){
    k.rod(wood,-.302,.273,.374,.245,1.463,.389,.056);
    k.rod(gold,-.302,.273,.374,-.287,1.317,.374,.023);
    k.rod(gold,-.301,1.302,.376,.274,1.49,.381,.039);
    k.box(wood,-.298,.164,.37,.213,.297,.246);
    for(let j=0;j<17;j++){
      const x=-.265+j*.029;
      k.rod(j%5?ivory:0xcb4523,x,.353+j*.063,.374,x,1.312+j*.01,.382,.00157);
      k.ball(gold,x,1.314+j*.01,.418,.016);
    }
    for(const s of [-1,1])grasp(s,-.107+s*.101+.035*Math.sin(phase+s),1.113+.111*Math.cos(phase+s),.372,.31);
  }else if(is('sing voice conduct dance listen record')){
    if(pose==='listen'&&broadcast)mic(-.249,.321,head.y-.031);
    if(is('sing record')){
      k.pole(ink,0,.737,.32,.011,1.462);
      k.pole(ink,0,.071,.32,.175,.042);
      k.rod(bronze,0,1.44,.32,0,head.y-.023,.208,.023);
      k.ball(0xb8afaa,0,head.y-.023,.208,.077,.076,.084);
    }
    for(const s of [-1,1]){
      const x=s*(.289+.122*f),y=1.234+.214*Math.sin(phase+s);
      if(pose==='conduct'&&s<0)k.rod(ivory,x,y,.405,x+.18,y+.234,.517,.006);
      if(pose==='listen')grasp(s,.126*s,head.y+.052,.051,.77);
      else if(pose==='dance')grasp(s,x*1.42,y+.152,.246,.55);
      else if(is('sing record')&&s<0)grasp(s,0,1.308+.014*f,.315);
      else grasp(s,x,y,.405,.3);
    }
  }else if(is('flute sax')){
    const reed=pose==='sax',tone=reed?gold:0xe8cd92;
    const a=head.clone().add(V(0,-.02,.129));
    const p=u=>a.clone().addScaledVector(reed?V(.122,-.6,.27):V(-.571,-.131,.224),u);
    k.rod(tone,...a.toArray(),...p(1).toArray(),reed?.026:.013);
    if(reed){
      k.rod(gold,...p(1).toArray(),.168,.91,.499,.041);
      k.put('hem',gold,.168,1.026,.52,.169,.283,.168,Math.PI+.356);
      k.hoop(gold,.168,1.154,.566,.089,true);
    }
    for(let j=0;j<10;j++)k.ball(ink,...p(.19+j*.067).toArray(),.027);
    for(const s of [-1,1]){
      const q=p(s>0?.279:.616);
      grasp(s,q.x,q.y+.01*Math.sin(phase+s),q.z);
    }
  }else if(pose==='drum'){
    k.pole(wood,0,.774,.449,.265,.372);
    k.pole(ivory,0,.968,.449,.273,.026);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      k.pole(gold,.26*Math.cos(a),.782,.449+.26*Math.sin(a),.009,.351);
    }
    k.pole(ink,0,.337,.449,.042,.546);
    for(const s of [-1,1]){
      const y=Math.max(0,pulse*s);
      k.rod(wood,.215*s,1.071+y*.142,.302,.08*s,.991+y*.31,.442,.011);
      grasp(s,s*.215,1.071+y*.142,.302,-.41);
    }
  }else if(is('piano synth organ')){
    k.box(ink,0,.898,.507,1.42,.178,.47);
    for(let j=0;j<32;j++)k.box(ivory,(j-15.5)*.039,.958,.748,.037,.086,.043);
    for(const s of [-1,1])k.box(wood,s*.602,.471,.522,.102,.8,.321);
    for(let n=0;n<38;n++){
      const x=(n-18.5)*.034;
      k.box(ivory,x,.993,.427,.033,.032,.239);
      if(n%7!==2&&n%7!==6)k.box(ink,x+.017,1.021,.47,.021,.039,.136);
      if(pose==='organ')k.pole(gold,x,1.144,.729,.015,.27+.184*Math.cos(n*.44));
      if(pose==='synth')k.pole(n%3?gold:lit,x,1.046,.638,.013,.073,true);
    }
    if(pose==='piano'){
      k.box(wood,0,1.01,.754,1.427,.461,.184);
      k.box(ink,0,1.241,.724,1.47,.069,.278);
    }
    for(const s of [-1,1])touch(s,s*.174+.094*Math.sin(phase*.45+s),1.012+.044*Math.max(0,s*f),.392);
  }else{
    k.box(wood,0,.984,.477,1.54,.089,.612);
    for(const s of [-1,1])for(const j of [-1,1])k.box(bronze,.651*s,.505,.47+j*.223,.073,.936,.081);
    let y=1.041;
    if(is('scribe paint')){
      page(k,0,1.054,.464,1.441);
      y=1.111;
      const x=-.194+.119*Math.sin(phase*.38);
      const z=.455+.015*Math.sin(phase*2.9),quill=pose==='scribe';
      k.rod(ink,x,1.09,z,x-.108,1.347,z-.104,.005);
      if(quill){
        k.put('ball',ivory,x-.113,1.366,z-.104,.049,.202,.013,-.28,0,.426);
        k.rod(gold,x-.077,1.281,z-.073,x-.154,1.454,z-.124,.002);
        for(let j=0;j<11;j++){
          const t=j/10,w=.023*Math.sin(t*Math.PI);
          const u=x-.077-t*.076,h=1.281+t*.173,v=z-.072-t*.051;
          for(const d of [-1,1])k.rod(0xe2be88,u,h,v,u+d*w-.008,h+.017+d*w*.44,v-.005,.0012);
        }
      }else k.rod(wood,x-.051,1.212,z-.048,x-.108,1.347,z-.104,.012);
      k.pole(ink,-.472,1.111,.484,.063,.144);
      k.pole(bronze,-.472,1.184,.484,.052,.018);
      k.pole(ink,-.472,1.194,.484,.039,.004);
      grasp(-1,x-.037,1.173,z-.035);
      touch(1,.218,y,.427);
      return;
    }else if(is('console play camera')){
      // Keep the operator's fingertips in view from either side of the desk.
      const level=cityId==='internet'?0x5bd2f0:cityId==='tv'?0xff4558:0xffaf59;
      k.box(ink,0,1.05,.477,1.42,.064,.555);
      for(let n=-5;n<=5;n++){
        const x=n*.063;
        if(cityId==='internet'||pose==='play'){
          for(let d=-1;d<=1;d++)k.box(n===2?level:ivory,x,1.092+.009*Math.sin(n+phase),.405+d*.045,.05,.026,.039);
        }else{
          k.box(0x74697c,x,1.086,.388,.018,.012,.181);
          k.box(n%4?ivory:level,x,1.096,.388+.049*Math.sin(n+phase*.68),.041,.022,.028);
        }
      }
      if(broadcast)mic(-.556,.416,1.456);
      if(cityId==='cassette'){
        k.box(wood,.497,1.238,.604,.443,.338,.183);
        for(const s of [-1,1])spool(.49+s*.102,1.272,.71,.091);
      }else{
        k.at(.499,0,.581,-.362,()=>{
          k.box(0x34303c,0,1.22,0,.392,.327,.107);
          k.box(ink,0,1.227,-.055,.351,.256,.041);
          for(let j=0;j<12;j++)k.box(level,(j-5.5)*.026,1.217,-.08,.019,.111+.087*Math.sin(j*.68+beat),.012,0,0,0,true);
          for(let j=-4;j<=4;j++)k.box(ink,j*.025,1.251,.057,.011,.09,.013);
          k.box(level,0,1.144,.056,.108,.022,.013,0,0,0,true);
        });
      }
      for(let i=0;i<20;i++){
        const x=(i-9.5)*.032,v=.022+.058*(.5+.5*Math.sin(i*.5+phase));
        k.box(i%5?level:lit,x,1.083+v/2,.664,.022,v,.026,0,0,0,true);
      }
      if(!broadcast)for(let d=0;d<2;d++)for(let j=0;j<3;j++)k.pole(j===2?level:bronze,-.632+d*.119,1.12,.341+j*.119,.033,.077);
      y=1.101;
    }else if(pose==='candle'){
      for(let i=-4;i<=4;i++){
        const h=.23+.114*Math.cos(i);
        k.pole(ivory,i*.137,1.035+h*.5,.598,.037,h);
        k.ball(lit,i*.137,1.092+h,.598,.048,.126,.048,true);
      }
      k.pole(creamWax,0,1.073,.344,.107,.079);y=1.13;
    }else if(cityId==='vinyl'){
      deck(.446,.487);
      k.pole(ink,-.262,1.056,.436,.216,.031);
      k.pole(0xff8d4a,-.262,1.076,.436,.071,.012);
      k.pole(gold,-.262,1.087,.436,.009,.026);y=1.097;
    }else if(cityId==='cassette'||pose==='sort'){
      for(let j=-3;j<=3;j++){
        const x=j*.202;
        k.box(j%2?0xa4433f:ink,x,1.054,.456,.181,.039,.128);
        k.box(ivory,x,1.076,.459,.158,.006,.082);
        for(const d of [-1,1])k.pole(ink,x+d*.044,1.081,.454,.014,.008);
      }
      k.box(wood,-.394,1.194,.66,.627,.328,.165);
      for(const d of [-1,1])spool(-.391+d*.146,1.204,.748,.128);
      y=1.086;
    }else if(pose==='gardener'){
      for(let n=-3;n<=3;n++){
        k.pole(0x376431,n*.132,1.163,.624,.018,.265);
        k.ball(0xdb638a,n*.132,1.31,.624,.122,.117,.121);
      }
    }else{
      for(let n=0;n<5;n++)k.box(n%2?gold:wood,-.51+n*.084,1.056,.585,.043,.053,.236);
      k.box(ivory,.073,1.064,.418,.432,.069,.258);y=1.105;
    }
    for(const s of [-1,1])touch(s,.121*s+.084*Math.sin(phase*.71+s),y+.038*Math.max(0,pulse*s),.419);
  }
}
const creamWax=0xebbe7a;
