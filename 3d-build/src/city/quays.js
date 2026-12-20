import * as T from 'three';
import {dark,bronze,wood,lit,shade} from './kit.js';
import {lantern} from './streets.js';

// Local +Z crosses the channel. The arch soffit is open down to the water.
function crossing(k,c,e){
  const med=c.id==='medieval',stone=med||!c.band;
  const {a,b}=e,r=c.net.river[2],h=a[2]-c.terrain.waterline;
  const extent=r+1.17;
  k.at((a[0]+b[0])/2,a[2],(a[1]+b[1])/2,Math.atan2(e.dx,e.dz),()=>{
    k.box(dark,0,-.276,0,5.26,.402,extent*2);
    const count=2*Math.ceil(extent/.52),step=2*extent/count;
    for(let j=0;j<count;j++){
      const z=-extent+step*(j+.5);
      for(let m=0;m<5;m++)k.box(shade(stone?0xb59486:wood,.78+.35*k.random()),(m-2)*1.04,-.058,z,1.037,.136,step-.006);
    }
    k.box(c.stone,0,-.419,0,5.23,.677,extent*2);
    for(let i=-1;i<=1;i++){
      const radius=extent/3,z=radius*2*i;
      for(let n=0;n<25;n++){
        const angle=(n+.5)*Math.PI/25,y=-h+.65+(h-1.43)*Math.sin(angle);
        const u=z+radius*Math.cos(angle);
        k.box(shade(c.stone,.72+.34*k.random()),0,y,u,5.21,.56,.43,-angle+Math.PI/2);
        if(Math.abs(u-z)>radius*.63)k.box(c.stone,0,(y-.33)/2,u,5.12,-y-.29,.31);
      }
      for(const s of [-1,1])k.box(c.stone,0,-h/2-.21,z+s*radius,5.42,h+.8,.58);
    }
    for(const s of [-1,1]){
      const x=2.263*s;
      k.box(dark,x,.11,0,.494,.208,extent*2);
      if(stone){
        for(let j=0;j<2;j++)for(let i=0;i<count;i++){
          k.box(shade(c.stone,.71+k.random()*.35),x,.346+j*.27,-extent+(i+.5)*step,.411,.263,step-.007);
        }
      }else{
        k.box(dark,x,.47,0,.081,.08,extent*2);
        for(let i=0;i<count;i++)k.pole(bronze,x,.48,-extent+i*step,.032,.91);
      }
      k.box(stone?c.stone:c.flower,x,.824,0,.548,.14,extent*2,0,0,0,!stone);
      for(let j=-1;j<=1;j++){
        k.pole(bronze,x,1.715,j*r,.056,1.873);
        lantern(k,x,2.832,j*r,.91);
      }
      if(med)for(let i=0;i<count;i++){
        const z=-extent+(i+.5)*step,h=.116+k.random()*.199;
        k.pole(0xffdfad,x,.9+h*.5,z,.064,h);
        k.ball(0xffbc46,x,.964+h,z,.055,.128,.055,true);
        k.glow(x,.978+h,z,.71);
      }
    }
  });
}

export function quays(k,c){
  const [axis,middle,r,y]=c.net.river;
  const yaw=axis==='z'?0:Math.PI/2;
  const x=axis==='z'?0:middle,z=axis==='z'?middle:0;
  const spans=c.net.edges.filter(e=>e.span);
  const stream=new T.Mesh(new T.PlaneGeometry(274,r*2+4,1,1),new T.ShaderMaterial({
    uniforms:{time:{value:0},rain:{value:0},night:{value:0}},
    vertexShader:`varying vec2 p;varying vec3 world;
    void main(){p=position.xy;world=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader:`uniform float time,night,rain;varying vec2 p;varying vec3 world;
    void main(){
      float t=time*.73;
      float d=distance(cameraPosition,world);
      float n=sin(p.y*4.+sin(p.x*.84+t)*1.42+t)+.51*cos(p.y*9.+p.x*3.+t)+.36*sin(p.x*5.-p.y*17.+3.*t);
      float u=p.x+.38*n+.55*cos(.219*p.x-.066*p.y)+.09*sin(p.y*24.+p.x);
      float beam=pow(abs(cos(u*.324+.88*sin(u*.11))),24.);
      float sky=pow(1.-abs(normalize(world-cameraPosition).y),3.);
      vec3 cold=mix(vec3(.18,.36,.48),vec3(.066,.09,.196),night);
      vec3 col=cold+vec3(.24,.157,.21)*sky+.033*n;
      col+=vec3(.91,.49,.21)*beam*max(.0,.23*n+.25);
      col+=rain*.15*smoothstep(.76,1.38,n*1.5);
      gl_FragColor=vec4(mix(col,vec3(.47,.41,.59),smoothstep(45.,123.,d)),1.);
    }`
  }));
  stream.rotation.order='YXZ';stream.rotation.set(-Math.PI/2,yaw,0);
  stream.position.set(x,y,z);k.scene.add(stream);c.pools.push(stream.material.uniforms);
  for(const e of spans)crossing(k,c,e);
  k.at(x,y,z,yaw,()=>{
    for(const s of [-1,1])for(let i=-82;i<=82;i++){
      const bankX=axis==='z'?i:middle+s*(r+2.86),bankZ=axis==='z'?middle+s*(r+2.86):-i;
      const height=Math.max(.65,c.height(bankX,bankZ)-y);
      if(c.id==='medieval'&&s>0&&i>=-5&&i<=15)continue;
      k.box(shade(c.stone,.66+k.random()*.25),i,height*.5-.46,s*(r+.67),1.002,height+.8,1.46);
      if(spans.some(e=>Math.abs((axis==='z'?e.a[0]:-e.a[1])-i)<3.25))continue;
      const v=s*(r+1.24);
      k.box(c.stone,i,height-.12,v,.999,.44,.65);
      if(i%2===0)k.pole(bronze,i,height+.441,v,.05,1.014);
      k.box(bronze,i,height+.897,v,1.01,.072,.075);
      if(i%10===0)lantern(k,i,height+1.284,v,.62);
      if(i%17===0){
        const pos=i+s*.11,h=s*(r-1.48);
        k.ball(wood,pos,.064,h,5.45,.97,1.96);
        k.ball(dark,pos,.237,h,5.15,.736,1.73);
        for(let n=-1;n<=1;n++)k.box(bronze,pos+n*1.06,.606,h,.363,.056,1.57);
        k.rod(wood,pos-1.4,.316,h-.9,pos+1.3,.931,h+.96,.057);
        lantern(k,pos-1.37,.89,h,.56);
      }
    }
  });
}
