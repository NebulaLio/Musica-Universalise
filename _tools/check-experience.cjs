// Usage: node _tools/check-experience.cjs http://127.0.0.1:8099/
// Exercise real input, audio hand-offs, and slow or unavailable 3D resources.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.argv[2]||'http://127.0.0.1:8099/';

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
    page.setDefaultTimeout(22000);
    const errors=[],heavy=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',req=>{
      const {pathname}=new URL(req.url());
      if(/city\.bundle\.js$|\.glb$/.test(pathname))heavy.push(pathname);
    });
    const click=s=>page.locator(s).first().click();
    const visible=s=>page.waitForSelector(s);
    const gone=s=>page.waitForSelector(s,{state:'hidden'});
    const ev=fn=>page.evaluate(fn);
    const press=k=>page.keyboard.press(k);
    const visit=file=>page.goto(new URL(file,base).href);
    const ready=()=>page.waitForFunction(()=>MusicLab.active?.transport.playing&&!MusicLab.active.waiting);
    const played=()=>page.waitForFunction(()=>PopCosmos.atlas.preview.transport?.playing&&!PopCosmos.atlas.preview.waiting);
    const arrived=async()=>{await visible('.atlas[open]');await gone('.atlas .passage')};

    await visit('index.html');
    await visible('body.has-staff .pitch');
    await press('d');
    assert.match(await page.locator('output').innerText(),/E4.*大三度.*4 個半音/);
    await click('[data-mode=minor]');
    await press('d');
    assert.match(await page.locator('output').innerText(),/E♭4.*小三度.*3 個半音/);
    await click('[data-degree="7"]');
    assert.match(await page.locator('output').innerText(),/C5.*完全八度/);
    await visible('body.is-entered');
    await press('2');
    await page.waitForURL('**/universe-2.html*');
    await visible('body.is-ready');
    assert.equal(await page.locator('.planet').count(),7);
    await page.locator('.planet').nth(1).focus();
    await press('l');await played();
    await ev(()=>{
      const preview=PopCosmos.atlas.preview;
      window.device=preview.transport.ctx;
      for(const d of [1,1,-1,-1])preview.find(d>0?'next':'prev').click();
    });
    await played();
    assert(await ev(()=>PopCosmos.atlas.preview.transport.ctx===device));
    // Follow B before rendering completes. Its exact setting and audio device must survive.
    await ev(()=>{
      document.querySelector('.orbit-ab button:last-child').click();
      document.querySelector('.orbit-go').click();
    });
    await arrived();
    await press('l');await ready();
    assert(await ev(()=>{
      const {lesson,transport}=MusicLab.active;
      return lesson.id==='jazz'&&transport.take.value===lesson.control.b&&transport.ctx===device;
    }));
    await click('.ear-repeat');await press('t');
    assert(await ev(()=>MusicLab.active.transport.loop!==null&&!!document.querySelector('.ear-tap').dataset.timing));
    const dial=await page.locator('.score-orbit').boundingBox();
    assert(dial?.width>300);
    for(let i=0;i<4;i++){
      const angle=i*Math.PI/2;
      await page.mouse.click(dial.x+dial.width*(.5+.39*Math.sin(angle)),dial.y+dial.height*(.5-.39*Math.cos(angle)));
      const beat=await ev(()=>MusicLab.active.transport.offset*4/MusicLab.active.transport.span);
      assert(Math.abs(i-beat%4)<.08,'dial missed beat '+i);
    }
    await press('Escape');
    await page.waitForFunction(()=>!MusicLab.active&&device.state==='closed');
    assert.deepEqual(heavy,[],'3D requested before a walk');

    // The arrival must be cancellable even while the city script is still on the wire.
    let pending;
    await page.route('**/city.bundle.js*',route=>{pending=route},{times:1});
    await click('.atlas-visit');await visible('.visit.arriving');
    await click('.visit .leave');await gone('.visit[open]');
    await pending.continue();
    await page.waitForFunction(()=>window.MusicaStreet!==undefined);
    assert.equal(heavy.length,1,'cancelled walk loaded models');
    assert.equal(await page.locator('.city-view').count(),0);
    await click('.atlas-visit');await visible('.visit.roaming');
    await ev(async()=>{window.street=PopCosmos.atlas.district.city;await street.crowd.ready});
    await click('.city-music');
    assert(await ev(()=>street.sound.ensemble.value===street.sound.lesson.control.b));
    await press('v');
    assert(await ev(()=>street.sound.ensemble.value===street.sound.lesson.control.a));
    const position=()=>ev(()=>[street.avatar.x,street.avatar.z,street.avatar.yaw,...street.camera.projectionMatrix.elements]);
    const before=await position();
    await click('.city-talk');await click('.city-solo');
    assert(await ev(()=>street.sound.solo===street.active&&street.sound.ensemble.audible(street.active)&&!!street.portrait));
    await click('.city-lesson');await ready();
    await press('b');await ready();await press('Escape');
    await page.waitForFunction(()=>!MusicLab.active&&street.sound.ac.state==='running');
    assert(await ev(()=>street.sound.ensemble.value===street.sound.lesson.control.b));
    await click('.city-dismiss');
    assert.deepEqual(await position(),before);
    assert(await ev(()=>street.sound.solo==null));
    await click('.city-back');await gone('.visit[open]');
    assert.equal(await page.locator('.city-view').count(),0);

    // A failed script must leave a usable journal and allow the next request to retry.
    await visit('classic.html?planet=renaissance');await arrived();
    await page.route('**/city.bundle.js*',route=>route.abort(),{times:1});
    await click('.atlas-visit');await visible('.visit[open]:not(.arriving) .walk');
    const original=await page.locator('#visit-title').innerText();
    await click('.visit .walk');
    assert.notEqual(await page.locator('#visit-title').innerText(),original);
    await press('Escape');
    await click('.atlas-visit');await visible('.visit.roaming');
    await click('.city-back');await gone('.visit[open]');
    // Immediately after sliding over the stave some touch devices suppress click.
    const phone=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:390,height:844},reducedMotion:'reduce'});
    phone.on('pageerror',e=>errors.push(e.message));
    await phone.goto(base);
    await phone.waitForSelector('body.is-entered');
    const cdp=await phone.context().newCDPSession(phone);
    const staff=await phone.locator('.staff').boundingBox();
    const touch=(type,keys)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:keys.map((degree,id)=>({
      x:staff.x+(degree+.5)*staff.width/8,y:staff.y+staff.height/2,id
    }))});
    await touch('touchStart',[0]);
    for(let n=1;n<8;n++)await touch('touchMove',[n]);
    await touch('touchEnd',[]);
    assert.match(await phone.locator('output').innerText(),/C5/);
    await phone.tap('[data-mode=minor]');
    assert.equal(await phone.locator('[data-mode=minor]').getAttribute('aria-pressed'),'true');
    await touch('touchStart',[0,2,4]);
    assert.equal(await phone.locator('.pitch.struck').count(),3);
    await touch('touchEnd',[]);
    await phone.tap('[data-degree="2"]');
    assert.match(await phone.locator('output').innerText(),/E♭4.*小三度/);
    await phone.close();
    assert.deepEqual(errors,[]);
    console.log('Passed: keyboard, swipe, chords, A/B, audio reuse, loop, beat taps, dial, lazy load, cancel, solo, return and retry.');
  }finally{await browser.close()}
})();
