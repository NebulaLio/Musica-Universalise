import * as THREE from 'three';
import { GLSL_NOISE } from './glsl.js';

/* ============================================================
   PROCEDURAL PLANET SYSTEM
   ------------------------------------------------------------
   Every "world" in the nexus is shaded by the same physical
   model:
     · a single warm sun direction shared with the real lights
     · wrapped diffuse terminator + airglow + forward scatter
     · analytic ring shadow on the surface
     · analytic planet shadow on the ring plane
     · procedural atmospheric limb rendered on a back-side shell
   Two surface families are provided (banded gas giant, lacquered
   vinyl pearl) plus a faceted crystal for the media world.
   ============================================================ */


/* Shared ring band profile. Both the surface shadow term and the ring
   material sample this exact function, so the shadow can never drift
   away from the visible bands. */
const RING_DENSITY_GLSL = /* glsl */ `
float ringDensity(float r, float inner, float outer, float seed) {
  float t = clamp((r - inner) / max(0.0001, outer - inner), 0.0, 1.0);
  float b1 = smoothstep(0.1, 0.9, 0.5 + 0.5 * sin(t * 4.0 + seed * 3.0));
  float b2 = smoothstep(0.15, 0.85, 0.5 + 0.5 * sin(t * 9.0 - seed * 7.0));
  float density = 0.22 + 0.46 * b1 + 0.28 * b2;
  /* A brighter inner ring, just above the planet's cloud tops. */
  density += (1.0 - smoothstep(0.0, 0.06, abs(t - 0.1))) * 0.26;
  density *= smoothstep(0.0, 0.04, t) * smoothstep(1.0, 0.95, t);
  /* Cassini-style divisions: dark ONLY near their radii. */
  float gapA = smoothstep(0.0, 0.022, abs(t - 0.6));
  float gapB = smoothstep(0.0, 0.014, abs(t - 0.86));
  density *= 0.06 + 0.94 * gapA;
  density *= 0.1 + 0.9 * gapB;
  return clamp(density, 0.0, 1.0);
}
`;

