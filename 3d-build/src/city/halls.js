import * as T from 'three';
import {shade,gold,wood,bronze,lit,paint} from './kit.js';
import {TAU} from './plan.js';
import {lantern} from './streets.js';
import {grand} from './lutherie.js';
import {lavender} from './valley.js';

const oak=0x753d29,teak=0xa8663f,ink=0x302138,stone=0xefccaf;
function bench(k,x,z,w,h=.45){
  for(const u of [-1,1])for(const v of [-1,1])k.pole(wood,x+u*(w/2-.09),h/2,z+v*.146,.032,h);
  k.box(ink,x,h,z,w,.104,.43);
  k.box(0x88415b,x,h+.046,z,w-.04,.052,.39);
}
function plaque(k,r){
  const map=paint(1024,224,(ctx,w,h)=>{
    ctx.fillStyle='#302335';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#eac086';ctx.lineWidth=4;
    ctx.strokeRect(10,10,w-20,h-20);ctx.strokeRect(21,21,w-42,h-42);
    ctx.fillStyle='#ffe5b3';ctx.font='96px "Noto Serif TC","Microsoft JhengHei",serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText([...r.title].join(' '),w/2,h/2+3);
  });
  const face=new T.Mesh(new T.PlaneGeometry(2.9,.636),new T.MeshBasicMaterial({map}));
  face.position.set(0,3.99,r.d/2+.205);face.applyMatrix4(k.root);k.scene.add(face);
}

