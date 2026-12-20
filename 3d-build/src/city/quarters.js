import {lit,gold,bronze,dark,wood} from './kit.js';

// Street-facing details of the inhabited blocks, separate from the six venues.
export function quarter(k,c,w,h){
  const district=c.net.district,roof=c.roof,accent=c.flower;
  const sides=[-1,1],rand=k.random;
  if(district==='cloister'||district==='alpine')return;
  for(const s of sides)k.at(s*w/2,0,0,s*Math.PI/2,()=>{
    for(let y=1.58;y<h;y+=2.91){
      for(const q of [-1.12,1.12]){
        k.box(roof,q,y,.075,1.15,1.48,.15);
        k.box(rand()>.45?lit:0x66536a,q,y,.155,.981,1.33,.048,0,0,0,true);
        k.box(roof,q,y,.197,.051,1.33,.047);
        k.box(roof,q,y+.24,.196,1.03,.063,.051);
      }
    }
    if(['rail','tram','viaduct'].includes(district)){
      for(let j=2.99;j<h;j+=2.91){
        k.box(dark,0,j,.42,4.01,.16,1.12);
        k.rod(dark,-1.96,j+.83,.96,1.96,j+.83,.96,.036);
        for(let n=-7;n<=7;n++)k.pole(dark,n*.28,j+.41,.962,.022,.85);
        k.rod(dark,-1.84,j,.59,1.69,j+2.91,.59,.053);
        for(let n=0;n<12;n++)k.box(dark,-1.84+n*.294,j+n*.243,.591,.31,.069,.69);
      }
    }
  });
  function terrace(y){
    k.box(roof,0,y,2.79,w+.51,.171,1.43);
    k.box(gold,0,y+.91,3.44,w+.41,.067,.065);
    for(let j=-8;j<=8;j++)k.pole(dark,j*w/16,y+.47,3.44,.026,.91);
  }
  function aerial(y){
    const t=rand()*4+2;
    for(const s of sides)k.rod(dark,s*.71,y,0,s*.07,y+t,0,.06);
    for(let j=0;j<7;j++){
      const a=.71-.64*j/7,b=y+t*j/7;
      k.rod(bronze,j%2?a:-a,b,0,j%2?-a+.09:a-.09,b+t/7,0,.038);
    }
    k.pole(dark,0,y+t,0,.038,2.31);
    k.ball(0xff7156,0,y+t+1.16,0,.114,.114,.114,true);
  }
  if(['roses','gondolas','allée'].includes(district)){
    for(let y=0;y<h;y+=2.91){
      if(y)terrace(y);
      for(let i=-1;i<=1;i++){
        const x=i*1.58;
        for(let n=0;n<12;n++){
          const a=Math.PI*(n+.5)/12;
          k.box(0xefd3aa,x+.754*Math.cos(a),y+2+.694*Math.sin(a),2.65,.184,.234,.264,0,0,a);
        }
        if(i>=0||!y)for(let j=0;j<7;j++)k.dot(j%3?accent:c.leaves,x+rand()-.5,y+.31,2.86,.261,.371,.22);
      }
    }
    for(let n=-3;n<=3;n+=2)k.pole(0xedd5b0,n*.792,h/2,2.65,.124,h);
    if(district==='allée')k.box(gold,0,h+.31,0,w+.72,.24,5.56);
  }
  if(district==='bayou'||district==='studio'){
    for(const s of sides)k.pole(wood,(w*.5-.21)*s,1.46,3.62,.097,3.06);
    for(let j=0;j<13;j++)k.box(district==='bayou'?wood:j%2===0?accent:0xf2dec1,(j-6)*.467,2.86,3.05,.46,.129,1.71,.21);
    if(district==='bayou')for(let j=0;j<h*4;j++)k.box(wood,0,.23*j,2.477,w,.025,.038);
    else for(let j=-5;j<=5;j++)k.ball(gold,j*.406,2.621,3.744,.094,.094,.091,true);
  }
  if(district==='rail'){
    for(let y=2.87;y<h;y+=2.91)terrace(y);
    for(let j=0;j<19;j++)k.box(j%2?0x6e2031:0xf5d7bd,(j-9)*.301,2.65,2.84,.299,.113,1.46,.243);
  }
  if(district==='aerial'||district==='broadcast'||district==='viaduct')aerial(h+1);
  if(['tram','cinema','broadcast','canyon','groove'].includes(district)){
    k.box(roof,0,2.68,2.98,w+.39,.702,1.37);
    k.box(district==='canyon'?0xf14f3c:accent,0,2.68,3.68,w+.21,.371,.1,0,0,0,true);
    for(let j=0;j<16;j++)k.ball(lit,(j-7.5)*w/16,2.343,3.69,.079,.079,.079,true);
    if(district==='groove'||district==='cinema'){
      k.rod(dark,0,h+1.03,2.22,0,h+1.03,2.47,1.151);
      k.hoop(gold,0,h+1.03,2.5,1.111);
      k.rod(accent,0,h+1.03,2.47,0,h+1.03,2.514,.361,true);
      if(district==='cinema')for(let j=0;j<6;j++){
        const a=j*Math.PI/3;
        k.rod(0xc9a584,.682*Math.cos(a),h+1.03+.682*Math.sin(a),2.49,.682*Math.cos(a),h+1.03+.682*Math.sin(a),2.52,.224);
      }
    }
  }
  if(['cloud','runway','laser'].includes(district)){
    for(let y=.49;y<h;y+=.53)k.box(y%2>.7?roof:accent,0,y,2.58,w+.25,.051,.111,0,0,0,y%2<=.7);
    for(const s of sides)k.box(accent,w*.499*s,h*.52,2.57,.067,h*1.07,.087,0,0,0,true);
    for(let i=0;i<3;i++)k.hoop(accent,0,h+1+i*.43,0,2.1-.383*i,true,true);
  }
  if(district==='forest'||district==='lilies'){
    for(let j=-2;j<=2;j++)for(let i=0;i<7;i++)k.ball(i%2?accent:c.leaves,j*1.15+.19*Math.sin(i),h-i*.195,2.64,.401,.49,.331);
  }
}
