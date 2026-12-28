// Distinct venue types within a city. Service rooms and open-air stages
// need different structures from their district's main concert hall.
import {TAU} from './plan.js';
import {gold,bronze,wood,lit,shade} from './kit.js';
import {sides,cream,lamp,truss,frame,plate,arc,wheel} from './joinery.js';

function clock(k,x,y,z,r){
  plate(k,x,y,z,r,0xf8d088,true);
  k.hoop(0x47212b,x,y,z+.036,r);
  for(let j=0;j<12;j++){
    const a=j*TAU/12;
    k.box(0x321621,x+.844*r*Math.cos(a),y+.844*r*Math.sin(a),z+.044,r*.157,.036,.04,0,0,a);
  }
  for(const a of [-.48,2.28])k.rod(0x442134,x,y,z+.081,x+r*.71*Math.sin(a),y+r*.71*Math.cos(a),z+.081,.033);
}

function bells(k,r){
  const {gate:g,h}=r,w=r.w/2,z=r.d/2;
  const ink=r.venue.ink;
  const tower=r.form==='tower';
  for(const s of sides){
    const x=s*(w+g)*.5;
    k.box(0x26182f,x,1.643,z+.277,1.441,2.481,.165);
    for(const a of sides)k.box(wood,x+.715*a,1.658,z+.414,.221,2.66,.393);
    for(const y of [.421,2.864])k.box(wood,x,y,z+.422,1.862,.182,.402);
    if(tower){
      k.hoop(0xd19c5b,x,2.139,z+.482,.472);
      for(let i=0;i<4;i++){
        const a=TAU*i/8;
        k.rod(wood,x-.471*Math.cos(a),2.139-.471*Math.sin(a),z+.482,x+.471*Math.cos(a),2.139+.471*Math.sin(a),z+.482,.037);
      }
      for(const a of sides)k.rod(0xdacc9c,x+a*.463,2.15,z+.482,x+a*.463,.46,z+.482,.018);
      k.pole(bronze,x,1.036,z+.512,.285,1.016);
      for(let j=0;j<4;j++)k.hoop(0xdacc9c,x,1.14+j*.087,z+.508,.294,true);
    }else{
      k.pole(ink,x,2.532,z+.591,.081,.653);
      k.ball(gold,x,2.16,z+.608,.641,.55,.661);
      k.put('hem',bronze,x,1.932,z+.616,1.148,.673,1.146);
      k.pole(gold,x,1.571,z+.608,.612,.117);
      k.pole(ink,x,1.332,z+.601,.048,.478);
      k.ball(gold,x,1.174,z+.601,.186);
      k.glow(x,1.415,z+.634,.67);
    }
    for(let i=0;i<4;i++){
      const u=x+(i-1.5)*.314;
      k.pole(cream,u,.608,z+.722,.051,.254);
      lamp(k,r,i+(s===1?4:0),u,.816,z+.722,.069,.165,.068);
    }
    if(!tower){
      k.box(0x712545,s*(g+.064),2.993,z+.592,.376,2.157,.051);
      k.box(gold,s*(g+.064),3.075,z+.633,.034,1.735,.042);
    }
  }
  if(!tower)clock(k,0,h-.886,z+.346,.74);
}