function decoration(k,r){
  const x=r.w/2,z=r.d/2,i=r.site;
  const tint=[0x832d52,0x403051,0x49346e,0x485566,0x2d5753,0x6b3332][i];
  // Each rehearsal room has a different pair of harmonic traces.
  const map=paint(768,384,(ctx,w,h)=>{
    ctx.fillStyle='#092225';ctx.fillRect(0,0,w,h);
    for(let channel=0;channel<2;channel++){
      ctx.strokeStyle=channel?'#ebc585':'#88e0cb';
      ctx.lineWidth=3;ctx.beginPath();
      for(let n=0;n<=600;n++){
        const x=n/600;
        const y=Math.sin(TAU*(i+2+channel)*x)*Math.sin(Math.PI*x);
        ctx.lineTo(24+x*(w-48),h*(.5+.35*y));
      }
      ctx.stroke();
    }
  });
  function picture(w,h,u,v,b,yaw=0){
    k.at(u,v,b,yaw,()=>{
      const mural=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
      mural.applyMatrix4(k.root);k.scene.add(mural);
      k.box(ink,0,0,-.099,w+.27,h+.27,.139);
      for(const s of [-1,1]){
        k.box(gold,s*(w*.5+.026),0,0,.064,h+.14,.069);
        k.box(gold,0,s*(h*.5+.029),0,w+.13,.064,.069);
        k.box(bronze,s*(w*.5+.109),0,0,.03,h+.25,.082);
        k.box(bronze,0,s*(h*.5+.11),0,w+.21,.03,.082);
      }
      k.box(bronze,0,-h*.5-.214,.024,.531,.127,.028);
    });
  }
  if(i===2||i===5)picture(4.64,2.32,0,2.63,-z+.38);
  else{
    picture(2.95,1.475,-x+.45,2.63,0,Math.PI/2);
    if(i===0){
      // Polished resonator tubes, voiced in two mirror-image ranks.
      for(let n=-11;n<=11;n++){
        const u=n*.185,h=1.87+.15*Math.abs(n)+.49*Math.cos(n*.58);
        k.pole(n%2?0xd2a464:0xffda94,u,.57+h/2,-z+.32,.081,h);
        k.pole(ink,u,.587+h,-z+.32,.074,.016);
        k.pole(wood,u,1.095,-z+.32,.089,.091);
        k.box(ink,u,1.18,-z+.24,.088,.127,.025);
        k.box(lit,u,.55+h*.5,-z+.241,.009,h-.18,.012,true);
      }
      k.box(oak,0,.32,-z+.32,4.29,.58,.52);
    }else if(i===4){
      for(let j=0;j<8;j++)k.put('ring',gold,0,2.47,-z+.49,1.46,1.46,.53,0,j*.38,0);
      for(let n=-8;n<=8;n++)k.box(lit,n*.136,2.47,-z+.72,.019,.32+Math.cos(n*.41)**2,.027,0,0,0,true);
    }else{
      for(let j=0;j<3;j++)k.hoop(gold,0,2.63,-z+.309,1.27+j*.16);
      for(let n=0;n<48;n++){
        const a=n*Math.PI/24;
        k.box(lit,1.19*Math.cos(a),2.63+1.19*Math.sin(a),-z+.37,n%4?.063:.27,.027,.03,0,0,a,true);
      }
    }
  }
  for(const s of [-1,1]){
    // Upper gallery, exterior shutters, balconies and climbing vines give
    // the back and sides of a building the same depth as the entrance.
    k.at(s*(x+.19),0,0,s*Math.PI*.5,()=>{
      k.box(teak,0,.39,0,r.d+.21,.78,.23);
      k.box(gold,0,.78,.117,r.d+.2,.063,.04);
      for(let j=-1;j<2;j++){
        const u=j*(r.d-.4)/3;
        k.box(oak,u,2.56,.052,1.69,2.76,.15);
        k.box(ink,u,2.56,.14,1.499,2.59,.04);
        for(const dir of [-1,1]){
          k.box(j===0?0x935954:0xffcd8d,u+.34*dir,2.49,.178,.601,2.25,.036,0,0,0,j!==0);
          k.box(tint,u+1.013*dir,2.47,.216,.43,2.35,.133,0,.38*dir);
          for(let m=-5;m<=5;m++)k.box(wood,u+1.013*dir,2.48+.195*m,.29,.412,.059,.093,.18,.38*dir);
        }
        for(let m=-1;m<=1;m++)k.box(ink,u,2.43+m*.571,.23,1.491,.06,.102);
        k.box(stone,u,1.19,.24,2.17,.159,.66);
        k.box(wood,u,3.97,.24,2.46,.127,.77,.23);
        k.box(gold,u,3.871,.63,2.39,.056,.063);
        k.box(tint,u,1.36,.369,1.66,.3,.403);
        for(let n=0;n<39;n++){
          const v=u+(k.random()-.5)*1.61;
          k.dot(n%3?0x455445:0x738550,v,1.52,.552,.29,.34,.26);
          k.dot(n%3?0xd87eae:0xffb090,v,1.607+.068*Math.sin(n),.64,.125,.14,.101);
        }
      }
      k.box(wood,0,4.471,.123,r.d+.32,.254,.24);
      for(let j=0;j<17;j++)k.box(teak,(j-8)*r.d/17,4.321,.175,.137,.317,.266);
    });
    // Gathered velvet curtains and a tied gold cord at the back of the hall.
    for(let n=0;n<11;n++){
      const a=(n-5)/5;
      const col=shade(tint,.82+.27*Math.sin(n*2.6));
      const x0=s*(2.39+.18*a);
      k.rod(col,s*(2.23+.46*a),4.38,-z+.724,x0,1.6,-z+.763,.117);
      k.rod(col,x0,1.6,-z+.763,s*(2.4+.29*a),.047,-z+.78,.127);
    }
    k.box(gold,2.39*s,1.6,-z+.88,.67,.089,.087);
    lantern(k,s*1.92,3.99,-z+1.1,.65);
    k.pole(bronze,s*1.92,4.382,-z+1.1,.031,.538);
  }
  for(let j=0;j<40;j++){
    const u=(j-19.5)*r.w/40;
    const h=1.43-Math.abs(u)*.286;
    for(const dir of [-1,1])k.box(oak,u,4.75+h/2,z*dir,r.w/40+.007,h,.195);
  }
}

