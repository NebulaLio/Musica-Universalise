// A single, skippable handoff for every route between documents. Native links
// still work without a canvas, and modified clicks still open a fresh tab.
(() => {
  const routes={
    'index.html':['home','音樂星圖'],
    'classic.html':['art','藝術音樂'],
    'universe-2.html':['popular','流行宇宙'],
    'universe-3.html':['media','媒介宇宙']
  };
  let trip;
  function fly(link){
    const url=new URL(link.href);
    const route=routes[url.pathname.split('/').pop()];
    if(!route||!window.Passage||url.origin!==location.origin)return false;
    if(trip||url.pathname===location.pathname)return true;
    const [id,name]=route;
    if(id==='home')url.searchParams.set('fast','1');
    trip=Passage.depart({id,name,href:url.href,duration:id==='home'?680:860});
    return true;
  }
  document.addEventListener('click',event=>{
    const link=event.target.closest('[data-universe-link]');
    if(!link||event.defaultPrevented||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    if(fly(link))event.preventDefault();
  });
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||event.defaultPrevented||event.repeat||event.metaKey||event.ctrlKey||event.altKey)return;
    if(!document.body.matches('.is-ready:not(.is-world,.is-pop-world,.is-media-world,.is-detail)'))return;
    if(!document.querySelector('dialog[open],.passage'))document.querySelector('.nexus-return')?.click();
  });
  window.addEventListener('pageshow',()=>{
    trip?.cancel();
    trip=null;
  });
})();
