import * as T from 'three';
import {TAU, random} from './plan.js';

export function paint(w,h,draw){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  draw(c.getContext('2d'),w,h);
  const texture=new T.CanvasTexture(c);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}
export const shade=(hex,gain)=>new T.Color(hex).multiplyScalar(gain);
export const gold=0xe7b467,wood=0x763f32,dark=0x382537,bronze=0x99633e,lit=0xffebab;
export const V=(x,y,z)=>new T.Vector3(x,y,z);
const obj=new T.Object3D(),up=V(0,1,0),axis=V(),color=new T.Color();
const identity =new T.Matrix4();

// Batch articulated crowds by material. Split the heaviest static batches
// into neighbourhoods so the GPU can skip the other side of the city.
export class Kit{
  constructor(scene,seed,dynamic=false){
    this.scene=scene;
    this.random=random(seed);
    this.dynamic=dynamic;
    this.lamp=new T.MeshBasicMaterial();
    this.solid=new T.MeshLambertMaterial({flatShading:true});
    this.varnish=new T.MeshStandardMaterial({vertexColors:true,roughness:.27,metalness:.12});
    this.bins={};
    this.glows=[];
    this.root=identity;
    this.geos={
      box:new T.BoxGeometry(),orb:new T.IcosahedronGeometry(.5,0),
      ball:new T.IcosahedronGeometry(.5,1),pole:new T.CylinderGeometry(.5,.5,1,10),
      cone:new T.CylinderGeometry(.01,.5,1,8),hem:new T.CylinderGeometry(.30,.5,1,9),
      hoop:new T.TorusGeometry(1,.032,6,40),ring:new T.TorusGeometry(1,.008,4,64)
    };
  }
  at(x,y,z,yaw,fn){
    const saved=this.root;
    this.root=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z).premultiply(saved);
    fn();
    this.root=saved;
  }
  put(type,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,bright=false){
    const key=type+(bright?'lit':'');
    const b=this.bins[key]??={type,bright,items:[],count:0};
    obj.position.set(x,y,z);
    obj.scale.set(w,h,d);
    if(rx===null)obj.quaternion.setFromUnitVectors(up,axis.normalize());
    else obj.rotation.set(rx,ry,rz,'YXZ');
    obj.updateMatrix();
    obj.matrix.premultiply(this.root);
    color.set(c);
    if(b.mesh){
      if(b.count===b.mesh.instanceMatrix.count){
        const old=b.mesh;
        const grown=new T.InstancedMesh(old.geometry,old.material,b.count*2);
        grown.instanceMatrix.array.set(old.instanceMatrix.array);
        grown.setColorAt(0,color);
        grown.instanceColor.array.set(old.instanceColor.array);
        grown.frustumCulled=false;grown.castShadow=old.castShadow;grown.receiveShadow=old.receiveShadow;
        this.scene.remove(old);old.dispose();this.scene.add(grown);b.mesh=grown;
      }
      b.mesh.setMatrixAt(b.count,obj.matrix);
      b.mesh.setColorAt(b.count,color);
    }else b.items.push([obj.matrix.clone(),color.clone()]);
    b.count++;
  }
  box(...args){this.put('box',...args);}
  pole(c,x,y,z,r,h,bright=false){this.put('pole',c,x,y,z,r*2,h,r*2,0,0,0,bright);}
  ball(c,x,y,z,w,h=w,d=w,bright=false){this.put('ball',c,x,y,z,w,h,d,0,0,0,bright);}
  dot(c,x,y,z,w,h=w,d=w,bright=false){this.put('orb',c,x,y,z,w,h,d,0,0,0,bright);}
  rod(c,x,y,z,a,b,q,r,bright=false,type='pole'){
    axis.set(a-x,b-y,q-z);
    this.put(type,c,(x+a)/2,(y+b)/2,(z+q)/2,r*2,axis.length(),r*2,null,0,0,bright);
  }
  hoop(c,x,y,z,r,flat=false,bright=false,thin=false){
    this.put(thin?'ring':'hoop',c,x,y,z,r,r,r,flat?TAU/4:0,0,0,bright);
  }
  glow(x,y,z,w){
    const p=V(x,y,z).applyMatrix4(this.root);
    this.glows.push(p.x,p.y,p.z,w);
  }
  partition(b){
    const geometry=this.geos[b.type];
    const triangles=(geometry.index?.count||geometry.attributes.position.count)/3;
    if(this.dynamic||b.bright||b.count*triangles<54000)return false;
    const cells=new Map(),size=41;
    for(const entry of b.items){
      const p=entry[0].elements;
      const key=Math.round(p[12]/size)+Math.round(p[14]/size)*1024;
      if(!cells.has(key))cells.set(key,[]);
      cells.get(key).push(entry);
    }
    if(cells.size===1)return false;
    const material=b.type==='spray'?this.spray:b.type==='contact'?this.contact:geometry.attributes.color?this.varnish:this.solid;
    for(const items of cells.values()){
      const mesh=new T.InstancedMesh(geometry,material,items.length);
      mesh.castShadow=b.type!=='contact';mesh.receiveShadow=true;
      items.forEach(([matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,tint)});
      mesh.computeBoundingSphere();
      this.scene.add(mesh);
    }
    b.items=null;b.count=0;
    return true;
  }
  finish(){
    for(const b of Object.values(this.bins)){
      if(this.partition(b))continue;
      if(!b.mesh){
        const m=b.mesh=new T.InstancedMesh(this.geos[b.type],b.type==='spray'?this.spray:b.type==='contact'?this.contact:b.bright?this.lamp:this.geos[b.type].attributes.color?this.varnish:this.solid,b.count+(this.dynamic?400:0));
        m.frustumCulled=!this.dynamic;
        m.castShadow=(!this.dynamic||this.castActors)&&!b.bright&&b.type!=='contact';
        m.receiveShadow=!b.bright;
        if(this.dynamic)m.instanceMatrix.setUsage(T.DynamicDrawUsage);
        b.items.forEach(([matrix,tint],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,tint);});
        b.items=null;
        this.scene.add(m);
      }
      b.mesh.count=b.count;
      b.mesh.instanceMatrix.needsUpdate=true;
      b.mesh.instanceColor.needsUpdate=true;
      b.count=0;
    }
  }
  lights(){
    const g=new T.BufferGeometry(),positions=[],sizes=[];
    for(let i=0;i<this.glows.length;i+=4){
      positions.push(...this.glows.slice(i,i+3));sizes.push(this.glows[i+3]);
    }
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('diameter',new T.Float32BufferAttribute(sizes,1));
    const m=new T.ShaderMaterial({
      transparent:true,depthWrite:false,blending:T.AdditiveBlending,
      uniforms:{pixels:{value:900},power:{value:.75}},
      vertexShader:`attribute float diameter; uniform float pixels;
      void main(){vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;gl_PointSize=clamp(diameter*pixels/max(1.,-p.z),2.,420.);}`,
      fragmentShader:`uniform float power;
      void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.53,.17,power*pow(max(0.,1.-d),3.));}`
    });
    this.scene.add(new T.Points(g,m));
    return m.uniforms;
  }
}