function roomShell(k,r){
  const {w,d}=r,x=w/2,z=d/2;
  const plaster=r.side?0xd9ab91:0xe6bba3;
  // Plinth and individual timber floor boards.
  k.box(oak,0,-.188,0,w,.33,d);
  for(let i=0;i<41;i++){
    const u=(i-20)*w/41;
    for(let j=0;j<4;j++)k.box(shade(teak,.6+.42*k.random()),u,-.018,(j-1.5)*d/4,w/41-.005,.045,d/4-.007);
  }
  k.box(plaster,0,2.414,-z,w,4.84,.24);
  const silk=[0x86284e,0x413863,0x40366c,0x524461,0x285451,0x693536][r.site];
  k.box(silk,0,.016,-.41,w*.64,.022,d*.57);
  for(const s of [-1,1]){
    for(const m of [.08,.17]){
      k.box(0xe9b777,0,.034,-.41+s*(d*.285-m),w*.64-.16,.007,.018);
      k.box(0xe9b777,s*(w*.32-m),.034,-.41,.018,.007,d*.57-.16);
    }
    k.box(plaster,s*x,2.45,0,.24,4.9,d);
    k.box(oak,s*(x-.138),.592,0,.07,1.2,d);
    k.box(gold,s*(x-.202),1.194,0,.091,.05,d);
    k.box(teak,s*(x-.175),.08,0,.09,.16,d);
    for(let j=-3;j<=3;j++){
      const a=j*(d-.7)/7;
      k.box(wood,s*(x-.19),2.41,a,.18,4.83,.125);
      k.box(bronze,s*(x-.28),4.1,a,.12,.22,.29);
      k.rod(teak,s*(x-.22),3.48,a,s*(x-1.24),4.64,a,.079);
    }
    // Two glazed bays with deep timber reveals on each side of the door.
    const bay=(x-1.55)/2;
    for(const b of [0,1]){
      const u=s*(1.55+bay*(b+.5));
      k.box(plaster,u,.42,z,bay,.84,.33);
      k.box(plaster,u,3.83,z,bay,1.91,.33);
      k.box(wood,u,1.885,z,bay,.072,.13);
      for(const n of [-1,0,1])k.box(ink,u+bay*.38*n,1.84,z,.059,2.18,.094);
      k.box(teak,s*(1.55+bay*b),2.44,z,.19,4.89,.42);
      k.box(stone,u,.846,z,bay+.04,.105,.58);
      k.box(bronze,u,2.95,z,bay,.153,.62);
      k.box(silk,u,3.1,z+.35,bay+.01,.09,1.07,.22);
      for(let i=-2;i<=2;i++)k.box(i%2?gold:silk,u+i*bay/5,2.928,z+.83,bay*.184,.14,.048);
    }
    for(const dir of [-1,1])k.box(stone,s*x,2.44,dir*z,.41,4.88,.44);
    k.box(wood,s*1.506,1.64,z,.19,3.28,.49);
    k.box(gold,s*1.398,1.64,z+.14,.048,3.28,.063);
    // Open door leaves set back against the inner wall.
    k.box(oak,s*1.59,1.49,z-.86,.095,2.98,1.422);
    for(const v of [.65,1.89])k.box(teak,s*1.536,v,z-.86,.035,.897,1.141);
    k.ball(gold,s*1.48,1.046,z-1.39,.091);
    lantern(k,s*1.77,2.19,z+.64,.79);
    k.box(wood,s*1.77,2.71,z+.4,.065,.072,.52);
    // Carved ridgeline and rafters. Rain sheds to either eave.
    k.box(ink,s*x*.52,5.48,0,x*1.21,.175,d+1.18,0,0,-s*.28);
    for(let n=-4;n<=4;n++){
      k.box(oak,s*x*.5,5.29,n*d/8,x*1.07,.172,.16,0,0,-s*.28);
    }
    for(let j=0;j<16;j++){
      k.box(r.side?teak:bronze,s*(j+.5)*x/16,4.85,0,.087,.38,d+.84);
    }
  }
  k.box(teak,0,4.1,z,3.11,1.36,.31);
  for(let i=0;i<36;i++){
    const a=Math.PI*(i+.5)/36;
    k.box(gold,1.44*Math.cos(a),2.71+.79*Math.sin(a),z+.071,.157,.163,.32,0,0,a);
    k.rod(bronze,1.44*Math.cos(a),2.71+.79*Math.sin(a),z,1.44*Math.cos(a),3.63,z,.035);
  }
  plaque(k,r);
  k.box(ink,0,4.63,z,w+.59,.22,.8);
  for(let j=-2;j<=2;j++)k.box(wood,0,4.38,j*d/5,w,.22,.23);
  k.pole(bronze,0,3.92,0,.026,1.02);k.hoop(wood,0,3.477,0,.93,true);
  for(let i=0;i<8;i++){
    const a=i*TAU/8;
    k.rod(gold,0,3.92,0,.93*Math.sin(a),3.48,.93*Math.cos(a),.017);
    lantern(k,.93*Math.sin(a),3.27,.93*Math.cos(a),.53);
  }
  // Back wall library, individually bound scores with gilded spines.
  for(const s of [-1,1]){
    const a=s*(x-1.38);
    k.box(ink,a,1.822,-z+.2,2.17,3.7,.29);
    for(let j=0;j<7;j++){
      k.box(oak,a,.2+j*.55,-z+.39,2.24,.065,.54);
      if(j===6)continue;
      for(let n=-8;n<=8;n++){
        const v=a+.12*n,h=.28+.213*k.random();
        k.box([ink,oak,0x586575,0x8b4254,0xb2763e][Math.floor(k.random()*5)],v,.23+j*.55+h/2,-z+.46,.112,h,.277);
        k.box(gold,v,.32+j*.55,-z+.601,.099,.018,.008);
      }
    }
  }
  decoration(k,r);
}