function gallery(k,r){
  const {gate:g,h,venue:{wall,trim,ink,light}}=r,z=r.d/2,w=r.w/2;
  const book=r.form==='library',stained=r.form==='glass';
  for(const s of sides){
    const x=s*(w+g)*.5,width=w-g-.14;
    if(book){
      frame(k,x,1.707,z+.239,width,2.906,ink,trim);
      for(let row=0;row<5;row++){
        const y=.331+row*.54;
        k.box(wood,x,y,z+.421,width,.105,.519);
        for(let j=0;j<13;j++){
          const u=x+(j-6)*(width-.235)/13,size=.309+.125*Math.abs(Math.sin(j*1.93+row));
          const spine=[0x552431,0x602d42,0x27524f,0x36495f,0x99563f][(j+row*2)%5];
          k.box(spine,u,y+.06+size/2,z+.422,(width-.287)/13,size,.311,0,0,j===11?-.101:0);
          k.box(trim,u,y+.143,z+.579,(width-.44)/13,.022,.027);
        }
      }
    }else{
      const pane=stained?0x3d7061:0x3a4c5e;
      for(let i=0;i<6;i++)for(let j=0;j<5;j++){
        const u=x+(j-2)*width/5,y=.87+i*.439;
        k.box(stained?[0x497665,0x90af80,0x9aa26a,0x436353][(i+j)%4]:i>3?0xa6886b:0xcf9866,u,y,z+.244,width/5-.026,.404,.052,0,0,0,true);
      }
      for(const a of sides)k.box(pane,x+a*width*.5,1.866,z+.344,.133,3.728,.176);
      for(let i=0;i<11;i++){
        const u=x+(i-5)*(width-.104)/11,y=.86+.336*Math.cos(i*1.38);
        k.pole(wood,u,.394,z+.472,.091,.652);
        k.rod(0x397358,u,.698,z+.451,u+.064,y+.449,z+.425,.023);
        for(let j=0;j<3;j++)k.put('orb',0x4b7933,u+.132*Math.sin(j+i),y+.081*j,z+.577,.187,.346,.193,.36,.44,j-.9);
        k.ball(i%2?0xe8736c:0xf2beb7,u+.056,y+.41,z+.452,.176,.163,.186);
      }
      k.box(pane,x,.279,z+.31,width,.488,.793);
      k.box(trim,x,.535,z+.38,width+.125,.114,.828);
    }
    k.pole(wall,g*s,1.455,z+.346,.15,2.91);
    for(let j=0;j<4;j++){
      const u=x+width*(j-1.5)/4;
      lamp(k,r,j+(s===1?4:0),u,3.329,z+.459,.157,.157,.163,light);
    }
    for(let i=0;i<=5;i++){
      const u=s*w*i/5;
      k.box(ink,u,h-.249,0,.099,.354,2*z+.89);
      if(stained)k.box(0x2a574c,u,h+.133,0,.108,.512,2*z+.923);
    }
  }
  k.box(ink,0,3.143,z+.42,r.w,.167,.829);
  arc(k,0,3.186,z+.472,g-.089,.864,trim,.132,.197);
  if(book)for(let j=-7;j<=7;j++){
    const a=Math.PI/2+j*.192;
    k.box(trim,1.312*Math.cos(a),3.19+.656*Math.sin(a),z+.512,.043,.262,.186,0,0,a-Math.PI/2);
  }
}

function battlement(k,r){
  const {gate:g,h,venue:{ink,light,trim}}=r,z=r.d/2,w=r.w/2;
  const pixel=r.form==='citadel'||r.fixture==='orchestra';
  const stone=pixel?0x434589:0x80545c;
  for(const s of sides){
    const x=s*(w+g)/2,wide=w-g-.172;
    k.box(stone,x,h*.5,z+.298,wide,h,.584);
    for(let j=0;j<14;j++){
      const y=(j+.5)*h/14;
      for(const a of sides){
        k.box(shade(stone,.8+((j+(a+1))%4)*.116),x+a*wide*.49,y,z+.592,j%2?.362:.226,h/14-.028,.223);
      }
    }
    for(const y of [.466,h-.352])k.box(ink,x,y,z+.563,wide+.144,.262,.492);
    for(let j=0;j<3;j++){
      k.box(stone,x+(j-1)*wide*.361,h+.24,z+.366,wide*.249,.626,.767);
      k.box(pixel?light:0xf8e5e0,x+(j-1)*wide*.361,h+.559,z+.356,wide*.271,.078,.799,0,0,0,pixel);
    }
    k.box(pixel?0x432853:0x812335,x,2.95,z+.617,wide*.586,2.873,.147);
    for(let j=0;j<4;j++){
      const u=x+wide*.39;
      lamp(k,r,j+(s===1?4:0),u,1.127+j*.375,z+.696,.141,.252,.099);
    }
    for(const a of sides)for(let j=0;j<4;j++){
      k.box(trim,x+a*(.36-j*.099),1.691-j*.12,z+.69,.118,.134,.052);
      k.rod(trim,x,3.871,z+.721,x+.392*a,3.241,z+.723,.032);
      k.rod(trim,x,2.611,z+.721,x+.392*a,3.241,z+.723,.032);
    }
    k.box(ink,x,1.023,z+.62,.119,.734,.085);
    if(!pixel)k.put('cone',ink,x,h+1.12,z+.392,wide*1.228,2.199,wide*1.168);
    k.pole(trim,x,h+1.437,z+.442,.033,2.845);
    k.box(pixel?light:0xc54053,x+.34,h+2.617,z+.442,.727,.411,.036,0,0,0,pixel);
    for(let i=0;i<7;i++)k.box(stone,(g+.17)*s*(1-i/7),3.041+(1-(1-i/7)**2)*1.367,z+.322,g/7+.02,.512,.522);
  }
  k.box(ink,0,2.935,z+.312,g*2+.067,.19,.644);
}

