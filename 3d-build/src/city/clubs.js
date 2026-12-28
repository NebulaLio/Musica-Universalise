import {TAU} from './plan.js';
import {paint,bronze,shade,lit,wood} from './kit.js';
import {frame,panelTexture,plate,fluted,arc,truss,sides,cream,lamp,wheel} from './joinery.js';

function river(k,r){
  const {h,gate:g,venue:{wall,ink,light}}=r,z=r.d/2,w=r.w/2;
  for(const s of sides){
    const x=s*(w+g)/2;
    if(!r.open){
      for(let i=0;i<19;i++){
        k.box(shade(i%5?wall:0x5f7d78,.81+.17*(i%3)),x,.113+i*.222,z+.164,w-g,.247,.11,.128);
      }
      frame(k,x,1.814,z+.248,1.236,1.72,ink,0xc5976d);
      for(let j=0;j<3;j++)for(let i=0;i<2;i++){
        const u=x+(i-.5)*.56,y=1.301+j*.52;
        k.box(light,u,y,z+.319,.521,.474,.03,0,0,0,true);
      }
      for(const a of sides){
        const u=x+a*.824;
        k.box(0x202b34,u,1.83,z+.349,.362,1.756,.127);
        for(let j=0;j<12;j++)k.box(0x355151,u,1.131+j*.132,z+.43,.309,.088,.045,.45);
      }
      k.box(wood,x,.894,z+.39,1.45,.123,.456);
    }
    const xt=s*(w-.361);
    k.box(0x714239,xt,1.564,z+1.232,.217,3.12,.232);
    k.rod(wood,xt,2.21,z+1.232,xt-s*.756,3.047,z+1.232,.092);
    k.rod(wood,xt,2.287,z+1.232,xt,3.422,z+.066,.086);
    r.block(xt,z+1.232,.21,.24);
    for(let i=0;i<9;i++){
      const x=s*(i+.5)*w/9;
      k.box(i%3?0x1f3939:0x956343,x,3.491,z+.679,w/9+.015,.103,2.24,.353);
      k.box(0x476065,x,3.531,z+.679,.043,.13,2.24,.353);
    }
    for(let j=0;j<4;j++){
      const u=s*(1.87+j*.437);
      k.pole(ink,u,2.819,z+1.385,.018,.585);
      lamp(k,r,s<0?3-j:4+j,u,2.583,z+1.385,.097,.185,.094);
    }
  }
  k.box(wood,0,3.027,z+1.617,r.w+.164,.212,.266);
  for(let j=-13;j<=13;j++){
    const height=(1-Math.abs(j)/14)*1.7;
    k.box(shade(wall,.76+.17*(j%3)),j*w/13,h+height/2,z+.133,w/13-.016,height,.166);
  }
  if(r.site===0){
    for(const s of sides)k.box(0x352b27,s*w*.54,h+.838,z+.194,w*1.19,.157,1.07,0,0,-s*.397);
    for(let j=0;j<5;j++)k.box(ink,0,h+.27+j*.155,z+.273,1.021,.102,.141,.23);
  }
}
function bandstand(k,r){
  const {gate:g,h,venue:{wall,ink,trim,light}}=r,w=r.w/2,z=r.d/2;
  const balcony=r.form==='balcony';
  for(const s of sides){
    const x=s*(g+w)*.5;
    frame(k,x,1.431,z+.221,1.262,2.738,ink,trim);
    arc(k,x,2.434,z+.243,.691,.621,trim,.086,.181);
    for(let j=-1;j<=1;j++)for(let i=0;i<5;i++){
      const u=x+j*.36,y=.667+i*.45;
      k.box(i===0||j===0?0xb5613b:light,u,y,z+.29,.312,.396,.042,0,0,0,i>0);
    }
    for(const a of sides){
      const u=x+a*.809;
      k.box(ink,u,1.565,z+.462,.398,2.436,.134,0,a*.132);
      for(let i=0;i<14;i++)k.box(wall,u,.542+i*.161,z+.54,.333,.138,.114,.39);
    }
    if(balcony){
      fluted(k,s*(w-.31),z+1.071,0,h-.442,.111,ink,trim);
      r.block(s*(w-.31),z+1.071,.192,.192);
      for(const dir of sides){
        k.at(s*(w-.31),0,z+1.071,dir===1?0:Math.PI/2,()=>{
          arc(k,-s*.687,h-1.19,0,.663,.67,ink,.072,.113,0,Math.PI);
          for(let i=0;i<5;i++)k.hoop(ink,-s*(.155+.218*i),h-.736-.36*Math.cos(i*.77)**2,.008,.115,false,false,true);
        });
      }
      for(let j=0;j<11;j++){
        const u=s*(.226+j*.341);
        k.hoop(ink,u,h+.13,z+1.242,.144,false,false,true);
        k.rod(ink,u,h+.04,z+1.217,u,h+.416,z+1.217,.019);
        if(j%3===0)lamp(k,r,j+(s+1)*2,u,h+.264,z+1.27,.075,.075,.059);
      }
    }else{
      const x=s*(g+.15);
      k.box(ink,x,1.631,z+.261,.146,3.246,.245);
      for(let j=0;j<8;j++)lamp(k,r,j,x,.612+j*.28,z+.415,.068,.159,.052);
    }
    if(r.form==='station'){
      k.rod(ink,s*w,.07,z+.484,s*w,h+.286,z+.484,.129);
      truss(k,s*w,h-.4,z+.51,0,h+.885,ink,.312,10);
    }
  }
  const rad=r.form==='station'?.74:.385;
  plate(k,0,h+.85,z+.32,rad,ink);k.hoop(trim,0,h+.85,z+.38,rad);
  for(let j=0;j<12;j++){
    const a=TAU*j/12;
    k.box(cream,rad*.795*Math.cos(a),h+.85+rad*.795*Math.sin(a),z+.39,rad*.17,.031,.056,0,0,a,true);
  }
  k.rod(cream,0,h+.85,z+.41,.23,h+.947,z+.41,.024,true);
  k.rod(cream,0,h+.85,z+.41,-.14,h+.85+rad*.7,z+.41,.024,true);
}
function diner(k,r){
  const {h,gate:g,venue:{wall,ink,light,second}}=r,w=r.w/2,z=r.d/2;
  const chrome=0xc5d7da;
  k.box(wall,0,3.467,z+.281,2*w+.07,.754,.402);
  for(const s of sides){
    const x=s*(w+g)*.5,wide=w-g;
    for(let j=0;j<11;j++){
      const y=.088+j*.082;
      k.box(j%2?0x889cab:chrome,x,y,z+.21,wide,.08,.069,0,0,0);
    }
    frame(k,x,1.844,z+.2,wide-.24,1.647,second,chrome);
    for(let i=0;i<3;i++){
      const u=x+(i-1)*(wide-.34)/3;
      k.box(0xe37a52,u,1.873,z+.33,(wide-.46)/3,1.445,.048,0,0,0,true);
      k.box(0xffcd8c,u,2.483,z+.366,(wide-.46)/3,.092,.024,0,0,0,true);
      k.box(0xab213c,u,1.328,z+.369,(wide-.46)/3,.311,.03);
    }
    for(let j=0;j<2;j++)for(let i=0;i<10;i++){
      k.box((i+j)%2===0?ink:cream,s*(g+(.5+i)*wide/10),2.798+j*.176,z+.348,wide/10,.178,.044);
    }
    k.box(wall,x,1.026,z+.545,wide,.18,.805);
    k.box(chrome,x,1.082,z+.94,wide,.064,.053);
    k.box(0xa21829,g*s,1.545,z+.256,.267,3.118,.31);
    k.box(0xff6959,g*s,1.545,z+.433,.071,3.106,.045,0,0,0,true);
    k.pole(chrome,s*(w-.062),1.57,z+.134,.167,3.14);
    for(let i=0;i<9;i++){
      const a=(i+.5)*Math.PI/18;
      for(const y of [3.29,3.481,3.672]){
        k.box(y===3.481?0xe83b3e:chrome,s*(w-.64+1.297*Math.sin(a)),y,z-.237+1.297*Math.cos(a),.237,.155,.383,0,s*a);
      }
    }
    for(let i=0;i<4;i++)lamp(k,r,(s===-1?0:4)+i,s*(1.882+.396*i),3.055,z+1.09,.167,.167,.167,i%2?light:lit);
  }
  for(const y of [3.29,3.481,3.672]){
    k.box(y===3.481?wall:chrome,0,y,z+.36,2*w-1.22,.169,1.84);
    k.box(y===3.481?0x73fbee:light,0,y,z+1.293,2*w-1.19,.056,.052,0,0,0,true);
  }
  for(const s of sides)for(let i=0;i<10;i++){
    k.pole(i%2?ink:chrome,s*(2.241+i*.129),3.026,z+.949,.032,.29);
  }
  // The spinning 45 is the vertical sign over the jukebox.
  plate(k,0,h+.667,z+.362,.846,ink);
  k.hoop(light,0,h+.667,z+.42,.822,false,true);
  wheel(k,r,0,h+.667,z+.43,.792,'single',1.65);
  for(const s of sides)for(let i=0;i<4;i++){
    k.box(wall,s*1.689,h+.261+i*.194,z+.33,2.246+.344*i,.196,.25);
    k.box(i%2?light:lit,s*(1.96+i*.084),h+.26+i*.194,z+.489,2.052+.213*i,.047,.043,0,0,0,true);
  }
}

