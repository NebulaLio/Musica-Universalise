import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { GLSL_NOISE as NOISE_GLSL } from './lib/glsl.js';
import { createPlanet, createCrystalMaterial } from './lib/planet.js';
import { createStarfield, createMotes, createAccretionDust, SparkSystem } from './lib/particles.js';
import { createShardField } from './lib/lattice.js';

/* ============================================================
   MUSICA UNIVERSALIS · SPATIAL NEXUS
   A real-time procedural spatial interface.

   Lighting model
     · one warm key sun (directional, 2K soft shadow map)
     · a cool counter-rim + hemisphere + ambient bounce
     · a PMREM environment sampled from a procedural gradient
     · every procedural planet is hand-lit in GLSL from the very
       same sun vector, so rings, atmospheres and shadows agree.

   Surface model
     · banded gas giant with a great storm and night lightning
     · lacquered vinyl pearl world with iridescent grooves
     · faceted signal crystal with internal veins
     · gold torus-knot artefact with anisotropic clearcoat

   Particles
     · two-population starfield (field + galactic band)
     · drifting foreground motes
     · differential-rotation accretion halo
     · pooled spark debris with real velocity
     · expanding shockwave rings on core detonation
   ============================================================ */

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const IS_TOUCH = window.matchMedia('(pointer: coarse)').matches;
const IS_MOBILE = window.matchMedia('(max-width: 760px)').matches;
const TAU = Math.PI * 2;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (current, target, lambda, dt) => lerp(current, target, 1 - Math.exp(-lambda * dt));
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const $ = (s, scope = document) => scope.querySelector(s);
const $$ = (s, scope = document) => [...scope.querySelectorAll(s)];

const SUN_DIR = new THREE.Vector3(0.82, 0.36, 0.44).normalize();
const CORE_TILT_X = 0.5;
const CORE_TILT_Z = -0.3;

const UNIVERSES = [
  {
    id: 'art',
    numeral: 'I',
    title: '藝術音樂',
    en: 'THE ART MUSIC GALAXY',
    href: 'classic.html',
    accent: '#e8c79e',
    accent2: '#b9a7ff',
    desc: '從中世紀的鐘樓，走到當代音樂的星空劇場。',
    kind: 'knot',
    desktop: [-2.5, 1.0, 0.15],
    mobile: [-1.64, 1.04, 0.05]
  },
  {
    id: 'pop',
    numeral: 'II',
    title: '流行宇宙',
    en: 'THE POP COSMOS',
    href: 'universe-2.html',
    accent: '#ff9fd6',
    accent2: '#ffd18a',
    desc: '跟著藍調、爵士與電子節拍，穿行七座不夜城。',
    kind: 'orb',
    desktop: [2.52, 0.3, -0.12],
    mobile: [1.64, 0.32, -0.08]
  },
  {
    id: 'media',
    numeral: 'III',
    title: '媒介宇宙',
    en: 'MEDIA COSMOS',
    href: 'universe-3.html',
    accent: '#7fe3d2',
    accent2: '#a6c8ff',
    desc: '從黑膠到網路，聽聲音如何穿越七種媒介。',
    kind: 'lattice',
    desktop: [-0.36, -2.22, 0.3],
    mobile: [-0.16, -2.12, 0.18]
  }
];

const CORE_INFO = {
  numeral: '00',
  title: '創聲星',
  en: 'BETWEEN TIDES',
  desc: '在創聲星上，把五個聲部編成自己的《潮汐之間》。'
};

/* ------------------------------------------------------------
   DOM
   ---------------------------------------------------------- */

const dom = {
  canvas: $('#nexusCanvas'),
  intro: $('#intro'),
  introTitle: $('#introTitle'),
  loadPercent: $('#loadPercent'),
  loadBar: $('#loadBar'),
  loadStatus: $('#loadStatus'),
  enterBtn: $('#enterBtn'),
  skipBtn: $('#skipBtn'),
  soundBtn: $('#soundBtn'),
  guideBtn: $('#guideBtn'),
  guide: $('#guide'),
  resetBtn: $('#resetBtn'),
  nodeLabels: $('#nodeLabels'),
  readout: $('#readout'),
  readoutNumeral: $('#readoutNumeral'),
  readoutEn: $('#readoutEn'),
  readoutTitle: $('#readoutTitle'),
  readoutDesc: $('#readoutDesc'),
  enterUniverse: $('#enterUniverse'),
  cursor: $('#cursor'),
  cursorLabel: $('#cursorLabel'),
  fps: $('#fps'),
  renderInfo: $('#renderInfo'),
  warpFlash: $('#warpFlash'),
  announcer: $('#statusAnnouncer')
};

const activePointers = new Map();
let pinchDistance = 0;

const state = {
  ready: false,
  entered: false,
  warping: false,
  pinching: false,
  pointer: new THREE.Vector2(),
  pointerSmooth: new THREE.Vector2(),
  pointerVelocity: 0,
  prevPointer: { x: 0, y: 0 },
  pointerMoved: false,
  dragging: false,
  dragMode: null,
  dragStart: { x: 0, y: 0 },
  dragLast: { x: 0, y: 0 },
  dragMoved: 0,
  pendingNode: null,
  hoverNode: null,
  hoverCore: false,
  coreHover: 0,
  targetYaw: 0,
  yaw: 0,
  targetPitch: 0.12,
  pitch: 0.12,
  targetDistance: IS_MOBILE ? 14.2 : 11.4,
  distance: 18.5,
  lastInteraction: 0,
  coreSpin: new THREE.Vector2(),
  coreRotation: new THREE.Vector2(),
  stretch: 0,
  stretchTarget: 0,
  explode: 0,
  shake: 0,
  audio: 0,
  enteredAt: 0,
  elapsed: 0,
  activeNode: null,
  startedAt: performance.now(),
  qualityReduced: false,
  cursor: { x: innerWidth / 2, y: innerHeight / 2, tx: innerWidth / 2, ty: innerHeight / 2, magnet: null },
  fps: 60,
  frameCount: 0,
  fpsTime: 0,
  qualityLevel: 0,
  softwareRenderer: false,
  lowFpsWindows: 0,
  // Adaptive-resolution controller
  renderScale: 1,
  frameMs: 16.7,
  frameMsSmooth: 16.7,
  interval: 1000 / 60,
  refreshRate: 60,
  qualityTier: 3,
  lastScaleChange: 0,
  shadowTick: 0,
  lastRenderAt: 0,
  paused: false,
  stats: { calls: 0, triangles: 0 }
};

const nodes = [];
const nodeLabels = [];
let renderer;
let scene;
let camera;
let composer;
let world;
let coreGroup;
let corePlanet;
let coreShards;
let coreHit;
let coreLight;
let keyLight;
let shockwaves = [];
let shockGroup;
let orbitFrame;
let bloomPass;
let finalPass;
let outputPass;
let audioEngine;
let glowTexture;
let flareTexture;
let starfield;
let motes;
let accretion;
let sparks;
let nebulaTarget;
let bakeScene;
let bakeCamera;
let bakeMesh;
let lastFrameTime = performance.now();

/* ------------------------------------------------------------
   Quality budget
   ------------------------------------------------------------
   The old pipeline rendered a full-screen fBm nebula every frame,
   plus full-resolution bokeh, bloom and an afterimage buffer at up
   to 1.8× DPR. On a 4K panel that is a dozen full-screen passes and
   roughly twenty simplex-noise evaluations per pixel, which pins the
   GPU at 100% for a scene that is mostly black.

   The budget below keeps the art direction but spends it where it
   can be seen: the nebula is baked once, bloom runs at half
   resolution, and the render scale adapts to hold 60 fps.
   ---------------------------------------------------------- */
const qs = new URLSearchParams(location.search);
const forcedQuality = (qs.get('quality') || '').toLowerCase();
// Returning from a universe reloads the page; skip the overture so the way
// home feels like a step back rather than a full reload.
const FAST_RETURN = qs.get('fast') === '1';
const SOFTWARE_HINTS = /swiftshader|llvmpipe|software|basic render/i;

const quality = {
  dprCap: IS_MOBILE ? 1.25 : 1.5,
  dpr: Math.min(window.devicePixelRatio || 1, IS_MOBILE ? 1.25 : 1.5),
  renderScale: 1,
  stars: IS_MOBILE ? 1700 : 4200,
  motes: IS_MOBILE ? 260 : 540,
  dust: IS_MOBILE ? 620 : 1500,
  shards: IS_MOBILE ? 30 : 60,
  shadows: !IS_MOBILE && !REDUCED,
  shadowMap: IS_MOBILE ? 512 : 1024,
  shadowBlur: IS_MOBILE ? 3 : 6,
  msaa: IS_MOBILE ? 0 : 2,
  bloomScale: 0.5,
  bloomStrength: 0.5,
  nebulaWidth: IS_MOBILE ? 1024 : 1536,
  // Runtime floor/ceiling for the adaptive resolution controller.
  minScale: IS_MOBILE ? 0.62 : 0.68,
  maxScale: 1,
};

if (forcedQuality === 'low' || forcedQuality === 'eco') {
  Object.assign(quality, {
    dpr: 1,
    dprCap: 1,
    renderScale: 0.75,
    stars: 1200,
    motes: 220,
    dust: 600,
    shards: 24,
    shadows: false,
    msaa: 0,
    bloomScale: 0.4,
    bloomStrength: 0.34,
    nebulaWidth: 768,
    minScale: 0.55,
    maxScale: 0.85
  });
} else if (forcedQuality === 'high') {
  Object.assign(quality, {
    dpr: Math.min(window.devicePixelRatio || 1, 2),
    dprCap: 2,
    stars: 5200,
    motes: 760,
    dust: 2000,
    shards: 80,
    shadows: true,
    shadowMap: 2048,
    shadowBlur: 8,
    msaa: 4,
    bloomScale: 0.55,
    nebulaWidth: 2048,
    minScale: 0.85
  });
}

quality.shadowsAvailable = quality.shadows;
state.renderScale = quality.renderScale;

const finalUniforms = {
  tDiffuse: { value: null },
  uTime: { value: 0 },
  uResolution: { value: new THREE.Vector2(innerWidth, innerHeight) },
  uPointer: { value: new THREE.Vector2() },
  uVelocity: { value: 0 },
  uWarp: { value: 0 },
  uShock: { value: 0 }
};

/* ------------------------------------------------------------
   Helpers
   ---------------------------------------------------------- */