const PLANET_VERTEX = /* glsl */ `
uniform float uTime;
uniform float uStretch;

varying vec3 vObjPos;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;

void main() {
  vObjPos = position;
  vec3 pos = position;
  pos.y *= 1.0 + uStretch * 0.34;
  pos.xz *= 1.0 - uStretch * 0.12;

  vec3 n = normal;
  n.y /= max(0.001, 1.0 + uStretch * 0.34);
  n.xz /= max(0.001, 1.0 - uStretch * 0.12);

  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorldPos = world.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * n);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const PLANET_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uLocalSun;
uniform vec3 uSunColor;
uniform vec3 uAmbient;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform vec3 uColorD;
uniform vec3 uRimColor;
uniform float uSunIntensity;
uniform float uSeed;
uniform float uHover;
uniform float uExplode;
uniform float uAudio;
uniform float uHasRings;
uniform float uRingInner;
uniform float uRingOuter;
uniform float uRingSeed;

varying vec3 vObjPos;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;

${GLSL_NOISE}
${RING_DENSITY_GLSL}


/* ------------------------------------------------------------
   Surface families. Alpha channel carries a "storm" mask used
   for night-side lightning / emissive detail.
   ---------------------------------------------------------- */

vec4 surfaceGas(vec3 p) {
  float flow = fbm3(p * 3.2 + vec3(0.0, uTime * 0.012, uSeed)) * 0.5;
  float lat = p.y + flow * 0.055;
  float b1 = sin(lat * 15.0 + 0.4 + flow * 1.1);
  float b2 = sin(lat * 31.0 - 1.3 + flow * 2.1);
  float b3 = sin(lat * 63.0 + 2.2 + flow * 3.4);
  float bands = 0.5 + 0.5 * (b1 * 0.52 + b2 * 0.3 + b3 * 0.18);
  bands = smoothstep(0.1, 0.9, bands);
  bands = clamp(bands + fbm3(p * 5.5 + vec3(0.0, uTime * 0.01, 0.0)) * 0.08, 0.0, 1.0);

  float fine = fbm3(p * vec3(9.0, 4.0, 9.0) + vec3(0.0, uTime * 0.018, 0.0));
  vec3 c = mix(uColorA, uColorB, bands * 0.85 + 0.06);
  c = mix(c, uColorC, smoothstep(0.55, 0.98, abs(b1)) * 0.16);
  c *= 0.9 + 0.14 * fine;
  c = mix(c, uColorC, smoothstep(0.7, 0.99, abs(b2)) * 0.06);
  c *= 1.0 - smoothstep(0.72, 1.0, abs(p.y)) * 0.22;

  /* Great storm: a slowly churning oval on the day limb. The spiral is by
     far the most expensive noise term, so it is only evaluated inside the
     storm's footprint instead of over the whole planet. */
  vec3 sc = normalize(vec3(0.58, -0.28, 0.76));
  float sd = distance(p, sc);
  float storm = 0.0;
  if (sd < 0.34) {
    float spiral = fbm3(p * 18.0 - vec3(uTime * 0.02)) * 0.5 + 0.5;
    storm = smoothstep(0.3, 0.02, sd) * smoothstep(0.25, 0.75, spiral + fine * 0.4);
  }
  c = mix(c, uColorD, storm * 0.82);

  return vec4(c, storm);
}

vec4 surfacePearl(vec3 p) {
  float t = uTime * 0.05;
  float drift = fbm3(p * 3.2 + vec3(0.0, t, 0.0) + uSeed) * 0.55;
  float latitude = p.y * 0.5 + 0.5;

  vec3 c = mix(uColorA, uColorB, smoothstep(0.0, 1.0, latitude + drift * 0.28));
  float sheenBand = 0.5 + 0.5 * sin(latitude * 22.0 + drift * 7.0);
  c = mix(c, uColorC, smoothstep(0.35, 0.95, sheenBand) * 0.4);

  float grooves = 0.5 + 0.5 * sin(p.y * 168.0 + drift * 11.0);
  c *= 0.82 + 0.3 * grooves;
  c = mix(c, hueShift(c, drift * 1.2), 0.25);

  return vec4(c, grooves);
}

vec4 surface(vec3 p) {
#ifdef PLANET_PEARL
  return surfacePearl(p);
#else
  return surfaceGas(p);
#endif
}

void main() {
  vec3 p = normalize(vObjPos);
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 L = normalize(uSunDir);

  float ndl = dot(N, L);
  float day = smoothstep(-0.16, 0.3, ndl);
  float wrap = max((ndl + 0.14) / 1.14, 0.0);
  float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 3.2);

  vec4 surf = surface(p);
  vec3 base = surf.rgb;
  float storm = surf.a;

  /* Analytic ring shadow, computed in planet-local space. */
  float shadow = 1.0;
  if (uHasRings > 0.5) {
    float ly = uLocalSun.y;
    if (abs(ly) > 0.0025) {
      float hit = -vObjPos.y / ly;
      if (hit > 0.0) {
        vec3 q = vObjPos + uLocalSun * hit;
        float rr = length(q.xz);
        if (rr > uRingInner && rr < uRingOuter) {
          shadow = 1.0 - ringDensity(rr, uRingInner, uRingOuter, uRingSeed) * 0.82;
        }
      }
    }
  }

  vec3 sun = uSunColor * uSunIntensity;
  vec3 ambient = uAmbient * (0.28 + 0.72 * clamp(N.y * 0.5 + 0.5, 0.0, 1.0));

  vec3 color = base * (ambient + sun * wrap * shadow);

  /* Specular — broad sheen on gas, lacquer highlight on pearl. */
  vec3 H = normalize(L + V);
  float ndh = max(dot(N, H), 0.0);
#ifdef PLANET_PEARL
  float spec = pow(ndh, 220.0) * 1.45 + pow(ndh, 18.0) * 0.28;
  float irid = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 1.6);
  color += hueShift(uColorB, 1.1 + sin(dot(N, V) * 7.0 + uTime * 0.35)) * irid * 0.4;
#else
  float spec = pow(ndh, 80.0) * 0.4 + pow(ndh, 10.0) * 0.14;
#endif
  color += sun * spec * shadow * (0.8 + uHover * 0.5);

  /* Limb: airglow + warm forward scattering at the terminator. */
  color += uRimColor * fres * (0.22 + 0.95 * smoothstep(-0.35, 0.65, ndl)) * 1.35;
  color += uSunColor * pow(fres, 2.2) * smoothstep(0.6, 0.0, abs(ndl)) * 0.35;
  /* Sun-side warmth, night-side deep blue. */
  color *= mix(vec3(1.0), uSunColor, clamp(ndl, 0.0, 1.0) * 0.12);

  /* Night side: keep a whisper of albedo, let storms spark. */
  float night = 1.0 - day;
  color += base * night * 0.035;
  color += vec3(0.008, 0.02, 0.045) * fres * night;
  float flicker = pow(max(0.0, sin(uTime * 1.35 + uSeed * 7.0 + p.x * 5.0)), 56.0);
  color += uColorD * storm * flicker * night * (0.9 + uAudio * 2.2);

  /* Interaction energy. */
  color += (uRimColor * 0.5 + uColorC * 0.35) * uHover * fres * 1.3;
  color += (uColorC * 0.55 + uRimColor * 0.4) * uExplode * (0.35 + storm * 1.2);

  gl_FragColor = vec4(color, 1.0);
}
`;