function pipework(k,r){
  const {gate:g,h,venue:{ink,trim,wall}}=r,z=r.d/2,w=r.w/2;
  for(const s of sides){
    const x=s*(g+w)/2,width=w-g;
    k.box(ink,x,h/2,z+.197,width,h,.216);
    for(let j=0;j<10;j++){
      const u=x+width*(j-4.5)/10,len=1.739+.647*Math.cos(j*.637)+(h-3)*.5;
      k.pole(j%2?gold:bronze,u,.739+len/2,z+.456,width/24,len);
      k.box(ink,u,1.128,z+.461+width/24,width*.063,.145,.051);
      k.put('hem',trim,u,.651,z+.456,width*.054,.271,width*.051);
    }
    for(const y of [.485,1.316])k.box(wall,x,y,z+.473,width+.13,.176,.478);
    for(let j=0;j<4;j++)lamp(k,r,j+(s<0?0:4),x+(j-1.5)*.393,.519,z+.755,.14,.14,.09);
    k.pole(trim,s*g,1.631,z+.353,.114,3.268);
    for(const y of [.28,2.916,3.198])k.pole(bronze,s*g,y,z+.353,.191,.137);
    k.rod(wood,x-.61,3.498,z+.486,x+.657,3.911,z+.486,.107);
  }
  for(const a of [0,.21,.45])arc(k,0,3.055,z+.474,g+.176+a,.687+a,trim,.067,.126);
}

function station(k,r){
  const {h,venue:{ink,light,trim,wall},gate:g}=r,w=r.w/2,z=r.d/2;
  const ticket=r.site===5;
  for(const s of sides){
    const x=s*(g+w)/2,wide=w-g-.176;
    frame(k,x,1.716,z+.238,wide,2.77,ink,trim);
    if(ticket){
      k.box(wall,x,.696,z+.467,wide+.132,1.345,.767);
      k.box(wood,x,1.336,z+.533,wide+.24,.124,1.028);
      for(let j=-4;j<=4;j++){
        const u=x+j*wide/10;
        k.rod(trim,u,Math.abs(j)>1?1.363:1.757,z+.365,u,2.993,z+.365,.033);
      }
      k.hoop(trim,x,2.109,z+.368,.236);
      k.box(bronze,x,.947,z+.855,.68,.119,.056);
    }else{
      for(let j=0;j<3;j++){
        const u=x+wide*(j-1)/3;
        k.box(0x659698,u,1.825,z+.393,wide/3-.057,2.076,.154,0,0,0,true);
        k.box(0x22415b,u,1.995,z+.502,.302,.572,.067);
        k.box(cream,u,1.994,z+.579,.229,.482,.071,0,0,0,true);
      }
      for(const y of [.933,1.266,2.482])k.box(0xca4f34,x,y,z+.576,wide,.194,.086);
    }
    truss(k,s*(w-.238),0,z+.934,s*(w-.238),h-.44,ink,.298*s,9);
    truss(k,s*w,h-.449,z+.982,0,h+.91,ink,-.243*s,12);
    for(let i=0;i<5;i++){
      const u=s*(i+.5)*w/5;
      k.box(0x45717c,u,h+.842-(i+.5)*.273,z+.081,w/5+.06,.101,2.46,0,0,-s*.326);
      k.box(ink,u,h+.851-(i+.5)*.273,z+.081,.071,.162,2.53);
    }
    for(let j=0;j<4;j++)lamp(k,r,j+(s<0?0:4),x+(j-1.5)*.382,3.173,z+.787,.231,.086,.096,light);
  }
  clock(k,0,h-.052,z+1.187,.633);
  k.box(ink,0,3.377,z+.41,r.w+.163,.239,.882);
  for(let i=-16;i<=16;i++)k.box(trim,i*.229,.06,z-.051,.184,.019,.24);
}
function dispatch(k,r){
  const {gate:g,h,venue:{wall,ink,trim}}=r,w=r.w/2,z=r.d/2;
  const post=r.fixture==='post';
  for(const s of sides){
    const x=s*(g+w)/2;
    if(post){
      frame(k,x,1.701,z+.237,1.835,2.284,0x472d34,wood);
      for(let j=-2;j<=2;j++)for(let i=0;i<7;i++){
        const u=x+.341*j,y=.797+i*.301;
        k.box(i%2===0?0xaf5237:0xd4824b,u,y,z+.365,.322,.284,.098);
        k.box(cream,u-.037,y,z+.424,.139,.068,.056);k.dot(bronze,u+.091,y,z+.453,.065);
      }
      for(let i=0;i<8;i++){
        const u=x+(i-3.5)*.278;
        k.box([0xad3435,cream,0x34405a,cream][i%4],u,3.298,z+.461,.284,.078,1.31,.341);
      }
    }else{
      frame(k,x,1.766,z+.219,1.686,2.794,ink,trim);
      const rad=.548;
      for(let j=0;j<2;j++){
        const y=1.266+1.197*j;
        wheel(k,r,x,y,z+.41,rad,'reel',1.5+.51*j);
        k.hoop(trim,x,y,z+.394,rad);
      }
      for(const a of sides)k.rod(wood,x+rad*a,1.266,z+.448,x+rad*a,2.463,z+.448,.019);
    }
    for(let j=0;j<4;j++)lamp(k,r,j+(s<0?0:4),x+(j-1.5)*.39,.442,z+.373,.206,.087,.068);
    k.box(wall,s*g,1.58,z+.318,.156,3.171,.446);
    k.box(trim,s*g,1.446,z+.555,.048,2.921,.052);
  }
  if(post){
    frame(k,0,h-.544,z+.248,1.344,.782,cream,ink);
    for(const a of sides)k.rod(ink,.652*a,h-.194,z+.348,0,h-.54,z+.348,.042);
  }else for(let i=-6;i<=6;i++){
    const len=.22+.434*(1+Math.sin(i*1.182));
    k.box(i%2===0?trim:0xe55041,i*.176,h-.444,z+.356,.088,len,.086,0,0,0,true);
  }
}