function soundCheck(k,r){
  const {gate:g,h,venue:{wall,trim,ink,light}}=r,w=r.w/2,z=r.d/2;
  const stage=r.open;
  for(const s of sides){
    const x=s*(g+w)/2;
    truss(k,s*(w-.22),0,z+.38,s*(w-.22),h+.82,ink,s*.28,14);
    if(!stage){
      for(let i=0;i<21;i++)k.box(i%2?0x636878:0x41445a,x,.087+i*.143,z+.223,w-g,.152,.114,.39);
      const wide=w-g-.29;
      if(r.fixture==='wheels'){
        for(let j=0;j<3;j++){
          k.hoop(ink,x,.71+j*.979,z+.331,.421);
          plate(k,x,.71+j*.979,z+.333,.366,trim);
          plate(k,x,.71+j*.979,z+.365,.21,ink);
        }
      }else{
        for(let j=0;j<2;j++){
          const y=.842+1.342*j;
          frame(k,x,y,z+.333,wide,1.24,ink,0x625869);
          plate(k,x,y,z+.425,.553,0x241e30);
          k.hoop(0x88646c,x,y,z+.45,.492);
          k.hoop(wall,x,y,z+.45,.432,false,false,true);
          k.ball(0x424059,x,y,z+.487,.353,.353,.16);
        }
      }
    }
    for(let i=0;i<4;i++){
      const u=x+s*(i-1.5)*.26;
      k.box(ink,u,h+.407,z+.41,.224,.49,.24);
      lamp(k,r,i+(s===1?4:0),u,h+.407,z+.575,.194,.194,.114,i%2?light:lit);
    }
    const u=s*(g+.01);
    k.box(ink,u,1.646,z+.31,.18,3.31,.343);
    k.box(light,u,1.633,z+.526,.049,3.27,.076,0,0,0,true);
  }
  truss(k,-w,h+.253,z+.342,w,h+.253,ink,.455,23);
  for(let i=0;i<6;i++)k.box(i===1||i===5?wall:ink,0,3.168+.092*i,z+.339,w*2,.089,.612);
}
function rhythm(k,r){
  const {gate:g,h,venue:{wall,ink,light,trim}}=r,w=r.w/2,z=r.d/2;
  for(const s of sides){
    const x=s*(w+g)/2,wide=w-g;
    if(!r.open){
      frame(k,x,1.659,z+.172,wide,2.99,ink,trim);
      if(r.form==='studio'||r.form==='booth'){
        // The VU meter and its curved scale are built into the timber screen.
        frame(k,x,2.615,z+.271,wide-.28,.715,0xfaca7b,0x6f3935,true);
        for(let i=0;i<23;i++){
          const a=(i-11)*.059;
          k.box(i>17?0xbf2e22:ink,x+.976*Math.sin(a),1.821+.978*Math.cos(a),z+.345,.028,i%4===3?.131:.076,.046,0,0,-a);
        }
        k.rod(ink,x,2.291,z+.367,x+s*.247,2.778,z+.367,.025);
        for(let i=0;i<10;i++)k.box(i%2?wall:bronze,x+wide*(i-4.5)/10,1.176,z+.334,wide*.065,1.94,.191,0,.38*s);
        for(let i=0;i<4;i++)lamp(k,r,i+(s===1?4:0),x+wide*(i-1.5)*.19,2.065,z+.447,.227,.069,.069);
      }else{
        for(let i=0;i<9;i++){
          const u=x+wide*(i-4)/9;
          k.box(bronze,u,1.68,z+.32,.16,2.835,.233,0,.47);
          lamp(k,r,i,u,1.68,z+.46,.061,.74+1.753*Math.sin(i*.383),.045,i>=7?0xff7453:light);
        }
      }
    }else for(let i=0;i<5;i++){
      const u=x+(i-2)*.187;
      k.pole(trim,u,h*.5,z,.067,h);
      lamp(k,r,i,u,1.86,z+.095,.052,3.046,.025);
    }
    for(const a of sides){
      k.pole(ink,x+a*wide*.43,h*.5,z+.46,.121,h);
      for(const y of [.221,h-.311,1.351])k.pole(trim,x+a*wide*.43,y,z+.46,.138,.095);
    }
  }
  k.box(ink,0,3.385,z+.31,2*w+.19,.566,.974);
  for(const y of [3.16,3.611])k.box(trim,0,y,z+.81,2*w+.18,.059,.081);
  for(let i=0;i<=28;i++){
    const a=i*Math.PI/28,x=3.46*Math.cos(a),y=1.35*Math.sin(a);
    k.rod(i%2===0?trim:wall,x*.414,3.364+y*.414,z+.436,x,3.364+y,z+.417,.055);
  }
  arc(k,0,3.364,z+.453,3.46,1.35,trim,.109,.16);
}
function blockParty(k,r){
  const {gate:g,h,venue:{wall,ink,light,trim}}=r,w=r.w/2,z=r.d/2;
  if(r.open){
    for(const s of sides){
      k.pole(ink,s*(w-.19),1.67,-z,.089,3.36);
      for(let i=0;i<15;i++){
        const u=s*(w-.267-i*.218);
        k.rod(ink,u,1.136,-z,u+s*.67,3.18,-z,.014);
        k.rod(ink,u,3.18,-z,u+s*.67,1.136,-z,.014);
      }
      for(let i=0;i<4;i++)lamp(k,r,i+(s===1?4:0),s*(w-.193-i*.76),3.189,-z,.25,.103,.1);
    }
    return;
  }
  for(const s of sides){
    const wide=w-g,x=s*(w+g)/2;
    const m=paint(384,672,(g,width,height)=>{
      g.fillStyle='#182333';g.fillRect(0,0,width,height);
      g.translate(182,330);g.rotate(s*.31);
      const palette=['#fe7f36','#ffcc43','#1ab194','#382251','#ff595b'];
      for(let j=0;j<8;j++){
        const y=j*87-320;
        g.beginPath();g.moveTo(-219,y+44);g.lineTo(-93,y-63);
        g.quadraticCurveTo(31,y-191,28,y+62);g.lineTo(210,y-100);
        g.lineTo(43,y+94);g.lineTo(-14,y+49);g.lineTo(-56,y-19);g.closePath();
        g.strokeStyle='#111829';g.lineWidth=19;g.stroke();
        g.fillStyle=palette[(r.site+j+(s===1?2:0))%5];g.fill();
        g.strokeStyle='#fff49a';g.lineWidth=3;g.stroke();
      }
      g.lineWidth=13;g.strokeStyle='#070f23';
      g.fillStyle='#fff4d7';g.font='900 157px Impact,sans-serif';g.textAlign='center';
      for(const [i,ch] of [...(s<0?'MIX':'DUB')].entries()){
        g.strokeText(ch,-19,42+136*(i-1));g.fillText(ch,-19,42+136*(i-1));
      }
      for(let i=0;i<260;i++){
        g.fillStyle=i%3?'#fffbb4':'#321d39';
        g.fillRect(k.random()*500-250,k.random()*811-412,k.random()*5,3);
      }
    });
    k.box(ink,x,1.555,z+.24,wide-.023,3.09,.151);
    panelTexture(k,m,x,1.562,z+.327,wide-.114,2.998);
    k.box(ink,s*g,1.545,z+.25,.144,3.096,.16);
    for(let i=0;i<4;i++){
      const u=x+(i-1.5)*.32;
      lamp(k,r,i+(s===1?4:0),u,3.13,z+.884,.243,.066,.119,i===3?0x72f4bb:light);
    }
    if(r.form==='brick'||r.form==='loft'){
      k.box(wall,x,h+.912,0,w-g,1.877,2*z);
      frame(k,x,h+.736,z+.093,1.223,1.539,ink,0x352b39);
      for(let j=0;j<3;j++)for(let i=0;i<2;i++)k.box(0xffb064,x+.412*(j-1),h+.74+(i-.5)*.741,z+.17,.369,.682,.06,0,0,0,true);
      for(let j=0;j<15;j++)k.pole(ink,x+(j-7)*.155,4.116,z+1.05,.027,.94);
      k.box(ink,x,4.586,z+1.05,2.257,.078,.062);
    }
  }
  k.box(ink,0,3.635,z+.556,r.w+.18,.146,1.32);
  for(let s of sides){
    k.rod(ink,s*w,2.543,z+.164,s*w,3.615,z+1.092,.079);
    truss(k,0,3.216,z+1.03,s*w,3.216,ink,.39*s,14);
  }
}

