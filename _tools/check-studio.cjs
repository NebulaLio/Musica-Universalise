// node _tools/check-studio.cjs [http://127.0.0.1:8099/]
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const fs=require('node:fs/promises');
const url=process.argv[2]?new URL('studio.html',process.argv[2]).href:
  pathToFileURL(path.join(__dirname,'../studio.html')).href;

(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  try{
    const p=await browser.newPage({viewport:{width:1440,height:900}});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('dialog',d=>d.accept());
    p.on('request',r=>{if(r.resourceType()==='image'&&!r.url().startsWith('data:'))errors.push(r.url());});
    const click=selector=>p.locator(selector).first().click();
    const notes=()=>p.evaluate(()=>Tides.melody.join(','));
    const download=async selector=>{
      const [file]=await Promise.all([p.waitForEvent('download'),click(selector)]);
      return fs.readFile(await file.path());
    };
    await p.goto(url);
    assert.equal(await p.locator('.track').count(),5);
    const phrases=new Set();
    for(let i=0;i<3;i++){
      await click('[data-id="'+i+'"]');
      phrases.add(await notes());
      await click('#start');
      await p.waitForFunction(()=>Tides.playing&&Tides.step>.5);
      await click('#start');
      assert.equal(await p.evaluate(()=>Tides.playing),false);
    }
    assert.equal(phrases.size,3);
    await click('[data-id="0"]');
    await click('.track:last-child .solo');
    assert.equal(await p.evaluate(()=>Tides.enabled.join('')), 'falsefalsefalsefalsetrue');
    assert.equal(await p.textContent('#position'),'05');
    await click('.track:last-child .solo');
    await click('#start');
    await click('#rewind');
    await click('#compose');
    const initial=await notes();
    const key='.piano [data-step="0"][data-pitch="81"]';
    await click(key);
    assert.notEqual(await notes(),initial);
    await click('#undo');
    assert.equal(await notes(),initial);
    await click('#clear');
    assert.equal(await p.evaluate(()=>Tides.melody.slice(0,8).join('')),'00000000');
    await click(key);
    const revised=await notes();
    await click('#loop');
    await click('#save');
    await p.fill('#version input','自編樂句');
    await click('#version button');
    await click('#reset');
    assert.equal(await notes(),initial);
    await click('#shelf');
    await click('.version button');
    assert.equal(await notes(),revised);
    await p.reload();
    await click('#shelf');
    await click('.version button');
    assert.equal(await notes(),revised);
    const midi=await download('#midi');
    assert.equal(midi.toString('ascii',0,4),'MThd');
    assert.equal(midi.readUInt16BE(10),6);
    await click('#loop');
    await click('#start');
    const wav=await download('#wav');
    assert(await p.evaluate(()=>Tides.playing));
    assert.equal(wav.toString('ascii',0,4),'RIFF');
    assert.equal(wav.toString('ascii',8,12),'WAVE');
    assert.equal(wav.readUInt32LE(4),wav.length-8);
    assert.equal(wav.readUInt16LE(22),2);
    assert.equal(wav.readUInt32LE(24),44100);
    assert.equal(wav.readUInt16LE(34),16);
    assert.equal(wav.readUInt32LE(40),wav.length-44);
    const seconds=(wav.length-44)/(44100*4);
    assert(Math.abs(seconds-(128*30/76+2.5))<.001);
    let peak=0,total=0;
    for(let i=44;i<wav.length;i+=2){
      const n=wav.readInt16LE(i);
      peak=Math.max(peak,Math.abs(n));total+=n*n;
    }
    assert(peak>500&&peak<=32767);
    assert(total/(wav.length-44)>10000);
    console.log('MIDI and stereo WAV exported',seconds.toFixed(2),'s, peak sample',peak);
    await click('#show');
    assert(await p.isVisible('#rings'));
    await p.keyboard.press('Escape');
    assert(!await p.isVisible('#rings'));
    await click('#start');
    for(const [width,height] of [[320,680],[390,844],[768,1024],[845,390],[1024,768],[1440,900],[3840,2160]]){
      await p.setViewportSize({width,height});
      for(const mode of ['#mix','#compose']){
        await click(mode);
        const size=await p.evaluate(()=>({
          width:document.documentElement.scrollWidth,
          title:document.querySelector('h1').textContent,
          right:document.querySelector('#wav').getBoundingClientRect().right
        }));
        assert(size.width<=width+1&&size.right<=width,width+' '+mode+' overflow');
      }
    }
    await p.setViewportSize({width:390,height:844});
    await click('#mix');
    await click('[data-mix="11000"]');
    assert.equal(await p.evaluate(()=>Tides.enabled.join('')), 'truetruefalsefalsefalse');
    await click('#start');
    await click('.track:nth-child(1) .instrument');
    await click('.track:nth-child(2) .instrument');
    assert(await p.isDisabled('#wav'));
    assert(await p.isDisabled('#midi'));
    assert.deepEqual(errors,[]);
    console.log('Studio scores, playback, loop, edits, saving, performance view and mobile checks passed');
  }finally{await browser.close();}
})();