function stacks(k,r){
  const {h,gate:g,venue:{wall,ink,light,trim}}=r,z=r.d/2,w=r.w/2;
  const speaker=r.fixture==='amps'||r.fixture==='skins';
  const library=r.fixture==='records';
  const club=r.fixture==='laser';
  for(const s of sides){
    const x=s*(g+w)/2,wide=w-g-.114;
    const facing=club?s*.236:0;
    k.at(x,0,z+.376,-facing,()=>{
      if(library){
        // Sleeves in the shop window, with exposed records behind.
        frame(k,0,1.661,0,wide,2.89,ink,wood);
        for(let j=-1;j<=1;j++)for(const a of sides){
          const u=a*wide*.214,y=1.697+j*.882;
          const tint=[0xbf6249,0x438980,0xac994e,0x9d5756][(j+(a>0?2:1))%4];
          k.box(tint,u,y,.098,.797,.796,.082);
          plate(k,u,y,.154,.321,ink);
          plate(k,u,y,.19,.082,trim);
          k.box(wood,u,y-.38,.149,wide*.497,.086,.384);
        }
      }else{
        const levels=club?3:2;
        for(let j=0;j<levels;j++){
          const rad=club?.473:.616,y=.847+j*(club?1.035:1.35);
          frame(k,0,y,0,wide-.098,rad*2+.096,ink,wall);
          plate(k,0,y,.09,rad*.907,0x2d2839);
          k.hoop(club?light:trim,0,y,.143,rad*.872,false,club,true);
          k.hoop(0x131222,0,y,.116,rad*.68);
          k.ball(0x514257,0,y,.138,.524,.524,.159);
          if(!speaker)k.hoop(trim,0,y,.214,rad*.341,false,false,true);
        }
      }
      for(let i=0;i<4;i++)lamp(k,r,i+(s===1?4:0),(i-1.5)*(wide-.319)/4,.183,.243,.249,.052,.079);
    });
    for(let j=-1;j<=1;j++)k.box(j===0?light:ink,s*(w-.111+j*.092),1.778,z+.414,.068,3.558,.073,0,0,0,j===0);
    if(club)truss(k,s*(w-.271),0,z+.961,s*(w-.271),h+.492,ink,s*.331,11);
  }
  const y=club?3.644:3.41;
  for(let j=-1;j<=1;j++)k.box(j===0?wall:ink,0,y+j*.137,z+.383,2*w+.284,.174,.974);
  if(club){
    for(let j=-6;j<=6;j++)k.box(j%2===0?light:0xdf41b4,j*.51,h+.34,z+.401,.16,.961,.31,0,0,j*.077,true);
  }
}

