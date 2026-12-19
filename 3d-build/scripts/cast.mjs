// Optional offline import. See assets/cast/README.md for inputs and licensing.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {createRequire} from 'node:module';
import {FBXLoader} from 'three/addons/loaders/FBXLoader.js';
import {TGALoader} from 'three/addons/loaders/TGALoader.js';
import {AnimationMixer,Vector3,Quaternion,Matrix4} from 'three';

const sharp=createRequire(import.meta.url)('sharp');
const files=['Female_Adult_11','Male_Adult_20','Female_Adult_07','Business_Male_06',
  'Female_Adult_14','Male_Adult_04','Business_Female_01','Male_Adult_02'];
// FBXLoader handles the geometry. Decode the external TGAs separately.
globalThis.window={URL};
globalThis.document={createElementNS:()=>({addEventListener(){},removeEventListener(){}})};
function bytes(name){
  const data=readFileSync(join(process.argv[2],name));
  return data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength);
}
function fbx(name){
  const model=new FBXLoader().parse(bytes(name+'.fbx'),'');
  model.updateMatrixWorld(true);
  return model;
}
const round=n=>Math.round(n*1e6)/1e6;
const vec=o=>o.getWorldPosition(new Vector3()).multiplyScalar(.01);
const rot=o=>o.getWorldQuaternion(new Quaternion()).normalize();
const walks=[fbx('f_walk_neutral.max'),fbx('m_walk_neutral.max')];

