import * as T from 'three';
import {TAU} from './plan.js';
import {paint,shade} from './kit.js';

// Small pieces of joinery shared across rooms. All locations are in the
// current Kit frame, so window reveals work on side walls as well.
export const sides=[-1,1];
export const cream=0xffe5b7;
export const color=hex=>'#'+hex.toString(16).padStart(6,'0');
export function arc(k,x,y,z,rx,ry,tint,width,depth,start=0,end=Math.PI,lit=false,n=18){
  for(let i=0;i<n;i++){
    const a=start+(end-start)*i/n,b=a+(end-start)/n;
    const u=rx*Math.cos(a),v=ry*Math.sin(a),s=rx*Math.cos(b),t=ry*Math.sin(b);
    k.box(tint,x+(u+s)/2,y+(v+t)/2,z,Math.hypot(s-u,t-v)+.015,width,depth,0,0,Math.atan2(t-v,s-u),lit);
  }
}
export function plate(k,x,y,z,rad,tint,bright=false){
  k.put('pole',tint,x,y,z,2*rad,.046,2*rad,Math.PI/2,0,0,bright);
}
export function border(k,x,y,z,w,h,col,l=.055,d=.065,bright=false){
  for(const s of sides){
    k.box(col,x+s*w/2,y,z,l,h+l,d,0,0,0,bright);
    k.box(col,x,y+s*h/2,z,w,l,d,0,0,0,bright);
  }
}
export function frame(k,x,y,z,w,h,panel,trim,bright=false){
  k.box(panel,x,y,z,w,h,.106,0,0,0,bright);
  border(k,x,y,z+.06,w,h,trim,.077,.092);
}
export function truss(k,x1,y1,z,x2,y2,col,thick=.28,count=12){
  const dx=(x2-x1)/count,dy=(y2-y1)/count;
  const len=Math.hypot(dx,dy),u=-dy*thick/len,v=dx*thick/len;
  k.rod(col,x1,y1,z,x2,y2,z,.044);
  k.rod(col,x1+u,y1+v,z,x2+u,y2+v,z,.044);
  for(let i=0;i<count;i++)k.rod(col,x1+dx*i+u*(i%2),y1+dy*i+v*(i%2),z,x1+dx*(i+1)+u*(1-i%2),y1+dy*(i+1)+v*(1-i%2),z,.024);
}
export function fluted(k,x,z,y,h,r,panel,trim){
  k.put('pole',panel,x,y+h*.5,z,r*2,h,r*2,0,Math.PI/10);
  for(let i=0;i<10;i++){
    const a=i*TAU/10;
    k.pole(shade(panel,.83),x+Math.cos(a)*r,y+h*.5,z+Math.sin(a)*r,r*.12,h-.42);
  }
  for(const s of sides){
    const a=s===1?y:y+h;
    for(const [i,m] of [1.55,1.34,1.21].entries())k.pole(i===1?trim:panel,x,a+s*(.064+.097*i),z,r*m,i===1?.06:.112);
  }
}
// A signed shop projects into the street. The letterforms and backing are
// made once, in the local frame, from the real site name.
export function panelTexture(k,texture,x,y,z,w,h){
  const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture}));
  face.position.set(x,y,z);face.applyMatrix4(k.root);k.scene.add(face);
  return face;
}
export function marque(k,r,y,z,width,height){
  const {trim,light,ink,trade,style}=r.venue;
  const deco=['screen','room','iron','dial','lathe'].includes(style);
  const led=['arcade','grid','lens','filter','yard','diner'].includes(style);
  const fabric=['loge','salon','nave','lodge','loggia','pond','phase','pop'].includes(style);
  const base=style==='diner'?0x851831:style==='porch'?0x17383f:style==='loge'?0x581632:ink;
  const fringe=led?light:trim;
  const map=paint(1024,208,(g,w,h)=>{
    const bg=g.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,color(base));bg.addColorStop(.55,color(r.venue.second));bg.addColorStop(1,color(base));
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    g.fillStyle='#0004';g.fillRect(0,0,w,h);
    g.strokeStyle=g.fillStyle=color(fringe);g.lineWidth=3;
    if(!led){
      g.strokeRect(9,9,w-18,h-18);
      if(fabric)g.strokeRect(16,16,w-32,h-32);
    }
    for(const s of sides){
      g.save();g.translate(w/2+s*(w/2-68),104);
      if(fabric){
        g.rotate(Math.PI/4);g.strokeRect(-16,-16,32,32);g.fillRect(-7,-7,14,14);
      }else for(let n=-2;n<=2;n++)g.fillRect((n-1)*s*6-1,n*13,3+(deco?22:10),5);
      g.restore();
    }
    g.textBaseline='middle';g.textAlign='center';g.shadowColor=led?color(light):'#000';g.shadowBlur=led?13:6;
    g.fillStyle=led?'#f4fbff':'#ffe8bb';
    g.font=(fabric?'500 101px "PMingLiU",serif':'bold 96px "Microsoft JhengHei",sans-serif');
    g.fillText([...r.title].join(' '),512,80,776);
    g.fillStyle=color(led?light:0xf5c888);g.font='bold 32px Georgia,serif';
    g.fillText([...trade].join(' ')+'   /   0'+(r.site+1),512,159);
    for(const s of sides)g.fillRect(512+s*312-54,157,108,2);
  });
  map.anisotropy=4;
  k.box(base,0,y,z-.098,width+.11,height+.07,.18);
  const face=panelTexture(k,map,0,y,z,width,height);
  (k.signs??=[])[r.site]=face;
  for(const s of sides){
    k.box(fringe,0,y+s*(height*.5+.026),z-.026,width+.13,.032,.16,0,0,0,led);
    k.rod(ink,s*width*.4,y+height/2,z-.067,s*width*.4,y+.61,z-.59,.028);
  }
}
// Only the hub moves. Its wall mount and trim remain in static batches.
export function wheel(k,r,x,y,z,rad,type,rate=1){
  const reel=type==='reel',hub=type==='tape';
  const map=paint(384,384,g=>{
    g.translate(192,192);
    const disc=(x,y,r,tone)=>{
      g.fillStyle=tone;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();
    };
    disc(0,0,191,hub?'#211520':reel?'#c09160':'#151120');
    if(hub||reel){
      disc(0,0,176,reel?'#e1c08a':'#4b3033');
      if(hub)disc(0,0,101,'#e9c391');
      for(let i=0;i<6;i++){
        g.rotate(TAU/6);
        disc(0,reel?116:72,reel?39:21,'#21182b');
        disc(0,reel?172:97,4,'#fff2c9');
      }
    }else{
      for(let j=0;j<21;j++){
        g.strokeStyle=j%2?'#462d48':'#292436';g.lineWidth=2;
        g.beginPath();g.arc(0,0,75+j*5.42,0,TAU);g.stroke();
      }
      g.fillStyle='#eee2ee32';
      for(let j=0;j<2;j++){
        g.rotate(Math.PI);g.beginPath();g.moveTo(0,0);g.arc(0,0,189,1.1,1.54);g.fill();
      }
      disc(0,0,68,color(r.venue.trim));disc(0,0,63,type==='shellac'?'#244352':type==='single'?'#764068':'#b4303f');
      g.fillStyle='#ffe0a3';g.textAlign='center';g.font='bold 21px Georgia';
      g.fillText(type==='single'?'45':type==='shellac'?'78':'33 ⅓',0,-26);
      g.fillRect(-30,23,60,3);
    }
    disc(0,0,23,'#362131');disc(0,0,14,'#f8c987');disc(0,0,6,'#32212c');
  });
  const spin=panelTexture(k,map,x,y,z,rad*2,rad*2);
  spin.material.alphaTest=.4;
  (k.drives??=[]).push({mesh:spin,site:r.site,rate});
}

