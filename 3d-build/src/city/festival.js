import * as T from 'three';
import {sites} from './plan.js';
import {dark,bronze,gold,lit,paint,shade} from './kit.js';

// Build open studios around the original triptychs. Only two source images
// are fetched per city. Night venues show the answering half of each scene.
export function festival(k,c){
  const effects=[],loader=new T.TextureLoader();
  const copper=['jazz','soul','blues','radio','film','vinyl'].includes(c.id);
  const trim=copper?gold:c.flower,steel=0x282237;
  const posters=['','-night'].map(s=>loader.load('assets/districts/'+c.id+s+'.webp'));
  const media=['vinyl','radio','cassette','tv','film','game','internet'].indexOf(c.id);
  const plane=(map,x,y,z,w,h)=>{
    map.colorSpace=T.SRGBColorSpace;
    const frame=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
    frame.position.set(x,y,z);k.scene.add(frame);return frame;
  };
  sites.forEach(([x,z],i)=>{
    const y=c.level(z),alt=i>=3,letter=districtFor(c.id,i).name;
    const map=posters[+alt];
    const wide=i%3===1,span=wide?3.62:3.21,top=span+.86;
    const art=plane(map,x,y+.56+span*.5,z-4.29,span*2,span);
    const uv=art.geometry.attributes.uv;
    for(let j=0;j<uv.count;j++){
      uv.setXY(j,.002+.996*uv.getX(j),(2-i%3)/3+.002+.329*uv.getY(j));
    }
    const sign=paint(1024,128,(ctx,w,h)=>{
      ctx.fillStyle=new T.Color(c.roof).getStyle();ctx.fillRect(0,0,w,h);
      ctx.font='bold 74px serif';ctx.textAlign='center';ctx.fillStyle='#ffefcd';
      ctx.fillText(letter.split('').join(' '),w*.5,h*.71);
    });
    plane(sign,x,y+top+.11,z-1.35,4.88,.61);
    k.at(x,y,z,0,()=>{
      k.box(steel,0,top*.5,-4.54,8.62,top,.45);
      c.block(x,z-4.54,8.62,.45);
      for(const s of [-1,1]){
        const u=s*4.05;
        k.box(trim,s*(span+.06),.56+span/2,-4.26,.066,span+.14,.09,0,0,0,true);
        k.box(trim,0,.56+span*(s+1)*.5,-4.26,2*span,.066,.09,0,0,0,true);
        k.pole(steel,u,top*.5,-1.62,.11,top);
        c.block(x+u,z-1.62,.22,.23);
        for(let j=0;j<12;j++){
          const depth=-4.16+j*.222;
          if(copper){
            const dx=u+s*Math.sin(j*1.7)*.103;
            k.put('pole',shade(c.silk,.78+.33*Math.sin(j*1.7)),dx,top*.5,depth,.35,top,.36);
            k.rod(gold,dx-.16,1.57,depth,dx+.16,1.57,depth,.023);
          }else{
            k.box(j%2?c.silk:steel,u,top*.5,depth,.29,top,.178);
            k.box(trim,u-s*.153,top*.5,depth,.03,top*.7,.042,0,0,0,true);
          }
        }
        c.block(x+u,z-2.94,.56,2.63);
        // Stage monitors, woofers, handles and status lamps.
        for(let j=0;j<(c.id==='rock'?3:1);j++){
          const h=.57+j*1.13;
          k.box(steel,s*3.61,h,-.91,.75,1.12,.63);
          k.box(0x181421,s*3.61,h,-.58,.67,.98,.04);
          for(const d of [-.17,.247]){
            const rad=d>0?.136:.235;
            k.hoop(trim,s*3.61,h+d,-.55,rad);
            k.ball(0x383042,s*3.61,h+d,-.556,rad*1.8,rad*1.8,.12);
            k.ball(0x171221,s*3.61,h+d,-.511,rad*.69,rad*.69,.079);
          }
          k.dot(0xf26742,s*3.88,h+.442,-.55,.037,.037,.04,true);
        }
        c.block(x+s*3.61,z-.91,.76,.63);
        // Record, reel, aerial or colour bars on the roofline.
        k.at(s*3.24,top+.18,-1.48,0,()=>{
          if(media===1||media===6){
            k.pole(trim,0,.35,0,.03,1.1);
            for(let j=1;j<4;j++)k.hoop(trim,0,.78,0,.15*j,false,true);
          }else if(media===3||media===5||c.id==='electronic'||c.id==='pop'){
            for(let n=-5;n<=5;n++)k.box(n%2?c.flower:lit,n*.103,0,0,.072,.29+.65*Math.abs(Math.cos(n*.5+i)),.06,0,0,0,true);
          }else{
            k.put('pole',media===4?gold:steel,0,0,0,1.2,.12,1.2,Math.PI/2);
            for(let j=1;j<6;j++){
              if(media===4)k.ball(steel,.35*Math.sin(j*1.257),.35*Math.cos(j*1.257),.06,.288,.288,.06);
              else k.hoop(bronze,0,0,.069,.56-j*.06);
            }
            k.ball(c.flower,0,0,.065,.35,.35,.048,true);
          }
        });
      }
      k.box(c.roof,0,top+.1,-3.07,8.73,.29,3.14);
      k.box(steel,0,top+.1,-1.53,5.06,.79,.31);
      for(let j=-13;j<=13;j++){
        k.ball(trim,j*.186,top-.235,-1.349,.067,.067,.067,true);
        if(!(j%4))k.glow(j*.186,top-.235,-1.29,.62);
      }
      for(let j=0;j<=6;j++){
        const dx=(j-3)*.98;
        k.put('pole',steel,dx,top-.29,-1.72,.29,.52,.29,-.59);
        k.ball(j%2?c.flower:lit,dx,top-.494,-1.571,.242,.151,.21,true);
        k.glow(dx,top-.546,-1.518,1.12);
      }
      // Recessed strips leave both sides of the public walkway open.
      for(let j=-2;j<=2;j++)k.box(c.flower,j*1.35,.011,-1.91,1.205,.012,.047,0,0,0,true);
    });
    const light=new T.Mesh(new T.ConeGeometry(.94,3.74,24,1,true),
      new T.MeshBasicMaterial({color:c.flower,transparent:true,opacity:.075,blending:T.AdditiveBlending,depthWrite:false}));
    light.position.set(x,y+top-2.36,z-1.12);
    k.scene.add(light);
    effects.push([i,(t,pulse)=>{
      const sweep=.37*Math.sin(t*.62+i);
      light.rotation.z=sweep;
      light.position.x=x+Math.sin(sweep)*1.88;
      light.material.opacity=.048+pulse*.14;
      art.material.color.setScalar(.78+.22*pulse+.036*Math.cos(t*.61+i));
    }]);
  });
  return effects;
}