const ATMO_VERTEX = /* glsl */ `
uniform float uStretch;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
void main() {
  vec3 pos = position;
  pos.y *= 1.0 + uStretch * 0.34;
  pos.xz *= 1.0 - uStretch * 0.12;
  vec4 world = modelMatrix * vec4(pos, 1.0);
  vWorldPos = world.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const ATMO_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uSunDir;
uniform float uIntensity;
uniform float uPower;
uniform float uHover;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float rim = pow(1.0 - abs(dot(N, V)), uPower);
  float sun = smoothstep(-0.55, 0.55, dot(N, normalize(uSunDir)));
  float alpha = rim * uIntensity * (0.14 + 0.95 * sun) * (1.0 + uHover * 0.35);
  gl_FragColor = vec4(uColor * (0.6 + 1.0 * sun), alpha);
}
`;

const RING_VERTEX = /* glsl */ `
varying float vRadius;
varying vec3 vWorldPos;
void main() {
  vRadius = length(position.xy);
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const RING_FRAGMENT = /* glsl */ `
uniform vec3 uSunDir;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uPlanetCenter;
uniform float uPlanetRadius;
uniform float uInner;
uniform float uOuter;
uniform float uSeed;
uniform float uOpacity;
uniform float uAudio;
uniform float uTime;

varying float vRadius;
varying vec3 vWorldPos;

${GLSL_NOISE}
${RING_DENSITY_GLSL}