function synth(k,r){
  const {gate:g,h,venue:{wall,ink,light,trim}}=r,w=r.w/2,z=r.d/2;
  const lead=r.site%2?0xfa67b1:0x51eddf;
  for(const s of sides){
    const wide=w-g,x=s*(g+w)/2;
    frame(k,x,1.582,z+.206,wide-.051,3.118,ink,wall);
    for(let i=0;i<8;i++){
      const u=s*(g+wide*(i+.5)/8);
      const length=.56+(1+Math.sin(i*.82+s*1.6+r.site))*1.034;
      k.box(wall,u,1.63,z+.31,wide/8-.034,2.942,.147,0,-.47*s);
      lamp(k,r,i,u,1.63,z+.442,.064,length,.038,i%3===0?lead:light);
      k.box(trim,u,.21,z+.38,.116,.073,.118);
    }
    for(let i=0;i<3;i++){
      const u=s*(g+.041+.191*i),v=3.1+.184*i;
      k.rod(ink,u,0,z+.644,u,v-.844,z+.624,.088);
      k.rod(ink,u,v-.844,z+.624,u-.84*s,v,z+.624,.088);
      k.rod(lead,u,0,z+.71,u,v-.844,z+.71,.023,true);
      k.rod(lead,u,v-.844,z+.71,u-.84*s,v,z+.71,.023,true);
      k.rod(lead,u-.84*s,v,z+.71,0,v,z+.71,.023,true);
    }
    for(let i=0;i<11;i++){
      const u=s*(i+.5)*w/11,t=h+.443+Math.sin(i*.57+r.site)*.61;
      k.box(i%3?wall:ink,u,t-.477,z+.276,.311,.958,1.118,0,.37*s);
      k.box(i%3?light:lead,u,t,z+.276,.217,.069,1.137,0,.37*s,0,true);
    }
  }
  for(let j=0;j<3;j++)k.hoop(j%2?trim:lead,0,h-.25,0,1.41+.33*j,true,true,true);
}
function crystal(k,r){
  const {gate:g,h,venue:{wall,ink,light,trim}}=r,w=r.w/2,z=r.d/2;
  const high=r.form==='loft'||r.form==='glass';
  for(const s of sides){
    const x=s*(g+w)*.5,wide=w-g;
    k.box(ink,x,1.648,z+.214,wide-.143,3.04,.153);
    for(let j=0;j<4;j++){
      const u=x+(j-1.5)*(wide-.252)/4;
      for(let i=0;i<6;i++){
        const col=[0x9e507a,0xf7a2a8,0xffbca6,0xffe3b9,0x8c679d,0xf292a1][(j+i+r.site)%6];
        k.box(col,u,.617+i*.417,z+.313,(wide-.428)/4,.391,.054,0,0,0,true);
      }
      lamp(k,r,j+(s===1?4:0),u,3.003,z+.414,.14,.14,.121,cream);
    }
    for(const a of sides){
      const u=x+a*(wide-.227)/2;
      k.pole(wall,u,1.725,z+.354,.105,3.454);
      for(const y of [.217,.354,2.797,3.041])k.pole(trim,u,y,z+.354,.126,.082);
    }
    if(high)for(let i=0;i<5;i++){
      const u=s*(i+.5)*.727;
      k.box(0x542746,u,4.211,z+.177,.722,1.336,.17);
      k.box(i%2?0xbd6280:0xef9072,u,4.182,z+.281,.638,1.254,.051,0,0,0,true);
      k.box(trim,u,4.224,z+.315,.636,.041,.022);
    }
    for(let j=0;j<5;j++){
      const u=s*(g+.127),y=2.845;
      if(j===0)k.rod(trim,u,0,z+.515,u,y,z+.515,.056);
      if(s===1)arc(k,0,y,z+.515-j*.219,g+.127,1.054,j%2?wall:trim,.081,.155);
      if(j===0&&s===1)arc(k,0,y,z+.617,g+.056,1,light,.036,.078,0,Math.PI,true);
    }
    for(let j=0;j<16;j++){
      const u=s*(w-.145-k.random()*.314);
      k.dot(j%3?0x57734d:0xea5e81,u,1.056+Math.sin(j)*.7,z+.525,.266,.268,.226);
    }
    k.pole(wall,s*(w-.31),.362,z+.513,.273,.712);
    k.hoop(trim,s*(w-.31),.698,z+.513,.292,true);
  }
  if(high){
    arc(k,0,h,z+.133,w,1.633,trim,.106,.132);
    for(let i=0;i<13;i++){
      const a=(i+.5)*Math.PI/13;
      k.rod(trim,0,h,z+.144,w*Math.cos(a),h+1.63*Math.sin(a),z+.144,.036);
    }
  }
}
const plans={blues:river,jazz:bandstand,rock:(k,r)=>r.form==='diner'?diner(k,r):soundCheck(k,r),soul:rhythm,hiphop:blockParty,electronic:synth,pop:crystal};
export function clubs(k,c,r){plans[c.id](k,r)}
