import * as T from 'three';
import {V} from './kit.js';
import {random,clamp} from './plan.js';

// Direction-based sky, with a separate, slowly advecting sheet of high cloud.
const skyFrag=`
uniform float clock, night, rain, mist;
uniform sampler2D grain;
uniform vec3 zenith, horizon;
varying vec3 ray;
float noise(vec2 p){return texture2D(grain,p/256.).r;}
float cloud(vec2 p){
  mat2 r=mat2(1.6,-1.2,1.2,1.6);
  float a=0.,w=.52;
  for(int i=0;i<6;i++){a+=noise(p)*w;p=r*p+3.87;w*=.5;}
  return a;
}
void main(){
  vec3 v=normalize(ray);
  vec3 s=normalize(vec3(.69,.21,-.76));
  float sun=length(v-s);
  float h=max(0.,v.y);
  float haze=exp(-h*5.);
  vec3 air=mix(zenith*.88,horizon,pow(haze,.62));
  air+=vec3(.6,.35,.1)*exp(-sun*3.4);
  vec3 dark=mix(.15*zenith+vec3(.026,.024,.082),.42*horizon+.282*zenith,haze);
  float stars=noise(v.xy*329.+v.z*23.);
  dark+=smoothstep(.935,1.,stars)*smoothstep(.04,.48,h);
  vec3 col=mix(air,dark,night);
  col+=mix(vec3(1.,.83,.52),vec3(.8,.9,1.),night)*
    ((1.-smoothstep(.051,.053,sun))+.45*exp(-sun*12.));
  vec2 p=v.xz/(.08+h)*2.8+vec2(clock*.038,0.);
  float n=cloud(p+cloud(p*.43));
  float f=smoothstep(.485,.625,n+rain*.12);
  float edge=clamp(.5+(n-cloud(p+vec2(.11,.055)))*5.,0.,1.);
  vec3 clouds=mix(vec3(.68,.51,.71),vec3(1.,.89,.77),edge);
  clouds=mix(clouds,clouds*vec3(.33,.35,.53),night);
  col=mix(col,clouds,f*smoothstep(.01,.15,h)*.91);
  col=mix(col,vec3(.38,.43,.57)+n*.19,rain*.63);
  col=mix(col,vec3(.86,.8,.78),mist*.47);
  col+=.013*(noise(gl_FragCoord.xy)-.5);
  col=mix(col,mix(vec3(1.,.78,.72),vec3(.41,.38,.59),night),1.-smoothstep(-.07,.06,v.y));
  gl_FragColor=vec4(col,1.);
}`;