function makeGlowTexture(size = 256) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.08, 'rgba(255,255,255,0.92)');
  g.addColorStop(0.24, 'rgba(255,255,255,0.27)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.055)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeFlareTexture(size = 512) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const center = size / 2;

  const halo = ctx.createRadialGradient(center, center, 0, center, center, center);
  halo.addColorStop(0, 'rgba(255,250,240,1)');
  halo.addColorStop(0.06, 'rgba(255,238,212,0.95)');
  halo.addColorStop(0.18, 'rgba(255,214,168,0.32)');
  halo.addColorStop(0.42, 'rgba(255,190,150,0.08)');
  halo.addColorStop(1, 'rgba(255,180,140,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 4; i += 1) {
    ctx.save();
    ctx.translate(center, center);
    ctx.rotate((i * Math.PI) / 2);
    const streak = ctx.createLinearGradient(0, -center, 0, center);
    streak.addColorStop(0, 'rgba(255,240,220,0)');
    streak.addColorStop(0.44, 'rgba(255,236,206,0.12)');
    streak.addColorStop(0.5, 'rgba(255,248,236,0.85)');
    streak.addColorStop(0.56, 'rgba(255,236,206,0.12)');
    streak.addColorStop(1, 'rgba(255,240,220,0)');
    ctx.fillStyle = streak;
    ctx.fillRect(-center, -1.3, size, 2.6);
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeEnvironmentTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const sky = ctx.createLinearGradient(0, 0, 0, 512);
  sky.addColorStop(0, '#05070b');
  sky.addColorStop(0.42, '#071018');
  sky.addColorStop(0.55, '#0a1b22');
  sky.addColorStop(0.72, '#060d13');
  sky.addColorStop(1, '#020306');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1024, 512);

  const sunU = ((Math.atan2(SUN_DIR.z, SUN_DIR.x) / TAU) + 0.5) % 1;
  const sunV = Math.acos(clamp(SUN_DIR.y, -1, 1)) / Math.PI;
  const sx = sunU * 1024;
  const sy = sunV * 512;

  const warm = ctx.createRadialGradient(sx, sy, 0, sx, sy, 190);
  warm.addColorStop(0, 'rgba(255,242,220,1)');
  warm.addColorStop(0.12, 'rgba(255,220,176,0.55)');
  warm.addColorStop(0.45, 'rgba(255,182,140,0.12)');
  warm.addColorStop(1, 'rgba(255,170,130,0)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, 1024, 512);

  const cool = ctx.createRadialGradient(760, 350, 0, 760, 350, 280);
  cool.addColorStop(0, 'rgba(60,190,190,0.28)');
  cool.addColorStop(0.5, 'rgba(30,100,120,0.08)');
  cool.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = cool;
  ctx.fillRect(0, 0, 1024, 512);

  const violet = ctx.createRadialGradient(260, 250, 0, 260, 250, 240);
  violet.addColorStop(0, 'rgba(120,90,200,0.16)');
  violet.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = violet;
  ctx.fillRect(0, 0, 1024, 512);

  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function makeSprite(color, opacity, scale) {
  const material = new THREE.SpriteMaterial({
    map: glowTexture,
    color,
    transparent: true,
    opacity,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const sprite = new THREE.Sprite(material);
  sprite.scale.set(scale, scale, 1);
  return sprite;
}

function setLoad(percent, text) {
  const p = clamp(Math.round(percent), 0, 100);
  if (dom.loadBar) dom.loadBar.style.width = `${p}%`;
  if (dom.loadPercent) dom.loadPercent.textContent = String(p).padStart(2, '0');
  if (text && dom.loadStatus) dom.loadStatus.textContent = text;
}

function announce(text) {
  if (!dom.announcer) return;
  dom.announcer.textContent = '';
  window.setTimeout(() => { dom.announcer.textContent = text; }, 30);
}

function frame() {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

/* ------------------------------------------------------------
   Renderer / scene / light rig
   ---------------------------------------------------------- */

function createRenderer() {
  renderer = new THREE.WebGLRenderer({
    canvas: dom.canvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
    stencil: false
  });
  renderer.setPixelRatio(quality.dpr * quality.renderScale);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = quality.shadows;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  // The shadow map is refreshed every other frame instead of every frame.
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.info.autoReset = false;

  scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x03060a, 0.011);

  camera = new THREE.PerspectiveCamera(IS_MOBILE ? 46 : 38, window.innerWidth / window.innerHeight, 0.1, 180);
  camera.position.set(0, 4.2, 18.5);
  camera.lookAt(0, 0, 0);

  world = new THREE.Group();
  scene.add(world);

  const ambient = new THREE.AmbientLight(0x1a2a33, 0.55);
  scene.add(ambient);

  const hemi = new THREE.HemisphereLight(0x3f7f88, 0x0a0712, 0.62);
  scene.add(hemi);

  keyLight = new THREE.DirectionalLight(0xffe0b6, 2.45);
  keyLight.position.copy(SUN_DIR).multiplyScalar(22);
  keyLight.castShadow = quality.shadows;
  if (quality.shadows) {
    keyLight.shadow.mapSize.set(quality.shadowMap, quality.shadowMap);
    const cam = keyLight.shadow.camera;
    cam.left = -8.5;
    cam.right = 8.5;
    cam.top = 8.5;
    cam.bottom = -8.5;
    cam.near = 2;
    cam.far = 48;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.03;
    keyLight.shadow.radius = 3;
    keyLight.shadow.blurSamples = quality.shadowBlur;
  }
  scene.add(keyLight);
  scene.add(keyLight.target);

  const rim = new THREE.DirectionalLight(0x8fb4ff, 1.15);
  rim.position.set(-7, 2.5, -8);
  scene.add(rim);

  const warmRim = new THREE.DirectionalLight(0xff9fd6, 0.4);
  warmRim.position.set(3, -4, -6);
  scene.add(warmRim);

  coreLight = new THREE.PointLight(0x8ff6e3, 2.2, 12, 2);
  coreLight.position.set(0, 0.1, 0.4);
  scene.add(coreLight);

  glowTexture = makeGlowTexture();
  flareTexture = makeFlareTexture();

  // Procedural PMREM environment: gives the metal artefact believable
  // reflections without loading a single external asset.
  try {
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTexture = makeEnvironmentTexture();
    const envTarget = pmrem.fromEquirectangular(envTexture);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.85;
    envTexture.dispose();
    pmrem.dispose();
  } catch (error) {
    /* environment is a bonus, never a blocker */
  }
}

/* ------------------------------------------------------------
   Background nebula
   ---------------------------------------------------------- */

function createBackground() {
  /* The nebula is baked once into an equirectangular texture during the
     loading sequence. Rendering four fBm fields and a ridged field per
     pixel, every frame, at full resolution was by far the most expensive
     thing in the scene; a single texture fetch looks identical and is
     effectively free. The sky still moves: the dome drifts a fraction of
     a degree per second, which is what the eye reads as parallax while
     orbiting. */
  const width = Math.min(2048, Math.max(512, quality.nebulaWidth));
  const height = Math.round(width / 2);

  nebulaTarget = new THREE.WebGLRenderTarget(width, height, {
    depthBuffer: false,
    stencilBuffer: false,
    generateMipmaps: false,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    type: THREE.UnsignedByteType
  });
  nebulaTarget.texture.colorSpace = THREE.LinearSRGBColorSpace;

  const bakeMaterial = new THREE.ShaderMaterial({
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: SUN_DIR.clone() }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      ${NOISE_GLSL}
      uniform vec3 uSunDir;
      varying vec2 vUv;
      void main() {
        // Equirectangular direction: u wraps longitude, v runs south to north.
        float lon = (vUv.x - 0.5) * 6.28318530718;
        float lat = (vUv.y - 0.5) * 3.14159265359;
        vec3 d = normalize(vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon)));

        float n = fbm3(d * 2.0);
        float g = fbm3(d * 4.4 + vec3(19.0, 0.0, 7.0));
        float h = fbm3(d * 1.35 + vec3(3.0, 8.0, -4.0));
        float dust = ridged(d * 3.1);

        vec3 base = vec3(0.004, 0.007, 0.012);
        vec3 teal = vec3(0.012, 0.058, 0.068);
        vec3 violet = vec3(0.038, 0.022, 0.072);
        vec3 gold = vec3(0.10, 0.055, 0.022);
        vec3 col = base;
        col = mix(col, teal, smoothstep(-0.2, 0.82, n) * 0.86);
        col = mix(col, violet, smoothstep(0.0, 0.88, g) * 0.38);
        col = mix(col, gold, smoothstep(0.36, 0.92, h) * 0.18);
        col *= 0.82 + dust * 0.28;

        float sun = max(dot(d, normalize(uSunDir)), 0.0);
        col += vec3(0.26, 0.15, 0.07) * pow(sun, 22.0) * 1.1;
        col += vec3(0.05, 0.11, 0.12) * pow(sun, 4.0) * 0.09;

        // Two soft haze lobes, previously separate full-screen sprites.
        col += vec3(0.007, 0.030, 0.027) * pow(max(0.0, dot(d, normalize(vec3(-0.24, 0.08, -0.96)))), 9.0);
        col += vec3(0.030, 0.008, 0.021) * pow(max(0.0, dot(d, normalize(vec3(0.42, -0.22, -0.88)))), 11.0);

        float edge = smoothstep(1.02, 0.1, length(d.xy));
        col *= 0.7 + edge * 0.3;

        // Dither kills the 8-bit banding a baked gradient would otherwise show.
        float n1 = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        col += (n1 - 0.5) / 255.0;

        gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
      }
    `
  });

  bakeScene = new THREE.Scene();
  bakeCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  bakeMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bakeMaterial);
  bakeMesh.frustumCulled = false;
  bakeScene.add(bakeMesh);

  const material = new THREE.MeshBasicMaterial({
    map: nebulaTarget.texture,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    toneMapped: false
  });

  const background = new THREE.Mesh(new THREE.SphereGeometry(70, 48, 28), material);
  background.frustumCulled = false;
  background.renderOrder = -10;
  background.userData.kind = 'sky';
  scene.add(background);

  state.sky = background;
}

function bakeNebula() {
  if (!nebulaTarget || !bakeScene || !renderer) return;
  const previousTarget = renderer.getRenderTarget();
  const previousTone = renderer.toneMapping;
  const previousXr = renderer.xr.enabled;
  renderer.xr.enabled = false;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setRenderTarget(nebulaTarget);
  renderer.clear(true, false, false);
  renderer.render(bakeScene, bakeCamera);
  renderer.setRenderTarget(previousTarget);
  renderer.toneMapping = previousTone;
  renderer.xr.enabled = previousXr;

  // The bake quad is only needed once.
  bakeMesh.geometry.dispose();
  bakeMesh.material.dispose();
  bakeScene.remove(bakeMesh);
  bakeScene = null;
  bakeMesh = null;
}

/* ------------------------------------------------------------
   Core: gas giant + plate lattice + rings + debris
   ---------------------------------------------------------- */

function createCore() {
  coreGroup = new THREE.Group();
  coreGroup.rotation.order = 'YXZ';
  world.add(coreGroup);

  corePlanet = createPlanet({
    kind: 'gas',
    radius: 1.22,
    seed: 0.74,
    low: IS_MOBILE,
    palette: {
      a: 0x03151c,
      b: 0x33958f,
      c: 0xd8b372,
      d: 0xb5552f,
      rim: 0x7ff0dd,
      atmo: 0x5fe6d8
    },
    sunIntensity: 2.0,
    ambient: 0x081820,
    atmosphere: { color: 0x5fe6d8, intensity: 1.25, power: 3.0, scale: 1.045 },
    rings: {
      inner: 1.6,
      outer: 1.98,
      colorA: 0xe8c79e,
      colorB: 0x9fe8dc,
      opacity: 0.58,
      seed: 1.37,
      secondary: false
    }
  });
  coreGroup.add(corePlanet.group);

  // Faint geodesic seam lines keep the shell readable when plates spread.
  const seam = new THREE.LineSegments(
    new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.47, 1)),
    new THREE.LineBasicMaterial({
      color: 0x8ff6e3,
      transparent: true,
      opacity: 0.075,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  coreGroup.add(seam);
  coreGroup.userData.seam = seam;

  coreShards = createShardField({
    count: quality.shards,
    low: IS_MOBILE,
    palette: [0xe8c79e, 0x8ff6e3, 0xb9a7ff]
  });
  coreGroup.add(coreShards.mesh);

  const halo = makeSprite(0x7fe3d2, 0.15, 5.4);
  halo.position.z = -0.5;
  coreGroup.add(halo);

  const goldHalo = makeSprite(0xe8c79e, 0.075, 7.4);
  goldHalo.position.z = -1.4;
  coreGroup.add(goldHalo);

  coreGroup.userData.halo = halo;
  coreGroup.userData.goldHalo = goldHalo;

  createAtmosphereShafts();

  // Three expanding shock rings, driven by the explosion envelope.
  shockGroup = new THREE.Group();
  coreGroup.add(shockGroup);
  const ringConfigs = [
    { color: 0xb8fff4, tilt: [Math.PI / 2, 0, 0], opacity: 0.55 },
    { color: 0xe8c79e, tilt: [Math.PI / 2.6, 0.5, 0], opacity: 0.35 },
    { color: 0xb9a7ff, tilt: [Math.PI / 1.7, -0.4, 0.8], opacity: 0.28 }
  ];
  for (const config of ringConfigs) {
    const material = new THREE.MeshBasicMaterial({
      color: config.color,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.965, 1.0, 160), material);
    mesh.rotation.set(config.tilt[0], config.tilt[1], config.tilt[2]);
    mesh.renderOrder = 6;
    mesh.userData.opacity = config.opacity;
    shockGroup.add(mesh);
    shockwaves.push(mesh);
  }

  const flash = makeSprite(0xfff4de, 0, 2.2);
  flash.renderOrder = 7;
  coreGroup.add(flash);
  coreGroup.userData.flash = flash;

  // Dashed orbital frame — echoes the interface's line language.
  orbitFrame = new THREE.Group();
  const frameConfigs = [
    { radius: 3.55, tilt: [1.24, 0.2, 0.16], opacity: 0.14 }
  ];
  for (const config of frameConfigs) {
    const points = [];
    const segments = 220;
    for (let i = 0; i <= segments; i += 1) {
      const a = (i / segments) * TAU;
      points.push(new THREE.Vector3(Math.cos(a) * config.radius, Math.sin(a) * config.radius, 0));
    }
    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const material = new THREE.LineDashedMaterial({
      color: 0x9fe8dd,
      transparent: true,
      opacity: config.opacity,
      dashSize: 0.09,
      gapSize: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const line = new THREE.Line(geometry, material);
    line.computeLineDistances();
    line.rotation.set(config.tilt[0], config.tilt[1], config.tilt[2]);
    orbitFrame.add(line);
  }
  world.add(orbitFrame);

  coreHit = new THREE.Mesh(
    new THREE.SphereGeometry(1.95, 18, 14),
    new THREE.MeshBasicMaterial({ visible: false, depthWrite: false })
  );
  coreHit.userData.kind = 'core';
  coreGroup.add(coreHit);
}

function createAtmosphereShafts() {
  const shaftMaterial = (color, opacity) => new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uOpacity: { value: opacity },
      uTime: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float edge = smoothstep(0.5, 0.04, abs(vUv.x - 0.5));
        float fade = smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
        float grain = 0.68 + 0.32 * sin(vUv.y * 38.0 + uTime * 0.35 + vUv.x * 9.0);
        gl_FragColor = vec4(uColor, edge * fade * grain * uOpacity);
      }
    `
  });

  const configs = [
    { color: 0x7fe3d2, opacity: 0.05, width: 2.6, height: 10.5, x: 0, y: 0.4, z: -1.6, rot: 0.08 },
    { color: 0xe8c79e, opacity: 0.024, width: 1.4, height: 8.5, x: -0.5, y: 0.5, z: -1.8, rot: -0.42 }
  ];

  coreGroup.userData.shafts = [];
  for (const config of configs) {
    const material = shaftMaterial(config.color, config.opacity);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(config.width, config.height), material);
    mesh.position.set(config.x, config.y, config.z);
    mesh.rotation.z = config.rot;
    mesh.renderOrder = 0;
    coreGroup.add(mesh);
    coreGroup.userData.shafts.push(material);
  }
}