function consoleBay(k,r){
  const {h,venue:{ink,trim,light,wall},gate:g}=r,w=r.w/2,z=r.d/2;
  const lab=r.fixture==='patch'||r.fixture==='wave'||r.fixture==='switch';
  const parts=r.fixture==='boards';
  for(const s of sides){
    const x=s*(w+g)*.5,width=w-g-.273;
    frame(k,x,1.749,z+.274,width+.136,2.763,ink,trim);
    if(lab||parts){
      for(let i=0;i<5;i++){
        const y=.674+i*.512;
        k.box(parts?0x234336:wall,x,y,z+.396,width,.476,.141);
        for(let j=0;j<4;j++){
          const u=x+(j-1.5)*width*.225;
          if(parts){
            k.box(ink,u,y,z+.496,.236,.337,.106);
            k.box(cream,u,y+.046,z+.565,.163,.026,.022);
            for(const dir of sides)for(let m=-1;m<=1;m++)k.box(trim,u+.129*dir,y+.089*m,z+.529,.046,.033,.059);
          }else{
            plate(k,u,y,z+.514,.112,ink);
            plate(k,u,y,z+.556,.064,i%3===0?trim:0xa18f9c);
            k.box(cream,u,y+.034,z+.594,.013,.056,.019,0,0,i+j);
          }
        }
      }
      if(!parts)for(let j=0;j<4;j++){
        const tint=[0xff725a,0xffc671,0x56e1de,0xb173d1][j];
        const point=t=>[x+(j-1.5)*(1-2*t)*width*.225,2.722-t*(.512*(j%2+2))-.48*Math.sin(Math.PI*t),z+.566+.376*Math.sin(Math.PI*t)];
        for(let i=0;i<10;i++)k.rod(tint,...point(i/10),...point((i+1)/10),.026,true);
      }
    }else{
      for(let i=0;i<6;i++){
        const u=x+(i-2.5)*width/6;
        k.box(0x393654,u,1.696,z+.417,width/6-.032,2.467,.134);
        k.box(ink,u,1.82,z+.496,.073,1.696,.04);
        const y=1.819+.674*Math.sin(i*1.384+s);
        k.box(i%3===0?light:cream,u,y,z+.556,width/6-.054,.157,.171,0,0,0,true);
        k.box(ink,u,y,z+.647,width/6-.051,.031,.022);
        plate(k,u,.686,z+.499,.082,trim);
      }
    }
    for(let i=0;i<4;i++)lamp(k,r,i+(s===1?4:0),x+(i-1.5)*.312,3.253,z+.461,.221,.072,.039);
    k.box(ink,s*g,h/2,z+.421,.172,h,.419);
    k.box(light,s*g,1.593,z+.656,.041,3.184,.063,0,0,0,true);
  }
  truss(k,-w,3.546,z+.298,w,3.546,ink,.249,21);
}


function pier(k,r){
  const {h,venue:{wall,trim,light,ink}}=r,w=r.w/2,z=r.d/2;
  const broadcast=r.fixture==='holo',dock=r.form==='dock';
  for(const s of sides){
    const x=s*(w-.434);
    const woodwork=broadcast?ink:wood;
    k.pole(woodwork,x,h*.5,z+.211,.187,h);
    for(let j=0;j<3;j++){
      k.pole(trim,x,.439+j*.081,z+.211,.204,.055);
      k.pole(trim,x,h-.328-j*.069,z+.211,.207,.048);
    }
    k.rod(woodwork,x,h-1.184,z+.211,x-s*1.077,h-.129,z+.211,.083);
    for(let j=0;j<5;j++){
      const q=z-.492-j*1.189;
      k.pole(woodwork,x,.66,q,.132,1.318);
      k.dot(light,x,1.34,q,.217,.182,.215,true);
      if(j<4){
        k.rod(trim,x,1.113,q,x,.837,q-.593,.031);
        k.rod(trim,x,.837,q-.593,x,1.113,q-1.189,.031);
      }
    }
    if(broadcast){
      for(let i=0;i<4;i++)arc(k,0,1.014,z-i*1.215,3.228,2.579,i%2?light:0xb67cf3,.083,.116,s<0?Math.PI*.5:0,s<0?Math.PI:Math.PI*.5,true,12);
      for(let j=0;j<3;j++){
        const y=1.259+j*.57;
        k.hoop(light,x,y,z+.379,.29,false,true,true);
        plate(k,x,y,z+.468,.172,j%2===0?0x5355c3:0xc257a6,true);
      }
    }else{
      for(let i=0;i<3;i++)k.hoop(trim,x,.738+i*.396,z+.386,.277);
      if(dock){
        k.hoop(0xd44832,x,1.725,z+.533,.385);
        k.hoop(cream,x,1.725,z+.546,.431);
      }
    }
    for(let j=0;j<4;j++){
      const u=s*(1.79+j*.45);
      const y=h-.459-.274*Math.sin(j*1.836+s);
      k.pole(ink,u,(y+h)*.5,z+.361,.02,h-y);
      lamp(k,r,j+(s===1?4:0),u,y,z+.361,.112,.212,.121,light);
    }
  }
  k.box(ink,0,h-.197,z+.301,2*w,.257,.591);
  if(!broadcast)for(let i=-8;i<=8;i++)k.box(i%2?wall:cream,i*w/8.5,h+.121,z+.237,w/8.5,.193,1.251,.198);
}

