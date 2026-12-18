/* ============================================================
   MUSICA UNIVERSALIS · COSMOS AUDIO
   ------------------------------------------------------------
   One player, three universes.

   · streams a real, credited recording when the catalogue has one
   · falls back to a live procedural sketch when it does not
   · drives a reactive "sound field" canvas from the Web Audio
     analyser, and pushes coarse energy levels into CSS so the
     whole room breathes with the music

   The module is deliberately dependency-free and works from
   file:// as well as from a server: the catalogue ships as a plain
   <script> assignment (audio/manifest.js), never as fetched JSON.
   ============================================================ */

(() => {
  'use strict';

  const MANIFEST = window.COSMOS_MANIFEST || null;
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (selector, scope = document) => scope.querySelector(selector);

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const TAU = Math.PI * 2;

  function formatTime(seconds) {
    if (!Number.isFinite(seconds) || seconds < 0) return '--:--';
    const total = Math.floor(seconds);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function escapeHTML(value) {
    return String(value == null ? '' : value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#039;');
  }

  /* ----------------------------------------------------------
     Catalogue
     ---------------------------------------------------------- */

  function entriesFor(universe, planet) {
    const bag = MANIFEST && MANIFEST.universes && MANIFEST.universes[universe];
    if (!bag) return null;
    const entry = bag[planet];
    if (!entry || !Array.isArray(entry.tracks)) return null;
    return entry.tracks;
  }

  /** Copy verified recording metadata onto a universe's own data model. */
  function attach(dataset, universe) {
    if (!Array.isArray(dataset)) return dataset;
    for (const item of dataset) {
      const tracks = entriesFor(universe, item.id);
      if (!Array.isArray(item.tracks)) continue;
      item.tracks.forEach((track, index) => {
        const entry = tracks?.[index];
        track.motif = item.motif;
        if (!entry || !entry.src) return;
        track.src = entry.src;
        track.performer = entry.performer || '';
        track.license = entry.license || '';
        track.source = entry.source || '';
        track.real = true;
      });
    }
    return dataset;
  }

  /* ----------------------------------------------------------
     Procedural sketch (fallback voice)
     ---------------------------------------------------------- */

  const SCALES = [
    { root: 50, scale: [0, 2, 3, 5, 7, 8, 10], wave: 'sine' },
    { root: 55, scale: [0, 2, 4, 5, 7, 9, 11], wave: 'triangle' },
    { root: 48, scale: [0, 2, 4, 6, 8, 10], wave: 'sawtooth' },
    { root: 45, scale: [0, 3, 5, 6, 7, 10], wave: 'triangle' },
    { root: 57, scale: [0, 2, 3, 5, 7, 9, 10], wave: 'sine' }
  ];

  class Sketch {
    constructor(ctx, dest) {
      this.ctx = ctx;
      this.dest = dest;
      this.timer = null;
      this.voices = 0;
      this.motif = SCALES[0];
      this.step = 0;
      this.bus = null;
    }

    midiToFreq(midi) {
      return 440 * Math.pow(2, (midi - 69) / 12);
    }

    start(seed = 0, motif) {
      this.stop();
      const ctx = this.ctx;
      this.motif = motif || SCALES[seed % SCALES.length];
      this.bus = ctx.createGain();
      this.bus.gain.value = 0.9;
      this.bus.connect(this.dest);
      this.step = 0;
      this.schedule();
    }

    schedule() {
      const motif = this.motif;
      const tempo = motif.tempo || 84;
      const stepMs = (60 / tempo) * (motif.subdivision || 0.7) * 1000;
      const steps = 16;
      const now = this.ctx.currentTime + 0.12;

      // Pad drone underneath, re-triggered every phrase.
      if (this.step % 16 === 0) {
        [-12, -5, 7].forEach((interval, index) => {
          this.drone(motif.root + interval, now, stepMs * 0.016, index);
        });
      }

      for (let i = 0; i < 4; i += 1) {
        const scale = motif.scale;
        const pattern = motif.pattern;
        const n = pattern ? pattern[(this.step * 4 + i) % pattern.length] : Math.floor(Math.random() * scale.length);
        const degree = scale[n % scale.length] + 12 * Math.floor(n / scale.length);
        const midi = motif.root + degree + (Math.random() < 0.28 ? 12 : 0);
        this.note(midi, now + (i * stepMs) / 1000, stepMs * 1.7, i === 0 ? 0.05 : 0.038, motif.wave);
      }

      this.step += 1;
      this.timer = window.setTimeout(() => {
        if (this.bus) this.schedule();
      }, stepMs * steps / 4);
    }

    drone(midi, start, length, index) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      osc.type = 'sine';
      osc.frequency.value = this.midiToFreq(midi);
      osc.detune.value = index % 2 === 0 ? -4 : 4;
      filter.type = 'lowpass';
      filter.frequency.value = 760;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.026, start + 1.2);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(2, length * 3));
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bus);
      osc.start(start);
      osc.stop(start + Math.max(2.2, length * 3) + 0.2);
    }

    note(midi, start, length, level, wave) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();
      const duration = Math.max(0.28, length / 1000);
      osc.type = wave || 'sine';
      osc.frequency.value = this.midiToFreq(midi);
      filter.type = 'lowpass';
      filter.frequency.value = 1900;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(level, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.bus);
      osc.start(start);
      osc.stop(start + duration + 0.06);
    }

    stop() {
      if (this.timer) {
        window.clearTimeout(this.timer);
        this.timer = null;
      }
      if (this.bus) {
        const bus = this.bus;
        this.bus = null;
        try {
          const now = this.ctx.currentTime;
          bus.gain.cancelScheduledValues(now);
          bus.gain.setTargetAtTime(0.0001, now, 0.08);
          window.setTimeout(() => { try { bus.disconnect(); } catch (error) { /* gone */ } }, 600);
        } catch (error) { /* gone */ }
      }
    }
  }

  /* ----------------------------------------------------------
     Sound field visualiser
     ---------------------------------------------------------- */

  class SoundField {
    constructor(canvas, options = {}) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: true });
      this.style = options.style || 'art';
      this.accent = options.accent || '#e8c79e';
      this.secondary = options.secondary || '#7fe3d2';
      this.bars = this.style === 'media' ? 72 : this.style === 'pop' ? 88 : 96;
      this.particles = [];
      this.raf = 0;
      this.time = 0;
      this.level = 0;
      this.bass = 0;
      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.last = 0;
      this.frameMs = 16;
      this.reduced = REDUCED;
      this.spectrum = new Uint8Array(this.bars);
      this.smooth = new Float32Array(this.bars);
      this.lowCount = Math.max(4, Math.round(this.bars * 0.22));
      this.buildParticles();
      this.resize();
      this.tick = this.tick.bind(this);
    }

    buildParticles() {
      const count = this.style === 'media' ? 90 : this.style === 'pop' ? 110 : 130;
      this.particles = Array.from({ length: count }, () => {
        const theta = Math.random() * TAU;
        const radius = 0.3 + Math.pow(Math.random(), 0.7) * 0.72;
        return {
          theta,
          radius,
          y: (Math.random() - 0.5) * 0.9,
          speed: 0.16 + Math.random() * 0.5,
          size: 0.5 + Math.random() * 1.6,
          phase: Math.random() * TAU
        };
      });
    }

    setAccent(accent, secondary) {
      if (accent) this.accent = accent;
      if (secondary) this.secondary = secondary;
    }

    resize() {
      const rect = this.canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const width = Math.max(1, Math.round(rect.width || this.canvas.clientWidth || 320));
      const height = Math.max(1, Math.round(rect.height || this.canvas.clientHeight || 200));
      this.width = width;
      this.height = height;
      this.dpr = dpr;
      this.canvas.width = Math.round(width * dpr);
      this.canvas.height = Math.round(height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    /** Feed raw analyser bytes (or a synthetic spectrum when unavailable). */
    analyse(analyser, data) {
      const count = analyser ? analyser.frequencyBinCount : 0;
      if (analyser && data) {
        analyser.getByteFrequencyData(data);
        // Resample the linear FFT into perceptually spaced bars.
        const usable = Math.max(8, Math.floor(count * 0.72));
        for (let i = 0; i < this.bars; i += 1) {
          const t = Math.pow(i / this.bars, 1.55);
          const idx = Math.min(usable - 1, Math.floor(t * usable));
          this.spectrum[i] = data[idx] || 0;
        }
      } else {
        const t = this.time;
        for (let i = 0; i < this.bars; i += 1) {
          const p = i / this.bars;
          const value = Math.sin(p * 14 + t * 1.6) * 0.5 + Math.sin(p * 31 - t * 2.3) * 0.3 + 0.55;
          this.spectrum[i] = clamp(value, 0, 1) * 120 + 24;
        }
      }

      let sum = 0;
      for (let i = 0; i < this.bars; i += 1) {
        const target = this.spectrum[i] / 255;
        this.smooth[i] += (target - this.smooth[i]) * 0.28;
        sum += this.smooth[i];
      }
      this.level = clamp(sum / this.bars, 0, 1);

      let low = 0;
      for (let i = 0; i < this.lowCount; i += 1) low += this.smooth[i];
      this.bass = clamp((low / this.lowCount) * 1.35, 0, 1);
    }

    start() {
      if (this.raf) return;
      this.last = performance.now();
      this.raf = requestAnimationFrame(this.tick);
    }

    stop() {
      if (!this.raf) return;
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }

    tick(now) {
      const dt = Math.min(48, now - this.last);
      this.last = now;
      this.time += dt / 1000;
      this.frameMs += (dt - this.frameMs) * 0.1;
      this.draw();
      this.raf = requestAnimationFrame(this.tick);
    }

    draw() {
      const ctx = this.ctx;
      const { width: w, height: h } = this;
      if (!w || !h) return;

      const cx = w / 2;
      const cy = h / 2;
      const unit = Math.min(w, h);
      const radius = unit * (0.25 + this.level * 0.045);
      const accent = this.accent;
      const secondary = this.secondary;

      ctx.clearRect(0, 0, w, h);

      // Ambient bloom behind the orb.
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 2.5);
      glow.addColorStop(0, hexA(accent, 0.22 + this.level * 0.2));
      glow.addColorStop(0.42, hexA(accent, 0.06));
      glow.addColorStop(1, hexA(accent, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Radial spectrum: mirrored, log-scaled bars hugging the orb.
      ctx.save();
      ctx.translate(cx, cy);
      const rotation = this.time * (this.style === 'pop' ? 0.28 : 0.12);
      ctx.rotate(rotation);
      const inner = radius * 1.16;
      for (let i = 0; i < this.bars; i += 1) {
        const angle = (i / this.bars) * TAU;
        const value = this.smooth[i];
        const length = 2 + value * unit * 0.17;
        const x1 = Math.cos(angle) * inner;
        const y1 = Math.sin(angle) * inner;
        const x2 = Math.cos(angle) * (inner + length);
        const y2 = Math.sin(angle) * (inner + length);
        const mix = value;
        ctx.strokeStyle = hexA(mix > 0.55 ? secondary : accent, 0.16 + mix * 0.75);
        ctx.lineWidth = Math.max(1, (unit / this.bars) * 0.42);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();

      // Particles in a thin spherical shell.
      const field = ctx;
      for (let i = 0; i < this.particles.length; i += 1) {
        const p = this.particles[i];
        const theta = p.theta + this.time * p.speed * (1 + this.bass * 1.6);
        const wobble = Math.sin(this.time * 1.4 + p.phase) * 0.08 * (1 + this.level * 2);
        const rr = radius * (p.radius + wobble);
        const x = cx + Math.cos(theta) * rr;
        const y = cy + Math.sin(theta) * rr * 0.86 + p.y * radius * 0.5;
        const depth = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(theta));
        field.fillStyle = hexA(i % 5 === 0 ? secondary : accent, 0.1 + depth * 0.4);
        field.beginPath();
        field.arc(x, y, p.size * (0.6 + depth * 1.1) * (1 + this.bass * 0.5), 0, TAU);
        field.fill();
      }

      // Core: a breathing disc with a fine orbit ring.
      ctx.beginPath();
      ctx.arc(cx, cy, radius * (0.62 + this.bass * 0.08), 0, TAU);
      const coreGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 0.7);
      coreGrad.addColorStop(0, hexA(secondary, 0.5 + this.level * 0.35));
      coreGrad.addColorStop(0.55, hexA(accent, 0.16));
      coreGrad.addColorStop(1, hexA(accent, 0));
      ctx.fillStyle = coreGrad;
      ctx.fill();

      ctx.strokeStyle = hexA(accent, 0.34);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * (0.96 + Math.sin(this.time * 0.9) * 0.02), 0, TAU);
      ctx.stroke();

      const orbitAng = this.time * 0.9;
      ctx.fillStyle = hexA(secondary, 0.9);
      ctx.beginPath();
      ctx.arc(cx + Math.cos(orbitAng) * radius * 0.96, cy + Math.sin(orbitAng) * radius * 0.96, 1.8 + this.bass * 2.4, 0, TAU);
      ctx.fill();

      // Baseline grid for the "signal" style worlds.
      if (this.style === 'media') {
        ctx.strokeStyle = hexA(accent, 0.06);
        ctx.lineWidth = 1;
        for (let y = 0; y < h; y += 14) {
          ctx.beginPath();
          ctx.moveTo(0, y + 0.5);
          ctx.lineTo(w, y + 0.5);
          ctx.stroke();
        }
      }
    }
  }

  function hexA(hex, alpha) {
    const value = String(hex || '#e8c79e').replace('#', '');
    const full = value.length === 3
      ? value.split('').map((c) => c + c).join('')
      : value.padEnd(6, '0').slice(0, 6);
    const r = parseInt(full.slice(0, 2), 16) || 232;
    const g = parseInt(full.slice(2, 4), 16) || 199;
    const b = parseInt(full.slice(4, 6), 16) || 158;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /* ----------------------------------------------------------
     Player
     ---------------------------------------------------------- */

  const player = {
    mounted: false,
    root: null,
    stage: null,
    tracks: [],
    planet: null,
    universe: null,
    index: 0,
    accent: '#e8c79e',
    el: null,
    ctx: null,
    analyser: null,
    gain: null,
    source: null,
    data: null,
    sketch: null,
    field: null,
    mode: 'idle',
    playing: false,
    loop: true,
    volume: 0.8,
    ui: {},
    timer: 0,
    levelTimer: 0,
    lastLevelPush: 0,
    fallbackWarned: false
  };

  const PLAY_ICON = '<span class="cabin__icon" aria-hidden="true"><i></i><i></i></span>';
  const PAUSE_ICON = '<span class="cabin__icon cabin__icon--pause" aria-hidden="true"><i></i><i></i></span>';

  function markup(track, options = {}) {
    const badge = track && track.real ? '實錄' : '即時生成';
    const badgeClass = track && track.real ? 'is-real' : 'is-synth';
    return `
      <div class="cabin" data-cabin data-world-audio data-cabin-style="${options.style || 'art'}">
        <div class="cabin__stage">
          <canvas class="cabin__viz" data-cabin-viz aria-hidden="true"></canvas>
          <span class="cabin__badge ${badgeClass}" data-cabin-badge>${badge}</span>
          <span class="cabin__status" data-audio-status>PLAY</span>
        </div>
        <div class="cabin__meta">
          <p class="cabin__title" data-track-title>${escapeHTML(track ? track.title : '曲目')}</p>
          <p class="cabin__sub" data-track-meta>${escapeHTML(track ? `${track.composer} · ${track.year}` : '')}</p>
        </div>
        <div class="cabin__scrub" data-cabin-scrub role="slider" tabindex="0"
             aria-label="播放進度" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
          <span class="cabin__scrub-rail"><span class="cabin__scrub-fill" data-cabin-fill></span></span>
          <span class="cabin__scrub-knob" data-cabin-knob></span>
        </div>
        <div class="cabin__row">
          <button class="cabin__play" data-cabin-play data-world-play type="button" aria-pressed="false" aria-label="播放">${PLAY_ICON}</button>
          <span class="cabin__times"><b data-cabin-cur>0:00</b><i>/</i><span data-cabin-dur>--:--</span></span>
          <button class="cabin__ghost" data-cabin-loop type="button" aria-pressed="true" aria-label="循環播放" title="循環播放">↻</button>
          <div class="cabin__vol">
            <button class="cabin__ghost" data-cabin-mute type="button" aria-label="靜音" title="靜音">◍</button>
            <input class="cabin__vol-range" data-cabin-vol type="range" min="0" max="1" step="0.01" value="0.8" aria-label="音量">
          </div>
        </div>
        <p class="cabin__foot" data-cabin-foot>${track && track.real ? '公有領域錄音 · 由 <b>Musica Universalis</b> 策展' : '原曲受版權保護 · 以即時生成的聲音示意呈現'}</p>
      </div>
    `;
  }

  function ensureContext() {
    if (player.ctx) return player.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      const ctx = new AC();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.72;
      const gain = ctx.createGain();
      gain.gain.value = player.volume;
      analyser.connect(gain);
      gain.connect(ctx.destination);
      player.ctx = ctx;
      player.analyser = analyser;
      player.gain = gain;
      player.data = new Uint8Array(analyser.frequencyBinCount);
      return ctx;
    } catch (error) {
      return null;
    }
  }

  function currentTrack() {
    return player.tracks[player.index] || null;
  }

  function setBadge(track) {
    const badge = player.ui.badge;
    if (!badge) return;
    const real = Boolean(track && track.real && player.mode === 'file');
    badge.textContent = real ? '實錄' : '即時生成';
    badge.classList.toggle('is-real', real);
    badge.classList.toggle('is-synth', !real);
  }

  function setFoot(track) {
    const foot = player.ui.foot;
    if (!foot) return;
    if (player.mode === 'file' && track && track.real) {
      const performer = track.performer ? `${escapeHTML(track.performer)}` : '公有領域演出';
      const licence = track.license ? ` · ${escapeHTML(track.license)}` : '';
      const source = track.source ? ` · ${escapeHTML(track.source)}` : '';
      foot.innerHTML = `${performer}${licence}${source}`;
    } else {
      foot.innerHTML = '原曲受版權保護 · 以即時生成的聲音示意呈現';
    }
  }

  function updateTransportUI() {
    const { play, status, cur, dur, fill, knob, scrub } = player.ui;
    if (play) {
      play.innerHTML = player.playing ? PAUSE_ICON : PLAY_ICON;
      play.setAttribute('aria-pressed', String(player.playing));
      play.setAttribute('aria-label', player.playing ? '暫停' : '播放');
      play.classList.toggle('is-playing', player.playing);
    }
    if (status) status.textContent = player.playing ? 'PLAYING' : (player.mode === 'error' ? 'ERROR' : 'PAUSE');
    const el = player.el;
    const duration = el && Number.isFinite(el.duration) ? el.duration : (player.mode === 'synth' ? null : NaN);
    const time = el ? el.currentTime : 0;
    if (cur) cur.textContent = formatTime(time);
    if (dur) dur.textContent = duration ? formatTime(duration) : (player.mode === 'synth' ? '∞' : '--:--');
    const progress = duration ? clamp(time / duration, 0, 1) : (player.mode === 'synth' ? ((player.time || 0) % 60) / 60 : 0);
    if (fill) fill.style.transform = `scaleX(${progress.toFixed(4)})`;
    if (knob) knob.style.left = `${(progress * 100).toFixed(2)}%`;
    if (scrub) scrub.setAttribute('aria-valuenow', String(Math.round(progress * 100)));
    player.progress = progress;
  }

  function tick() {
    if (!player.mounted) return;
    if (player.field) {
      const live = player.analyser && player.playing && player.mode !== 'error';
      player.field.analyse(live ? player.analyser : null, player.data);
      pushEnergy();
    }
    if (player.playing) updateTransportUI();
    player.raf = requestAnimationFrame(tick);
  }

  function pushEnergy() {
    const now = performance.now();
    if (now - player.lastLevelPush < 66) return;
    player.lastLevelPush = now;
    const root = player.root;
    if (!root) return;
    const level = player.field ? player.field.level : 0;
    const bass = player.field ? player.field.bass : 0;
    root.style.setProperty('--cosmos-level', level.toFixed(3));
    root.style.setProperty('--cosmos-bass', bass.toFixed(3));
    root.style.setProperty('--cosmos-glow', String(0.16 + level * 0.5));
  }

  function stopFile() {
    const el = player.el;
    if (!el) return;
    try {
      el.pause();
      el.removeAttribute('src');
      el.load();
    } catch (error) { /* noop */ }
    player.el = null;
    player.source = null;
  }

  function stopAll() {
    player.playing = false;
    stopFile();
    if (player.sketch) player.sketch.stop();
    player.mode = 'idle';
    updateTransportUI();
    setBadge(currentTrack());
    setFoot(currentTrack());
  }

  function synthStart(track) {
    const ctx = ensureContext();
    if (!ctx) return false;
    if (!player.sketch) player.sketch = new Sketch(ctx, player.analyser);
    player.mode = 'synth';
    if (ctx.state === 'suspended') ctx.resume();
    const seed = (player.universe || '').length + player.index + (track && track.title ? track.title.length : 0);
    const motif = track?.motif;
    player.sketch.start(seed, motif && {
      ...motif,
      root: motif.root + [0, 5, 7][player.index],
      tempo: motif.tempo * [1, 1.08, .92][player.index]
    });
    player.playing = true;
    updateTransportUI();
    setBadge(track);
    setFoot(track);
    return true;
  }

  function fileStart(track) {
    const ctx = ensureContext();
    const el = new Audio();
    el.crossOrigin = 'anonymous';
    el.preload = 'auto';
    el.loop = player.loop;
    el.volume = 1;
    el.src = track.src;
    player.el = el;
    player.mode = 'file';
    player.playing = true;

    if (ctx) {
      try {
        const source = ctx.createMediaElementSource(el);
        source.connect(player.analyser);
        player.source = source;
        if (ctx.state === 'suspended') ctx.resume();
      } catch (error) {
        // Tainted media (no CORS): play without analysis, fake the spectrum.
        player.source = null;
      }
    }

    const fail = () => {
      if (player.el !== el) return;
      stopFile();
      if (!player.fallbackWarned) {
        player.fallbackWarned = true;
        console.info('[CosmosAudio] recording unavailable, using the procedural sketch');
      }
      synthStart(track);
    };

    el.addEventListener('error', fail, { once: true });
    el.addEventListener('ended', () => {
      if (!player.loop) {
        player.playing = false;
        updateTransportUI();
      }
    });
    el.addEventListener('loadedmetadata', () => updateTransportUI());

    const promise = el.play();
    if (promise && typeof promise.catch === 'function') promise.catch(fail);

    updateTransportUI();
    setBadge(track);
    setFoot(track);
  }

  function play() {
    const track = currentTrack();
    if (!track) return;
    if (player.playing) return;
    if (player.mode === 'file' && player.el) {
      const ctx = ensureContext();
      if (ctx && ctx.state === 'suspended') ctx.resume();
      const promise = player.el.play();
      if (promise && promise.catch) promise.catch(() => synthStart(track));
      player.playing = true;
      updateTransportUI();
      return;
    }
    if (player.mode === 'synth') {
      synthStart(track);
      return;
    }
    if (track.src) fileStart(track);
    else synthStart(track);
  }

  function pause() {
    player.playing = false;
    if (player.mode === 'file' && player.el) {
      try { player.el.pause(); } catch (error) { /* noop */ }
    }
    if (player.sketch) player.sketch.stop();
    updateTransportUI();
  }

  function toggle() {
    if (player.playing) pause();
    else play();
  }

  function setTrack(index, options = {}) {
    const next = clamp(Number(index) || 0, 0, Math.max(0, player.tracks.length - 1));
    const changed = next !== player.index;
    player.index = next;
    const track = currentTrack();

    if (options.accent) {
      player.accent = options.accent;
      if (player.ui.cabin) player.ui.cabin.style.setProperty('--cabin-accent', player.accent);
      if (player.field) player.field.setAccent(player.accent, player.secondary);
    }

    if (player.ui.title) player.ui.title.textContent = track ? track.title : '曲目';
    if (player.ui.meta) {
      player.ui.meta.textContent = track ? `${track.composer} · ${track.year}` : '';
    }

    if (changed || options.force) {
      const wasPlaying = player.playing;
      stopAll();
      if (wasPlaying) play();
      else {
        // Pre-arm the right engine so the first press is instant.
        if (track && track.src) player.mode = 'file';
        updateTransportUI();
      }
    }
    setBadge(track);
    setFoot(track);
    updateTransportUI();
  }

  function seek(fraction) {
    const el = player.el;
    if (!Number.isFinite(fraction)) return;
    if (el && Number.isFinite(el.duration) && el.duration > 0) {
      el.currentTime = clamp(fraction, 0, 0.999) * el.duration;
      updateTransportUI();
    }
  }

  function bindScrub(scrub) {
    if (!scrub) return;
    let dragging = false;
    const apply = (event) => {
      const rect = scrub.getBoundingClientRect();
      seek((event.clientX - rect.left) / Math.max(1, rect.width));
    };
    scrub.addEventListener('pointerdown', (event) => {
      dragging = true;
      scrub.setPointerCapture?.(event.pointerId);
      apply(event);
    });
    scrub.addEventListener('pointermove', (event) => {
      if (dragging) apply(event);
    });
    const stop = () => { dragging = false; };
    scrub.addEventListener('pointerup', stop);
    scrub.addEventListener('pointercancel', stop);
    scrub.addEventListener('keydown', (event) => {
      const step = 0.05;
      const base = Number.isFinite(player.progress) ? player.progress : 0;
      if (event.key === 'ArrowRight') { seek(base + step); event.preventDefault(); }
      else if (event.key === 'ArrowLeft') { seek(base - step); event.preventDefault(); }
      else if (event.key === 'Home') { seek(0); event.preventDefault(); }
      else if (event.key === 'End') { seek(0.99); event.preventDefault(); }
      else if (event.key === ' ' || event.key === 'Enter') { toggle(); event.preventDefault(); }
    });
  }

  function mount(options = {}) {
    // Moving between the globe and its room must not restart the same recording.
    const keepAudio = player.mounted && currentTrack() === options.tracks?.[options.index || 0];
    unmount({ keepAudio });
    const root = options.root;
    if (!root) return;

    player.root = root;
    player.stage = options.stage || root;
    player.tracks = options.tracks || [];
    player.universe = options.universe || 'art';
    player.planet = options.planet || '';
    player.accent = options.accent || '#e8c79e';
    player.secondary = options.secondary || '#7fe3d2';
    player.style = options.style || 'art';
    player.index = options.index || 0;
    player.mounted = true;

    // Upgrade the placeholder player that the universe template rendered.
    const slot = $('[data-world-audio]', player.stage) || $('[data-world-audio]', root);
    const track = currentTrack();
    const holder = document.createElement('div');
    holder.innerHTML = markup(track, { style: player.style });
    const cabin = holder.firstElementChild;
    if (slot && slot !== cabin) slot.replaceWith(cabin);
    else if (cabin) player.stage.appendChild(cabin);

    const ui = player.ui;
    ui.cabin = $('[data-cabin]', root);
    ui.title = $('[data-track-title]', root);
    ui.meta = $('[data-track-meta]', root);
    ui.play = $('[data-cabin-play]', root);
    ui.status = $('[data-audio-status]', root);
    ui.badge = $('[data-cabin-badge]', root);
    ui.foot = $('[data-cabin-foot]', root);
    ui.cur = $('[data-cabin-cur]', root);
    ui.dur = $('[data-cabin-dur]', root);
    ui.fill = $('[data-cabin-fill]', root);
    ui.knob = $('[data-cabin-knob]', root);
    ui.scrub = $('[data-cabin-scrub]', root);
    ui.loop = $('[data-cabin-loop]', root);
    ui.vol = $('[data-cabin-vol]', root);
    ui.mute = $('[data-cabin-mute]', root);

    if (ui.cabin) {
      ui.cabin.style.setProperty('--cabin-accent', player.accent);
      ui.cabin.style.setProperty('--cabin-secondary', player.secondary);
    }

    if (ui.play) ui.play.addEventListener('click', toggle);

    if (ui.loop) {
      ui.loop.addEventListener('click', () => {
        player.loop = !player.loop;
        if (player.el) player.el.loop = player.loop;
        ui.loop.setAttribute('aria-pressed', String(player.loop));
        ui.loop.classList.toggle('is-off', !player.loop);
      });
    }

    if (ui.vol) {
      ui.vol.value = String(player.volume);
      ui.vol.addEventListener('input', () => {
        player.volume = Number(ui.vol.value);
        if (player.gain && player.ctx) {
          player.gain.gain.setTargetAtTime(player.volume, player.ctx.currentTime, 0.05);
        }
        if (player.el) player.el.volume = player.volume;
        ui.mute?.classList.toggle('is-off', player.volume < 0.02);
      });
    }

    if (ui.mute) {
      ui.mute.addEventListener('click', () => {
        const next = player.volume > 0.02 ? 0 : 0.8;
        player.volume = next;
        if (ui.vol) ui.vol.value = String(next);
        if (player.gain && player.ctx) {
          player.gain.gain.setTargetAtTime(next, player.ctx.currentTime, 0.05);
        }
        ui.mute.classList.toggle('is-off', next < 0.02);
      });
    }

    bindScrub(ui.scrub);

    const canvas = $('[data-cabin-viz]', root);
    if (canvas) {
      player.field = new SoundField(canvas, {
        accent: player.accent,
        secondary: player.secondary,
        style: player.style
      });
      const onResize = () => player.field?.resize();
      window.addEventListener('resize', onResize);
      player.field.start();
      player.resizeHandler = onResize;
    }

    if (!keepAudio && track && track.src) player.mode = 'file';
    setBadge(track);
    setFoot(track);
    updateTransportUI();
    pushEnergy();
    root.classList.add('has-cabin');

    if (player.raf) cancelAnimationFrame(player.raf);
    player.raf = requestAnimationFrame(tick);
  }

  function unmount(options = {}) {
    if (!options.keepAudio) {
      if (player.sketch) player.sketch.stop();
      stopFile();
      player.playing = false;
      player.mode = 'idle';
    }
    player.mounted = false;
    if (player.raf) {
      cancelAnimationFrame(player.raf);
      player.raf = 0;
    }
    if (player.field) {
      player.field.stop();
      if (player.resizeHandler) window.removeEventListener('resize', player.resizeHandler);
      player.resizeHandler = null;
      player.field = null;
    }
    if (player.root) {
      player.root.style.removeProperty('--cosmos-level');
      player.root.style.removeProperty('--cosmos-bass');
      player.root.style.removeProperty('--cosmos-glow');
      player.root.classList.remove('has-cabin');
    }
    player.ui = {};
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && player.playing) pause();
  });

  window.CosmosAudio = {
    attach,
    mount,
    unmount,
    setTrack,
    play,
    pause,
    toggle,
    get playing() { return player.playing; },
    get mounted() { return player.mounted; },
    get current() { return currentTrack(); },
    get state() { return player; },
    hasManifest: Boolean(MANIFEST)
  };
})();
