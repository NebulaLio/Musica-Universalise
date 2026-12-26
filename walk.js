(() => {
  const names={
    medieval:'中世紀',renaissance:'文藝復興',baroque:'巴洛克',classical:'古典',
    romantic:'浪漫',modern:'現代',contemporary:'當代',
    blues:'藍調',jazz:'爵士',rock:'搖滾',soul:'靈魂與放克',
    hiphop:'嘻哈',electronic:'電子',pop:'流行',
    vinyl:'黑膠',radio:'廣播',cassette:'卡帶',tv:'電視',
    film:'電影',game:'遊戲',internet:'網路'
  };
  const params=new URLSearchParams(location.search);
  const requested=params.get('planet');
  const id=Object.prototype.hasOwnProperty.call(names,requested)?requested:'medieval';
  const index=Number(params.get('site'));
  const site=Number.isInteger(index)&&index>=0&&index<6?index:0;
  const origin=id==='medieval'&&/^#listen\/[a-z-]+$/.test(location.hash)?location.hash:'';
  const back='index.html'+(origin||'#'+id);
  const panel=document.querySelector('.arrival');
  const host={
    id,site,name:names[id],el:document.querySelector('.roam'),
    onSite(i){
      host.site=i;
      document.title=districtFor(id,i).name+' · '+names[id]+' · 聲音漫遊';
      const query='?planet='+id+'&site='+i;
      if(location.search!==query){
        try{history.replaceState(null,'',query+origin);}catch{}
      }
    },
    onLost(){
      window.walkScene?.destroy();
      window.walkScene=null;
      panel.hidden=false;
      panel.querySelector('h1').textContent=names[id];
      panel.querySelector('p').textContent='此裝置暫時無法顯示 3D 城市。返回聆聽頁仍可試聽和比較音樂。';
      if(id==='medieval'){
        const audio=panel.querySelector('audio');
        const files=['hillside-chants','echoes-across-stone','night-over-the-citadel','scriptorium-call','valle-doria','mountain-chimes'];
        audio.src='audio/medieval/'+files[host.site]+'.mp3';
        audio.hidden=false;
        audio.setAttribute('aria-label',districtFor(id,host.site).name+'配樂');
      }
    }
  };
  panel.querySelector('a').href=back;
  panel.querySelector('h1').textContent=names[id];
  window.addEventListener('pagehide',e=>{
    if(!e.persisted)window.walkScene?.destroy();
    else window.walkScene?.sound.stop();
  });
  window.addEventListener('pageshow',e=>{
    const scene=window.walkScene;
    if(e.persisted&&scene?.soundOn&&!document.hidden)scene.sound.start(scene.avatar);
  });
  // Give the venue heading a paint before creating the WebGL context.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    try{
      const walk=window.walkScene=new MusicaStreet(host);
      walk.start();
      document.querySelector('.city-back').setAttribute('href',back);
      panel.hidden=true;
    }catch(error){
      console.warn('Sound walk unavailable',error);
      host.onLost();
    }
  }));
})();