function openAir(k,c,r){
  const {venue:{wall,ink,trim,light}}=r,z=r.d/2,w=r.w/2;
  const roof=r.form==='roof',solo=r.form==='dune',court=r.form==='court';
  // Grounded rigging keeps the court / rooftop open to the sky.
  for(const s of sides){
    const x=s*(w-.536);
    truss(k,x,.062,z+.372,x,3.673,ink,s*.217,9);
    k.box(ink,x,3.571,z+.373,.51,.063,.461);
    if(roof){
      k.pole(trim,x,4.316,z+.367,.043,1.527);
      for(let i=0;i<3;i++)k.rod(ink,x-.55+i*.136,4.226+i*.191,z+.367,x+.55-i*.136,4.226+i*.191,z+.367,.028);
      k.dot(0xfa4134,x,5.13,z+.371,.128,.128,.123,true);
    }
    if(solo){
      // Shotgun microphone in a shock mount with its own boom and tripod.
      k.rod(ink,x,.241,z-.342,x,2.116,z-.342,.041);
      for(let j=0;j<3;j++){
        const a=j*TAU/3;
        k.rod(ink,x,.692,z-.342,x+.51*Math.cos(a),.037,z-.342+.51*Math.sin(a),.027);
      }
      k.rod(ink,x+s*.073,1.982,z-.342,s*1.807,2.956,z-.712,.032);
      k.rod(0xa0928c,s*1.978,2.827,z-.732,s*1.484,3.098,z-.873,.117);
      k.hoop(trim,x,1.421,z-.29,.277);
    }
    if(court){
      for(let j=0;j<5;j++)k.box(j%2===0?0xe58048:cream,x,.342+.618*j,z+.347,.267,.534,.241);
      const rim=x-s*.641;
      frame(k,rim,2.817,z+.51,1.424,.94,0xb5603b,cream);
      frame(k,rim,2.661,z+.592,.542,.391,wall,cream);
      k.hoop(0xff5b31,rim,2.416,z+.831,.317,true,true);
      for(let j=0;j<10;j++){
        const a=j*TAU/10;
        k.rod(cream,rim+.298*Math.cos(a),2.429,z+.826+.298*Math.sin(a),rim+.213*Math.cos(a+.357),2.021,z+.826+.213*Math.sin(a+.357),.012);
      }
    }
    if(roof||solo){
      for(let i=0;i<3;i++){
        const q=z-.684-i*1.74;
        k.box(ink,x,.612,q,.862,1.091,1.287);
        k.box(wall,x,1.164,q,.905,.082,1.323);
        for(const v of [.336,.967])k.box(trim,x,v,q,.885,.051,1.339);
        k.box(cream,x,.696,q+.659,.337,.047,.036);
      }
    }
  }
  truss(k,-w+.372,3.604,z+.364,w-.372,3.604,ink,.28,20);
  for(let i=0;i<8;i++)lamp(k,r,i,(i-3.5)*.874,3.811,z+.431,.216,.117,.084,i%2?light:c.flower);
}