void main() {
  vec3 L = normalize(uSunDir);
  vec3 V = normalize(cameraPosition - vWorldPos);
  float density = ringDensity(vRadius, uInner, uOuter, uSeed);

  /* Forward scattering: rings blaze when back-lit by the sun. */
  float backlit = pow(clamp(dot(-V, L), 0.0, 1.0), 2.5);

  /* Planet shadow cast across the ring plane (analytic ray/sphere). */
  vec3 d = vWorldPos - uPlanetCenter;
  float b = dot(d, L);
  float c = dot(d, d) - uPlanetRadius * uPlanetRadius;
  float disc = b * b - c;
  float shadow = 1.0;
  if (disc > 0.0) {
    float near = -b - sqrt(disc);
    if (near > 0.0) {
      shadow = mix(0.06, 1.0, smoothstep(0.0, uPlanetRadius * uPlanetRadius * 0.16, disc));
    }
  }

  vec3 base = mix(uColorA, uColorB, 0.15 + 0.34 * density);
  vec3 col = base * (1.0 + 0.8 * backlit + uAudio * 0.3);
  col += uColorB * pow(density, 6.0) * (0.2 + backlit * 0.35);
  col *= mix(0.12, 1.0, shadow);

  float alpha = density * uOpacity * (0.9 + 0.3 * backlit) * mix(0.3, 1.0, shadow);
  gl_FragColor = vec4(col, alpha);
}
`;

const CRYSTAL_VERTEX = /* glsl */ `
varying vec3 vObjPos;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;
void main() {
  vObjPos = position;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

const CRYSTAL_FRAGMENT = /* glsl */ `
uniform float uTime;
uniform vec3 uSunDir;
uniform vec3 uSunColor;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;
uniform float uHover;
uniform float uExplode;
uniform float uAudio;

varying vec3 vObjPos;
varying vec3 vWorldPos;
varying vec3 vWorldNormal;

${GLSL_NOISE}

void main() {
  vec3 p = normalize(vObjPos);
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 L = normalize(uSunDir);

  float ndl = max(dot(N, L), 0.0);
  float fres = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.4);

  float veins = 1.0 - abs(fbm3(p * 3.4 + vec3(0.0, uTime * 0.06, 0.0)));
  veins = pow(clamp(veins, 0.0, 1.0), 7.0);

  float facet = hash21(vec2(N.x * 173.0 + N.y * 311.0, N.z * 127.0 + N.y * 59.0));

  vec3 col = uColorA * 0.35;
  col += uColorB * (0.1 + ndl * 0.72);
  col += uColorB * fres * 0.85;
  col += uColorC * veins * (0.25 + ndl * 0.8) * (0.8 + uAudio * 1.6);
  col *= 0.62 + facet * 0.58;
  col += uColorB * facet * 0.14;

  vec3 R = reflect(-L, N);
  float glint = pow(max(dot(R, V), 0.0), 140.0);
  col += uColorC * glint * (1.4 + uHover);

  col += uColorC * uHover * fres * 0.7;
  col += uColorC * uExplode * (0.4 + fres);

  gl_FragColor = vec4(col, 1.0);
}
`;

const DEFAULTS = {
  gas: {
    a: 0x06222b,
    b: 0x33958f,
    c: 0xd8b372,
    d: 0xc2633d,
    rim: 0x6fe9d8,
    atmo: 0x63e2d6
  },
  pearl: {
    a: 0x160a19,
    b: 0xd6529f,
    c: 0xffce8c,
    d: 0x7fe8ff,
    rim: 0xffa8d8,
    atmo: 0xff9fd6
  }
};

function color(value, fallback) {
  return new THREE.Color(value === undefined ? fallback : value);
}

export function createPlanetMaterial(config) {
  const kind = config.kind || 'gas';
  const palette = { ...DEFAULTS[kind], ...(config.palette || {}) };
  const rings = config.rings || null;
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.6, 0.5, 0.4).normalize() },
    uLocalSun: { value: new THREE.Vector3(0.6, 0.5, 0.4).normalize() },
    uSunColor: { value: new THREE.Color(config.sunColor || 0xffe3c0) },
    uSunIntensity: { value: config.sunIntensity ?? 2.35 },
    uAmbient: { value: new THREE.Color(config.ambient || 0x122a30) },
    uColorA: { value: color(palette.a) },
    uColorB: { value: color(palette.b) },
    uColorC: { value: color(palette.c) },
    uColorD: { value: color(palette.d) },
    uRimColor: { value: color(palette.rim) },
    uSeed: { value: config.seed ?? Math.random() * 10 },
    uStretch: { value: 0 },
    uHover: { value: 0 },
    uExplode: { value: 0 },
    uAudio: { value: 0 },
    uHasRings: { value: rings ? 1 : 0 },
    uRingInner: { value: rings ? rings.inner : 1 },
    uRingOuter: { value: rings ? rings.outer : 2 },
    uRingSeed: { value: rings ? rings.seed ?? 1.3 : 1.3 }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    defines: kind === 'pearl' ? { PLANET_PEARL: '' } : {},
    vertexShader: PLANET_VERTEX,
    fragmentShader: PLANET_FRAGMENT
  });
  material.extensions = { derivatives: true };
  return material;
}

export function createAtmosphereMaterial(config = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(config.color || 0x63e2d6) },
      uSunDir: { value: new THREE.Vector3(0.6, 0.5, 0.4).normalize() },
      uIntensity: { value: config.intensity ?? 0.85 },
      uPower: { value: config.power ?? 3.6 },
      uHover: { value: 0 },
      uStretch: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.BackSide,
    blending: THREE.AdditiveBlending,
    vertexShader: ATMO_VERTEX,
    fragmentShader: ATMO_FRAGMENT
  });
}

export function createRingMaterial(config) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: new THREE.Vector3(0.6, 0.5, 0.4).normalize() },
      uColorA: { value: new THREE.Color(config.colorA || 0xe8c79e) },
      uColorB: { value: new THREE.Color(config.colorB || 0x8fe8da) },
      uPlanetCenter: { value: new THREE.Vector3() },
      uPlanetRadius: { value: config.planetRadius ?? 1.2 },
      uInner: { value: config.inner },
      uOuter: { value: config.outer },
      uSeed: { value: config.seed ?? 1.3 },
      uOpacity: { value: config.opacity ?? 0.6 },
      uAudio: { value: 0 },
      uTime: { value: 0 }
    },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: RING_VERTEX,
    fragmentShader: RING_FRAGMENT
  });
}

/**
 * Build a complete planet: surface, atmospheric limb and optional rings.
 * Returns a group plus an `update` that keeps every shader locked to the
 * shared sun and camera.
 */
