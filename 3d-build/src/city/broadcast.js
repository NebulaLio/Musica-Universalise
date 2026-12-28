import * as T from 'three';
import {TAU} from './plan.js';
import {gold,wood,lit} from './kit.js';
import {sides,arc,frame,border,truss,plate,lamp,cream,wheel} from './joinery.js';

function gramophone(k,r){
  const {h,gate:g,venue:{wall,ink,trim,light,second}}=r,w=r.w/2,z=r.d/2;
  for(const s of sides){
    const x=s*(w+g)*.5,wide=w-g-.156;
    frame(k,x,1.594,z+.249,wide,2.88,second,trim);
    const shelf=r.form==='shop'||r.form==='booth'||s===1;
    if(shelf){
      const y=1.847;
      plate(k,x,y,z+.38,.91,ink);
      k.hoop(trim,x,y,z+.445,.912,false,false,true);
      wheel(k,r,x,y,z+.457,.845,'lp',1.19);
      const u=x+.696;
      k.rod(trim,u,y+.657,z+.514,u-.209,y-.041,z+.514,.023);
      k.rod(cream,u-.209,y-.041,z+.514,u-.341,y-.081,z+.514,.043);
      plate(k,u,y+.657,z+.521,.116,trim);
      k.box(wood,x,.836,z+.404,wide,.103,.45);
      for(let j=0;j<21;j++){
        const u=x+(j-10)*(wide-.133)/21;
        k.box([0x54253a,0x847046,0x8a3e25,0x356164,0xe3bb8c][j%5],u,.534,z+.45,(wide-.2)/21,.485,.272,0,0,-.142);
      }
    }else{
      // Bell opening towards the street. A flared tube with a dark throat and rolled rim.
      if(!k.geos.bell){
        const profile=[[.05,-.6],[.12,-.44],[.177,-.16],[.29,.12],[.42,.265],[.66,.419],[.845,.482],[.88,.51],[.91,.481],[.875,.44],[.62,.363],[.46,.241],[.318,.044],[.181,-.267],[.115,-.6]];
        k.geos.bell=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),40);
      }
      k.box(wall,x,.716,z+.533,wide-.21,1.16,.87);
      border(k,x,.7,z+.993,wide-.38,.843,trim);
      for(let j=0;j<4;j++)k.box(ink,x,.411+j*.192,z+1.014,.963,.111,.053);
      k.pole(ink,x,1.33,z+.676,.499,.081);k.hoop(trim,x,1.356,z+.676,.486,true);
      k.rod(gold,x-.534,1.292,z+.358,x-.534,1.98,z+.36,.087);
      k.rod(gold,x-.534,1.98,z+.36,x,2.184,z+.36,.087);
      k.put('bell',0xcb792d,x,2.234,z+.753,1,1,1,Math.PI/2);
      k.hoop(trim,x,2.242,z+1.244,.891);
      for(let j=0;j<12;j++){
        const a=j*TAU/12;
        k.rod(trim,x+Math.cos(a)*.376,2.234+Math.sin(a)*.376,z+.987,x+.86*Math.cos(a),2.234+Math.sin(a)*.86,z+1.237,.011);
      }
      plate(k,x,2.234,z+.313,.11,ink);
    }
    k.box(ink,s*g,1.741,z+.353,.19,3.452,.413);
    k.box(trim,s*g,1.74,z+.58,.056,3.426,.073);
    for(let j=0;j<4;j++){
      const u=x+wide*(j-1.5)/4;
      lamp(k,r,j+(s===1?4:0),u,3.315,z+.619,.257,.189,.054,j%2?light:cream);
    }
  }
  for(let i=0;i<4;i++)k.box(i%2?trim:wall,0,3.533+i*.117,z+.235,2*w+.164*i,.126,.862+.061*i);
  for(const rad of [1.223,1.651,1.82])arc(k,0,h-.513,z+.27,rad,rad,trim,.075,.132);
}
function wireless(k,r){
  const {h,gate:g,venue:{wall,ink,trim,light}}=r,w=r.w/2,z=r.d/2;
  if(r.site===0||r.fixture==='mast'||r.form==='radio'){
    const q=r.open?2.13:-.121;
    for(const s of sides){
      k.rod(ink,s*.772,h,q,s*.172,h+3.252,q,.061);
      for(let j=0;j<7;j++)k.rod(j%2?cream:0xc1432f,s*(.772-.085*j),h+j*.465,q,-s*(.687-.085*j),h+(j+1)*.465,q,.036);
    }
    k.pole(ink,0,h+3.36,q,.067,2.577);
    k.dot(0xff4a45,0,h+4.679,q,.181,.172,.151,true);k.glow(0,h+4.721,q,.976);
  }
  if(r.open)return;
  for(const s of sides){
    const x=s*(w+g)/2,width=w-g-.246;
    k.box(0x563334,x,1.774,z+.259,width+.134,3.286,.264);
    frame(k,x,1.935,z+.428,width-.19,2.331,ink,trim);
    if(r.form==='lounge'||r.form==='ship'){
      plate(k,x,2.134,z+.51,.718,wall);
      for(let j=-7;j<=7;j++){
        const rad=Math.sqrt(1-(j*.123)**2)*.7;
        k.box(0xd79e66,x+j*.086,2.134,z+.576,.037,rad*2,.042);
      }
      for(let j=-5;j<=5;j++)k.box(0x8d5341,x,2.134+j*.111,z+.62,1.523,.062,.063);
      k.hoop(trim,x,2.134,z+.617,.736);
    }else{
      for(let i=-3;i<=3;i++)k.box(wood,x+i*.191,2.17,z+.532,.105,1.607,.213);
    }
    for(let j=-1;j<=1;j++){
      const u=x+.5*j;
      plate(k,u,.991,z+.526,.18,trim);
      plate(k,u,.991,z+.567,.137,ink);
      k.box(lit,u,.991,z+.609,.036,.166,.038,0,0,j*.84);
    }
    k.box(wall,s*(w-.115),h*.5,z+.25,.24,h,.36);
    for(let i=0;i<4;i++){
      const u=s*(2.029+i*.43);
      lamp(k,r,s<0?3-i:i+4,u,3.535,z+.595,.285,.079,.067,light);
    }
  }
  frame(k,0,4.038,z+.268,2*w-.33,.695,ink,trim);
  k.box(0x62bcae,0,4.036,z+.352,2*w-.49,.508,.068,0,0,0,true);
  for(let j=-34;j<=34;j++)k.box(j%5===0?ink:cream,j*.105,4.102,z+.392,.024,j%5?.183:.34,.032);
  k.box(0xe21b31,-1.076+r.site*.326,4.018,z+.411,.067,.51,.042);
}
function loft(k,r){
  const {gate:g,venue:{ink,trim,second,light}}=r,w=r.w/2,z=r.d/2;
  for(const s of sides){
    const x=s*(g+w)*.5,wide=w-g-.127;
    for(let i=0;i<12;i++)k.box(i%4?0x956049:0x573f39,x,.214+i*.288,z+.189,wide,.288,.121);
    frame(k,x,1.781,z+.261,wide-.164,2.233,ink,trim);
    for(let j=-1;j<=1;j++)for(let i=0;i<4;i++)k.box(i>1?0xfbaf69:0xc66453,x+j*(wide-.191)/3,1.781+(i-1.5)*.546,z+.353,(wide-.32)/3,.502,.071,0,0,0,true);
    k.box(ink,x,.717,z+.451,wide+.071,.147,.571);
    for(let i=0;i<6;i++){
      const u=x+(i-2.5)*.261;
      k.pole(0x8c4b34,u,.986,z+.526,.121,.329);
      for(let j=-1;j<=1;j++)k.put('orb',i%2?0x53755b:0x648d56,u+j*.071,1.247,z+.496,.144,.472,.128,0,0,j*.626);
    }
    for(let i=0;i<4;i++)lamp(k,r,i+(s===1?4:0),x+.367*(i-1.5),3.166,z+.528,.148,.171,.157,light);
    k.rod(second,s*g,0,z+.281,s*g,3.168,z+.281,.131);
  }
  // Cassette lintel with two independent capstans and a visible tape run.
  const y=4.186;
  k.box(0xeac8a4,0,y,z+.178,5.476,1.498,.467);
  frame(k,0,y,z+.439,5.279,1.299,second,trim);
  for(const s of sides){
    wheel(k,r,s*1.687,y,z+.549,.532,'tape',s<0?1.5:1.94);
    k.hoop(trim,s*1.687,y,z+.538,.563,false,false,true);
    for(let j=0;j<3;j++)k.box(j===0?0xff6a3f:j===1?0xf5a55b:0xffd99e,s*2.34,y+.112*j,z+.521,.424,.106,.061);
    for(const a of sides)plate(k,s*2.48,y+.521*a,z+.511,.061,ink);
  }
  frame(k,0,y+.05,z+.532,2.03,.456,ink,cream);
  for(let j=-9;j<=9;j++)k.box(trim,j*.092,y+.034,z+.617,.023,j%3===0?.234:.136,.036);
  k.box(0x261c24,0,y-.521,z+.538,3.373,.059,.059);
}

