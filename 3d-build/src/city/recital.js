import {TAU} from './plan.js';
import {gold,lit,wood,bronze,shade} from './kit.js';
import {arc,border,plate,frame,fluted,lamp,sides,cream} from './joinery.js';

// Acoustic buildings. Keep the path through every portal centred on u=0.
function lancet(k,r,x,y,z,rad,tall,mix){
  const {ink,trim,light}=r.venue;
  const head=y+tall;
  k.box(ink,x,y+tall*.5,z,rad*2,tall,.095);
  const glass=[0x6d62aa,0xc0556d,0xe09449,0x687abe,0x713f70,0xbb6b91];
  for(let j=-1;j<=1;j++){
    const u=x+j*rad*.61;
    for(let i=0;i<6;i++){
      const v=y+tall*(i+.52)/6;
      const hue=glass[(mix+i+(j===0?2:0))%6];
      if((i+j+4)%4===0)lamp(k,r,i+j+mix,u,v,z+.061,rad*.52,tall*.142,.048,light);
      else k.box(hue,u,v,z+.061,rad*.52,tall*.142,.048,0,0,0,true);
      if(!j)k.box(trim,u,v,z+.098,.074,.074,.026,0,0,Math.PI*.25);
    }
  }
  const rise=rad*1.37;
  for(let i=-6;i<=6;i++){
    const a=1-Math.abs(i)/7,h=rise*Math.sqrt(a)*(.73+.27*a);
    k.box(ink,x+i*rad/6.5,head+h*.5,z,.16*rad,h,.099);
    k.box(i%2===0?0x7255a9:0xd17d51,x+i*rad/6.5,head+h*.41,z+.056,.111*rad,h*.74,.03,0,0,0,true);
  }
  for(const s of sides){
    k.pole(trim,x+s*rad,y+tall*.5,z+.05,.046,tall);
    for(let i=0;i<9;i++){
      const f=t=>[x+s*rad*(1-.82*t*t-.18*t),head+t*rise];
      const [a,b]=f(i/9),[c,d]=f((i+1)/9);
      k.rod(trim,a,b,z+.088,c,d,z+.088,.05);
    }
  }
  k.box(r.venue.wall,x,y-.084,z+.06,rad*2+.32,.17,.32);
}
function chapter(k,r){
  const {gate:g,h}=r,w=r.w/2,z=r.d/2;
  if(!r.open){
    const book=r.site===3;
    for(const s of sides){
      const x=s*(w+g)*.5;
      if(book){
        frame(k,x,1.72,z+.206,1.4,1.92,0x3b2136,bronze);
        for(let i=-2;i<3;i++)for(let j=0;j<7;j++)
          k.box((i+j)%2?0xfdcf84:0xd38557,x+i*.24,1.016+j*.235,z+.28,.171,.171,.026,0,0,.785,true);
      }else lancet(k,r,x,.58,z+.246,Math.min(.61,(w-g)*.28),1.64+(r.site===2?.49:0),s<0?0:3);
      for(let i=0;i<6;i++){
        const a=(i+.5)*Math.PI/12,b=g+.457;
        k.box(shade(0xbb9981,.71+.19*(i%2)),s*b*Math.cos(a),3.01+1.685*Math.sin(a),z+.17,
          .218,.358,.225,0,0,s*a);
      }
    }
    if([0,2].includes(r.site)){
      for(let i=0;i<12;i++){
        const a=i*TAU/12;
        lamp(k,r,i,.755*Math.cos(a),h-.89+.755*Math.sin(a),z+.316,.086,.086,.078);
      }
    }
  }else{
    for(const s of sides)for(let j=0;j<8;j++){
      const x=s*(1.38+j*.31);
      k.box(j%2?r.venue.trim:0x8f2b42,x,3.56,z+.82,.309,.11,1.78,.27);
      lamp(k,r,j,x,3.13,z+1.54,.105,.105,.09);
    }
  }
}
function loggia(k,r){
  const {wall,second,trim}=r.venue;
  const w=r.w/2,z=r.d/2,g=r.gate,h=r.h;
  for(const s of sides){
    const cx=(g+w)*.5*s;
    if(!r.open){
      const rad=Math.min(.71,.349*(w-g));
      frame(k,cx,1.81,z+.212,rad*2,1.57,0xbb724a,second);
      arc(k,cx,2.55,z+.224,rad,.63,cream,.176,.31);
      for(let i=-2;i<=2;i++){
        const t=1.53+.49*Math.sqrt(1-(i/2.55)**2);
        k.box(0xffbe82,cx+i*rad*.38,1.073+t*.5,z+.278,rad*.324,t,.036,0,0,0,true);
      }
      for(const dir of sides)fluted(k,cx+dir*rad,z+.33,1.01,1.62,.105,wall,trim);
      k.box(second,cx,.89,z+.379,rad*2+.23,.24,.39);
    }
    for(let i=0;i<4;i++){
      const dz=z-.127-i*(2*z-.25)/3;
      fluted(k,s*(w-.08),dz,0,h,.143,wall,trim);
      if(i<3)k.at(s*(w-.12),0,dz-(2*z-.25)/6,Math.PI/2,()=>arc(k,0,h-1.31,0,(2*z-.25)/6,1.12,wall,.221,.3));
    }
  }
  const radius=r.open?g-.13:g+.02;
  arc(k,0,2.66,z+.41,radius,1.29,wall,.325,.38);
  arc(k,0,2.66,z+.62,radius-.126,1.142,trim,.057,.064);
  if(!r.open){
    for(let j=-8;j<=8;j++){
      const a=Math.PI/2+j*.181;
      k.box(j%2===0?0xb87d5b:second,(radius+.224)*Math.cos(a),2.66+1.47*Math.sin(a),z+.369,.207,.18,.244,0,0,a);
    }
  }
  for(let i=0;i<8;i++){
    const a=Math.PI*(i+.5)/8;
    lamp(k,r,7-i,radius*Math.cos(a),2.66+1.29*Math.sin(a),z+.632,.084,.084,.062);
  }
  for(const s of sides)fluted(k,s*radius,z+.375,0,2.71,.179,wall,trim);
  if(r.form==='dome'){
    // Drum, cupola ribs and a small lantern above the choir.
    k.pole(wall,0,h+.7,0,2.98,1.45);
    for(const y of [h+.15,h+1.37])k.pole(second,0,y,0,3.19,.158);
    for(let i=0;i<16;i++)k.at(0,h+.71,0,i*TAU/16,()=>{
      k.box(0x493349,0,0,2.944,.56,.89,.135);
      k.box(0xffce8d,0,0,3.019,.415,.756,.03,0,0,0,true);
    });
    k.pole(wall,0,h+4.08,0,.44,.73);k.put('cone',second,0,h+4.8,0,1.28,.967,1.28);
    k.ball(trim,0,h+5.37,0,.235);
  }
}
function theatre(k,r){
  const {wall,trim,ink,second}=r.venue;
  const z=r.d/2,w=r.w/2,h=r.h,v=r.gate;
  if(r.open){
    for(let i=0;i<8;i++)lamp(k,r,i,(i-3.5)*.72,h-.3,z+.25,.157,.157,.12);
    return;
  }
  // Deep velvet folds, scalloped braids and two tiers of private boxes.
  const proscenium=r.site===0,top=proscenium?4.82:Math.min(4.35,h-.29);
  for(const s of sides){
    const x=s*(w+v)*.5;
    for(const m of [-1,1])fluted(k,x+(w-v-.325)*m*.5,z+.263,.06,h-.15,.145,0xb67d4b,trim);
    for(let j=0;j<(h>5.2?2:1);j++){
      const y=.46+2.245*j;
      frame(k,x,y+.968,z+.19,w-v-.329,1.94,ink,trim);
      for(let n=0;n<7;n++)k.pole(shade(wall,1.23+.44*Math.cos(n*2.91)),x+(w-v-.548)*(n-3)/7,y+1.09,z+.272,.115,1.712);
      for(let n=-5;n<=5;n++){
        const a=n*.243,u=x+.783*Math.sin(a),q=z+.45+.422*Math.cos(a);
        k.box(second,u,y+.293,q,.212,.561,.183,0,a);
        k.box(trim,u,y+.548,q,.222,.058,.24,0,a);
        if(n%2===0)lamp(k,r,Math.abs(n)+j*2+(s<0?0:1),u,y+.281,q+.108,.136,.136,.099);
      }
      for(const dir of sides)k.ball(0xffcb74,x+dir*.471,y+1.41,z+.52,.112,.274,.113,true);
    }
    for(let j=0;j<8;j++){
      const x=s*(v+.133-j*.027);
      k.put('hem',shade(0x8c1230,.72+.38*(j%2)),x,1.783,z+.656+j*.026,.279,3.49,.298);
    }
    k.pole(trim,s*v,1.46,z+.75,.257,.116);
  }
  for(let i=-24;i<=24;i++){
    const x=i*w/24,y=top-.59*Math.abs(Math.sin(i*.14));
    k.box(shade(wall,.81+(i%3===0?.64:.22)),x,(h+.19+y)/2,z+.508,.189,h+.28-y,.281);
    k.ball(trim,x,y,z+.642,.214,.13,.176);
    if(i%3===0)k.pole(trim,x,y-.124,z+.676,.039,.25);
  }
  for(const s of sides)for(let i=0;i<9;i++){
    const x=s*i*.205,y=top+.743-.031*i*i*.47;
    k.ball(trim,x,y,z+.702,.21,.218,.187);
  }
  k.hoop(trim,0,top+.565,z+.764,.359);plate(k,0,top+.557,z+.72,.323,second);
}
function court(k,r){
  const {trim,second,wall}=r.venue;
  const z=r.d/2,g=r.gate,w=r.w/2,h=r.h;
  // Twin pairs of columns frame the symmetrical phrase across the hall.
  for(const s of sides){
    const x=s*(w+g)*.5;
    if(!r.open){
      frame(k,x,1.944,z+.159,1.35,2.64,second,trim);
      arc(k,x,3.044,z+.26,.698,.608,wall,.24,.18);
      for(let j=-2;j<=2;j++){
        k.box(0xf9c59a,x+j*.238,2.081,z+.235,.189,2.02+.41*Math.cos(j*.591),.031,0,0,0,true);
      }
      for(let j=-3;j<=3;j++)k.pole(trim,x+j*.238,1.022,z+.38,.023,.843);
      k.box(trim,x,1.45,z+.39,1.61,.062,.09);
      k.box(wall,x,.593,z+.28,1.65,.185,.41);
    }
    for(const edge of [g+.12,w-.129]){
      fluted(k,s*edge,z+.716,0,h-.4,.211,0xfff0d4,trim);
      k.ball(trim,s*edge,h-.373,z+.722,.597,.244,.626);
    }
    k.box(second,s*(g-.157),1.58,z+.242,.174,2.82,.189);
  }
  k.box(wall,0,h-.198,z+.427,2*w+.77,.451,1.56);
  k.box(second,0,h-.204,z+1.214,2*w+.77,.317,.097);
  for(let i=0;i<8;i++){
    const x=(i-3.5)*(.24*w);
    lamp(k,r,i,x,h-.205,z+1.271,.165,.165,.038);
    for(let j=-2;j<=2;j++)if(j)k.box(cream,x+j*.14,h-.181,z+1.282,.045,.146,.063);
  }
  if(r.open)return;
  for(const s of sides)k.box(cream,s*w*.54,h+.598,z+.85,1.137*w,.18,1.05,0,0,-s*.29);
  for(let j=-15;j<=15;j++){
    const height=1.233*(1-Math.abs(j)/16);
    k.box(wall,j*w/15,h+height*.5,z+.45,w/15+.008,height,1.47);
  }
  for(let j=0;j<20;j++){
    const a=TAU*j/20;
    k.box(trim,.463*Math.cos(a),h+.49+.323*Math.sin(a),z+1.232,.188,.031,.078,0,0,a);
  }
  plate(k,0,h+.486,z+1.257,.234,trim);
}
function alpine(k,r){
  const {h,venue:{wall,trim,ink,light},gate:g}=r,w=r.w/2,z=r.d/2;
  const chalet=['chalet','lodge'].includes(r.form);
  for(const s of sides){
    const x=s*(w+g)*.5;
    if(chalet){
      for(let i=0;i<16;i++)k.rod(shade(wall,.78+.15*(i%3)),s*g,.134+i*.271,z+.103,s*w,.134+i*.271,z+.103,.143);
      k.pole(0x4c3431,s*(g+.15),2.02,z+.351,.142,4.14);
      const rise=2.4;
      for(let j=0;j<14;j++){
        const x=s*(j+.5)*w/14,dy=(1-j/14)*rise;
        k.box(wood,x,h+dy*.5,z+.037,w/14-.01,dy,.25);
      }
      for(const j of [-1,0,1])k.box(j===1?0xf4deef:ink,s*w*.527,h+rise/2+.135*j,z+.22,w*1.24,.208,1.93,0,0,-s*Math.atan(rise/(w*1.044)));
      k.rod(wood,s*g,2.77,z+.23,s*(w-.114),4.09,z+.23,.102);
      k.box(ink,s*1.09,h+.796,z+.23,.872,1.04,.137);
      k.box(light,s*1.09,h+.83,z+.33,.653,.853,.066,0,0,0,true);
      k.box(wood,s*1.09,h+.803,z+.387,.054,.93,.078);
      for(let i=0;i<24;i++)k.put('cone',0xbdb8cf,s*(i+.3)*.174,h+rise-i*.093-.222,z+1.114,.118,.097+Math.cos(i*23)**2*.359,.133,Math.PI);
    }
    frame(k,x,1.71,z+.364,1.334,1.721,ink,wood);
    for(let j=0;j<4;j++)for(let i=0;i<3;i++){
      const x1=x+(i-1)*.38,y=1.13+j*.39;
      if(i===1)lamp(k,r,j+(s<0?0:4),x1,y,z+.433,.337,.347,.055);
      else k.box(light,x1,y,z+.433,.337,.347,.051,0,0,0,true);
    }
    k.box(wall,x,.823,z+.522,1.69,.241,.56);
    k.box(0xe3dfef,x,.949,z+.535,1.72,.102,.587);
    k.box(ink,x,2.718,z+.542,1.89,.177,.737,.14);
    k.box(0xf5efff,x,2.806,z+.561,1.91,.14,.744,.14);
    if(chalet)for(const j of sides)k.box(wood,x+.778*j,1.74,z+.553,.32,1.72,.067,0,j*.72);
  }
}
function waterGarden(k,r){
  const z=r.d/2,w=r.w/2,h=r.h;
  if(r.open){
    // Bent lacquered handrails are entirely outside the walkable bridge.
    for(const s of sides){
      const x=s*(w-.235);
      k.at(x,0,0,Math.PI/2,()=>{
        for(let n=0;n<13;n++){
          const u=(n-6)*z/6,y=1.21-.58*(u/z)**2;
          k.pole(0x943934,u,y/2,0,.075,y);
          if(n%3===0)k.ball(gold,u,y+.111,0,.208);
          if(n!==12)k.rod(0xb84534,u,y,0,u+z/6,1.21-.58*((u+z/6)/z)**2,0,.094);
        }
      });
      for(let j=0;j<6;j++){
        const v=z-j*.983;
        k.box(0x532839,x,1.846,v,.239,3.65,.209);
        lamp(k,r,j+(s<0?0:3),x-s*.284,2.325,v,.263,.489,.24);
        k.rod(0x3a3242,x,2.726,v,x-s*.29,2.55,v,.029);
      }
      for(let i=0;i<15;i++){
        const x1=s*(i+.52)*w/15;
        k.box(0x265c6f,x1,h+.456+.46*(i/14)**3,0,.313,.138,r.d+.97);
      }
    }
  }else if(r.form==='observatory'||r.form==='polar'){
    for(const s of sides){
      const x=s*(w+r.gate)*.5;
      plate(k,x,1.893,z+.226,.916,0x12223a);
      for(let i=1;i<=4;i++)k.hoop(0xd58c4d,x,1.902,z+.282,.208*i);
      for(let j=0;j<12;j++){
        const a=j*TAU/12;
        lamp(k,r,j,x+Math.cos(a)*.688,1.902+Math.sin(a)*.688,z+.331,.109,.109,.053,0x88ffef);
      }
    }
  }else{
    for(const s of sides)lancet(k,r,s*(r.gate+w)/2,.66,z+.302,.617,1.594,4);
  }
}
const plans={medieval:chapter,renaissance:loggia,baroque:theatre,classical:court,romantic:alpine,modern:waterGarden};
export function recital(k,c,r){plans[c.id](k,r)}