/* ------------------------------------------------------------
   Universe nodes
   ---------------------------------------------------------- */

function createNodeGeometry(node) {
  const group = new THREE.Group();
  const accent = new THREE.Color(node.accent);
  const accent2 = new THREE.Color(node.accent2);
  let planet = null;

  if (node.kind === 'knot') {
    const material = new THREE.MeshPhysicalMaterial({
      color: 0x8f6f3a,
      metalness: 0.86,
      roughness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
      anisotropy: 0.7,
      anisotropyRotation: 0.35,
      iridescence: 0.65,
      iridescenceIOR: 1.35,
      iridescenceThicknessMinimum: 110,
      iridescenceThicknessMaximum: 520,
      emissive: 0x2b1a08,
      emissiveIntensity: 0.06,
      envMapIntensity: 0.55
    });
    const mesh = new THREE.Mesh(new THREE.TorusKnotGeometry(0.43, 0.115, 220, 28, 2, 3), material);
    mesh.rotation.x = 0.45;
    mesh.castShadow = quality.shadows;
    group.add(mesh);

    const wire = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.54, 0.15, 120, 10, 2, 3),
      new THREE.MeshBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.06,
        wireframe: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    wire.rotation.x = 0.45;
    group.add(wire);

    group.userData.main = mesh;
    group.userData.wire = wire;
  } else if (node.kind === 'orb') {
    planet = createPlanet({
      kind: 'pearl',
      radius: 0.56,
      seed: 4.2,
      low: IS_MOBILE,
      palette: {
        a: 0x170818,
        b: 0xc94e93,
        c: 0xffc97a,
        d: 0x7fe8ff,
        rim: 0xffa8d8,
        atmo: 0xff9fd6
      },
      sunIntensity: 1.8,
      ambient: 0x13081a,
      atmosphere: { color: 0xff9fd6, intensity: 0.9, power: 3.8, scale: 1.05 },
      rings: {
        inner: 0.74,
        outer: 1.06,
        colorA: 0xffd18a,
        colorB: 0xffb6de,
        opacity: 0.85,
        seed: 3.1
      }
    });
    group.add(planet.group);
    group.userData.main = planet.mesh;
    group.userData.planet = planet;
  } else {
    const material = createCrystalMaterial({
      a: 0x021412,
      b: 0x2f9a92,
      c: 0xb6fff2
    });
    let crystalGeometry = new THREE.IcosahedronGeometry(0.6, 0);
    if (crystalGeometry.index) {
      const flat = crystalGeometry.toNonIndexed();
      crystalGeometry.dispose();
      crystalGeometry = flat;
    }
    crystalGeometry.computeVertexNormals();
    const mesh = new THREE.Mesh(crystalGeometry, material);
    mesh.castShadow = quality.shadows;
    group.add(mesh);

    const coreGlow = makeSprite(0x8ff6e3, 0.28, 1.35);
    coreGlow.position.z = -0.1;
    group.userData.coreGlow = coreGlow;
    group.add(coreGlow);

    const facetEdges = new THREE.LineSegments(
      new THREE.EdgesGeometry(crystalGeometry),
      new THREE.LineBasicMaterial({
        color: 0xaefcf0,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    facetEdges.scale.setScalar(1.003);
    group.add(facetEdges);
    group.userData.facetEdges = facetEdges;

    const cage = new THREE.LineSegments(
      new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(0.92, 1)),
      new THREE.LineBasicMaterial({
        color: accent,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    group.add(cage);

    const inner = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.29, 0),
      new THREE.MeshBasicMaterial({
        color: accent2,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    group.add(inner);

    group.userData.main = mesh;
    group.userData.wire = cage;
    group.userData.inner = inner;
    group.userData.crystal = material;
  }

  const glow = makeSprite(accent, 0.1, 2.1);
  glow.position.z = -0.55;
  group.add(glow);

  const ringGlow = makeSprite(accent2, 0.05, 1.3);
  ringGlow.position.z = -0.35;
  group.add(ringGlow);

  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(node.kind === 'orb' ? 1.08 : 0.94, 18, 14),
    new THREE.MeshBasicMaterial({ visible: false, depthWrite: false })
  );
  hit.userData.kind = 'node';
  hit.userData.nodeId = node.id;
  group.add(hit);

  const light = new THREE.PointLight(accent, 1.2, 5.6, 2);
  light.position.set(0, 0.2, 1.0);
  group.add(light);

  group.userData.node = node;
  group.userData.hit = hit;
  group.userData.glow = glow;
  group.userData.ringGlow = ringGlow;
  group.userData.light = light;
  group.userData.phase = Math.random() * TAU;
  group.userData.hover = 0;
  group.userData.baseScale = 1;
  group.scale.setScalar(0.86);
  group.position.set(0, 0, 0);
  return group;
}

function createNodes() {
  for (const data of UNIVERSES) {
    const group = createNodeGeometry(data);
    world.add(group);
    nodes.push({
      data,
      group,
      label: null,
      line: null,
      packets: [],
      curve: null,
      planet: group.userData.planet || null
    });
  }
}

function createConnections() {
  for (const node of nodes) {
    const accent = new THREE.Color(node.data.accent);
    const count = 40;
    const positions = new Float32Array(count * 3);
    const progress = new Float32Array(count);
    for (let i = 0; i < count; i += 1) progress[i] = i / (count - 1);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('aT', new THREE.BufferAttribute(progress, 1));

    const uniforms = {
      uTime: { value: 0 },
      uColor: { value: accent },
      uOpacity: { value: 0.6 }
    };

    const material = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: `
        attribute float aT;
        varying float vT;
        void main() {
          vT = aT;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uTime;
        uniform float uOpacity;
        varying float vT;
        void main() {
          float fade = smoothstep(0.0, 0.1, vT) * smoothstep(1.0, 0.78, vT);
          float packet = pow(0.5 + 0.5 * sin((vT * 6.0 - uTime * 0.85) * 6.28318), 12.0);
          float grain = 0.55 + 0.45 * sin(vT * 90.0 - uTime * 5.0);
          float alpha = (0.1 + packet * 0.62) * fade * uOpacity * grain;
          gl_FragColor = vec4(uColor * (0.65 + packet * 1.2), alpha);
        }
      `
    });

    const line = new THREE.Line(geometry, material);
    line.frustumCulled = false;
    world.add(line);

    const packets = [];
    for (let p = 0; p < 2; p += 1) {
      const sprite = makeSprite(node.data.accent, 0.85, 0.28);
      sprite.material.depthTest = false;
      sprite.renderOrder = 4;
      world.add(sprite);
      packets.push({ sprite, offset: p * 0.5 + Math.random() * 0.2, speed: 0.11 + p * 0.045 });
    }

    node.line = line;
    node.lineUniforms = uniforms;
    node.packets = packets;
  }
}

/* ------------------------------------------------------------
   Post-processing
   ---------------------------------------------------------- */

const FinalShader = {
  uniforms: finalUniforms,
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform vec2 uPointer;
    uniform float uTime;
    uniform float uVelocity;
    uniform float uWarp;
    uniform float uShock;
    varying vec2 vUv;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    void main() {
      vec2 uv = vUv;
      vec2 p = uv - 0.5;
      float r2 = dot(p, p);
      float r = sqrt(r2);

      float radial = (0.008 + uWarp * 0.07 + uShock * 0.026) * r2;
      float ripple = sin(r * 44.0 - uTime * 10.0) * uShock * 0.012;
      uv = 0.5 + p * (1.0 + radial + ripple);

      vec2 dir = normalize(uPointer + vec2(0.0001, 0.0001));
      float ca = (0.00038 + uWarp * 0.006 + uVelocity * 0.0008 + uShock * 0.0022) * (0.3 + r2);

      vec3 col;
      col.r = texture2D(tDiffuse, uv + dir * ca).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - dir * ca).b;

      if (uWarp > 0.01) {
        vec3 smear = vec3(0.0);
        for (int i = 1; i < 4; i++) {
          float f = float(i) / 3.0;
          smear += texture2D(tDiffuse, uv - dir * uWarp * 0.09 * f).rgb;
        }
        col = mix(col, col * 0.4 + smear * 0.3, clamp(uWarp * 1.5, 0.0, 0.75));
      }

      col = pow(max(col, vec3(0.0)), vec3(0.95, 0.99, 1.03));
      col += vec3(0.005, 0.013, 0.015) * (1.0 - smoothstep(0.0, 0.22, col));

      float vig = smoothstep(1.08, 0.16, r);
      col *= mix(0.42, 1.0, vig);

      float n = hash(uv * uResolution + fract(uTime) * 137.0);
      col += (n - 0.5) * 0.009;
      col *= 1.0 - 0.016 * sin(uv.y * uResolution.y * 3.14159);

      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }
  `
};

function createPost() {
  composer = new EffectComposer(renderer);
  composer.setPixelRatio(quality.dpr * state.renderScale);
  if (renderer.capabilities.isWebGL2 && quality.msaa > 0) {
    composer.renderTarget1.samples = quality.msaa;
    composer.renderTarget2.samples = quality.msaa;
  }

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  /* Bloom at half resolution: the pass is a five-level mip chain, so
     halving its working resolution removes three quarters of its cost
     and is invisible on a soft additive glow. */
  bloomPass = new UnrealBloomPass(
    new THREE.Vector2(
      Math.max(320, Math.round(window.innerWidth * quality.bloomScale)),
      Math.max(180, Math.round(window.innerHeight * quality.bloomScale))
    ),
    quality.bloomStrength,
    0.6,
    1.62
  );
  composer.addPass(bloomPass);

  finalPass = new ShaderPass(FinalShader);
  finalPass.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
  composer.addPass(finalPass);

  outputPass = new OutputPass();
  composer.addPass(outputPass);
}

/* ------------------------------------------------------------
   Labels / readout
   ---------------------------------------------------------- */

function buildNodeLabels() {
  for (const node of nodes) {
    const label = document.createElement('button');
    label.type = 'button';
    label.className = 'node-label';
    label.dataset.node = node.data.id;
    label.dataset.magnetic = '';
    label.dataset.cursorLabel = `ENTER · ${node.data.title}`;
    label.style.setProperty('--node-accent', node.data.accent);
    label.setAttribute('aria-label', `進入宇宙 ${node.data.numeral}，${node.data.title}`);
    label.innerHTML = `
      <span class="node-label__num">宇宙 ${node.data.numeral}</span>
      <span class="node-label__title">${node.data.title}</span>
      <span class="node-label__en">${node.data.en}</span>
      <span class="node-label__arrow" aria-hidden="true">↗</span>
    `;
    label.addEventListener('pointerenter', () => setHoverNode(node, true));
    label.addEventListener('pointerleave', () => { if (state.activeNode === node) setHoverNode(null); });
    label.addEventListener('focus', () => setHoverNode(node, true));
    label.addEventListener('blur', () => { if (state.activeNode === node) setHoverNode(null); });
    label.addEventListener('click', (event) => {
      event.preventDefault();
      warpToNode(node);
    });
    dom.nodeLabels.appendChild(label);
    node.label = label;
    nodeLabels.push(label);
  }
}

function setHoverNode(node, fromLabel = false) {
  if (state.warping) return;
  if (state.activeNode === node) {
    if (fromLabel) updateReadout(node);
    return;
  }
  if (state.activeNode) {
    state.activeNode.group.userData.hoverTarget = 0;
    state.activeNode.label?.classList.remove('is-active');
  }
  state.activeNode = node;
  if (node) {
    node.group.userData.hoverTarget = 1;
    node.label?.classList.add('is-active');
    updateReadout(node);
    dom.cursor.classList.add('is-hovering');
    dom.cursorLabel.textContent = `ENTER · ${node.data.title}`;
  } else {
    updateReadout(null);
    dom.cursor.classList.remove('is-hovering');
    dom.cursorLabel.textContent = '';
  }
}

function updateReadout(node) {
  const data = node ? node.data : CORE_INFO;
  dom.readoutNumeral.textContent = data.numeral;
  dom.readoutEn.textContent = data.en;
  dom.readoutTitle.textContent = data.title;
  dom.readoutDesc.textContent = data.desc;
  if (node) {
    dom.readout.style.setProperty('--readout-accent', node.data.accent);
    dom.readout.style.borderLeftColor = node.data.accent;
    dom.enterUniverse.href = node.data.href;
    dom.enterUniverse.classList.remove('is-hidden');
    dom.enterUniverse.querySelector('span').textContent = 'ENTER UNIVERSE';
  } else {
    dom.readout.style.borderLeftColor = 'rgba(231, 237, 238, 0.16)';
    dom.enterUniverse.href = 'classic.html';
    dom.enterUniverse.classList.add('is-hidden');
  }
}

/* ------------------------------------------------------------
   Camera / controls
   ---------------------------------------------------------- */

const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();

function layoutNodesForViewport(width) {
  const portrait = width / innerHeight < .96;
  const span = (IS_MOBILE ? 14.2 : 11.4)*Math.tan(camera.fov*Math.PI/360)*2;
  const ratio = span / 7.85;
  const edge = span * width / innerHeight;
  const margin = portrait ? .25 : .294;
  for (const node of nodes) {
    const pos = node.data.id === 'media' ? [0, -.278, .16] :
      [node.data.id === 'art' ? -margin : margin, portrait ? .194 : .048, 0];
    const arr=[edge*pos[0], span*pos[1], pos[2]];
    node.group.userData.factor=ratio*(portrait ? .64 : Math.min(1,width/innerHeight*.82));
    if(node.data.id==='media')node.group.userData.factor=ratio*(portrait ? .60 : .73);
    if (!node.group.userData.basePosition) node.group.userData.basePosition = new THREE.Vector3();
    node.group.userData.basePosition.set(arr[0], arr[1], arr[2]);
  }
  if (coreGroup) coreGroup.scale.setScalar(ratio*(portrait ? .67 : .89));
  if (world) world.scale.setScalar(1);
}

function applyPointer(event) {
  state.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  state.pointer.y = -(event.clientY / window.innerHeight) * 2 + 1;
  pointerNdc.copy(state.pointer);
}

function getRayHits() {
  raycaster.setFromCamera(state.pointer, camera);
  const objects = [coreHit, ...nodes.map((node) => node.group.userData.hit)];
  return raycaster.intersectObjects(objects, false);
}

function updateHoverFromRay() {
  if (!state.entered || state.warping || state.dragging) return;
  const hits = getRayHits();
  if (!hits.length) {
    state.hoverCore = false;
    setHoverNode(null);
    return;
  }
  const hit = hits[0].object;
  if (hit.userData.kind === 'node') {
    const node = nodes.find((n) => n.data.id === hit.userData.nodeId);
    state.hoverCore = false;
    setHoverNode(node || null);
  } else if (hit.userData.kind === 'core') {
    state.hoverCore = true;
    setHoverNode(null);
    dom.cursor.classList.add('is-hovering');
    dom.cursorLabel.textContent = '創聲星 · 進入混音室';
  }
}

function onPointerMove(event) {
  if (activePointers.has(event.pointerId)) {
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (activePointers.size >= 2) {
      const points = [...activePointers.values()];
      const nextDistance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      if (pinchDistance > 0) {
        state.targetDistance = clamp(state.targetDistance * (pinchDistance / nextDistance), IS_MOBILE ? 8.2 : 4.8, 31);
      }
      pinchDistance = nextDistance;
      state.pinching = true;
      state.dragging = false;
      state.lastInteraction = state.elapsed;
      return;
    }
  }

  const dx = event.clientX - state.prevPointer.x;
  const dy = event.clientY - state.prevPointer.y;
  state.prevPointer.x = event.clientX;
  state.prevPointer.y = event.clientY;
  state.pointerVelocity = clamp(Math.hypot(dx, dy) / 18, 0, 1.8);
  applyPointer(event);

  state.cursor.tx = event.clientX;
  state.cursor.ty = event.clientY;
  dom.cursor.classList.remove('is-idle');

  if (state.pinching) return;
  if (state.dragging) {
    state.pointerMoved = true;
    state.dragMoved += Math.hypot(dx, dy);
    if (state.dragMode === 'orbit') {
      state.targetYaw -= dx * 0.0034;
      state.targetPitch = clamp(state.targetPitch + dy * 0.0026, -0.65, 0.62);
    } else if (state.dragMode === 'core') {
      state.coreSpin.y += dx * 0.006;
      state.coreSpin.x += dy * 0.0045;
      if (event.shiftKey) {
        state.stretchTarget = clamp(state.stretchTarget - dy * 0.004, -0.42, 0.52);
      }
    }
    state.lastInteraction = state.elapsed;
  } else if (state.entered) {
    updateHoverFromRay();
  }

  const magnetic = event.target.closest('[data-magnetic]');
  if (magnetic !== state.cursor.magnet) {
    if (state.cursor.magnet) {
      state.cursor.magnet.style.setProperty('--mag-x', '0px');
      state.cursor.magnet.style.setProperty('--mag-y', '0px');
    }
    state.cursor.magnet = magnetic;
  }
  if (magnetic) {
    const rect = magnetic.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    magnetic.style.setProperty('--mag-x', `${(event.clientX - cx) * 0.16}px`);
    magnetic.style.setProperty('--mag-y', `${(event.clientY - cy) * 0.16}px`);
    dom.cursor.classList.add('is-hovering');
    if (magnetic.dataset.cursorLabel) dom.cursorLabel.textContent = magnetic.dataset.cursorLabel;
  } else if (!state.hoverCore) {
    dom.cursor.classList.remove('is-hovering');
    dom.cursorLabel.textContent = '';
  }
}

function onPointerDown(event) {
  if (!state.entered || state.warping) return;
  if (event.button !== undefined && event.button !== 0) return;
  activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (event.pointerType === 'touch' && activePointers.size >= 2) {
    const points = [...activePointers.values()];
    pinchDistance = Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
    state.pinching = true;
    state.dragging = false;
    return;
  }
  if (event.target !== dom.canvas) return;
  applyPointer(event);
  state.prevPointer.x = event.clientX;
  state.prevPointer.y = event.clientY;
  const hits = getRayHits();
  state.dragging = true;
  state.dragMoved = 0;
  state.pointerMoved = false;
  state.dragLast.x = event.clientX;
  state.dragLast.y = event.clientY;
  state.pendingNode = null;
  dom.canvas.setPointerCapture?.(event.pointerId);

  if (hits.length) {
    const hit = hits[0].object;
    if (hit.userData.kind === 'node') {
      const node = nodes.find((n) => n.data.id === hit.userData.nodeId);
      state.pendingNode = node;
      state.dragMode = 'orbit';
    } else if (hit.userData.kind === 'core') {
      state.dragMode = 'core';
      dom.canvas.classList.add('is-core-drag');
    } else {
      state.dragMode = 'orbit';
    }
  } else {
    state.dragMode = 'orbit';
  }
  dom.cursor.classList.add('is-down');
  state.lastInteraction = state.elapsed;
}

let coreClick;
function onPointerUp(event) {
  activePointers.delete(event.pointerId);
  if (activePointers.size < 2) {
    state.pinching = false;
    pinchDistance = 0;
  }
  if (!state.dragging) return;
  const wasCore = state.dragMode === 'core';
  const pending = state.pendingNode;
  const moved = state.dragMoved;
  state.dragging = false;
  state.dragMode = null;
  state.pendingNode = null;
  dom.canvas.classList.remove('is-core-drag');
  dom.cursor.classList.remove('is-down');
  state.lastInteraction = state.elapsed;

  if (event.type === 'pointerup' && moved < 7) {
    if (pending) {
      warpToNode(pending);
      return;
    }
    if (wasCore) {
      triggerPulse();
      clearTimeout(coreClick);
      coreClick=setTimeout(travelToStudio,290);
    }
  }
  if (event.pointerId !== undefined) dom.canvas.releasePointerCapture?.(event.pointerId);
}

function onWheel(event) {
  if (!state.entered || state.warping) return;
  event.preventDefault();
  const factor = Math.exp(event.deltaY * 0.0011);
  state.targetDistance = clamp(state.targetDistance * factor, IS_MOBILE ? 8.2 : 4.8, 31);
  state.lastInteraction = state.elapsed;
}

function onKeyDown(event) {
  if (!state.ready) return;
  if (event.key === 'Escape') {
    closeGuide();
    return;
  }
  if (event.key === '?' || (event.key === '/' && event.shiftKey)) {
    toggleGuide();
    return;
  }
  if(state.warping)return;
  if (event.key === '4') { travelToStudio(); return; }
  if (event.key === '1' || event.key === '2' || event.key === '3') {
    const node = nodes[Number(event.key) - 1];
    if (node) warpToNode(node);
    return;
  }
  if (event.key.toLowerCase() === 'r') {
    resetView();
    return;
  }
  if (event.key.toLowerCase() === 'e') {
    triggerExplosion();
    return;
  }
  if (event.key.toLowerCase() === 'm') {
    toggleSound();
    return;
  }
  if (event.key === 'ArrowLeft') {
    state.targetYaw += 0.12;
    state.lastInteraction = state.elapsed;
  } else if (event.key === 'ArrowRight') {
    state.targetYaw -= 0.12;
    state.lastInteraction = state.elapsed;
  } else if (event.key === 'ArrowUp') {
    state.targetPitch = clamp(state.targetPitch - 0.08, -0.65, 0.62);
    state.lastInteraction = state.elapsed;
  } else if (event.key === 'ArrowDown') {
    state.targetPitch = clamp(state.targetPitch + 0.08, -0.65, 0.62);
    state.lastInteraction = state.elapsed;
  }
}

function resetView() {
  state.targetYaw = 0;
  state.targetPitch = 0.12;
  state.targetDistance = IS_MOBILE ? 14.2 : 11.4;
  state.coreSpin.set(0, 0);
  state.stretchTarget = 0;
  state.lastInteraction = state.elapsed;
  if (state.activeNode) setHoverNode(null);
  if (audioEngine && audioEngine.on) audioEngine.pulse(0.2);
  announce('視角已重置');
}

function triggerPulse() {
  triggerExplosion(0.42);
}

function triggerExplosion(force = 1) {
  if (state.warping) return;
  state.explode = Math.max(state.explode, force);
  state.shake = 0.65 * force;

  const origin = coreGroup ? coreGroup.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();
  if (sparks) {
    sparks.spawn(origin, {
      count: Math.round(220 * force),
      color: 0xa8fff0,
      speed: 6.2 * force,
      life: 1.6,
      size: 1.9
    });
    sparks.spawn(origin, {
      count: Math.round(110 * force),
      color: 0xffd9a8,
      speed: 3.8 * force,
      life: 2.2,
      size: 1.3
    });
  }
  if (coreGroup?.userData.halo) {
    coreGroup.userData.halo.material.opacity = 0.4 * force;
  }

  if (audioEngine && audioEngine.on) audioEngine.pulse(0.8 * force);
  announce('核心拆解中');
}

/* ------------------------------------------------------------
   Warp navigation
   ---------------------------------------------------------- */

let portal;
function travelToStudio(){
  if(state.warping) return;
  clearTimeout(coreClick);
  if(REDUCED || !state.ready){ location.assign('studio.html'); return; }
  state.warping=true;
  document.body.classList.add('is-warping');
  closeGuide();
  announce('飛往創聲星');
  if(audioEngine?.on)audioEngine.fadeOut(1.1);
  const origin=camera.position.clone();
  const focus=coreGroup.getWorldPosition(new THREE.Vector3());
  const destination=origin.clone().sub(focus).normalize().multiplyScalar(.95).add(focus);
  portal=Passage.launch({
    id:'studio',name:'創聲星',duration:1580,to:.62,
    update(t){
      camera.position.lerpVectors(origin,destination,easeOutCubic(t));
      camera.lookAt(focus);
      finalUniforms.uWarp.value=Math.sin(t*Math.PI*.5);
    },
    finish(skip){
      location.assign('studio.html?entry='+(skip?'skip':'flight'));
    }
  });
}

document.querySelector('.create-link').addEventListener('click',e=>{
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  e.preventDefault();
  travelToStudio();
});
window.addEventListener('pageshow',event=>{
  if(!event.persisted||!state.warping)return;
  portal?.cancel();
  state.warping=false;
  document.body.classList.remove('is-warping');
  finalUniforms.uWarp.value=0;
  camera.fov=innerWidth<=760?46:38;
  camera.updateProjectionMatrix();
  resetView();
  updateCamera(1);
});

function warpToNode(node) {
  if (!node || state.warping || !state.ready) return;
  state.warping = true;
  state.activeNode = node;
  document.body.classList.add('is-warping');
  clearTimeout(coreClick);
  portal=Passage.launch({id:node.data.id==='pop'?'popular':node.data.id,
    name:node.data.title,color:node.data.accent,duration:1460,to:.88});
  announce(`正在前往宇宙 ${node.data.numeral}，${node.data.title}`);
  if (audioEngine && audioEngine.on) audioEngine.fadeOut(0.9);

  if (sparks) {
    sparks.spawn(node.group.getWorldPosition(new THREE.Vector3()), {
      count: 90,
      color: node.data.accent,
      speed: 2.6,
      life: 1.2,
      size: 1.2
    });
  }

  const duration = REDUCED ? 260 : 1450;
  const start = performance.now();
  const startPosition = camera.position.clone();
  const nodeWorld = node.group.getWorldPosition(new THREE.Vector3());
  const targetPosition = nodeWorld.clone().add(
    camera.position.clone().sub(nodeWorld).normalize().multiplyScalar(1.45)
  ).add(new THREE.Vector3(0, 0.08, 0.25));

  function step(now) {
    const t = clamp((now - start) / duration, 0, 1);
    const eased = easeOutCubic(t);
    if (!REDUCED) {
      camera.position.lerpVectors(startPosition, targetPosition, eased);
      camera.lookAt(nodeWorld);
      camera.fov = lerp(camera.fov, 54, eased);
      camera.updateProjectionMatrix();
      finalUniforms.uWarp.value = eased;
      node.group.scale.setScalar(lerp(1, 1.7, eased));
    }
    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      window.location.href = node.data.href;
    }
  }
  requestAnimationFrame(step);
}

/* ------------------------------------------------------------
   Cursor
   ---------------------------------------------------------- */

let cursorTrails = null;
const CURSOR_TRAIL_OFFSETS = [0.16, 0.09, 0.045];

function updateCursor(dt) {
  if (!document.body.classList.contains('has-cursor')) return;
  const cursor = state.cursor;
  let tx = cursor.tx;
  let ty = cursor.ty;
  if (cursor.magnet) {
    const r = cursor.magnet.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    tx += (cx - tx) * 0.18;
    ty += (cy - ty) * 0.18;
  }
  cursor.x = damp(cursor.x, tx, 24, dt);
  cursor.y = damp(cursor.y, ty, 24, dt);
  dom.cursor.style.transform = `translate3d(${cursor.x}px, ${cursor.y}px, 0)`;

  if (!cursorTrails) cursorTrails = [...dom.cursor.querySelectorAll('.cursor-trail')];
  for (let index = 0; index < cursorTrails.length; index += 1) {
    const factor = CURSOR_TRAIL_OFFSETS[index] ?? 0.04;
    cursorTrails[index].style.transform = `translate3d(${(cursor.x * (1 - factor) + cursor.tx * factor)}px, ${(cursor.y * (1 - factor) + cursor.ty * factor)}px, 0) translate(-50%, -50%)`;
  }
}

function setupInput() {
  window.addEventListener('pointermove', onPointerMove, { passive: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true });
  window.addEventListener('pointerup', onPointerUp, { passive: true });
  window.addEventListener('pointercancel', onPointerUp, { passive: true });
  window.addEventListener('wheel', onWheel, { passive: false });
  window.addEventListener('dblclick', (event) => {
    if (event.target !== dom.canvas) return;
    applyPointer(event);
    const hits = getRayHits();
    if (hits.length && hits[0].object.userData.kind === 'core') {clearTimeout(coreClick);triggerExplosion(1);}
  });
}

function setupCursor() {
  if (IS_TOUCH) return;
  document.body.classList.add('has-cursor');
}

/* ------------------------------------------------------------
   Readout buttons
   ---------------------------------------------------------- */

dom.enterUniverse.addEventListener('click', (event) => {
  event.preventDefault();
  if (state.activeNode) warpToNode(state.activeNode);
  else window.location.href = dom.enterUniverse.href;
});

dom.enterBtn.addEventListener('click', enterNexus);
dom.skipBtn.addEventListener('click', enterNexus);

function enterNexus() {
  if (!state.ready || state.entered) return;
  state.entered = true;
  state.enteredAt = state.elapsed;
  document.body.classList.add('is-entered');
  dom.intro.classList.add('is-leaving');
  dom.intro.setAttribute('aria-hidden', 'true');
  window.setTimeout(() => { dom.intro.style.display = 'none'; }, 1200);
  state.targetDistance = IS_MOBILE ? 14.2 : 11.4;
  state.targetPitch = 0.12;
  state.lastInteraction = state.elapsed;
  dom.cursor.classList.add('is-idle');
  dom.cursor.classList.remove('is-hovering');
  dom.cursorLabel.textContent = '';
  if (audioEngine) audioEngine.pulse(0.25);
  announce('已進入 Spatial Nexus。使用拖曳環繞，點擊宇宙節點前往。');

}

/* ------------------------------------------------------------
   Guide / sound
   ---------------------------------------------------------- */

function toggleGuide(force) {
  if (!dom.guide || !dom.guideBtn) return;
  const open = force !== undefined ? force : !dom.guide.classList.contains('is-open');
  dom.guide.classList.toggle('is-open', open);
  dom.guide.setAttribute('aria-hidden', String(!open));
  dom.guideBtn.setAttribute('aria-expanded', String(open));
}

function closeGuide() {
  if (dom.guide?.classList.contains('is-open')) toggleGuide(false);
}

dom.guideBtn.addEventListener('click', () => toggleGuide());

function toggleSound() {
  if (!AudioContextSupported()) return;
  if (!audioEngine) audioEngine = new AmbientAudio();
  audioEngine.toggle().then((on) => {
    dom.soundBtn.setAttribute('aria-pressed', String(on));
    dom.soundBtn.querySelector('span:last-child').textContent = on ? 'SOUND ON' : 'SOUND OFF';
  });
}

dom.soundBtn.addEventListener('click', toggleSound);
dom.resetBtn.addEventListener('click', resetView);

function AudioContextSupported() {
  return Boolean(window.AudioContext || window.webkitAudioContext);
}

class AmbientAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.analyser = null;
    this.data = null;
    this.on = false;
    this.oscillators = [];
  }

  async init() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.0001;
    this.master.connect(this.ctx.destination);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 460;
    filter.Q.value = 0.8;
    filter.connect(this.master);

    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 64;
    this.data = new Uint8Array(this.analyser.frequencyBinCount);
    this.master.connect(this.analyser);

    const frequencies = [55, 82.5, 110, 164.8];
    frequencies.forEach((frequency, index) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = index === 3 ? 'sine' : 'triangle';
      osc.frequency.value = frequency;
      osc.detune.value = (index - 1.5) * 4.2;
      gain.gain.value = index === 3 ? 0.018 : 0.045 / (index + 1);
      osc.connect(gain);
      gain.connect(filter);
      osc.start();
      this.oscillators.push(osc);

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.025 + index * 0.017;
      lfoGain.gain.value = 2.5 + index;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.detune);
      lfo.start();
    });

    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 0.04;
    lfoGain.gain.value = 170;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const noiseBuffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
    const channel = noiseBuffer.getChannelData(0);
    for (let i = 0; i < channel.length; i += 1) channel[i] = Math.random() * 2 - 1;
    const noise = this.ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    noise.loop = true;
    const noiseFilter = this.ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.value = 900;
    noiseFilter.Q.value = 0.6;
    const noiseGain = this.ctx.createGain();
    noiseGain.gain.value = 0.014;
    noise.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(this.master);
    noise.start();

    if (this.ctx.state === 'suspended') await this.ctx.resume();
  }

  async toggle() {
    await this.init();
    this.on = !this.on;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(this.on ? 0.09 : 0.0001, now, 0.5);
    if (this.ctx.state === 'suspended') await this.ctx.resume();
    return this.on;
  }

  pulse(strength = 0.5) {
    if (!this.ctx || !this.on) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.frequency.setValueAtTime(68, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.7);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055 * strength, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.9);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(now);
    osc.stop(now + 1);
  }

  fadeOut(seconds = 0.8) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setTargetAtTime(0.0001, now, seconds / 3);
    this.on = false;
  }

  read() {
    if (!this.analyser || !this.on) return 0;
    this.analyser.getByteFrequencyData(this.data);
    let sum = 0;
    for (let i = 0; i < this.data.length; i += 1) sum += this.data[i];
    return clamp(sum / (this.data.length * 255), 0, 1);
  }
}

/* ------------------------------------------------------------
   Resize / adaptive quality
   ---------------------------------------------------------- */

function applyRenderScale() {
  if (!renderer) return;
  const ratio = quality.dpr * state.renderScale;
  renderer.setPixelRatio(ratio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  if (composer) {
    composer.setPixelRatio(ratio);
    composer.setSize(window.innerWidth, window.innerHeight);
  }
  if (bloomPass) {
    bloomPass.setSize(
      Math.max(320, Math.round(window.innerWidth * quality.bloomScale)),
      Math.max(180, Math.round(window.innerHeight * quality.bloomScale))
    );
  }
  if (starfield) starfield.uniforms.uDpr.value = ratio;
  if (motes) motes.uniforms.uDpr.value = ratio;
  if (accretion) accretion.uniforms.uDpr.value = ratio;
  if (sparks) sparks.setDpr(ratio);
}

function onResize() {
  if (!renderer || !camera) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.fov = w <= 760 ? 46 : 38;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(quality.dpr * state.renderScale);
  renderer.setSize(w, h, false);
  if (composer) {
    composer.setPixelRatio(quality.dpr * state.renderScale);
    composer.setSize(w, h);
  }
  if (finalPass) finalPass.uniforms.uResolution.value.set(w, h);
  applyRenderScale();
  layoutNodesForViewport(w);
}

/* ------------------------------------------------------------
   Adaptive resolution
   ------------------------------------------------------------
   One controller, three levers: render scale first (cheapest to
   reverse), then bloom, then shadows. It reacts to the smoothed
   frame time rather than a raw FPS window, so it settles instead of
   oscillating, and it never touches geometry after boot.
   ---------------------------------------------------------- */

function stepQuality(direction) {
  if (direction < 0) {
    if (state.renderScale > quality.minScale) {
      state.renderScale = Math.max(quality.minScale, state.renderScale - 0.08);
    } else if (state.qualityTier > 1) {
      state.qualityTier -= 1;
      if (state.qualityTier === 2 && bloomPass) {
        bloomPass.strength = quality.bloomStrength * 0.75;
      } else if (state.qualityTier === 1) {
        if (bloomPass) bloomPass.enabled = false;
        if (renderer) {
          renderer.shadowMap.enabled = false;
          quality.shadows = false;
        }
      }
    }
  } else if (state.qualityTier < 3) {
    state.qualityTier += 1;
    if (state.qualityTier >= 1 && renderer && quality.shadowsAvailable) renderer.shadowMap.enabled = true;
    if (state.qualityTier >= 2 && bloomPass) {
      bloomPass.enabled = true;
      bloomPass.strength = quality.bloomStrength;
    }
  } else if (state.renderScale < quality.maxScale) {
    state.renderScale = Math.min(quality.maxScale, state.renderScale + 0.04);
  }
  state.lastScaleChange = performance.now();
  applyRenderScale();
  if (dom.renderInfo) {
    dom.renderInfo.textContent = state.renderScale < 0.995
      ? `WEBGL 2 · ${Math.round(state.renderScale * 100)}%`
      : 'WEBGL 2';
  }
}

function updateAdaptiveQuality(now) {
  if (state.softwareRenderer || forcedQuality) return;
  if (now - state.lastScaleChange < 900) return;

  const ms = state.frameMsSmooth;
  if (ms > 19.2) {
    // Below ~52 fps: give the compositor less work to do.
    stepQuality(-1);
  } else if (ms < 13.2 && state.renderScale < quality.maxScale) {
    // Comfortable headroom: claw resolution back.
    stepQuality(1);
  }
}

/* ------------------------------------------------------------
   Display refresh detection
   ------------------------------------------------------------ */

function detectRefreshRate() {
  return new Promise((resolve) => {
    const samples = [];
    let last = performance.now();
    let count = 0;
    const tick = (now) => {
      const delta = now - last;
      last = now;
      if (delta > 2 && delta < 60) samples.push(delta);
      count += 1;
      if (count < 24) {
        requestAnimationFrame(tick);
        return;
      }
      samples.sort((a, b) => a - b);
      const median = samples[Math.floor(samples.length / 2)] || 16.67;
      resolve(Math.round(1000 / median));
    };
    requestAnimationFrame(tick);
  });
}

/* ------------------------------------------------------------
   Animation
   ---------------------------------------------------------- */

// Reused every frame: allocating vectors inside the loop produced a steady
// stream of short-lived objects and the occasional GC hitch.
const _lookAt = new THREE.Vector3();
const _curveStart = new THREE.Vector3();
const _curveMid = new THREE.Vector3();
const _curveEnd = new THREE.Vector3();
const _curvePoint = new THREE.Vector3();
const _projected = new THREE.Vector3();
const _worldPos = new THREE.Vector3();

function updateCamera(dt) {
  const nowEnterFactor = state.entered ? clamp((state.elapsed - state.enteredAt) / 2.4, 0, 1) : 0;
  const cinematic = easeOutCubic(nowEnterFactor);
  const baseDistance = state.entered ? state.targetDistance : 18.5;
  state.distance = damp(state.distance, baseDistance, state.entered ? 2.4 : 1.1, dt);
  state.yaw = damp(state.yaw, state.targetYaw, 2.8, dt);
  state.pitch = damp(state.pitch, state.targetPitch, 2.8, dt);



  const pSmooth = state.pointerSmooth;
  pSmooth.x = damp(pSmooth.x, state.pointer.x, 2.1, dt);
  pSmooth.y = damp(pSmooth.y, state.pointer.y, 2.1, dt);

  const parallax = 0.3 * (0.35 + cinematic * 0.65);
  const yaw = state.yaw + Math.sin(state.elapsed * 0.08) * 0.018 * cinematic;
  const pitch = state.pitch + Math.cos(state.elapsed * 0.07) * 0.014 * cinematic;
  const dist = state.distance + Math.sin(state.elapsed * 0.11) * 0.09 * cinematic;
  const x = Math.sin(yaw) * Math.cos(pitch) * dist + pSmooth.x * parallax;
  const y = Math.sin(pitch) * dist + 1.25 * (1 - cinematic) + pSmooth.y * parallax * 0.45;
  const z = Math.cos(yaw) * Math.cos(pitch) * dist;
  const shake = state.shake * 0.07;
  camera.position.set(
    x + Math.sin(state.elapsed * 41) * shake,
    y + Math.cos(state.elapsed * 37) * shake,
    z + Math.sin(state.elapsed * 29) * shake * 0.5
  );
  _lookAt.set(pSmooth.x * 0.16, pSmooth.y * 0.09, 0);
  camera.lookAt(_lookAt);
  state.shake = damp(state.shake, 0, 4.5, dt);
}

function updateCore(dt) {
  const hover = state.hoverCore ? 1 : 0;
  state.coreHover = damp(state.coreHover, hover, 5, dt);
  state.stretch = damp(state.stretch, state.stretchTarget, 5.5, dt);

  corePlanet.update(state.elapsed, SUN_DIR, camera, {
    hover: state.coreHover,
    explode: state.explode,
    stretch: state.stretch,
    audio: state.audio
  });

  coreShards.update(state.elapsed, state.explode, state.coreHover);

  if (!state.dragging && !REDUCED) {
    state.coreSpin.x *= 0.94;
    state.coreSpin.y *= 0.94;
    state.coreRotation.x += state.coreSpin.x * dt;
    state.coreRotation.y += state.coreSpin.y * dt;
    coreGroup.rotation.x = state.coreRotation.x + CORE_TILT_X;
    coreGroup.rotation.y = state.coreRotation.y + state.elapsed * 0.032;
    coreGroup.rotation.z = CORE_TILT_Z + Math.sin(state.elapsed * 0.11) * 0.045;
  } else {
    state.coreRotation.x += state.coreSpin.x * dt;
    state.coreRotation.y += state.coreSpin.y * dt;
    coreGroup.rotation.x = state.coreRotation.x + CORE_TILT_X;
    coreGroup.rotation.y = state.coreRotation.y;
    coreGroup.rotation.z = CORE_TILT_Z;
  }

  coreGroup.userData.seam.rotation.y -= dt * 0.018;
  coreGroup.userData.goldHalo.material.opacity = 0.05 + state.audio * 0.03;

  coreGroup.userData.shafts.forEach((material) => {
    material.uniforms.uTime.value = state.elapsed;
  });

  orbitFrame.rotation.y += dt * 0.018;
  orbitFrame.rotation.x = Math.sin(state.elapsed * 0.06) * 0.05 + 0.08;

  shockwaves.forEach((ring, index) => {
    const p = 1 - clamp(state.explode, 0, 1);
    const spread = 1 + p * (2.8 + index * 1.1);
    ring.scale.setScalar(spread);
    ring.material.opacity = Math.pow(clamp(state.explode, 0, 1), 2.1) * ring.userData.opacity * (index === 0 ? 1 : 0.7);
    ring.rotation.z += dt * (0.2 + index * 0.15);
  });
  if (coreGroup.userData.flash) {
    const flash = coreGroup.userData.flash;
    flash.material.opacity = Math.pow(clamp(state.explode, 0, 1), 1.7) * 0.85;
    const fs = 1.2 + (1 - clamp(state.explode, 0, 1)) * 5.2;
    flash.scale.set(fs, fs, 1);
  }

  state.explode = damp(state.explode, 0, 1.55, dt);
  if (coreGroup.userData.halo) {
    const target = 0.11 + state.coreHover * 0.08 + state.audio * 0.04 + state.explode * 0.35;
    coreGroup.userData.halo.material.opacity = damp(coreGroup.userData.halo.material.opacity, target, 4, dt);
  }
  coreLight.intensity = 1.8 + state.coreHover * 1.6 + state.audio * 2.2 + state.explode * 6;
}

function updateNodes(dt) {
  for (const node of nodes) {
    const group = node.group;
    const data = node.data;
    const base = group.userData.basePosition || new THREE.Vector3(data.desktop[0], data.desktop[1], data.desktop[2]);
    const bob = Math.sin(state.elapsed * 0.55 + group.userData.phase) * 0.07;
    group.position.set(base.x, base.y + bob, base.z);
    group.rotation.y += dt * (data.kind === 'orb' ? 0.11 : 0.08);
    group.rotation.x = Math.sin(state.elapsed * 0.18 + group.userData.phase) * 0.07;

    const targetScale = (state.activeNode === node ? 1.06 : .93) * (group.userData.factor || 1);
    group.scale.x = damp(group.scale.x, targetScale, 4.5, dt);
    group.scale.y = damp(group.scale.y, targetScale, 4.5, dt);
    group.scale.z = damp(group.scale.z, targetScale, 4.5, dt);

    const hoverTarget = state.activeNode === node ? 1 : 0;
    group.userData.hover = damp(group.userData.hover, hoverTarget, 5, dt);
    group.userData.glow.material.opacity = 0.09 + group.userData.hover * 0.11;
    group.userData.ringGlow.material.opacity = 0.045 + group.userData.hover * 0.08;
    group.userData.light.intensity = 0.5 + group.userData.hover * 0.7 + state.audio * 0.6;

    if (group.userData.main) {
      group.userData.main.position.y = Math.sin(state.elapsed * 0.7 + group.userData.phase) * 0.02;
    }
    if (group.userData.wire) {
      if (data.kind === 'lattice') group.userData.wire.rotation.y -= dt * 0.18;
      else if (data.kind === 'orb') group.userData.wire.rotation.z += dt * 0.12;
      else group.userData.wire.rotation.y += dt * 0.1;
    }
    if (group.userData.inner) {
      group.userData.inner.rotation.x += dt * 0.5;
      group.userData.inner.rotation.y -= dt * 0.4;
    }
    if (group.userData.crystal) {
      const u = group.userData.crystal.uniforms;
      u.uTime.value = state.elapsed;
      u.uSunDir.value.copy(SUN_DIR);
      u.uHover.value = group.userData.hover;
      u.uAudio.value = state.audio;
      u.uExplode.value = 0;
      if (group.userData.coreGlow) {
        group.userData.coreGlow.material.opacity = 0.18 + Math.sin(state.elapsed * 1.6 + group.userData.phase) * 0.06 + group.userData.hover * 0.2;
      }
      if (group.userData.facetEdges) {
        group.userData.facetEdges.material.opacity = 0.22 + Math.sin(state.elapsed * 2.1 + group.userData.phase) * 0.08 + group.userData.hover * 0.22;
      }
    }
    if (group.userData.planet) {
      group.userData.planet.update(state.elapsed, SUN_DIR, camera, {
        hover: group.userData.hover,
        explode: 0,
        stretch: 0,
        audio: state.audio
      });
    }

    if (node.line) {
      _curveStart.set(0, 0, 0);
      _curveEnd.copy(group.position);
      _curveMid.copy(_curveStart).lerp(_curveEnd, 0.5);
      _curveMid.y += 0.9 + Math.sin(state.elapsed * 0.4 + group.userData.phase) * 0.12;
      _curveMid.x += data.kind === 'knot' ? -0.35 : 0.35;

      // Mutate a pre-built curve instead of allocating one per node per frame.
      if (!node.curve) node.curve = new THREE.QuadraticBezierCurve3(_curveStart, _curveMid, _curveEnd);
      else {
        node.curve.v0.copy(_curveStart);
        node.curve.v1.copy(_curveMid);
        node.curve.v2.copy(_curveEnd);
      }
      const curve = node.curve;
      const positions = node.line.geometry.attributes.position.array;
      const count = positions.length / 3;
      for (let i = 0; i < count; i += 1) {
        curve.getPoint(i / (count - 1), _curvePoint);
        positions[i * 3] = _curvePoint.x;
        positions[i * 3 + 1] = _curvePoint.y;
        positions[i * 3 + 2] = _curvePoint.z;
      }
      node.line.geometry.attributes.position.needsUpdate = true;
      node.lineUniforms.uTime.value = state.elapsed;
      node.lineUniforms.uOpacity.value = 0.55 + group.userData.hover * 0.45;

      node.packets.forEach((packet) => {
        const t = ((state.elapsed * packet.speed + packet.offset) % 1 + 1) % 1;
        curve.getPoint(t, _curvePoint);
        packet.sprite.position.copy(_curvePoint);
        const fade = Math.sin(Math.PI * t);
        packet.sprite.material.opacity = 0.2 + fade * 0.75;
        const s = 0.16 + fade * 0.22;
        packet.sprite.scale.set(s, s, 1);
      });
    }

    const label = node.label;
    if (label) {
      group.getWorldPosition(_worldPos);
      _projected.copy(_worldPos).project(camera);
      const visible = state.entered && !state.warping && _projected.z < 1 && _projected.z > -1 &&
        _projected.x > -1.35 && _projected.x < 1.35 && _projected.y > -1.3 && _projected.y < 1.3;
      label.classList.toggle('is-behind', !visible);
      if (visible) {
        const x = (_projected.x * 0.5 + 0.5) * window.innerWidth;
        const y = (-_projected.y * 0.5 + 0.5) * window.innerHeight;
        const portrait = innerWidth / innerHeight < .96;
        const offset = innerHeight * (node.data.id === 'media' ? (portrait ? .111 : .134) :
          portrait ? -.105 : .172);
        label.style.left = `${x.toFixed(1)}px`;
        label.style.top = `${(y + offset).toFixed(1)}px`;
        label.classList.add('is-visible');
      }
    }
  }
}

function updateParticles(dt) {
  starfield.update(state.elapsed, state.audio);
  motes.update(state.elapsed, state.audio);
  accretion.update(state.elapsed, state.audio, state.explode);
  sparks.update(dt, state.elapsed);
}

function updatePost(dt) {
  finalUniforms.uTime.value = state.elapsed;
  finalUniforms.uPointer.value.copy(state.pointerSmooth);
  finalUniforms.uVelocity.value = damp(finalUniforms.uVelocity.value, state.pointerVelocity, 4, dt);
  finalUniforms.uShock.value = state.explode * 0.8;
  state.pointerVelocity = damp(state.pointerVelocity, 0, 2.6, dt);
  if (finalUniforms.uWarp.value > 0.001 && !state.warping) {
    finalUniforms.uWarp.value = damp(finalUniforms.uWarp.value, 0, 5, dt);
  }
}

function updateUI(dt) {
  const now = performance.now();
  state.frameCount += 1;
  if (now - state.fpsTime > 500) {
    state.fps = Math.round((state.frameCount * 1000) / (now - state.fpsTime));
    if (dom.fps) dom.fps.textContent = String(state.fps);
    state.frameCount = 0;
    state.fpsTime = now;
  }
  updateCursor(dt);
}

function animate() {
  requestAnimationFrame(animate);
  if (document.hidden || state.paused) {
    // Keep the clock honest so returning to the tab does not jump.
    lastFrameTime = performance.now();
    return;
  }

  const now = performance.now();
  const delta = now - state.lastRenderAt;

  /* Frame limiter. On a 120/144 Hz panel requestAnimationFrame would draw
     2.4× as often as the design calls for — pure waste for a scene that is
     mostly still. The interval comes from the measured refresh rate, so the
     cadence lands on a real vblank boundary. */
  if (delta < state.interval * 0.86) return;
  state.lastRenderAt = now;

  const rawDt = Math.min((now - lastFrameTime) / 1000, 0.05);
  lastFrameTime = now;
  state.frameMs = delta;
  state.frameMsSmooth += (delta - state.frameMsSmooth) * 0.12;
  state.elapsed += rawDt;
  state.audio = damp(state.audio, audioEngine ? audioEngine.read() : 0, 5, rawDt);

  if (!state.warping) updateCamera(rawDt);
  updateCore(rawDt);
  updateNodes(rawDt);
  updateParticles(rawDt);
  updatePost(rawDt);
  updateUI(rawDt);

  // Refresh shadows every other frame — the scene barely moves between them.
  state.shadowTick = (state.shadowTick + 1) % 2;
  if (quality.shadows && state.shadowTick === 0) renderer.shadowMap.needsUpdate = true;

  // A slow drift keeps the baked sky alive.
  if (state.sky) state.sky.rotation.y += rawDt * 0.0035;

  updateAdaptiveQuality(now);

  composer.render();
  // Snapshot the frame cost before the counters are recycled; this is what
  // the HUD and ?debug=1 report, and what a profile should be judged by.
  const info = renderer.info.render;
  state.stats = { calls: info.calls, triangles: info.triangles };
  renderer.info.reset();
}

/* ------------------------------------------------------------
   Boot sequence
   ---------------------------------------------------------- */

async function boot() {
  setLoad(4, 'CALIBRATING SPATIAL FIELD');
  await frame();
  try {
    createRenderer();
  } catch (error) {
    showFallback(error);
    return;
  }
  try {
    const gl = renderer.getContext();
    const debug = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererName = debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : '';
    if (SOFTWARE_HINTS.test(String(rendererName))) {
      quality.dpr = 1;
      quality.dprCap = 1;
      quality.stars = 900;
      quality.motes = 260;
      quality.dust = 600;
      quality.shards = 24;
      quality.shadows = false;
      quality.msaa = 0;
      quality.bloomScale = 0.4;
      quality.nebulaWidth = 640;
      quality.minScale = 0.5;
      renderer.shadowMap.enabled = false;
      renderer.setPixelRatio(1);
      state.softwareRenderer = true;
    }
  } catch (error) { /* noop */ }

  setLoad(14, 'CONSTRUCTING BACKGROUND GEOMETRY');
  await frame();
  createBackground();

  setLoad(22, 'BAKING NEBULA FIELD');
  await frame();
  bakeNebula();

  starfield = createStarfield({ count: quality.stars, dpr: quality.dpr * state.renderScale });
  scene.add(starfield.group);
  motes = createMotes({ count: quality.motes, dpr: quality.dpr * state.renderScale });
  scene.add(motes.points);
  accretion = createAccretionDust({ count: quality.dust, dpr: quality.dpr * state.renderScale });
  scene.add(accretion.group);
  sparks = new SparkSystem({ max: 520, dpr: quality.dpr * state.renderScale });
  scene.add(sparks.points);

  setLoad(34, 'MAPPING SIGNAL LATTICE');
  await frame();
  createCore();
  createNodes();
  createConnections();

  setLoad(62, 'ALIGNING THREE UNIVERSES');
  await frame();
  buildNodeLabels();
  updateReadout(null);
  createPost();

  setLoad(84, 'TUNING OPTICAL PIPELINE');
  await frame();
  layoutNodesForViewport(window.innerWidth);
  camera.position.set(0, 4.2, 18.5);
  camera.lookAt(0, 0, 0);
  window.addEventListener('resize', onResize);
  window.addEventListener('keydown', onKeyDown);
  setupInput();
  setupCursor();
  dom.renderInfo.textContent = renderer.capabilities.isWebGL2 ? 'WEBGL 2' : 'WEBGL 1';

  // Match the render cadence to the panel instead of the raw rAF rate.
  state.refreshRate = clamp(await detectRefreshRate(), 30, 240);
  const divisor = state.refreshRate >= 200
    ? Math.max(1, Math.round(state.refreshRate / 60))
    : state.refreshRate >= 100 ? 2 : 1;
  state.interval = 1000 / (state.refreshRate / divisor);
  if (state.softwareRenderer) state.interval = 1000 / 30;

  setLoad(100, 'SPATIAL FIELD STABLE');
  // Compile every material and post pass before the clock starts, so the
  // adaptive quality watchdog never mistakes shader warm-up for a slow GPU.
  try {
    renderer.compile(scene, camera);
    composer.render();
  } catch (error) {
    /* warm-up is best effort */
  }
  await frame();

  state.ready = true;
  state.startedAt = performance.now();
  state.fpsTime = performance.now();
  lastFrameTime = performance.now();
  state.lastRenderAt = performance.now();
  dom.enterBtn.disabled = false;
  dom.enterBtn.focus({ preventScroll: true });
  animate();

  if (FAST_RETURN) {
    // Arrive already inside the nexus.
    if (dom.intro) {
      dom.intro.classList.add('is-leaving');
      dom.intro.setAttribute('aria-hidden', 'true');
      dom.intro.style.display = 'none';
    }
    state.elapsed = 3;
    enterNexus();
    state.distance = state.targetDistance;
    announce('已返回 Spatial Nexus');
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      state.paused = true;
      if (audioEngine) audioEngine.fadeOut(0.2);
    } else {
      state.paused = false;
      lastFrameTime = performance.now();
      state.lastRenderAt = performance.now();
      state.frameMsSmooth = 16.7;
    }
  });

  if (location.search.includes('debug')) {
    window.NEXUS_DEBUG = {
      scene, camera, renderer, world, coreGroup, corePlanet, coreShards, state, quality, composer, finalPass, outputPass,
      nodes, starfield, motes, accretion, sparks, bloomPass, keyLight, SUN_DIR, nebulaTarget
    };
  }
}

function showFallback(error) {
  console.error(error);
  if (dom.intro) dom.intro.style.display = 'none';
  document.body.insertAdjacentHTML(
    'beforeend',
    '<div class="nexus-fallback"><div><p>SPATIAL FIELD OFFLINE</p><p style="margin-top:14px;font-size:12px;opacity:.7">此瀏覽器無法建立 WebGL 2 場景。<br>仍可從這裡選擇目的地。</p><p style="margin-top:18px"><a href="classic.html">藝術音樂 ↗</a>　<a href="universe-2.html">流行宇宙 ↗</a>　<a href="universe-3.html">媒介宇宙 ↗</a>　<a href="studio.html">創聲星 ↗</a></p></div></div>'
  );
}

boot();
