import * as T from 'three';
import {TAU} from './plan.js';

// Cut, outer fabric, second cloth, trim, headwear and neckline.
// Every part is bound to the same rest skeleton as the wearer.
export const patterns={
  medieval:     ['habit',0x392234,0x694157,0xe4b16d,'hood','cowl'],
  renaissance:  ['brocade',0x872946,0x426053,0xf3c787,'bonnet','ruff'],
  baroque:      ['frock',0x5a1941,0x842334,0xf4bc53,'tricorn','lace'],
  classical:    ['tails',0x203656,0x566071,0xffe5bd,'silk','cravat'],
  romantic:     ['mantle',0x66213a,0x41304f,0xe3aa77,'traveller','fur'],
  modern:       ['smock',0x1d565a,0x233454,0xe1ae75,'beret','kerchief'],
  contemporary: ['wrap',0x764873,0x514260,0xf6c799,'flower','shawl'],
  blues:        ['braces',0x79422a,0x384859,0xebbe84,'straw','string'],
  jazz:         ['waistcoat',0x202338,0x662237,0xe9a64d,'boater','bowtie'],
  rock:         ['biker',0x201922,0x482730,0xcbc2bb,'bandana','stud'],
  soul:         ['flare',0xc05916,0x8b3220,0xffcb60,'wrap','chain'],
  hiphop:       ['jersey',0x305038,0x25261e,0xdaca64,'cap','chains'],
  electronic:   ['shell',0x17384b,0x342458,0x52ffee,'phones','neon'],
  pop:          ['tulle',0xeb75aa,0x914988,0xffdfda,'tiara','pearls'],
  vinyl:        ['apron',0x70412b,0x392628,0xd3a164,'flat','tie'],
  radio:        ['blazer',0x20534d,0x36434a,0xe1bd77,'receiver','badge'],
  cassette:     ['knit',0xa94424,0x994f33,0xfad79d,'walkman','wool'],
  tv:           ['crew',0x243657,0x2c3650,0x6ea5ef,'intercom','pass'],
  film:         ['tux',0x1d1726,0x672534,0xffd891,'top','satin'],
  game:         ['ranger',0x25513f,0x21394d,0x9ad464,'circlet','clasp'],
  internet:     ['hoodie',0x523884,0x2c355c,0xc399ff,'buds','cord']
};
const gold=0xe1ae65,ivory=0xffe5c4,ink=0x201927;
export function costume(mesh,c,a,slot,cache){
  const [cut,base,facing,trim,hat,neck]=patterns[c.id];
  const civilian=cut==='habit'&&a.pose!=='chant';
  const palette=[0x5c3339,0x365050,0x6b493b,0x423950,0x754933,0x48543b];
  const alt=civilian?palette[a.i%6]:facing;
  const seated=!a.band&&['sit','piano','cello'].includes(a.pose);
  const veil=hat==='hood'&&a.pose==='chant'&&slot!==5&&a.i%3!==2;
  const key=[slot,civilian?a.i%6:a.i%3,seated,!!a.route,veil,cut==='habit'?a.pose:null].join('/');
  const cloth=civilian?palette[(a.i+2)%6]:a.i%3===1?alt:base;
  if(!cache.has(key))cache.set(key,tailor());
  const suit=new T.SkinnedMesh(cache.get(key),new T.MeshStandardMaterial({
    vertexColors:true,roughness:.83,side:T.DoubleSide
  }));
  suit.name='costume-'+cut;
  suit.material.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 fabricPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfabricPoint=position;');
    shader.fragmentShader='varying vec3 fabricPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 p=fabricPoint;
      float theta=atan(p.x,p.z);
      float thread=.5+.5*cos(620.*p.y)*cos(310.*(p.x+p.z));
      float twill=.5+.5*cos(22.*theta+sin(p.y*13.)*.64);
      float mask=1.-smoothstep(.002,.007,fwidth(p.y));
      float vine=abs(sin(theta*35.)*.015+p.y-.179);
      float trim=max(1.-smoothstep(.001,.004,vine),1.-smoothstep(.002,.006,abs(p.y-.217)));
      float braid=abs(sin(theta*24.+p.y*9.)*.017+p.y-.201);
      float stitch=1.-smoothstep(.001,.003,braid);
      diffuseColor.rgb*=.74+.23*twill+.25*thread*mask;
      diffuseColor.rgb+=vec3(.36,.18,.061)*stitch;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.47,.15),trim*.79);
    `);
  };
  suit.bind(mesh.skeleton,mesh.bindMatrix);
  suit.frustumCulled=false;suit.receiveShadow=true;
  mesh.parent.add(suit);
  return suit;

  function tailor(){
    const bones=mesh.skeleton.bones;
    const bone=name=>bones.findIndex(b=>b.name===name);
    const hip=bone('Pelvis'),chest=bone('Spine2'),head=bone('Head'),waist=bone('Spine');
    const male=mesh.skeleton.boneInverses[head].elements[13]<-1.55;
    const H=male?1.587:1.522,Z=male?.008:-.056;
    const xyz=[],idx=[],skin=[],weights=[],rgb=[];
    function vertex(x,y,z,color,joint,second=0,mix=0,light=1){
      const col=new T.Color(color).multiplyScalar(light);
      xyz.push(x,y,z);rgb.push(col.r,col.g,col.b);
      skin.push(joint,second,0,0);weights.push(1-mix,mix,0,0);
    }
    function patch(n,m,fn){
      const start=xyz.length/3;
      for(let i=0;i<m;i++)for(let j=0;j<=n;j++){
        fn(j/n,i);
        const t=start+i*(n+1)+j;
        if(i&&j)idx.push(t-n-2,t-1,t,t-n-2,t,t-n-1);
      }
    }
    function lathe(rows,color,joint,center=0,pleat=0,gap=0,offset=0,scale=1){
      patch(pleat?56:32,rows.length,(u,i)=>{
        const [y,w,d,tint=color,shift=0]=rows[i];
        const ang=gap+(TAU-2*gap)*u;
        const fold=Math.cos(ang*12+.5*y)*pleat*(joint===hip?1-T.MathUtils.smoothstep(y,.82,.985):1);
        const x=(w+fold)*Math.sin(ang),z=(d+fold)*Math.cos(ang);
        let j=joint,next=0,mix=0;
        if(joint===hip&&y<.8){
          next=bone(x>0?'L_Thigh':'R_Thigh');
          mix=Math.min(.62,(.82-y)*1.42)*Math.min(1,Math.abs(x)*9);
        }
        if(joint===chest&&y<1.25){
          next=waist;mix=T.MathUtils.smoothstep(1.25-y,0,.215);
        }
        const brim=hat==='tricorn'&&joint===head&&w>.14?.082*Math.max(0,Math.cos(ang*3)):0;
        vertex(x+offset,y+brim,z+center+shift,tint,j,next,mix,scale*(.95+fold*10));
      });
    }
    function oval(x,y,z,w,h,d,color,j=chest){
      patch(10,7,(u,i)=>{
        const v=Math.PI*i/6;
        vertex(x+w*Math.sin(v)*Math.sin(TAU*u),y-h*Math.cos(v),z+d*Math.sin(v)*Math.cos(TAU*u),color,j);
      });
    }
    function tape(points,width,color,j=chest){
      patch(1,points.length,(u,i)=>{
        const [x,y,z]=points[i];
        vertex(x+(u-.5)*width,y,z,color,j,waist,j===chest?T.MathUtils.clamp((1.28-y)*4,0,.97):0);
      });
    }
    const long=['habit','brocade','mantle','frock','tails','ranger','wrap','smock','tux','flare','tulle'].includes(cut);
    const gown=long&&(!male||['habit','mantle','ranger'].includes(cut));
    const width=male?.233:.209;
    if(long&&!seated){
      const bottom=gown?(civilian&&male?.459:cut==='tulle'?.44:cut==='ranger'?.31:.113):.57;
      const w=gown?(cut==='habit'?.286:cut==='brocade'||cut==='tulle'||cut==='frock'?.406:.326):.249;
      const d=w*(a.route?1.21:.879);
      const gap=gown&&cut!=='ranger'?0:cut==='tails'?1.28:.48;
      lathe([[bottom,w,d],[bottom+.012,w,d,trim],[bottom+.025,w,d],[bottom+.045,w,d],[.677,.251,.237],[.884,width*1.032,.201],[.965,width*.957,.177],[1.012,width*.83,.15],[1.039,width*.693,.119]],cloth,hip,-.012,.011,gap);
      if(!male&&(cut==='tulle'||cut==='brocade'))for(let i=0;i<3;i++){
        const y=bottom+.102+i*.108,r=w-.038-i*.038;
        lathe([[y,r+.047,r*.99,trim],[y+.02,r+.041,r*.97],[y+.148,r-.025,r*.81]],i%2?alt:base,hip,0,.016);
      }
    }
    const vest=['braces','crew','jersey','knit','shell','hoodie'].includes(cut);
    if(!['wrap','smock','braces','jersey','crew','hoodie','apron','biker','knit','shell','flare','blazer'].includes(cut)){
      const gap=vest||cut==='habit'?0:.36;
      lathe([[.875,width*.975,.172],[.992,width*.88,.163],[1.094,width*.84,.156],[1.223,width*.93,.183],[H-.178,width,.172],[H-.099,width*.87,.122],[H-.064,.092,.09]],cloth,chest,-.008,cut==='habit'?.007:0,gap);
      lathe([[.973,width*.928,.174],[.983,width*.945,.17,trim],[.991,width*.945,.17],[1.025,width*.945,.17]],cut==='habit'?0x493020:alt,waist);
      if(!vest&&cut!=='habit')for(let j=0;j<5;j++)oval(.055,1.087+j*.055,.165,.009,.009,.009,trim);
    }
    // Tailored lapels on the announcer, contrast yoke for the crew and
    // ribbing on the tape-shop knit sit on the same bones as the base coat.
    if(vest||cut==='blazer'||cut==='biker'){
      const jacket=cut==='blazer'||cut==='biker';
      const sports=cut==='jersey',knit=cut==='knit',parka=cut==='hoodie';
      const hem=sports?.826:parka?.87:.914;
      const edge=jacket?.36:0;
      const fabric=cut==='crew'?0x293650:cloth;
      if(cut!=='braces'){
        lathe([[hem,.232,.185],[hem+.024,.229,.182,knit?trim:fabric],
          [1.065,.207,.163],[1.21,.224,.184],[H-.21,width+.007,.191],
          [H-.12,width+.007,.15],[H-.087,.165,.107],[H-.072,.109,.098]],
          fabric,chest,-.003,0,edge);
        if(jacket){
          lathe([[1.031,.152,.157],[1.24,.164,.186],[H-.184,.182,.185],[H-.08,.112,.097]],cut==='blazer'?ivory:ink,chest);
          for(const s of [-1,1]){
            tape([[s*.092,H-.081,.097],[s*.14,H-.156,.158],[s*.101,H-.19,.193],
              [s*.129,H-.212,.198],[s*.057,1.16,.191],[s*.027,1.068,.164]],.075,cut==='blazer'?0x1f3448:0x462734);
            tape([[s*.09,H-.103,.145],[s*.087,H-.2,.202],[s*.034,1.128,.191]],
              .008,cut==='blazer'?gold:0xababac);
          }
          for(let i=0;i<4;i++)oval(.018,.984+i*.07,.184,.012,.012,.012,trim);
          if(cut==='blazer'){
            tape([[0,H-.088,.119],[0,H-.18,.2],[0,1.186,.208],[0,1.161,.212]],.041,0x8a2f30);
            oval(0,H-.108,.143,.028,.026,.02,0x9b4a39);
            tape([[.137,1.32,.162],[.124,1.286,.172]],.073,ivory);
          }
        }
        if(sports||cut==='crew'){
          lathe([[H-.233,.249,.196],[H-.208,.248,.196,trim],[H-.122,.244,.156],[H-.085,.147,.111]],alt,chest);
          if(sports)for(const s of [-1,1])tape([[s*.049,H-.239,.204],[s*.049,1.118,.183]],.044,ivory);
          else{
            for(const s of [-1,1])tape([[s*.09,H-.104,.14],[s*.058,H-.233,.21],[s*.012,1.18,.199]],.009,0x64bdd2);
            tape([[0,1.21,.205],[0,1.086,.197]],.087,ink);
            tape([[0,1.197,.212],[0,1.124,.205]],.07,ivory);
            tape([[0,1.121,.204],[0,1.101,.201]],.07,trim);
          }
        }
        if(parka){
          tape([[0,1.151,.19],[0,1.047,.18]],.211,alt);
          for(const s of [-1,1])tape([[s*.055,H-.128,.166],[s*.045,H-.247,.205],[s*.049,1.198,.209]],.005,ivory);
        }
      }
    }
    if(cut==='habit'||cut==='mantle'||cut==='ranger'||cut==='hoodie'){
      const r=width+.012;
      if(civilian){
        lathe([[.87,width*1.09,.218],[.957,width*1.034,.206],[1.038,width*.937,.194],[1.212,width*.991,.218],[H-.195,width,.211]],cloth,chest,-.022,.003);
        lathe([[.955,width*1.07,.217],[.961,width*1.07,.217,trim],[.971,width*1.07,.217],[1.007,width*1.022,.208]],0x483024,waist);
        oval(0,.984,.195,.037,.029,.015,0xbf8a41,waist);
        for(const s of [-1,1])oval(.145*s,.981,.149,.008,.008,.008,trim,waist);
      }
      if(cut==='habit'){
        // Embroidered edge on the broader shoulder cape and a central clasp.
        patch(96,9,(u,i)=>{
          const a=TAU*u,ang=Math.abs(Math.sin(a)),p=[0,.014,.03,.078,.096,.131,.25,.61,1][i];
          const edge=H-.271+.055*ang-.023*Math.cos(4*a);
          const y=edge+(H-.055-edge)*p;
          const pleat=.008*Math.cos(14*a+y*5);
          const w=r+.05+pleat-(.177*p*p);
          const d=.246+pleat-.121*p*p;
          vertex(w*Math.sin(a),y,-.024+d*Math.cos(a),i===1||i===4?trim:i===3?0x6e2534:alt,chest,waist,0,.99+pleat*8);
        });
        oval(0,H-.217,.227,.029,.036,.01,trim);
        oval(0,H-.217,.237,.018,.022,.009,0x8c2640);
      }
      lathe([[1.206,r,.224],[1.216,r,.224,trim],[1.231,r,.222],[H-.137,r,.208],[H-.071,.18,.166],[H-.055,.092,.1]],alt,chest,-.026,.008,cut==='habit'?0:.8);
      if(cut!=='habit')oval(0,H-.226,.192,.022,.024,.011,trim);
      if(cut==='habit')for(const s of [-1,1]){
        const pts=[[s*.083,H-.083,.075],[s*.123,1.298,.179],[s*.116,1.22,.203],[s*.096,.998,.163],[s*.095,.802,.19]];
        tape(pts,.071,alt);tape(pts,.012,trim);
      }
    }
    if(cut==='apron'||cut==='braces'||cut==='crew'||cut==='biker'||cut==='ranger'){
      for(const s of [-1,1])tape([[s*.146,H-.111,.091],[s*.138,1.323,.156],[s*.089,1.18,.178],[s*.097,1.015,.154]],cut==='biker'?.074:.033,cut==='biker'?0x4c4250:ink);
      if(cut==='apron')tape([[0,1.29,.186],[0,1.21,.185],[0,1.04,.171],[0,.88,.178],[0,.65,.213]],.301,0x995431);
    }
    if(['cowl','ruff','lace','cravat','fur','kerchief','wool','cord'].includes(neck)){
      const r=neck==='ruff'?.189:neck==='fur'?.208:.151;
      lathe([[H-.163,r,.142],[H-.109,r+.009,.149],[H-.067,.102,.116]],['lace','ruff','cravat','fur'].includes(neck)?ivory:alt,chest,-.017,neck==='ruff'?.025:.009);
      if(neck==='lace'||neck==='cravat')for(let i=0;i<4;i++)oval(0,H-.146-i*.027,.155,.066-i*.007,.033,.039,ivory);
    }else if(neck==='shawl'){
      if(!seated&&!male)lathe([[.926,.221,.202],[.93,.22,.202,trim],[.938,.218,.201],[.964,.207,.186],[.99,.192,.166],[1.014,.174,.15,trim],[1.037,.137,.116]],alt,hip,-.012);
      const y=H-.179;
      for(let i=-9;i<=9;i++)oval(.011*i,y+i*i*.00097,.159-i*i*.00092,.007,.006,.007,i===0?trim:gold);
    }else if(['chain','chains','pearls','stud','neon'].includes(neck)){
      for(let i=-12;i<=12;i++)oval(i*.012,H-.266+.0008*i*i,.185-.00038*i*i,.009,.011,.009,trim);
    }else{
      if(neck==='bowtie'||neck==='satin')for(const s of [-1,1])oval(s*.039,H-.146,.141,.046,.032,.023,neck==='satin'?ink:alt);
      else if(cut!=='crew'&&cut!=='blazer')tape([[0,H-.134,.139],[0,1.282,.193],[0,1.172,.18]],.049,trim);
    }
    if(['knit','jersey','shell'].includes(cut))for(const y of [1.103,1.151,1.198]){
      lathe([[y,.232,.195],[y+(cut==='knit'?.026:.01),.232,.195]],trim,chest,-.014);
    }
    if(hat==='hood'){
      if(veil){
        // Vary the opening around the cheeks and crown. The lower folds drape
        // over the shoulders and share their motion with the upper back.
        const rows=[
          [-.133,.205,.183,.37,-.012],[-.115,.198,.179,.39,-.011],
          [-.067,.158,.177,.51,-.025],[-.007,.134,.162,.68,-.02],
          [.063,.127,.162,.724,-.014],[.119,.128,.166,.653,-.01],
          [.152,.132,.164,.492,-.007],[.18,.127,.163,.237,-.008],
          [.197,.121,.154,0,-.01],[.218,.112,.133,0,-.021],
          [.24,.087,.098,0,-.043],[.255,.063,.075,0,-.066],
          [.26,.035,.047,0,-.085],[.258,.001,.002,0,-.109]
        ];
        patch(48,rows.length,(u,i)=>{
          const [dy,w,d,gap,z]=rows[i],v=Math.min(u,1-u)*48;
          const ang=gap+u*(TAU-2*gap),rim=Math.max(0,1-v/2);
          const pleat=.009*Math.cos(ang*10+dy*7)*Math.max(0,.99-i*.091);
          const fall=T.MathUtils.smoothstep(.03-dy,0,.168);
          const hem=i<=8&&v<.66;
          vertex((w+pleat)*Math.sin(ang),H+dy+fall*.026*Math.cos(ang*3),
            Z+z+(d+pleat)*Math.cos(ang)+rim*(i<9?.013:0),hem?0xc78e54:cloth,head,chest,.91*fall);
        });
      }else if(a.pose==='candle'||a.pose==='walk'){
        lathe([[H+.103,.106,.126],[H+.11,.11,.127,trim],[H+.133,.112,.13],[H+.149,.11,.124]],alt,head,Z);
        for(const s of [-1,1])oval(.096,H+.116+.017*s,Z-.025,.026,.018,.024,alt,head);
      }
    }else if(hat==='wrap'||hat==='bandana'||hat==='silk'||hat==='flower'){
      if(hat==='bandana'||hat==='wrap'){
        lathe([[H+.138,.102,.116],[H+.151,.105,.124],[H+.16,.105,.116]],hat==='wrap'?base:trim,head,Z);
        for(let i=0;i<9;i++)oval(.093,H+.17+.023*Math.sin(i*.7),Z+.021*Math.cos(i*.7),.016,.014,.017,i%2?alt:trim,head);
      }
    }else if(['boater','top','straw','tricorn','traveller','bonnet','flat','cap','beret'].includes(hat)){
      const wide=['boater','top','straw','tricorn','traveller'].includes(hat);
      const brim=wide?(hat==='tricorn'?.215:.191):.123;
      const h=hat==='top'?.161:wide?.102:.071;
      const t=hat==='straw'?0xe0ba7e:hat==='boater'?0x242039:hat==='beret'||hat==='bonnet'?alt:ink;
      const y=H+(slot===5?.195:.147);
      lathe([[y-.011,.105,.116],[y,brim,brim+.014],[y+.009,brim,brim+.012,trim],[y+.013,.116,.13],[y+.042,.116,.126,cloth],[y+.046,.114,.125],[y+h,.103,.116],[y+h+.014,.004,.005]],t,head,Z);
      if(hat==='boater')lathe([[y+.018,.121,.135],[y+.048,.12,.134]],0x993453,head,Z);
      if(hat==='cap'||hat==='flat')oval(0,y,Z+.135,.098,.012,.081,t,head);
    }else if(['buds','intercom','walkman','receiver','phones'].includes(hat)){
      for(const s of [-1,1]){
        const r=hat==='buds'?.022:hat==='walkman'?.043:.06;
        oval(s*.097,H+.069,Z,.034,r,r,ink,head);
        oval(s*.127,H+.069,Z,.011,r*.75,r*.75,trim,head);
      }
      if(hat!=='buds')patch(1,25,(u,i)=>{
        vertex(.117*Math.cos(i*Math.PI/24),H+.071+.156*Math.sin(i*Math.PI/24),Z+(u-.5)*.04,ink,head);
      });
    }else{
      const y=H+.148;
      lathe([[y,.108,.128],[y+(hat==='wrap'?.069:.023),.109,.128]],hat==='wrap'?base:trim,head,Z);
      if(!male)for(let n=0;n<5;n++)oval(.093,y+n*.005,Z+n*.009,.012,.015,.014,n%2?trim:base,head);
    }
    if(['habit','brocade','frock','mantle','tails','smock','ranger','blazer','biker','knit','crew','hoodie','shell'].includes(cut)){
      // Loose lower sleeves gathered around the cuff. Use the actor's bind
      // matrices so the same pattern fits different shoulder and wrist lengths.
      for(const p of ['L_','R_']){
        const loc=j=>new T.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[j].clone().invert());
        const upper=bone(p+'UpperArm'),fore=bone(p+'Forearm'),wrist=bone(p+'Hand');
        const under=cut==='habit'?(a.pose==='chant'?cloth:0xd9b997):cloth;
        for(const [from,to] of [[upper,fore],[fore,wrist]]){
          const start=loc(from),end=loc(to),axis=end.clone().sub(start).normalize();
          const x=axis.clone().cross(new T.Vector3(0,0,1)).normalize(),y=x.clone().cross(axis);
          const rows=from===fore?[[-.14,.059],[.12,.07],[.55,.067],[.69,.061],[.77,.046],[.81,.052],[.92,.047]]:[[0,.077],[.23,.089],[.54,.076],[.88,.062],[1.07,.063]];
          patch(24,rows.length,(u,j)=>{
            const [progress,radius]=rows[j],angle=TAU*u;
            const r=(male?1.06:1)*(radius+.004*Math.cos(9*angle+.61*progress));
            const pt=start.clone().lerp(end,progress).addScaledVector(x,r*Math.cos(angle)).addScaledVector(y,r*Math.sin(angle));
            vertex(pt.x,pt.y,pt.z,j===5?trim:under,from);
          });
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.setAttribute('skinIndex',new T.Uint16BufferAttribute(skin,4));
    g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
    g.setIndex(idx);g.computeVertexNormals();return g;
  }
}