function studio(k,r){
  const {gate:g,venue:{ink,light,trim},h}=r,w=r.w/2,z=r.d/2;
  const color=[0xdcdffc,0xffbe50,0x69d7dd,0x75da87,0xe575cd,0xef4864,0x3e51c8];
  for(const s of sides){
    const x=s*(g+w)*.5,wide=w-g-.123;
    for(let i=0;i<3;i++){
      const y=.75+i*.964;
      frame(k,x,y,z+.27,wide,.93,ink,0x515577);
      if((r.site+i+s+1)%2===0)for(let j=0;j<7;j++){
        k.box(color[j],x+(j-3)*(wide-.19)/7,y+.065,z+.371,(wide-.17)/7,.561,.033,0,0,0,true);
        k.box(color[(j+4)%7],x+(j-3)*(wide-.19)/7,y-.256,z+.373,(wide-.18)/7,.083,.037);
      }else{
        for(let j=-6;j<=6;j++)k.box(0x172a45,x+j*wide/15,y,z+.367,wide/16,.72,.065);
        plate(k,x,y,z+.398,.331,0xc62543);
        k.hoop(cream,x,y,z+.435,.315,false,true,true);
        k.put('cone',cream,x+.025,y,z+.446,.339,.308,.073,0,0,-Math.PI/2,true);
      }
    }
    truss(k,s*(w-.027),0,z+.523,s*(w-.027),h+.311,ink,.212*s,14);
    truss(k,s*(g+.12),0,z+.523,s*(g+.12),3.47,ink,.212*s,9);
    k.pole(light,s*g,1.764,z+.549,.029,3.492,true);
    for(let i=0;i<4;i++){
      const u=s*(1.717+.589*i);
      k.box(ink,u,3.811,z+.526,.482,.46,.506);
      lamp(k,r,i+(s<0?0:4),u,3.77,z+.821,.314,.314,.128,i%2?light:0xff98c3);
    }
    for(let j=0;j<3;j++){
      const u=s*(1.954+j*.176);
      k.rod(trim,u,3.559,z+.129,u,h+.338,z+.088,.041);
    }
  }
  truss(k,-w,3.492,z+.596,w,3.492,ink,.591,19);
  for(let j=0;j<3;j++)arc(k,0,3.978,z+.115-j*.426,w-.212,1.402+j*.31,j%2?0xff73ab:light,.057,.126,0,Math.PI,true);
}
function palace(k,r){
  const {h,gate:g,venue:{wall,ink,trim,light}}=r,w=r.w/2,z=r.d/2;
  if(r.form==='dune')return;
  if(r.fixture==='projector'||r.fixture==='reels'){
    for(const s of sides){
      wheel(k,r,s*.836,h+.281,z+.261,.792,'reel',1.81);
      k.hoop(ink,s*.836,h+.281,z+.193,.798);
    }
  }else for(let i=-4;i<=4;i++){
    const y=h+.991-Math.abs(i)*.436;
    k.box(wall,i*.462,(3.726+y)/2,z+.095,.443,y-3.726,.66);
    k.box(trim,i*.462,(3.726+y)/2,z+.461,.087,y-3.725,.118);
    k.box(cream,i*.462,y,z+.25,.449,.096,.644);
  }
  for(const s of sides){
    const x=s*(g+w)*.5,wide=w-g;
    for(let i=-2;i<=2;i++){
      const u=x+i*wide*.161,y=3.03-.55*Math.abs(i);
      k.box(ink,u,1.52,z+.269,wide*.154,3.042,.296);
      k.box(trim,u,1.608,z+.439,wide*.123,y,.128);
      k.box(light,u,1.608,z+.526,wide*.059,y-.206,.047,0,0,0,true);
    }
    for(const q of sides){
      const u=x+q*wide*.417;
      k.box(wall,u,1.569,z+.42,.131,3.14,.395);
      for(let j=0;j<16;j++){
        k.dot(lit,u,.34+j*.176,z+.661,.073,.073,.086,true);
      }
    }
    for(let i=0;i<5;i++)k.box(i%2?trim:ink,x,.127+i*.116,z+.337,wide-.08*i,.128,.805-i*.064);
  }
  k.box(ink,0,3.38,z+.561,r.w+.35,.627,1.814);
  for(const s of sides)k.box(trim,0,3.38+s*.327,z+.597,r.w+.392,.121,1.892);
  for(const s of sides)for(let i=0;i<11;i++){
    const u=s*(1.568+i*.229);
    lamp(k,r,i+(s<0?0:4),u,3.381,z+1.506,.112,.112,.145,light);
    k.box(trim,u,3.381,z+1.468,.029,.591,.061);
    for(const a of sides)k.dot(cream,u,3.38+a*.21,z+1.519,.083,.083,.112,true);
  }
  for(let j=-6;j<=6;j++)k.box(trim,j*.462,3.047,z+.706,.046,.036,1.448);
}
function cabinet(k,r){
  const {h,gate:g,venue:{wall,ink,trim,light}}=r,w=r.w/2,z=r.d/2;
  const colors=[0x7cffca,0xf95591,0xffd976];
  if(r.form==='jungle'||r.form==='bridge'){
    for(const s of sides)for(let i=0;i<5;i++){
      const u=s*(w-.518)-s*i*.156;
      lamp(k,r,i+(s<0?0:4),u,h-.439-i*.157,z+.137,.151,.128,.097,colors[i%3]);
    }
    return;
  }
  for(const s of sides){
    const x=s*(g+w)/2;
    const accent=colors[(r.site+(s===1?0:1))%3];
    k.at(x,0,z+.349,-s*.081,()=>{
      k.box(ink,0,1.482,0,1.322,2.908,.609);
      for(const d of sides){
        k.box(wall,d*.676,1.488,0,.164,2.919,.841);
        k.box(accent,d*.687,1.457,.428,.06,2.842,.06,0,0,0,true);
      }
      k.box(0x2d4051,0,1.134,.37,1.53,.191,.61,.153);
      k.box(accent,0,1.088,.679,1.531,.127,.03,0,0,0,true);
      k.pole(trim,-.354,1.315,.518,.031,.231);k.ball(0xff3458,-.354,1.451,.518,.158);
      for(let j=0;j<3;j++)k.pole(colors[j],.115+.184*j,1.214,.539,.061,.067,true);
      frame(k,0,1.959,.288,1.13,.982,0x131b35,trim);
      const pixels=['001000100','000101000','001111100','011111110','110111011','111111111','010000010','001101100'];
      for(let i=0;i<8;i++)for(let j=0;j<9;j++)if(pixels[i][j]==='1')k.box(accent,(j-4)*.097,2.301-.093*i,.389,.092,.091,.042,0,0,0,true);
      k.box(ink,0,2.742,.367,1.33,.342,.312);
      for(let i=0;i<4;i++)lamp(k,r,(s<0?0:4)+i,(i-1.5)*.313,2.73,.529,.232,.138,.069,accent);
      frame(k,0,.608,.357,.484,.438,ink,0x5c537e);
      for(const d of sides)k.box(0xff3377,d*.119,.614,.425,.053,.241,.045,0,0,0,true);
    });
    r.block(x,z+.586,1.43,.85);
    for(let j=0;j<5;j++){
      const u=s*(w-.285-j*.437),y=h+j*.226;
      k.box(ink,u,y-.229,z+.219,.444,.534,.527);
      k.box(accent,u,y,z+.408,.448,.147,.256,0,0,0,true);
    }
  }
  k.box(wall,0,3.513,z+.366,w*2+.36,.844,.753);
  for(let s of sides){
    for(let j=0;j<8;j++){
      const u=s*(1.954+.272*j);
      k.box(j%2===0?ink:light,u,3.527,z+.761,.133,.564,.074,0,0,-s*.37,true);
    }
    k.box(light,0,3.517+.416*s,z+.741,2*w+.35,.071,.123,0,0,0,true);
  }
}
function network(k,r){
  const {gate:g,venue:{ink,trim,light,wall},h}=r,w=r.w/2,z=r.d/2;
  const cafe=r.form==='cafe',colors=[light,0xe476b4,0xab8dfa];
  for(const s of sides){
    const x=s*(w+g)/2,wide=w-g-.121;
    if(cafe){
      k.box(0xdac3b0,x,1.779,z+.314,wide,1.535,.823);
      frame(k,x,1.843,z+.731,wide-.32,1.058,0x2f3767,0x9c97ae);
      for(let j=0;j<5;j++)k.box(j%2?0x9ef1b7:0x7ae5ff,x-.181+.1*(j%3),2.15-j*.131,z+.832,.751+.194*Math.sin(j),.037,.031,0,0,0,true);
      k.box(light,x+.297,1.629,z+.829,.084,.104,.045,0,0,0,true);
      k.box(ink,x,.476,z+.266,wide+.077,.951,.771);
      k.box(0xe4ceba,x,.951,z+.567,wide+.236,.172,1.369);
      k.box(0x5d5064,x,1.055,z+.975,wide-.166,.096,.415,.141);
      for(let j=0;j<4;j++)lamp(k,r,j+(s<0?0:4),x+j*.108-.41,1.174,z+.802,.078,.047,.059,colors[j%3]);
    }else{
      frame(k,x,1.629,z+.244,wide,2.983,ink,trim);
      for(let j=0;j<12;j++){
        const y=.329+j*.238;
        k.box(wall,x,y,z+.384,wide-.126,.196,.178);
        for(let i=0;i<3;i++)k.box(ink,x-.213+i*.354,y,z+.494,.298,.082,.056);
        lamp(k,r,j+(s<0?0:4),x-.62,y,z+.523,.114,.057,.035,colors[(r.site+j)%3]);
      }
    }
    for(let j=0;j<3;j++){
      const y=2.647+j*.212,u=s*(w-.155-.131*j);
      const cable=t=>[u*(1-t),y+1.498*t+.264*Math.sin(6.283*t),z+.943-.493*t];
      for(let i=0;i<16;i++)k.rod(colors[j],...cable(i/16),...cable((i+1)/16),.028,true);
      k.pole(ink,u,y*.5,z+.918,.046,y);
    }
    for(let i=0;i<6;i++){
      const y=h+.053+.158*Math.sin(1.35*i);
      k.box(wall,s*(w-.545*i-.257),y,z+.196,.517,.661,.753);
      k.box(colors[i%3],s*(w-.545*i-.257),y+.311,z+.646,.517,.059,.127,0,0,0,true);
    }
  }
}
const plans={vinyl:gramophone,radio:wireless,cassette:loft,tv:studio,film:palace,game:cabinet,internet:network};
export function broadcast(k,c,r){plans[c.id](k,r)}
