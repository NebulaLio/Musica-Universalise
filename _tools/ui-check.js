/* ============================================================
   Headless UI verification harness (Chrome DevTools Protocol).

   node _tools/ui-check.js [baseUrl] [--shots] [--nexus-only]
   ============================================================ */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE = (process.argv[2] || 'http://127.0.0.1:8099').replace(/\/$/, '');
const SHOTS = process.argv.includes('--shots');
const NEXUS_ONLY = process.argv.includes('--nexus-only');
const OUT = path.resolve(__dirname, '..', '_shots');
const PORT = 9333;
const PROFILE = path.resolve(__dirname, '..', '.chrome-verify');

fs.mkdirSync(OUT, { recursive: true });

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function launch() {
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch (error) { /* noop */ }
  const args = [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu-sandbox',
    '--disable-crash-reporter',
    '--disable-breakpad',
    '--disable-dev-shm-usage',
    '--no-first-run',
    '--no-default-browser-check',
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${PROFILE}`,
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--hide-scrollbars',
    '--window-size=1440,900',
    '--force-device-scale-factor=1',
    '--mute-audio',
    'about:blank'
  ];
  return spawn(CHROME, args, { stdio: 'ignore' });
}

async function waitForDevtools() {
  for (let i = 0; i < 100; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      const page = list.find((item) => item.type === 'page');
      if (page && page.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch (error) { /* not up yet */ }
    await sleep(250);
  }
  throw new Error('devtools endpoint never came up');
}

class CDP {
  constructor(url) {
    this.url = url;
    this.id = 0;
    this.pending = new Map();
    this.listeners = new Map();
  }

  connect() {
    return new Promise((resolve, reject) => {
      const socket = new WebSocket(this.url);
      this.socket = socket;
      socket.addEventListener('open', () => resolve());
      socket.addEventListener('error', () => reject(new Error('ws error')));
      socket.addEventListener('message', (event) => {
        let message;
        try { message = JSON.parse(event.data); } catch (error) { return; }
        if (message.id && this.pending.has(message.id)) {
          const { resolve: res, reject: rej } = this.pending.get(message.id);
          this.pending.delete(message.id);
          if (message.error) rej(new Error(message.error.message));
          else res(message.result);
          return;
        }
        if (message.method) {
          (this.listeners.get(message.method) || []).forEach((handler) => handler(message.params));
        }
      });
    });
  }

  send(method, params = {}) {
    const id = (this.id += 1);
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.socket.send(JSON.stringify({ id, method, params }));
      setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id);
          reject(new Error(`timeout ${method}`));
        }
      }, 40000);
    });
  }

  on(method, handler) {
    const list = this.listeners.get(method) || [];
    list.push(handler);
    this.listeners.set(method, list);
  }
}

async function evaluate(cdp, expression) {
  const result = await cdp.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    userGesture: true,
    awaitPromise: false
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || 'eval failed');
  }
  return result.result.value;
}

async function capture(cdp, name) {
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(data, 'base64'));
}

function report(results) {
  for (const entry of results) {
    console.log(`\n=== ${entry.name} ===`);
    if (entry.consoleErrors?.length) {
      console.log('  console:');
      entry.consoleErrors.slice(0, 12).forEach((line) => console.log('   ', line));
    } else {
      console.log('  console: clean');
    }
    if (entry.failedRequests?.length) {
      console.log('  failed requests:');
      entry.failedRequests.slice(0, 10).forEach((line) => console.log('   ', line));
    }
    const { consoleErrors, failedRequests, name, ...rest } = entry;
    console.log('  ', JSON.stringify(rest));
  }
  console.log('\nreport written to _shots/report.json');
}

async function main() {
  const chrome = launch();
  const results = [];
  let cdp;
  try {
    const wsUrl = await waitForDevtools();
    cdp = new CDP(wsUrl);
    await cdp.connect();
    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Log.enable');
    await cdp.send('Network.enable');

    let consoleErrors = [];
    let failedRequests = [];
    cdp.on('Runtime.consoleAPICalled', (params) => {
      if (params.type !== 'error' && params.type !== 'warning') return;
      const text = params.args.map((arg) => arg.value ?? arg.description ?? '').join(' ');
      consoleErrors.push(`[${params.type}] ${text}`.slice(0, 400));
    });
    cdp.on('Runtime.exceptionThrown', (params) => {
      consoleErrors.push(`[exception] ${params.exceptionDetails.exception?.description || params.exceptionDetails.text}`.slice(0, 600));
    });
    cdp.on('Network.loadingFailed', (params) => {
      failedRequests.push(`${params.type} ${params.errorText}`);
    });
    cdp.on('Network.responseReceived', (params) => {
      if (params.response.status >= 400) failedRequests.push(`${params.response.status} ${params.response.url}`);
    });

    const go = async (url, waitMs) => {
      consoleErrors = [];
      failedRequests = [];
      await cdp.send('Page.navigate', { url });
      await sleep(waitMs);
    };

    const record = (name, extra = {}) => {
      results.push({ name, consoleErrors: [...consoleErrors], failedRequests: [...failedRequests], ...extra });
    };

    /* ---------------- NEXUS ---------------- */
    await go(`${BASE}/index.html?debug=1`, 10000);
    const nexusInfo = await evaluate(cdp, `(() => {
      const d = window.NEXUS_DEBUG;
      if (!d) return { ready: false, hasDebug: false };
      const info = d.renderer.info;
      return {
        hasDebug: true,
        ready: d.state.ready,
        fps: d.state.fps,
        frameMs: Math.round((d.state.frameMsSmooth || (1000 / Math.max(1, d.state.fps))) * 10) / 10,
        drawCalls: d.state.stats ? d.state.stats.calls : 0,
        triangles: d.state.stats ? d.state.stats.triangles : 0,
        passesUsed: d.composer.passes.filter((p) => p.enabled).map((p) => p.constructor.name),
        renderScale: d.state.renderScale,
        dprRatio: d.renderer.getPixelRatio(),
        interval: Math.round(d.state.interval * 10) / 10,
        refresh: d.state.refreshRate,
        nebulaTex: d.nebulaTarget ? [d.nebulaTarget.width, d.nebulaTarget.height] : null,
        textures: info.memory.textures,
        geometries: info.memory.geometries,
        canvasSize: [d.renderer.domElement.width, d.renderer.domElement.height]
      };
    })()`);
    if (SHOTS) await capture(cdp, 'nexus-intro');
    await evaluate(cdp, `document.getElementById('enterBtn')?.click(); true`);
    await sleep(5000);
    if (SHOTS) await capture(cdp, 'nexus-entered');
    const nexusLive = await evaluate(cdp, `(() => {
      const d = window.NEXUS_DEBUG;
      if (!d) return null;
      return { fps: d.state.fps, frameMs: Math.round((d.state.frameMsSmooth || (1000 / Math.max(1, d.state.fps))) * 10) / 10, drawCalls: d.state.stats ? d.state.stats.calls : 0, triangles: d.state.stats ? d.state.stats.triangles : 0, entered: d.state.entered, qualityTier: d.state.qualityTier, renderScale: d.state.renderScale };
    })()`);
    record('index.html', { info: nexusInfo, live: nexusLive });

    if (NEXUS_ONLY) {
      fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(results, null, 2));
      report(results);
      return;
    }

    /* ---------------- UNIVERSE I ---------------- */
    await go(`${BASE}/classic.html`, 7000);
    await evaluate(cdp, `document.getElementById('skipBtn')?.click(); true`);
    await sleep(1400);
    if (SHOTS) await capture(cdp, 'universe-1-map');
    const exitVisible = await evaluate(cdp, `(() => {
      const el = document.querySelector('.nexus-return');
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), opacity: getComputedStyle(el).opacity };
    })()`);
    await evaluate(cdp, `document.querySelector('.planet[data-era="baroque"]')?.click(); true`);
    await sleep(1100);
    await evaluate(cdp, `document.querySelector('.atlas[open] .atlas-enter')?.click(); true`);
    await sleep(2800);
    if (SHOTS) await capture(cdp, 'universe-1-world');
    const uw1 = await evaluate(cdp, `(() => {
      const cabin = document.querySelector('.cabin');
      const c = window.CosmosAudio;
      const r = cabin ? cabin.getBoundingClientRect() : null;
      return {
        cabin: Boolean(cabin),
        cabinSize: r ? [Math.round(r.width), Math.round(r.height)] : null,
        viz: Boolean(document.querySelector('[data-cabin-viz]')),
        mounted: c ? c.mounted : null,
        mode: c ? c.state.mode : null,
        badge: document.querySelector('[data-cabin-badge]')?.textContent,
        foot: document.querySelector('[data-cabin-foot]')?.textContent?.trim().slice(0, 110),
        title: document.querySelector('[data-track-title]')?.textContent,
        trackSrc: c && c.current ? (c.current.src || null) : null,
        vizSize: (() => { const v = document.querySelector('[data-cabin-viz]'); return v ? [v.width, v.height] : null; })()
      };
    })()`);
    await evaluate(cdp, `document.querySelector('[data-cabin-play]')?.click(); true`);
    await sleep(3000);
    const uw1play = await evaluate(cdp, `(() => {
      const c = window.CosmosAudio;
      return {
        playing: c ? c.playing : null,
        mode: c ? c.state.mode : null,
        level: document.querySelector('.world')?.style.getPropertyValue('--cosmos-level'),
        status: document.querySelector('[data-audio-status]')?.textContent
      };
    })()`);
    if (SHOTS) await capture(cdp, 'universe-1-playing');
    record('classic.html', { exitVisible, world: uw1, playback: uw1play });

    /* ---------------- UNIVERSE II ---------------- */
    await go(`${BASE}/universe-2.html`, 7000);
    await evaluate(cdp, `document.getElementById('popSkipBtn')?.click(); true`);
    await sleep(1400);
    if (SHOTS) await capture(cdp, 'universe-2-map');
    await evaluate(cdp, `document.querySelector('.planet[data-genre="jazz"]')?.click(); true`);
    await sleep(1100);
    await evaluate(cdp, `document.querySelector('.atlas[open] .atlas-enter')?.click(); true`);
    await sleep(2800);
    if (SHOTS) await capture(cdp, 'universe-2-world');
    await evaluate(cdp, `document.querySelector('[data-cabin-play]')?.click(); true`);
    await sleep(2500);
    const uw2 = await evaluate(cdp, `(() => {
      const c = window.CosmosAudio;
      return { cabin: Boolean(document.querySelector('.cabin')), mounted: c ? c.mounted : null,
        mode: c ? c.state.mode : null, playing: c ? c.playing : null,
        badge: document.querySelector('[data-cabin-badge]')?.textContent,
        title: document.querySelector('[data-track-title]')?.textContent };
    })()`);
    if (SHOTS) await capture(cdp, 'universe-2-playing');
    record('universe-2.html', { world: uw2 });

    /* ---------------- UNIVERSE III ---------------- */
    await go(`${BASE}/universe-3.html`, 7000);
    await evaluate(cdp, `document.getElementById('mediaSkipBtn')?.click(); true`);
    await sleep(1400);
    if (SHOTS) await capture(cdp, 'universe-3-map');
    await evaluate(cdp, `document.querySelector('.planet[data-media="vinyl"]')?.click(); true`);
    await sleep(1100);
    await evaluate(cdp, `document.querySelector('.atlas[open] .atlas-enter')?.click(); true`);
    await sleep(2800);
    if (SHOTS) await capture(cdp, 'universe-3-world');
    await evaluate(cdp, `document.querySelector('[data-cabin-play]')?.click(); true`);
    await sleep(2500);
    const uw3 = await evaluate(cdp, `(() => {
      const c = window.CosmosAudio;
      return { cabin: Boolean(document.querySelector('.cabin')), mounted: c ? c.mounted : null,
        mode: c ? c.state.mode : null, playing: c ? c.playing : null,
        badge: document.querySelector('[data-cabin-badge]')?.textContent,
        title: document.querySelector('[data-track-title]')?.textContent };
    })()`);
    if (SHOTS) await capture(cdp, 'universe-3-playing');
    record('universe-3.html', { world: uw3 });

    /* ---------------- EXIT ROUTE ---------------- */
    await evaluate(cdp, `document.getElementById('worldBack')?.click(); true`);
    await sleep(1600);
    await evaluate(cdp, `document.querySelector('.atlas-back')?.click(); true`);
    await evaluate(cdp, `document.querySelector('.nexus-return')?.click(); true`);
    await sleep(700);
    const loader = await evaluate(cdp, `Boolean(document.querySelector('.universe-loader'))`);
    await sleep(3200);
    const landed = await evaluate(cdp, `location.pathname.split('/').pop() || 'index.html'`);
    record('exit-to-nexus', { loaderShown: loader, landedOn: landed });
  } finally {
    try { if (cdp) cdp.socket.close(); } catch (error) { /* noop */ }
    try { chrome.kill(); } catch (error) { /* noop */ }
  }

  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(results, null, 2));
  report(results);
}

main().catch((error) => {
  console.error('VERIFY FAILED', error);
  process.exit(1);
});