function shaft(k,r){
  const {venue:{ink,light,trim},gate:g,h}=r,w=r.w/2,z=r.d/2;
  const cinema=r.form==='tent';
  for(const s of sides){
    const x=s*(g+w)/2,wide=w-g-.267;
    if(cinema){
      k.pole(wood,x,1.922,z+.374,.118,3.844);
      k.box(0xa66947,x,2.761,z+.471,wide,1.802,.136);
      for(let i=0;i<5;i++)k.box(cream,x+(i-2)*wide/5,2.742,z+.57,.061,1.816,.046);
      for(let j=0;j<3;j++)k.box(0x76543a,x,.246+j*.43,z+.389,1.013,.42,.793,0,j*.039);
    }else{
      k.box(ink,x,1.786,z+.196,wide,3.493,.24);
      for(let i=0;i<6;i++){
        const u=x+(i-2.5)*wide/6,y=3.164+.677*Math.cos(.927*i-r.site);
        k.put('hem',i%2?0x246497:0x365189,u,.11+y*.5,z+.365,wide*.161,y,wide*.206);
        k.put('cone',0x56a5c1,u,.33+y,z+.365,wide*.113,.49,.186);
        k.box(light,u,.252+y*.5,z+.566,.046,y,.063,0,0,0,true);
      }
    }
    for(let i=0;i<4;i++)lamp(k,r,i+(s===1?4:0),x+(i-1.5)*wide/4,cinema?1.502:.282,z+.611,.098,.154,.138);
    for(let j=0;j<9;j++)k.box(j%2?trim:ink,s*(j+.5)*w/9,h-.261,z+.518,w/9,.087,1.241,.264);
  }
  k.box(ink,0,h-.457,z+1.133,r.w,.213,.209);
}

function movieHouse(k,r){
  const {gate:g,h,venue:{ink,trim,light}}=r,z=r.d/2,w=r.w/2;
  for(const s of sides){
    const x=s*(w+g)/2;
    frame(k,x,1.637,z+.338,w-g-.218,2.947,ink,trim);
    if(r.fixture==='mirror'){
      for(let j=-2;j<=2;j++){
        k.box(j%2?0x4a5768:0x789194,x+j*.277,1.696,z+.451,.243,2.394,.091,0,-.137);
      }
    }else{
      for(let j=0;j<3;j++){
        const y=.771+j*.828;
        frame(k,x,y,z+.429,1.227,.701,0xb66b4c,0xe3b873);
        for(let i=-3;i<=3;i++){
          const length=.17+.142*(1+Math.cos((i-1.7*j)*2.8));
          k.box(0x412a42,x+i*.159,y-.291+length*.5,z+.524,.153,length,.043);
        }
        plate(k,x-.219,y+.134,z+.541,.101,lit,true);
      }
    }
    for(const a of sides)for(let j=0;j<8;j++)lamp(k,r,j,x+.736*a,.427+j*.344,z+.563,.092,.095,.061,light);
    for(let i=0;i<2;i++){
      k.pole(trim,x+(i-.5)*.815,.527,z+.961,.044,1.07);
      k.ball(trim,x+(i-.5)*.815,1.116,z+.961,.143);
      k.rod(0xb3404c,x+(i-.5)*.815,1.024,z+.964,x,.756,z+.967,.047);
    }
  }
  k.box(ink,0,3.383,z+.457,r.w+.164,.719,.956);
  for(let i=-16;i<=16;i++)for(const s of sides)k.box(trim,i*.237,3.388+s*.277,z+.954,.115,.099,.069,0,0,0,true);
  if(r.fixture==='reels'){
    for(const s of sides)wheel(k,r,s*.797,h+.114,z+.237,.741,'reel',1.451);
  }
}