export function atmosphere(scene,city,renderer){
  const rand=random(19);
  const tex=new T.DataTexture(Uint8Array.from({length:256*256},()=>rand()*256),256,256,T.RedFormat);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
  // A palette per skyline. Use the horizon tint for the fog too, so the
  // silhouette of the far hills stays continuous with the sky.
  const sunset={
    medieval:0xffbb8f,renaissance:0xffc4a0,baroque:0xe6897d,classical:0xffebc2,romantic:0xf8abb1,
    modern:0xb4eee1,contemporary:0xffb198,blues:0xff8f67,jazz:0xffa781,rock:0xff725c,
    soul:0xff9e44,hiphop:0xfce19c,electronic:0x76d8ff,pop:0xffb4d5,
    vinyl:0xffca80,radio:0x98d9ce,cassette:0xfab295,tv:0x88afff,film:0xe19984,
    game:0x6bddb5,internet:0xcd8dff
  };
  const horizon=new T.Color(sunset[city.id]);
  const u={clock:{value:0},grain:{value:tex},horizon:{value:horizon.clone().convertLinearToSRGB()},zenith:{value:new T.Color(city.sky).convertLinearToSRGB()},
    rain:{value:0},night:{value:0},mist:{value:0}};
  const sky=new T.Mesh(new T.SphereGeometry(245,32,18),new T.ShaderMaterial({
    uniforms:u,vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:skyFrag,side:T.BackSide,depthWrite:false
  }));
  sky.renderOrder=-10;scene.add(sky);
  scene.fog=new T.FogExp2(0xffc79e,.014);
  const sun=new T.DirectionalLight(0xffdcc0,2.4);
  sun.position.set(48,43,-35);sun.castShadow=true;
  const valley=city.style==='orbit';
  if(city.terrain){
    scene.add(sun.target);
    sun.position.set(62,48,-59);
  }
  if(valley)sun.position.set(52,25,-42);
  const map=innerWidth<760?1024:2048;
  sun.shadow.mapSize.set(map,map);
  Object.assign(sun.shadow.camera,{left:-48,right:48,top:47,bottom:-47,near:1,far:156});
  sun.shadow.normalBias=.035;sun.shadow.bias=-.00025;
  renderer.shadowMap.enabled=true;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  renderer.shadowMap.type=T.PCFShadowMap;
  const ambient=new T.HemisphereLight(0xffe5ff,0xd6a7a1,1.66);
  scene.add(ambient,sun);
  const bounce=new T.DirectionalLight(0xffd8c5,.53);
  bounce.position.set(-8,4,13);
  if(valley)scene.add(bounce);
  const snow=city.style==='castle';
  const count=1500,p=new Float32Array(count*3),v=[];
  for(let i=0;i<count;i++)v.push([rand()*36,rand()*18,rand()*36,.7+rand()*.6]);
  const g=new T.BufferGeometry(),attr=new T.BufferAttribute(p,3);
  g.setAttribute('position',attr);
  const flakes=new T.Points(g,new T.PointsMaterial({size:.05,transparent:true,depthWrite:false}));
  const drops=new Float32Array(count*6),lines=new T.BufferGeometry();
  lines.setAttribute('position',new T.BufferAttribute(drops,3));
  const shower=new T.LineSegments(lines,new T.LineBasicMaterial({color:0xe6deff,transparent:true,depthWrite:false}));
  shower.frustumCulled=false;
  scene.add(shower);
  flakes.frustumCulled=false;scene.add(flakes);
  const pastel=horizon.clone().lerp(new T.Color(0xffefda),.36),blue=new T.Color(0x69629a).lerp(horizon,.11),wet=new T.Color(0xb7bbcf),fog=new T.Color(0xe1d9d3);
  const red=new T.Color(0xffdebe).lerp(horizon,.35),cool=new T.Color(0xafbbff).lerp(horizon,.145);
  const moon=new T.Color(0x635b96);
  let rain=0,mist=0,night=0;
  const names=['晚霞','星夜','雲霧',snow?'飄雪':'細雨'];
  function update(dt,t,cam,weather,reduced,indoors){
    const speed=reduced?1:1-Math.exp(-dt*1.35);
    rain+=((weather===3?1:0)-rain)*speed;
    night+=((weather===1?1:0)-night)*speed;
    mist+=((weather===2?1:0)-mist)*speed;
    sky.position.copy(cam.position);
    if(city.terrain){
      const p=cam.position;
      sun.target.position.set(Math.round(p.x/3)*3,Math.round(p.y/3)*3,Math.round(p.z/3)*3);
      sun.position.copy(sun.target.position).add(V(62,48,-59));
    }
    u.clock.value=t;u.night.value=night;u.rain.value=rain;u.mist.value=mist;
    ambient.color.set(0xffebff).lerp(cool,night);
    ambient.intensity=1.55-night*.39;
    sun.color.copy(red).lerp(cool,night);
    sun.intensity=2.25-1.72*night-1.65*rain-1.18*mist;
    scene.fog.color.copy(pastel).lerp(blue,night).lerp(wet,rain).lerp(fog,mist);
    scene.fog.density=.012+mist*.045+rain*.014;
    if(city.terrain){
      scene.fog.density=.0064+mist*.027+rain*.009;
      sun.intensity*=1.31;
      if(city.id==='medieval'){
        scene.fog.density=.0078+mist*.027+rain*.009;
        ambient.intensity=1.57-.31*night;
        scene.fog.color.set(0xffc492).lerp(moon,night).lerp(fog,mist);
      }
    }
    if(valley){
      bounce.intensity=.59-.44*night-.22*rain-.18*mist;
      sun.intensity*=1.84;
      ambient.intensity=1.19-night*.39;
      ambient.color.set(0xffdeff).lerp(cool,night);
      sun.color.set(0xffcd93).lerp(cool,night);
      scene.fog.density=.011+mist*.033+rain*.011;
    }
    shower.visible=!indoors&&rain>.01&&!snow&&!reduced;
    shower.material.opacity=rain*.42;
    flakes.visible=!indoors&&!reduced&&(snow||rain<.5);
    if(!reduced){
      flakes.material.color.set(rain>.35?0xe2f4ff:night>.4?0xffdc8a:city.flower);
      flakes.material.opacity=.9-.37*rain;
      flakes.material.size=rain>.32?(snow?.055:.023):.034;
      const n=Math.floor(190+rain*1280);
      g.setDrawRange(0,snow?n:162);
      for(let i=0;i<n;i++){
        const [x,y,z,s]=v[i];
        p[3*i]=((x+t*.55*s+Math.sin(t+i)-cam.position.x+720)%36)-18+cam.position.x;
        const fall=.61+(snow?1:8)*rain;
        p[3*i+1]=((y-t*s*fall-cam.position.y)%18+18)%18-6+cam.position.y;
        p[3*i+2]=((z+Math.cos(i+t*.7)-cam.position.z+720)%36)-18+cam.position.z;
        if(shower.visible){
          const j=i*6;
          drops[j]=p[3*i];drops[j+1]=p[3*i+1];drops[j+2]=p[3*i+2];
          drops[j+3]=p[3*i]-.05;drops[j+4]=p[3*i+1]+.28;drops[j+5]=p[3*i+2];
        }
      }
      if(shower.visible){lines.setDrawRange(0,n*2);lines.attributes.position.needsUpdate=true;}
      attr.needsUpdate=true;
    }
    return {night,rain,mist};
  }
  return {names,update,tex};
}
