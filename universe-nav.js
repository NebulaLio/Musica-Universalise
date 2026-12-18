/* Shared cosmic loading screen between universe pages. */
(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const CURRENT_FILE = (window.location.pathname.split('/').pop() || 'index.html').split('#')[0];
  const TARGETS = {
    'index.html': {
      title: '星際樞紐',
      subtitle: 'SPATIAL NEXUS · 004',
      code: 'NEXUS',
      number: 'IV',
      step: '004',
      accent: '#7fe3d2',
      accentRgb: '127, 227, 210'
    },
    'classic.html': {
      title: '藝術音樂',
      subtitle: 'THE ART MUSIC GALAXY · 螺旋星系 001',
      code: 'UNIVERSE I',
      number: 'I',
      step: '001',
      accent: '#e8c79e',
      accentRgb: '232, 199, 158'
    },
    'universe-2.html': {
      title: '流行宇宙',
      subtitle: 'POP COSMOS · 環形星系 002',
      code: 'UNIVERSE II',
      number: 'II',
      step: '002',
      accent: '#ff9fd6',
      accentRgb: '255, 159, 214'
    },
    'universe-3.html': {
      title: '媒介宇宙',
      subtitle: 'MEDIA COSMOS · 訊號網絡 003',
      code: 'UNIVERSE III',
      number: 'III',
      step: '003',
      accent: '#7fe3d2',
      accentRgb: '127, 227, 210'
    }
  };
  const STATUS_STEPS = [
    '建立星際航道',
    '壓縮星系座標',
    '同步音樂指紋',
    '校準引力入場角',
    '準備進入宇宙'
  ];

  function startLoader(link, href, options = {}) {
    if (document.querySelector('.universe-loader')) return;

    const targetFile = href.split('/').pop().split('#')[0];
    const target = TARGETS[targetFile] || {};
    const current = TARGETS[CURRENT_FILE] || {};
    const exit = Boolean(options.exit);
    const title = link.dataset.universeTitle || target.title || '另一個宇宙';
    const subtitle = link.dataset.universeSub || target.subtitle || 'INTERSTELLAR TRANSFER';
    const code = link.dataset.universeCode || target.code || 'UNIVERSE';
    const number = link.dataset.universeNumber || target.number || '';
    const from = link.dataset.universeFrom || current.step || '001';
    const to = link.dataset.universeTo || target.step || '002';
    const accent = link.dataset.universeAccent || target.accent || '#e8c79e';
    const accentRgb = link.dataset.universeAccentRgb || target.accentRgb || '232, 199, 158';

    const loader = document.createElement('div');
    loader.className = 'universe-loader';
    loader.tabIndex = -1;
    loader.setAttribute('role', 'status');
    loader.setAttribute('aria-live', 'polite');
    loader.setAttribute('aria-label', `正在${exit ? '離開宇宙，返回' : '前往'}${title}`);
    loader.style.setProperty('--loader-accent', accent);
    loader.style.setProperty('--loader-accent-rgb', accentRgb);
    loader.innerHTML = `
      <div class="universe-loader__stars" aria-hidden="true"></div>
      <div class="universe-loader__vignette" aria-hidden="true"></div>
      <span class="universe-loader__ghost" aria-hidden="true" data-loader-ghost></span>
      <div class="universe-loader__panel">
        <p class="universe-loader__eyebrow">INTERSTELLAR TRANSIT · <span data-loader-code></span></p>
        <div class="universe-loader__route" aria-hidden="true">
          <span data-loader-from></span>
          <i></i>
          <b data-loader-to></b>
        </div>
        <div class="universe-loader__orbit" aria-hidden="true">
          <span class="universe-loader__ring"></span>
          <span class="universe-loader__ring universe-loader__ring--two"></span>
          <span class="universe-loader__core"></span>
        </div>
        <h2 class="universe-loader__title">正在前往<span data-loader-title></span></h2>
        <p class="universe-loader__sub" data-loader-sub></p>
        <div class="universe-loader__bar" aria-hidden="true"><span data-loader-bar></span></div>
        <div class="universe-loader__meta">
          <span data-loader-status>建立星際航道</span>
          <b data-loader-percent aria-hidden="true">00%</b>
        </div>
        <div class="universe-loader__telemetry" aria-hidden="true">
          <span><i></i>GRAVITY STABLE</span>
          <span><i></i>SIGNAL LOCKED</span>
          <span><i></i>STAR MAP LINK</span>
        </div>
      </div>
      <p class="universe-loader__footer">
        <span><b></b>GRAVITY LOCK</span>
        <span>DO NOT CLOSE THE PORTAL</span>
      </p>
    `;

    document.body.appendChild(loader);
    loader.querySelector('[data-loader-code]').textContent = code;
    loader.querySelector('[data-loader-title]').textContent = title;
    loader.querySelector('[data-loader-sub]').textContent = subtitle;
    loader.querySelector('[data-loader-from]').textContent = from;
    loader.querySelector('[data-loader-to]').textContent = to;
    loader.querySelector('[data-loader-ghost]').textContent = number;

    if (exit) {
      const heading = loader.querySelector('.universe-loader__title');
      if (heading && heading.firstChild) heading.firstChild.textContent = '正在返回';
      const footer = loader.querySelector('.universe-loader__footer span:last-child');
      if (footer) footer.textContent = 'RETURNING TO THE NEXUS';
      loader.dataset.exit = 'true';
    }

    [...document.body.children].forEach((child) => {
      if (child !== loader) child.inert = true;
    });
    document.body.setAttribute('aria-busy', 'true');
    document.documentElement.classList.add('is-universe-loading');
    loader.focus({ preventScroll: true });

    requestAnimationFrame(() => loader.classList.add('is-visible'));

    const fill = loader.querySelector('[data-loader-bar]');
    const percent = loader.querySelector('[data-loader-percent]');
    const status = loader.querySelector('[data-loader-status]');
    const duration = reduceMotion ? 340 : (exit ? 900 : 2400);
    const started = performance.now();
    let stage = 0;
    let navigated = false;

    const go = () => {
      if (navigated) return;
      navigated = true;
      window.location.href = exit ? `${href}${href.includes('?') ? '&' : '?'}fast=1` : href;
    };

    const frame = (now) => {
      const raw = Math.min(1, Math.max(0, (now - started) / duration));
      const eased = 1 - Math.pow(1 - raw, 3);
      fill.style.transform = `scaleX(${eased.toFixed(4)})`;
      percent.textContent = `${String(Math.round(eased * 100)).padStart(2, '0')}%`;

      const nextStage = raw < 0.2 ? 0 : raw < 0.42 ? 1 : raw < 0.64 ? 2 : raw < 0.84 ? 3 : 4;
      if (nextStage !== stage) {
        stage = nextStage;
        status.textContent = STATUS_STEPS[stage];
      }

      if (raw < 1) {
        requestAnimationFrame(frame);
      } else {
        status.textContent = exit ? '引力釋放 · 返回樞紐' : '引力鎖定 · 準備進入';
        window.setTimeout(go, reduceMotion ? 60 : (exit ? 140 : 320));
      }
    };

    requestAnimationFrame(frame);
    window.setTimeout(go, duration + 1400);
  }

  /* ------------------------------------------------------------
     Leaving a universe
     ------------------------------------------------------------ */

  const NEXUS_HREF = 'index.html';

  function overlayOpen() {
    return Boolean(
      document.querySelector('.atlas[open]') ||
      document.querySelector('.world.is-open') ||
      document.querySelector('.era-view.is-open') ||
      document.body.classList.contains('is-world') ||
      document.body.classList.contains('is-pop-world') ||
      document.body.classList.contains('is-media-world') ||
      document.body.classList.contains('is-detail')
    );
  }

  function exitToNexus() {
    if (CURRENT_FILE === 'index.html') return;
    if (document.querySelector('.universe-loader')) return;

    const link = document.querySelector('[data-nexus-exit]');
    if (link) {
      startLoader(link, NEXUS_HREF, { exit: true });
      return;
    }
    window.location.href = NEXUS_HREF;
  }

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.repeat) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (document.querySelector('.universe-loader')) return;
    // A planet room handles Escape itself; a second press returns home.
    if (overlayOpen()) return;
    exitToNexus();
  });

  // Browsers may restore this page from the back/forward cache with the
  // loader still attached; make sure the exit route stays usable.
  window.addEventListener('pageshow', () => {
    const stale = document.querySelector('.universe-loader');
    if (!stale) return;
    stale.remove();
    document.documentElement.classList.remove('is-universe-loading');
    document.body.removeAttribute('aria-busy');
    [...document.body.children].forEach((child) => { child.inert = false; });
  });

  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-universe-link]');
    if (!link) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (document.querySelector('.universe-loader')) return;

    const href = link.getAttribute('href');
    if (!href) return;
    const targetFile = href.split('/').pop().split('#')[0];
    if (targetFile === CURRENT_FILE) {
      event.preventDefault();
      return;
    }

    event.preventDefault();
    startLoader(link, href, {
      exit: link.hasAttribute('data-nexus-exit') || targetFile === 'index.html'
    });
  });
})();
