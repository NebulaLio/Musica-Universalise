function chart(c){
  const {net:{nodes,edges,river}}=c;
  const xs=nodes.map(p=>p[0]),zs=nodes.map(p=>p[1]);
  const left=Math.min(...xs)-14,top=Math.min(...zs)-14;
  const w=Math.max(...xs)-left+14,h=Math.max(...zs)-top+14;
  const key=Math.max(w,h)/108;
  const water=river?(river[0]==='x'?'<path d="M'+river[1]+' '+top+'v'+h+'"':'<path d="M'+left+' '+river[1]+'h'+w+'"')+' stroke="#336674" stroke-width="'+river[2]*2+'"/>':'';
  const trace=e=>'M'+e.a[0]+' '+e.a[1]+'L'+e.b[0]+' '+e.b[1];
  const stroke=(list,color,width)=>'<path d="'+list.map(trace).join('')+'" fill="none" stroke-linecap="round" stroke="'+color+'" stroke-width="'+width+'"/>';
  const buildings=c.rooms.map(r=>'<rect x="'+(r.x-r.w/2)+'" y="'+(r.z-r.d/2)+'" width="'+r.w+'" height="'+r.d+'" fill="#e1b275" fill-opacity=".25"/>').join('');
  return '<svg viewBox="'+[left,top,w,h].join(' ')+'" aria-label="步行道路、地點與目前位置">'+water+buildings+
    stroke(edges,'#c8ac85',key*1.06)+stroke(edges.filter(e=>e.span),'#ffe1b0',key*2.9)+
    '<polyline class="city-line" fill="none" stroke="#88f5de" stroke-width="'+key*1.56+'" stroke-linejoin="round"/>'+
    nodes.slice(0,6).map(([x,z],i)=>'<g data-to="'+i+'" transform="translate('+x+' '+z+') scale('+key+')"><circle r="5.08"/><text y="1.84">'+(i+1)+'</text></g>').join('')+
    '<path class="city-you" fill="#8af8eb" stroke="#17243b" stroke-width=".47" d="M0 -4L2.45 2L0 1L-2.45 2Z"/></svg>';
}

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

export function hud(host,c){
  const sites=c.sites;
  const ui=document.createElement('div');
  ui.className='city-ui';
  ui.innerHTML=`
    <div class="city-bar">
      <a class="city-back" aria-label="返回聆聽" href="index.html#${c.id}">${icon('back')}<span>返回聆聽</span></a>
      <div class="city-heading"><small>${host.name}　/　${c.name}</small><div></div>
        ${c.id==='medieval'?'<button class="city-score" hidden></button>':''}
      </div>
      <div class="city-tools">
        <button class="city-weather" title="切換天氣" aria-label="切換天氣">${icon('sun')}<b></b></button>
        <button class="city-music" aria-pressed="false">${icon('notes')}<span>開啟聲音</span></button>
        <button class="city-journal" aria-label="聆聽手記" aria-expanded="false">${icon('book')}<span>聆聽手記</span></button>
        <button class="city-nav" aria-label="城市地圖" aria-expanded="false">${icon('map')}<span>地圖</span></button>
      </div>
    </div>
    <div class="city-dock">
      <button class="city-parts"><span>合奏進度</span><span class="city-dots"></span><small></small></button>
      <div class="city-guide"><span>W A S D　行走　 ·　拖曳環視　 ·　M　地圖</span><span>左手移動　 ·　右手環視</span></div>
    </div>
    <div class="city-stick"><i></i></div>
    <button class="city-tag"></button>
    <div class="city-interact"><button class="city-talk"></button></div>
    <button class="city-trip" hidden><span></span>　停止 ×</button>
    <div class="city-status" role="status"></div>
    <div class="city-sheet" role="region" hidden>
      <button class="city-dismiss" aria-label="收起">×</button>
      <section class="city-notes" hidden>
        <small>聆聽手記</small>
        <h2></h2>
        <p class="city-prompt"></p>
        <div class="city-now"></div>
        <canvas class="city-spectrum" aria-label="正在播放的聲音頻譜" width="640" height="96"></canvas>
        <button class="city-listen"></button>
        <button class="city-solo" aria-pressed="false"></button>
        <p class="city-instructions"></p>
        <button class="city-neighbour"></button>
      </section>
      <div class="city-detail">
        <small></small><strong></strong><div></div>
        <button class="city-act"></button>
      </div>
      <div class="city-map">
        <small>步行地圖　 /　${c.name}</small>
        ${chart(c)}
        <div class="city-mode"><button data-walk="tour">沿街步行</button><button data-walk="jump">直接抵達</button></div>
        <div class="city-stops">${sites.map((_,i)=>'<button data-to="'+i+'">'+pad(i+1)+'　'+districtFor(c.id,i).name+'<span></span></button>').join('')}</div>
        ${c.doors.length?'<div class="city-doors">'+c.doors.map((r,i)=>'<button data-door="'+i+'">'+r.name+' ↗</button>').join('')+'</div>':''}
        <div class="city-footnote">點選地點前往　 ·　◆ 已加入合奏</div>
      </div>
    </div>`;
  host.el.append(ui);
  const find=s=>ui.querySelector('.city-'+s);
  const dots=sites.map((_,i)=>{
    const el=document.createElement('i');
    el.title=districtFor(c.id,i).name;
    find('dots').append(el);
    return el;
  });
  function updateParts(heard){
    find('parts small').textContent=heard.size+' / 6';
    find('parts span').textContent=heard.size===6?'聽六部合奏':'合奏進度';
    find('parts').title=heard.size===6?'播放六部合奏':'查看地圖，與六地的居民合奏';
    dots.forEach((n,i)=>{
      n.classList.toggle('lit',heard.has(i));
      find('stops [data-to="'+i+'"]').classList.toggle('lit',heard.has(i));
    });
  }
  function heading(i){
    const site=districtFor(c.id,i);
    find('heading div').textContent=site.name;
    host.onSite(i);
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
