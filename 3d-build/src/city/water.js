import * as T from 'three';
import {shade,gold,bronze,wood,lit} from './kit.js';
import {TAU} from './plan.js';

// Walled basins, with moving bands of reflected sky and a rain layer local to each basin.
export function basin(k,c,x,y,z,w,d){
  const surface=new T.Mesh(new T.PlaneGeometry(w,d,40,40),new T.ShaderMaterial({
    uniforms:{time:{value:0},rain:{value:0},night:{value:0}},
    vertexShader:`uniform float time;varying vec2 p;
    void main(){p=uv;vec3 q=position;q.z+=.012*sin(q.x*3.+time*1.4)*cos(2.*q.y+time);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
    fragmentShader:`uniform float time,rain,night;varying vec2 p;
    void main(){
      vec2 q=p+vec2(.025,.007)*sin(p.y*133.+sin(83.*p.x)*.77+time*1.65);
      float bank=smoothstep(0.,.26,min(min(p.x,p.y),min(1.-p.x,1.-p.y)));
      vec3 col=mix(vec3(.075,.25,.33),vec3(.31,.64,.72),bank);
      col=mix(col,vec3(.06,.11,.27),night*.72);
      float ripples=sin(q.y*193.+sin(q.x*26.+time*1.7)*2.3);
      col+=vec3(1.,.74,.36)*(.38+.18*night)*pow(max(0.,cos(24.*q.x)),8.)*(1.-bank*.8);
      col+=.18*smoothstep(.95,1.,ripples);
      vec2 grid=p*10.;
      float tick=fract(time*.91+sin(dot(floor(grid),vec2(139.14,317.98)))*405.43);
      float ring=abs(length(fract(grid)-.5)-tick*.49);
      col+=.6*(1.-smoothstep(.01,.04,ring))*(1.-tick)*rain;
      gl_FragColor=vec4(col,1.);
    }`
  }));
  surface.rotation.x=-Math.PI/2;
  surface.position.set(x,y,z);
  k.scene.add(surface);
  c.pools.push(surface.material.uniforms);
}

export function lotus(k,c){
  const r=k.random;
  for(const side of [-1,1]){
    const x=side*3.8;
    basin(k,c,x,.09,20,4.25,6.4);
    c.block(x,20,4.25,6.4);
    for(let j=0;j<32;j++){
      const a=x+3.7*(r()-.5),z=17+r()*6;
      k.pole(j%2?0x628a52:0x89a960,a,.136,z,.153+r()*.22,.023);
      if(j%3===0)for(let n=0;n<7;n++){
        const th=TAU*n/7;
        k.dot(n%2?0xffbdcc:0xfff7f3,a+.095*Math.sin(th),.26,z+.095*Math.cos(th),.146,.26,.153);
      }
    }
    for(let i=0;i<7;i++){
      const z=16.8+i*1.07;
      k.pole(c.silk,side*1.72,.61,z,.071,1.14);
      k.ball(gold,side*1.72,1.19,z,.19);
    }
    for(const h of [.52,.99])k.box(c.silk,side*1.72,h,20,.12,.1,6.52);
  }
  for(let j=0;j<19;j++)k.box(j%2?bronze:wood,0,.052,17+j*.333,3.44,.09,.321);
  k.at(-3.55,0,13.6,0,()=>{
    k.pole(c.silk,0,2.6,0,.24,5.2);
    k.pole(c.silk,7.1,2.6,0,.24,5.2);
    k.box(c.silk,3.55,4.53,0,9.51,.38,.44);
    k.box(0x202334,3.55,5.26,0,10.42,.36,.69);
  });
}
