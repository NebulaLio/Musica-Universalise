import {sites} from './plan.js';

const icons={
  notes:'M9 18V5l11-2v13M9 9l11-2M9 18a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0M20 16a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0',
  sun:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',
  map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15',
  book:'M12 6C8 3 6 4 2 4v14c4 0 6-1 10 2 4-3 6-2 10-2V4c-4 0-6-1-10 2v14',
  back:'M3 12h18M10 5l-7 7 7 7'
};
function icon(id){
  return '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.55" aria-hidden="true"><path d="'+icons[id]+'"/></svg>';
}
const pad=n=>String(n).padStart(2,'0');

export function hud(visit,c){
  const ui=document.createElement('div');
  ui.className='city-ui';
  ui.innerHTML=`
    <div class="city-bar">
      <button class="city-back" aria-label="返回行星">${icon('back')}<span>返回行星</span></button>
      <div class="city-heading"><small>${visit.atlas.world.name}　/　${c.name}</small><div></div></div>
      <div class="city-tools">
        <button class="city-weather" title="切換天氣" aria-label="切換天氣">${icon('sun')}<b></b></button>
        <button class="city-music" aria-label="城市配樂" aria-pressed="false">${icon('notes')}<span>開啟聲音</span></button>
        <button class="city-journal" aria-label="地點手記">${icon('book')}<span>手記</span></button>
        <button class="city-nav" aria-label="城市地圖" aria-expanded="false">${icon('map')}<span>地圖</span></button>
      </div>
    </div>
    <div class="city-dock">
      <div class="city-parts"><span>城市合奏</span><div></div><small></small></div>
      <div class="city-guide"><span>W A S D　行走　 ·　拖曳環視　 ·　M　地圖</span><span>左手移動　 ·　右手環視</span></div>
    </div>
    <div class="city-stick"><i></i></div>
    <button class="city-tag"></button>
    <div class="city-interact"><button class="city-talk"></button></div>
    <div class="city-status" role="status"></div>
    <div class="city-sheet" hidden>
      <button class="city-dismiss" aria-label="收起">×</button>
      <div class="city-detail">
        <small></small><strong></strong><div></div>
        <button class="city-act"></button>
      </div>
      <div class="city-map">
        <small>步行地圖　 /　${c.name}</small>
        <svg viewBox="-38 -39 76 77" aria-label="街道與目前位置">
          <path d="M-25 -33V32M0 -33V32M25 -33V32M-31 -28H31M-31 -3H31M-31 22H31" stroke="#aa966b" stroke-width="2" fill="none"/>
          <path d="M6 -10h13v-11H6zM6 4h13v11H6z" fill="#30606d"/>
          <path d="M-19 -10h13v-11h-13zM-19 4h13v11h-13z" fill="#443e38"/>
          ${sites.map(([x,z],i)=>'<g data-to="'+i+'"><circle cx="'+x+'" cy="'+z+'" r="4.3"/><text x="'+x+'" y="'+(z+1.65)+'">'+(i+1)+'</text></g>').join('')}
          <path class="city-you" fill="#8af8eb" stroke="#17243b" stroke-width=".4" d="M0 -3L2 2L0 1L-2 2Z"/>
        </svg>
        <div class="city-stops">${sites.map((_,i)=>'<button data-to="'+i+'">'+pad(i+1)+'　'+districtFor(c.id,i).name+'</button>').join('')}</div>
        ${c.doors.length?'<div class="city-doors">'+c.doors.map((r,i)=>'<button data-door="'+i+'">'+r.name+' ↗</button>').join('')+'</div>':''}
        <div class="city-footnote">點選地點前往　 ·　◆ 已加入合奏</div>
      </div>
    </div>
    <button class="city-resume">←　繼續漫步</button>`;
  visit.el.append(ui);
  const find=s=>ui.querySelector('.city-'+s);
  const dots=sites.map((_,i)=>{
    const el=document.createElement('i');
    el.title=districtFor(c.id,i).name;
    find('parts div').append(el);
    return el;
  });
  function updateParts(heard){
    find('parts small').textContent=heard.size+' / 6';
    dots.forEach((n,i)=>{
      n.classList.toggle('lit',heard.has(i));
      find('stops [data-to="'+i+'"]').classList.toggle('lit',heard.has(i));
    });
  }
  function heading(i){
    const site=districtFor(c.id,i);
    find('heading div').textContent=site.name;
    find('tag').textContent=site.roles[0];
    find('talk').innerHTML='<kbd>E</kbd> 與'+site.roles[0]+'交談';
    ui.querySelectorAll('[data-to]').forEach(el=>el.classList.toggle('here',+el.dataset.to===i));
  }
  function inside(room,deck){
    const name=deck?'燈塔觀景臺':room.title;
    const role=deck?'領航員':room.site===2?'鋼琴家':'大提琴手';
    find('heading div').textContent=name;
    find('talk').innerHTML='<kbd>E</kbd> 與'+role+'交談';
  }
  return {ui,find,updateParts,heading,inside};
}