async function convert(name,slot){
  const scene=fbx(name);
  let mesh;scene.traverse(o=>{if(o.isSkinnedMesh)mesh=o;});
  const bones=mesh.skeleton.bones,positions=bones.map(vec);
  const nodes=bones.map((b,i)=>{
    const parent=bones.indexOf(b.parent);
    const local=positions[i].clone();
    if(parent>=0)local.sub(positions[parent]);
    const children=b.children.map(child=>bones.indexOf(child)).filter(j=>j>=0);
    return {name:b.name.replace(/^Bip01_?/, '')||'Root',translation:local.toArray().map(round),...(children.length?{children}:{})};
  });
  const joints=nodes.map((_,i)=>i);
  const roots=joints.filter(i=>!bones.includes(bones[i].parent));
  const chunks=[],bufferViews=[],accessors=[];let length=0;
  function buffer(raw){
    const b=Buffer.from(raw.buffer,raw.byteOffset,raw.byteLength),extra=(4-b.length%4)%4;
    chunks.push(b,Buffer.alloc(extra));length+=b.length+extra;
    return bufferViews.push({buffer:0,byteOffset:length-extra-b.length,byteLength:b.length})-1;
  }
  function attr(raw,type,options={}){
    const componentType=raw instanceof Float32Array?5126:raw instanceof Uint16Array?5123:5121;
    const count=raw.length/({VEC2:2,VEC3:3,VEC4:4,SCALAR:1,MAT4:16}[type]);
    return accessors.push({bufferView:buffer(raw),componentType,count,type,...options})-1;
  }
  const width=1792,height=1120;
  const tiles=[[0,0,1024],[1024,0,768],[1024,768,352]];
  const composite=[];
  for(const [i,m] of mesh.material.entries()){
    const {data,width:w,height:h}=new TGALoader().parse(bytes(m.name+'_color.tga'));
    const [left,top,size]=tiles[i];
    const input=await sharp(data,{raw:{width:w,height:h,channels:4}}).resize(size,size).png().toBuffer();
    composite.push({left,top,input});
  }
  const atlas=await sharp({create:{width,height,channels:4,background:'#00000000'}}).composite(composite).webp({quality:87,alphaQuality:90}).toBuffer();
  const a=mesh.geometry.attributes,colors=new Map(),verts=[],normals=[],uv=[],weights=[],indices=[],ids=[];
  const lo=new Vector3(Infinity,Infinity,Infinity),hi=lo.clone().negate();
  for(const group of mesh.geometry.groups){
    const [x,y,size]=tiles[group.materialIndex];
    for(let i=group.start;i<group.start+group.count;i++){
      const p=new Vector3().fromBufferAttribute(a.position,i).applyMatrix4(mesh.matrixWorld).multiplyScalar(.01);
      const n=new Vector3().fromBufferAttribute(a.normal,i).transformDirection(mesh.matrixWorld);
      const u=(x+1+(size-2)*a.uv.getX(i))/width,v=(y+1+(size-2)*(1-a.uv.getY(i)))/height;
      const joint=[...a.skinIndex.array.subarray(i*4,i*4+4)];
      const weight=[...a.skinWeight.array.subarray(i*4,i*4+4)].map(q=>Math.round(q*255));
      weight[weight.indexOf(Math.max(...weight))]+=255-weight.reduce((s,b)=>s+b,0);
      const key=[...p.toArray(),...n.toArray(),u,v,...joint,...weight].map(round).join('/');
      if(!colors.has(key)){
        colors.set(key,verts.length/3);lo.min(p);hi.max(p);verts.push(...p.toArray());normals.push(...n.toArray());
        uv.push(u,v);weights.push(...weight);ids.push(...joint);
      }
      indices.push(colors.get(key));
    }
  }
  const attributes={
    POSITION:attr(new Float32Array(verts),'VEC3',{min:lo.toArray(),max:hi.toArray()}),
    NORMAL:attr(new Float32Array(normals),'VEC3'),TEXCOORD_0:attr(new Float32Array(uv),'VEC2'),
    JOINTS_0:attr(new Uint8Array(ids),'VEC4'),WEIGHTS_0:attr(new Uint8Array(weights),'VEC4',{normalized:true})
  };
  const primitive={attributes,indices:attr(new Uint16Array(indices),'SCALAR'),material:0};
  const inverseBindMatrices=attr(new Float32Array(positions.flatMap(p=>new Matrix4().makeTranslation(-p.x,-p.y,-p.z).toArray())),'MAT4');
  // Remove root travel, then express the walk in the same world-aligned rest
  // axes as the fingers and the two-bone arm solver.
  const motion=walks[slot%2],clip=motion.animations[0],mix=new AnimationMixer(motion);
  mix.clipAction(clip).play();
  const times=Array.from({length:26},(_,i)=>i*clip.duration/25);
  const input=attr(new Float32Array(times),'SCALAR',{min:[0],max:[clip.duration]});
  const anim={name:'Walk',samplers:[],channels:[]};
  const turns=bones.map(()=>[]),hips=[];
  for(const time of times){
    mix.setTime(time===clip.duration?0:time);
    motion.updateMatrixWorld(true);
    const delta=bones.map((b,i)=>{
      const other=motion.getObjectByName(b.name);
      if(!other||!/(Pelvis|Spine\d*|Thigh|Calf|Foot|Toe0|Clavicle|UpperArm|Forearm|Hand|Neck|Head)$/.test(b.name))return null;
      return rot(other).multiply(rot(b).invert());
    });
    for(const i of joints){
      if(!delta[i])continue;
      const parent=delta[bones.indexOf(bones[i].parent)];
      const q=parent?parent.clone().invert().multiply(delta[i]):delta[i];
      turns[i].push(...q.toArray());
    }
    hips.push(0,vec(motion.getObjectByName('Bip01_Pelvis')).y,0);
  }
  const origin=roots[0],avg=hips.reduce((s,v)=>s+v,0)/times.length;
  function channel(node,path,values,type){
    const sampler=anim.samplers.push({input,output:attr(new Float32Array(values),type)})-1;
    anim.channels.push({sampler,target:{node,path}});
  }
  channel(origin,'translation',hips.map((v,j)=>j%3===1?v-avg+positions[origin].y:v),'VEC3');
  turns.forEach((values,i)=>{if(values.length)channel(i,'rotation',values,'VEC4')});
  const image=buffer(atlas);
  const json={asset:{version:'2.0',copyright:'Copyright (c) 2020 Microsoft, MIT License',generator:'Musica cast importer'},
    extensionsUsed:['EXT_texture_webp'],extensionsRequired:['EXT_texture_webp'],
    scene:0,scenes:[{nodes:[...roots,nodes.length]}],nodes:[...nodes,{name:'Actor',mesh:0,skin:0}],
    skins:[{joints,inverseBindMatrices}],meshes:[{primitives:[primitive]}],
    materials:[{pbrMetallicRoughness:{baseColorTexture:{index:0},roughnessFactor:.82,metallicFactor:0},alphaMode:'MASK',alphaCutoff:.35,doubleSided:true}],
    images:[{bufferView:image,mimeType:'image/webp'}],textures:[{extensions:{EXT_texture_webp:{source:0}}}],
    animations:[anim],accessors,bufferViews,buffers:[{byteLength:length}]};
  const str=JSON.stringify(json),header=Buffer.from(str.padEnd(Math.ceil(str.length/4)*4));
  const glb=Buffer.concat([Buffer.from(new Uint32Array([0x46546c67,2,28+header.length+length,header.length,0x4e4f534a]).buffer),
    header,Buffer.from(new Uint32Array([length,0x004e4942]).buffer),...chunks]);
  writeFileSync(new URL('../../assets/cast/'+slot+'.glb',import.meta.url),glb);
  console.log(name,glb.length,verts.length/3,roots.map(i=>nodes[i].name),lo.y,hi.y);
}
for(const [i,f] of files.entries())await convert(f,i);