// Instanced glass or filament lamps. Record the actual instance rather
// than covering the building with a screen-space animation.
export function lamp(k,r,n,x,y,z,w,h=w,d=.055,hue=r.venue.light){
  const kind=w===h?'dot':'box';
  const key=kind==='dot'?'orblit':'boxlit';
  k[kind](hue,x,y,z,w,h,d,...(kind==='dot'?[true]:[0,0,0,true]));
  const bin=k.bins[key];
  (k.lanterns??=[]).push({slot:bin.count-1,bin,site:r.site,beat:((n%8)+8)%8,hue:new T.Color(hue)});
}
export function pulseGlass(k){
  const lights=k.lanterns||[],drives=k.drives||[],color=new T.Color(),dirty=new Set();
  let last=-1,playing=false,prev=0,wasSteady=false;
  return (beat,site,enabled,steady,pattern)=>{
    const delta=beat-prev;
    if(!steady&&enabled&&playing&&delta>0&&delta<.5){
      for(const d of drives)if(d.site===site)d.mesh.rotateZ(-d.rate*delta);
    }
    prev=beat;
    const phase=beat*2;
    if(last===site&&(!enabled&&!playing||steady&&wasSteady&&enabled===playing))return;
    wasSteady=steady;
    dirty.clear();
    for(const l of lights){
      if(l.site!==site&&l.site!==last)continue;
      const hit=pattern?pattern[l.beat]:Math.max(0,1-((phase-l.beat)%8+8)%8*.72);
      const amount=!enabled||l.site!==site?.74:steady?.95:.36+1.32*hit;
      color.copy(l.hue).multiplyScalar(amount);
      l.bin.mesh.setColorAt(l.slot,color);
      dirty.add(l.bin.mesh.instanceColor);
    }
    for(const data of dirty)data.needsUpdate=true;
    last=site;playing=enabled;
  };
}