function portico(k,r){
  const {gate:g,h,venue:{ink,wall,light,trim}}=r,z=r.d/2,w=r.w/2;
  const classic=r.form==='foyer'||r.form==='salon';
  const station=r.form==='cellar'||r.form==='club';
  const studio=r.form==='booth';
  const bronzeWork=r.form==='factory'||r.form==='workshop'||r.form==='press';
  for(const s of sides){
    const x=(w+g)*.5*s,wide=w-g-.215;
    frame(k,x,1.736,z+.269,wide,2.81,ink,trim);
    if(bronzeWork){
      const thin=wide<1.7;
      const rad=thin?.485:.579;
      for(const j of sides){
        const y=1.82+j*.658;
        k.hoop(trim,x,y,z+.44,rad);
        plate(k,x,y,z+.458,.168,bronze);
        for(let i=0;i<12;i++){
          const a=(i+(j>0?.5:0))*TAU/12;
          const dx=Math.cos(a),dy=Math.sin(a);
          k.rod(bronze,x,y,z+.412,x+dx*rad,y+dy*rad,z+.412,.028);
          k.box(trim,x+dx*(rad+.043),y+dy*(rad+.043),z+.447,.127,.113,.132,0,0,a);
        }
      }
    }else if(studio){
      for(let i=-1;i<=1;i++)for(let j=0;j<5;j++){
        const u=x+i*wide/3.54;
        k.box(0x21192c,u,.711+j*.481,z+.391,wide/4,.453,.237,0,.253*s);
      }
      frame(k,x,2.141,z+.556,wide*.737,.427,0x801e3d,trim);
      k.dot(0xff5757,x-.423,2.136,z+.64,.104,.104,.047,true);
      for(let i=-2;i<=2;i++)k.box(0xff8973,x+.091+.114*i,2.147,z+.659,.032,.122+.136*Math.cos(i),.047,0,0,0,true);
      for(const a of sides)k.pole(trim,x+a*.346,.843,z+.848,.044,1.637);
      k.hoop(trim,x,1.329,z+.873,.291);
      for(const a of sides)k.rod(trim,x+a*.346,1.44,z+.844,x,1.384,z+.897,.038);
    }else{
      for(let j=0;j<7;j++){
        const u=x+(j-3)*wide/7,ht=1.469+.442*Math.cos((j-3)*.613);
        k.box(station?(j%2?0x793a40:0xcf7745):0xf6c480,u,1.013+ht/2,z+.411,wide/7-.039,ht,.071,0,0,0,true);
        for(let i=0;i<2;i++)k.box(trim,u,1.466+i*.422,z+.471,wide/7,.031,.053);
      }
      k.box(wood,x,.836,z+.411,wide,.27,.776);
      if(station)for(let j=0;j<9;j++){
        const u=x+(j-4)*.181;
        k.box(ink,u,.716,z+.737,.046,.886,.075);
        k.box(trim,u,1.103,z+.737,.081,.094,.092);
      }
    }
    k.pole(classic?wall:ink,s*g,1.643,z+.493,.113,3.286);
    for(const y of [.256,.337,3.01,3.172])k.pole(trim,s*g,y,z+.493,.149,.069);
    for(let j=0;j<4;j++)lamp(k,r,j+(s===1?4:0),x+(j-1.5)*wide/4,3.344,z+.793,.117,.127,.117);
  }
  const rise=station?.846:1.363;
  if(!studio){
    arc(k,0,2.656,z+.477,g+.126,rise,classic?wall:ink,.24,.362);
    arc(k,0,2.656,z+.697,g+.126,rise,trim,.053,.097);
  }
  for(let i=-2;i<=2;i++)k.box(i%2?light:wall,0,h-.224+.103*i,z+.285,r.w+.319,.094,.742,0,0,0,i===-1);
  if(station){
    for(let j=-8;j<=8;j++)k.box(j%2?wall:0x6a3134,j*w/8.5,3.574,z+.581,w/8.5,.097,1.537,.214);
    k.box(ink,0,3.331,z+1.271,r.w,.164,.144);
  }
}

const alternatives={
  medieval:{belfry:bells,tower:bells},
  renaissance:{glass:gallery,belfry:pipework,atelier:portico},
  baroque:{basilica:pipework,workshop:portico,dock:pier},
  classical:{library:gallery,foyer:portico,atelier:pipework},
  romantic:{tower:battlement,fortress:battlement,throne:pipework,opera:movieHouse},
  modern:{tent:shaft},
  blues:{club:portico,garage:portico,dock:pier,workshop:stacks},
  jazz:{station,cellar:portico},
  rock:{press:portico},
  soul:{dock:pier,booth:portico,atelier:pipework},
  hiphop:{loft:consoleBay,warehouse:stacks,radio:consoleBay},
  electronic:{factory:consoleBay,warehouse:stacks,plant:stacks,prism:shaft,polar:shaft},
  pop:{booth:portico,boulevard:consoleBay},
  vinyl:{shop:stacks,factory:portico,booth:portico},
  radio:{booth:consoleBay},
  cassette:{station,mail:dispatch,shop:consoleBay,workshop:dispatch},
  tv:{video:consoleBay,workshop:consoleBay,pier,dock:pier},
  film:{salon:movieHouse,lab:movieHouse,tent:shaft},
  game:{citadel:battlement,throne:battlement,workshop:consoleBay},
  internet:{library:gallery,lab:consoleBay,plant:consoleBay}
};
export function alternative(k,c,r){
  if(['roof','court','dune'].includes(r.form)){
    openAir(k,c,r);
    return true;
  }
  const build=alternatives[c.id]?.[r.form];
  if(!build)return false;
  build(k,r);
  return true;
}