export function createPlanet(config = {}) {
  const radius = config.radius ?? 1;
  const low = Boolean(config.low);
  const group = new THREE.Group();

  const material = createPlanetMaterial(config);
  const geometry = new THREE.SphereGeometry(radius, low ? 48 : 80, low ? 30 : 48);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  group.add(mesh);

  let atmosphere = null;
  if (config.atmosphere !== false) {
    const atmoConfig = config.atmosphere || {};
    const atmoMaterial = createAtmosphereMaterial(atmoConfig);
    atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(radius * (atmoConfig.scale ?? 1.035), low ? 32 : 56, low ? 20 : 32),
      atmoMaterial
    );
    atmosphere.renderOrder = 3;
    group.add(atmosphere);
  }

  let rings = null;
  if (config.rings) {
    const ringConfig = config.rings;
    const ringMaterial = createRingMaterial({
      ...ringConfig,
      planetRadius: radius
    });
    const ringGeometry = new THREE.RingGeometry(ringConfig.inner, ringConfig.outer, low ? 120 : 180, 3);
    const meshRing = new THREE.Mesh(ringGeometry, ringMaterial);
    meshRing.rotation.x = -Math.PI / 2;
    meshRing.renderOrder = 2;
    group.add(meshRing);
    rings = { mesh: meshRing, material: ringMaterial };

    if (ringConfig.secondary !== false) {
      const outerInner = ringConfig.outer * 1.06;
      const outerOuter = ringConfig.outer * 1.55;
      const secondaryMaterial = createRingMaterial({
        ...ringConfig,
        inner: outerInner,
        outer: outerOuter,
        opacity: (ringConfig.opacity ?? 0.6) * 0.3,
        seed: (ringConfig.seed ?? 1.3) + 2.7,
        planetRadius: radius
      });
      const secondaryMesh = new THREE.Mesh(
        new THREE.RingGeometry(outerInner, outerOuter, low ? 96 : 140, 3),
        secondaryMaterial
      );
      secondaryMesh.rotation.x = -Math.PI / 2;
      secondaryMesh.renderOrder = 2;
      group.add(secondaryMesh);
      rings.secondary = { mesh: secondaryMesh, material: secondaryMaterial };
    }
  }

  const quat = new THREE.Quaternion();
  const localSun = new THREE.Vector3();
  const worldCenter = new THREE.Vector3();

  function update(time, sunDir, camera, opts = {}) {
    const stretch = opts.stretch ?? 0;
    material.uniforms.uTime.value = time;
    material.uniforms.uSunDir.value.copy(sunDir);
    material.uniforms.uStretch.value = stretch;
    material.uniforms.uHover.value = opts.hover ?? 0;
    material.uniforms.uExplode.value = opts.explode ?? 0;
    material.uniforms.uAudio.value = opts.audio ?? 0;

    group.getWorldQuaternion(quat).invert();
    localSun.copy(sunDir).applyQuaternion(quat).normalize();
    material.uniforms.uLocalSun.value.copy(localSun);

    if (atmosphere) {
      atmosphere.material.uniforms.uSunDir.value.copy(sunDir);
      atmosphere.material.uniforms.uStretch.value = stretch;
      atmosphere.material.uniforms.uHover.value = opts.hover ?? 0;
    }

    if (rings) {
      group.getWorldPosition(worldCenter);
      for (const layer of [rings, rings.secondary]) {
        if (!layer) continue;
        const u = layer.material.uniforms;
        u.uSunDir.value.copy(sunDir);
        u.uTime.value = time;
        u.uAudio.value = opts.audio ?? 0;
        u.uPlanetCenter.value.copy(worldCenter);
      }
    }
  }

  return { group, mesh, material, atmosphere, rings, update };
}

export function createCrystalMaterial(config = {}) {
  const uniforms = {
    uTime: { value: 0 },
    uSunDir: { value: new THREE.Vector3(0.6, 0.5, 0.4).normalize() },
    uSunColor: { value: new THREE.Color(0xffe3c0) },
    uColorA: { value: new THREE.Color(config.a || 0x06211f) },
    uColorB: { value: new THREE.Color(config.b || 0x3f9c95) },
    uColorC: { value: new THREE.Color(config.c || 0x8ff6e3) },
    uHover: { value: 0 },
    uExplode: { value: 0 },
    uAudio: { value: 0 }
  };
  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: CRYSTAL_VERTEX,
    fragmentShader: CRYSTAL_FRAGMENT
  });
}
