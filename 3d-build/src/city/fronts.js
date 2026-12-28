import {TAU} from './plan.js';
import {gold,shade} from './kit.js';
import {arc,border,frame,marque,sides,cream} from './joinery.js';
import {alternative} from './annexes.js';
import {recital} from './recital.js';
import {clubs} from './clubs.js';
import {broadcast} from './broadcast.js';

// Projection is measured from the plane of the opening, not the room centre.
// The bottom of every sign clears the visitor and the route to the performers.
function hangingSign(k,c,r){
  const {style}=r.venue;
  const z=r.d/2;
  if(['court','roof','dune'].includes(r.form)){
    marque(k,r,3.296,z+.637,3.01,.576);
    return;
  }
  const [level,front,width]=({
    nave: [r.open?2.77:3.17,r.open?1.77:.82,2.64],
    loggia:[2.94,.88,2.92],loge:[r.form==='opera'?3.54:3.02,1.02,3.08],
    salon:[3.04,1.291,2.91],lodge:[3.01,.959,2.73],pond:[2.96,.826,2.82],
    porch:[3.027,1.816,2.74],iron:[3.101,.949,2.94],
    diner:r.site===0?[3.474,1.391,3.172]:[3.293,.834,3.23],
    room:[3.357,1.017,2.963],yard:[3.314,1.268,3.194],
    filter:[3.32,.95,2.963],pop:[3.067,1.129,2.949],
    lathe:[3.337,.953,3.051],dial:[3.265,.789,2.987],loft:[3.169,.776,2.914],
    lens:[3.494,1.02,3.226],screen:[3.379,1.624,2.923],arcade:[3.528,.897,3.349],grid:[3.236,1.104,3.125]
  })[style];
  const low=r.form==='cellar'||r.form==='club';
  const depth=low?1.473:front;
  const top=low?3.129:level;
  if(r.open){
    for(const s of sides){
      const x=width*.389*s;
      k.rod(r.venue.ink,x,top+.22,z+depth-.111,x,r.h+.037,z-.281,.043);
    }
  }
  marque(k,r,top,z+depth,width,width*.202);
}
function room(k,c,r){
  if(r.open)return;
  const {h,venue:{wall,ink,trim,light,second,style}}=r,z=r.d/2,w=r.w/2;
  const concert=!c.band,velvet=style==='loge'||style==='screen';
  const timbre=['room','porch','loft','lodge','iron','lathe','dial'].includes(style);
  if(r.form==='diner')for(let i=-6;i<=6;i++)for(let j=-5;j<=5;j++){
    k.box((i+j)%2?0x312331:0xf6d4ac,i*.61,.059,j*.587,.601,.013,.578);
  }
  for(const s of sides){
    for(let a=0;a<2;a++){
      const p=(a-.5)*z;
      k.at(s*(w-.148),0,p,-s*Math.PI/2,()=>{
        if(c.id==='medieval')return;
        if(timbre){
          frame(k,0,2.14,0,2.56,2.511,ink,trim);
          for(let j=-5;j<=5;j++){
            const depth=.166+.104*Math.sin(j*3.648+a);
            k.box(shade(wall,.91+.221*Math.cos(j)),.214*j,2.188,.046,.183,2.251,depth);
            if(j%3===0)k.box(light,.214*j,2.196,.119+depth/2,.037,.68+.704*Math.cos(j),.041,0,0,0,true);
          }
        }else if(velvet){
          for(let j=-8;j<=8;j++)k.pole(shade(0x841137,1.231+.38*Math.sin(j*2.14)),j*.172,h*.5,.034,.121,h-.25);
          for(const y of [1.113,1.186,h-.45])k.box(trim,0,y,.136,2.958,.057,.093);
        }else if(concert){
          frame(k,0,1.972,0,1.842,2.226,second,trim);
          arc(k,0,2.933,0,.99,.533,trim,.126,.191);
          for(let j=-2;j<=2;j++)for(let y=0;y<4;y++){
            k.box(j%2?0xffce9f:0xc57f65,j*.331,1.274+y*.461,.069,.282,.427,.053,0,0,0,true);
          }
          k.box(wall,0,.953,.105,2.26,.166,.314);
        }else{
          border(k,0,2.143,.023,2.559,2.458,trim,.057,.091);
          for(let j=-6;j<=6;j++){
            const height=.353+Math.abs(Math.sin(j*1.224+r.site+a))*1.71;
            k.box(ink,j*.178,2.127,.071,.149,2.243,.182);
            k.box(j%3===0?trim:light,j*.178,2.127,.174,.054,height,.064,0,0,0,true);
          }
        }
      });
      // Continue the same window bays out to the paths between venues.
      k.at(s*(w+.133),0,p,s*Math.PI/2,()=>{
        frame(k,0,1.881,.007,1.917,1.664,ink,trim);
        if(concert)arc(k,0,2.739,0,.996,.556,wall,.159,.207);
        for(let j=-2;j<=2;j++){
          const height=c.id==='medieval'?1.301+.38*Math.cos(j):1.44;
          k.box(j%2===0?light:shade(light,.674),j*.346,1.146+height*.5,.093,.287,height,.083,0,0,0,true);
        }
        k.box(ink,0,2.174,.135,1.945,.077,.114);
        k.box(second,0,.983,.062,2.28,.183,.474);
      });
    }
  }
  if(concert&&c.id!=='medieval'||velvet){
    // Suspended lamps above the ensemble, with a clear line of sight to the score.
    const lights=velvet?12:8,rad=velvet?.86:.61,y=h-1.138;
    k.pole(trim,0,h-.559,0,.029,1.161);
    k.hoop(trim,0,y,0,rad,true);
    for(let i=0;i<lights;i++){
      const a=i*TAU/lights,x=rad*Math.cos(a),q=rad*Math.sin(a);
      k.rod(trim,0,h-.28,0,x,y,q,.017);
      k.pole(gold,x,y+.092,q,.056,.224);
      k.ball(cream,x,y+.226,q,.128,.196,.128,true);
      if(velvet)k.dot(trim,x,y-.121,q,.112,.273,.112);
    }
  }else if(c.band){
    for(const s of sides){
      k.box(ink,s*1.952,h-.211,0,.312,.14,2*z-.286);
      for(let j=-1;j<=1;j++){
        const x=s*1.952,q=j*z*.627;
        if(timbre||r.form==='diner'){
          k.pole(ink,x,h-.511,q,.018,.677);
          k.put('cone',wall,x,h-.829,q,.67,.429,.67);
          k.ball(light,x,h-1.02,q,.448,.195,.448,true);
        }else{
          k.box(light,x,h-.29,q,.176,.062,1.741,0,0,0,true);
        }
      }
    }
  }
}
export function frontage(k,c,r){
  if(!alternative(k,c,r)){
    if(!c.band)recital(k,c,r);
    else if(['porch','iron','diner','room','yard','filter','pop'].includes(r.venue.style))clubs(k,c,r);
    else broadcast(k,c,r);
  }
  room(k,c,r);
  hangingSign(k,c,r);
}