// Each hall has a real aperture. Desks and racks are shared by the rendering
// and collision passes. Performers use the same local coordinates as their props.
export function halls(k,c){
  c.staff=[];
  for(const r of c.rooms){
    const {x,z,y,site:i}=r,angle=r.side?Math.PI/2:0;
    const block=(u,v,w,d)=>c.block(...r.point(u,v),r.side?d:w,r.side?w:d);
    const staff=(u,v,yaw,pose,line)=>c.staff.push({point:r.point(u,v),yaw:angle+yaw,pose,line});
    k.at(x,y,z,angle,()=>{
      roomShell(k,r);
      for(const s of [-1,1])block(s*(r.w/2-1.38),-r.d/2+.33,2.22,.68);
      if(i===0){
        for(let j=0;j<3;j++){
          const u=(j-1)*1.93,v=j===1?-2.58:-1.72;
          staff(u,v,(1-j)*.43,j===1?'cello':'bow',j===1?'大提琴手正用空弦替兩把小提琴定音。':'聽下一次換弓，弓毛一直貼著琴弦。');
          if(j===1)bench(k,u,v,.67);
          const offset=j===1?.676:.361;
          k.pole(ink,u+offset,.47,v+.93,.019,.96);
          k.pole(ink,u+offset,.04,v+.93,.19,.042);
          k.box(ink,u+offset,1.038,v+.93,.53,.31,.042,.34);
          k.box(0xffe5bd,u+offset,1.063,v+.897,.472,.26,.017,.34);
          for(let n=0;n<15;n++){
            const h=(n-7)*.014;
            k.box(ink,u+offset,1.071+h,v+.886+h*.355,.413,.001,.002,.34);
            for(const s of [-1,1])k.ball(ink,u+offset+s*k.random()*.183,1.071+h,v+.884+h*.355,.011,.007,.004);
          }
          block(u,v+.39,1,1.47);
        }
      }else if(i===2){
        k.at(-.78,.031,-2.45,.26,()=>grand(k));
        const [px,pz]=r.point(-.78,-2.45);
        c.piano=[px,y+.031,pz,angle+.26];
        bench(k,-.486,-1.311,.83);block(-.78,-2.5,2.25,3.11);
        staff(-.486,-1.311,Math.PI+.26,'piano','鋼琴家在反覆練習銀幕日出時的尾奏。');
        staff(1.66,-2.1,-.58,'bow','我沿著鋼琴的尾音接進第二句。');block(1.66,-2.1,.67,.59);
      }else{
        k.box(oak,0,.922,-.94,4.91,.14,1.04);
        for(const u of [-2.27,2.27])k.box(teak,u,.448,-.94,.218,.91,.9);
        block(0,-.94,4.91,1.04);
        staff(.21,-1.71,0,'work',['正在比對兩列石門的節拍。','風速變了，採音師正在推低環境聲。','剪輯師把日出和黃昏兩段底片接了起來。'][i-3]);
        block(.21,-1.71,.58,.5);
        lantern(k,2.14,1.32,-.98,.72);
        if(i===3){
          k.pole(bronze,-1.3,1.49,-.87,.042,1);
          for(let n=0;n<3;n++)k.hoop(n===1?bronze:gold,-1.3,1.86,-.87,.56+n*.06);
          for(let j=0;j<60;j++){
            const a=j*TAU/60;
            k.box(lit,-1.3+.512*Math.sin(a),1.86+.512*Math.cos(a),-.85,.018,j%5?.045:.118,.019,0,0,-a,true);
          }
          k.rod(gold,-1.3,1.86,-.8,-1.1,2.17,-.8,.015);
          k.rod(gold,-1.3,1.86,-.8,-1.62,2.03,-.8,.017);
        }else if(i===4){
          for(let n=0;n<13;n++){
            const u=-2.14+.116*n,h=1.05+.89*Math.sin(n*.12);
            k.pole(bronze,u,1+h/2,-1.21,.052,h);
            k.pole(gold,u,1+h,-1.21,.059,.062);
          }
          k.rod(ink,1.27,1,-1.22,1.71,1.92,-1.22,.027);k.ball(0x655760,1.71,1.93,-1.22,.212,.316,.212);
        }else{
          k.box(ink,-1.32,1.49,-1.06,1.73,1.02,.29);
          for(const s of [-1,1]){
            const u=-1.32+s*.419;
            k.pole(wood,u,1.54,-.87,.053,.08);
            k.hoop(gold,u,1.54,-.868,.388);
            k.hoop(bronze,u,1.54,-.868,.22);
            for(let j=0;j<5;j++){
              const a=TAU*j/5;
              k.rod(bronze,u,1.54,-.865,u+Math.sin(a)*.389,1.54+Math.cos(a)*.389,-.865,.039);
            }
          }
        }
        for(let n=0;n<13;n++){
          const u=-.22+n*.089;
          k.box(ink,u,1.009,-1.04,.029,.024,.626);
          k.box(n%2?gold:lit,u,1.037,-1.04+Math.sin(n*2)*.244,.068,.045,.076);
          k.ball(0xffb455,u,1.038,-.578,.026,.02,.026,true);
        }
      }
      for(const s of [-1,1]){
        const u=s*(r.w/2-.87);
        bench(k,u,.29,1.29);block(u,.29,1.37,.46);
        staff(u,.29,-s*.24,'sit','我在等下一次合奏，這個位置剛好能聽清低音。');
        k.at(u,.012,r.d/2-.96,0,()=>{
          k.box(teak,0,.24,0,1.11,.48,.64);
          lavender(k,1.1);
        });
        block(u,r.d/2-.96,1.15,.73);
      }
    });
    if(r.side){
      k.box(teak,-5.59,y-.062,z,.9,.118,2.69);
      for(const s of [-1,1])k.box(bronze,-5.59,y+.008,z+s*1.334,.9,.04,.036);
    }
  }
}

