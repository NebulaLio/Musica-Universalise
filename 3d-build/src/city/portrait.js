// A conversation uses the existing camera and scene. Place the lens in the
// aisle facing the resident and frame in the space actually left by the HUD.
// Never move the walker, its hitbox, or the starting point for a route.
export function portrait(street){
  const {city,camera,hud,crowd,active,avatar}=street;
  if(street.interior)return null;
  const lead=crowd.leads[active],venue=city.rooms[active];
  const sheet=hud.find('sheet').getBoundingClientRect();
  const w=innerWidth,h=innerHeight,stacked=sheet.left<w*.32;
  const bar=hud.find('bar').getBoundingClientRect();
  const top=Math.max(bar.bottom+8,h<645?110:90);
  const width=stacked?w:sheet.left,foot=stacked?sheet.top:h;
  const height=Math.max(1,foot-top);
  // Fixed jobs face the open aisle. Hosts on the promenade turn towards
  // the visitor, so derive their viewing angle from the walker.
  const yaw=venue?.form?venue.yaw:Math.atan2(avatar.x-lead.x,avatar.z-lead.z);
  const sn=Math.sin(yaw),cs=Math.cos(yaw);
  const keys=['organ','piano','synth','decks','scribe','console','play','sort','camera'].includes(lead.pose);
  const side=keys?1.76:lead.pose==='sax'?1.33:venue?.form ? .83 : 0;
  // The fallboard of an upright hides both hands from the front.
  const distance=lead.pose==='piano' ? .23 : keys?1.17:venue?.form?2.14:1.9;
  const x=lead.x+sn*distance+cs*side,z=lead.z+cs*distance-sn*side;
  const y=city.height(lead.x,lead.z)+(keys?1.78:1.44);
  const aim=Math.max(0,Math.min(.57,(width/height-1)*.55));
  const dx=lead.x+cs*aim-x,dz=lead.z-sn*aim-z;
  const range=Math.hypot(dx,dz);
  // Wide shots include the other player. In portrait, keep face and hands
  // above the sheet, even when the user has enlarged their text.
  camera.zoom=2*range*Math.tan(camera.fov*Math.PI/360)*Math.min(height/2.03,width/1.57)/h;
  camera.setViewOffset(w,h,(w-width)/2,(h-foot-top)/2,w,h);
  return {x,y,z,yaw:Math.atan2(dx,-dz),pitch:Math.atan2(keys?-.71:-.43,range)};
}