export function belvedere(k,c){
  const x=13.8,z=-10,y=c.level(-6)+2.6;
  k.geos.deck=new T.CylinderGeometry(.5,.5,1,64);
  k.at(x,y,z,0,()=>{
    for(const [h,r,d,col] of [[-.14,5.02,.28,wood],[-.39,4.87,.2,gold],[-.63,4.5,.33,ink],[-1,3.48,.42,bronze],[-1.4,2.69,.4,ink],[4.12,4.77,.3,bronze],[4.43,4.97,.2,gold],[4.59,4.5,.18,ink],[9.01,2.07,.21,bronze],[10.99,2,.17,bronze]]){
      k.put('deck',col,0,h,0,2*r,d,2*r);
    }
    k.put('deck',lit,0,10,0,2.32,1.84,2.32,0,0,0,true);
    for(let j=0;j<4;j++){
      const h=5.02+j*1.17;
      k.hoop(gold,0,h,0,2.95-j*.391,true,false,true);
      k.hoop(lit,0,h-.07,0,2.94-j*.391,true,true,true);
    }
    for(let j=0;j<48;j++){
      const a=j*TAU/48;
      k.at(0,0,0,a,()=>{
        if(j<39||j===47){
          k.pole(bronze,0,.55,4.85,.032,1.13);
          k.rod(gold,0,1.09,4.85,.634,1.09,4.81,.039);
        }
        if(j%4===0){
          k.pole(gold,0,2.01,3.98,.084,4.1);
          k.rod(bronze,0,4.6,3.16,0,9.04,1.49,.081);
          k.rod(gold,0,4.6,3.16,1.14,9.04,1.24,.048);
          k.rod(lit,0,4.62,3.15,.37,8.95,1.38,.042,true);
          k.pole(ink,0,10,1.34,.053,2);
          k.rod(wood,0,11,1.95,0,12.07,0,.063);
          lantern(k,0,3.26,3.885,.51);
        }
        k.pole(lit,0,-1.26,2.61,.047,1.38+.49*Math.cos(a*6),true);
      });
    }
    k.glow(0,10,1.4,8);
    k.put('cone',ink,0,11.471,0,4.01,1.19,4.01);
    k.pole(gold,0,12.21,0,.043,1.42);
    k.ball(lit,0,12.93,0,.15,.15,.15,true);
    k.hoop(lit,0,7.3,0,5.22,true,true,true);
    k.put('ring',0xffdea5,0,7.1,0,5.7,5.7,5.7,Math.PI*.545,.22,.05,true);
    k.pole(ink,0,.54,0,.24,1.08);
    k.pole(wood,0,1,0,1.13,.18);
    k.hoop(gold,0,1.107,0,1.01,true);
    for(let i=0;i<16;i++)k.rod(bronze,0,1.11,0,.93*Math.sin(i*TAU/16),1.11,.93*Math.cos(i*TAU/16),.019);
    k.ball(0xffcb6e,0,1.42,0,.49,.49,.49,true);
    for(const s of [-1,1])k.put('ring',gold,0,1.42,0,.7,.7,.7,.41,s*.9,0);
  });
  k.box(oak,11.86,y-.08,-6,2.33,.157,2.18);
  c.block(x,z,2.1,2.1);
  c.staff.push({point:[x+1.47,z+.1],yaw:-1.2,pose:'work',line:'我在核對航向，讓下一班飛船沿著低音靠港。'});
  c.staff.push({point:[x-1.9,z-1.91],yaw:.41,pose:'bow',line:'聲音沿著橋面傳得最遠。'});
  const a=Math.atan2(2.6,5.6),len=Math.hypot(5.6,2.6);
  for(let j=0;j<39;j++)k.box(j%2?teak:oak,5.2+(j+.5)*5.6/39,y-2.64+(j+.5)*2.6/39,-6,len/39-.005,.098,2.19,0,0,a);
  for(const s of [-1,1]){
    const q=-6+s*1.024;
    k.rod(gold,5.2,y-1.57,q,10.8,y+1.03,q,.035);
    for(let n=0;n<12;n++)k.pole(wood,5.2+n*5.6/12,y-2.1+n*2.6/12,q,.046,1.12);
  }
  const arm=new T.Group();
  const beam=new T.Mesh(new T.ConeGeometry(2.86,30,38,1,true),new T.MeshBasicMaterial({color:0xffce79,transparent:true,opacity:.11,depthWrite:false,blending:T.AdditiveBlending}));
  beam.rotation.z=Math.PI/2;beam.position.x=15;arm.add(beam);
  arm.position.set(x,y+10,z);k.scene.add(arm);
  return (time,pulse)=>{arm.rotation.y=time*.169;beam.material.opacity=.085+.22*pulse;};
}
