import * as THREE from 'three';

/* ============================================================
   PARTICLE SYSTEMS
   ------------------------------------------------------------
   Four independent layers, each with its own job:
     · starfield   — two populations (field + galactic band)
     · motes       — slow foreground dust, parallax + audio
     · halo dust   — a wide accretion disk around the core
     · sparks      — pooled burst debris with real velocity
   Everything is additive, depth-aware and DPR corrected.
   ============================================================ */

const TAU = Math.PI * 2;

function gaussian() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v);
}

/* ------------------------------------------------------------
   Starfield
   ---------------------------------------------------------- */

export function createStarfield(config = {}) {
  const count = config.count ?? 4800;
  const dpr = config.dpr ?? 1;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);
  const flares = new Float32Array(count);

  const palette = [
    new THREE.Color(0xd8f8f2),
    new THREE.Color(0xffedcb),
    new THREE.Color(0xb6c9ff),
    new THREE.Color(0xe8d8ff),
    new THREE.Color(0xffffff),
    new THREE.Color(0xffc9a3)
  ];
  const weights = [0.24, 0.2, 0.22, 0.12, 0.14, 0.08];

  const bandNormal = new THREE.Vector3(0.36, 0.82, 0.44).normalize();
  const bandCount = Math.floor(count * 0.6);

  function pickColor() {
    let r = Math.random();
    let index = 0;
    for (let i = 0; i < weights.length; i += 1) {
      if (r < weights[i]) { index = i; break; }
      r -= weights[i];
    }
    const color = palette[index].clone();
    color.multiplyScalar(0.8 + Math.random() * 0.5);
    return color;
  }

  for (let i = 0; i < count; i += 1) {
    let x;
    let y;
    let z;
    if (i < bandCount) {
      /* Concentrate stars along a great circle — a faint Milky Way. */
      const theta = Math.random() * TAU;
      const scatter = gaussian() * 0.11;
      const dir = new THREE.Vector3(Math.cos(theta), 0, Math.sin(theta));
      dir.addScaledVector(bandNormal, scatter);
      dir.normalize();
      const radius = 16 + Math.pow(Math.random(), 0.7) * 38;
      x = dir.x * radius;
      y = dir.y * radius;
      z = dir.z * radius;
    } else {
      const radius = 13 + Math.random() * 42;
      const theta = Math.random() * TAU;
      const v = Math.random() * 2 - 1;
      const phi = Math.acos(v);
      x = radius * Math.sin(phi) * Math.cos(theta);
      y = radius * Math.cos(phi);
      z = radius * Math.sin(phi) * Math.sin(theta);
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;

    const color = pickColor();
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;

    const bright = Math.random() < 0.022;
    sizes[i] = bright ? 1.6 + Math.random() * 1.9 : 0.32 + Math.pow(Math.random(), 2.2) * 1.35;
    phases[i] = Math.random() * 100;
    flares[i] = bright ? 0.7 + Math.random() * 0.5 : 0.05;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
  geometry.setAttribute('aFlare', new THREE.BufferAttribute(flares, 1));

  const uniforms = {
    uTime: { value: 0 },
    uDpr: { value: dpr },
    uAudio: { value: 0 }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSize;
      attribute float aPhase;
      attribute float aFlare;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uDpr;
      uniform float uAudio;
      varying vec3 vColor;
      varying float vPhase;
      varying float vFlare;
      varying float vBright;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float pulse = 0.72 + 0.28 * sin(uTime * (0.35 + fract(aPhase) * 0.5) + aPhase);
        gl_PointSize = aSize * uDpr * (76.0 / max(1.0, -mv.z)) * (0.9 + pulse * 0.2) * (1.0 + uAudio * 0.1);
        gl_Position = projectionMatrix * mv;
        vColor = aColor;
        vPhase = aPhase;
        vFlare = aFlare;
        vBright = pulse;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vPhase;
      varying float vFlare;
      varying float vBright;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        if (d > 0.5) discard;
        float core = smoothstep(0.5, 0.0, d);
        float alpha = pow(core, 2.4) * vBright;

        /* Diffraction cross on the brightest stars only. */
        float sx = max(0.0, 1.0 - abs(c.x) * 26.0) * max(0.0, 1.0 - abs(c.y) * 2.4);
        float sy = max(0.0, 1.0 - abs(c.y) * 26.0) * max(0.0, 1.0 - abs(c.x) * 2.4);
        alpha += (sx + sy) * vFlare * 0.55 * vBright;

        vec3 color = vColor * (1.0 + vFlare * 0.35);
        gl_FragColor = vec4(color, alpha);
      }
    `
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = -6;

  const group = new THREE.Group();
  group.add(points);

  return { group, points, material, uniforms, update: (time, audio) => {
    uniforms.uTime.value = time;
    uniforms.uAudio.value = audio;
    points.rotation.y += 0.00004;
  } };
}

/* ------------------------------------------------------------
   Foreground motes
   ---------------------------------------------------------- */

export function createMotes(config = {}) {
  const count = config.count ?? 900;
  const dpr = config.dpr ?? 1;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const sizes = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const palette = [
    new THREE.Color(0x7fe3d2),
    new THREE.Color(0xe8c79e),
    new THREE.Color(0xb9a7ff),
    new THREE.Color(0xff9fd6)
  ];

  for (let i = 0; i < count; i += 1) {
    const radius = 1.8 + Math.pow(Math.random(), 0.55) * 10;
    const theta = Math.random() * TAU;
    const phi = Math.acos(Math.random() * 2 - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.cos(phi) * 0.72;
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
    seeds[i] = Math.random();
    sizes[i] = 0.4 + Math.pow(Math.random(), 1.6) * 1.6;
    const color = palette[Math.floor(Math.random() * palette.length)];
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

  const uniforms = {
    uTime: { value: 0 },
    uDpr: { value: dpr },
    uAudio: { value: 0 }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSeed;
      attribute float aSize;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uDpr;
      uniform float uAudio;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vColor = aColor;
        float angle = uTime * (0.008 + aSeed * 0.022) + aSeed * 6.28318;
        vec3 p = position;
        float s = sin(angle);
        float c = cos(angle);
        p.xz = mat2(c, -s, s, c) * p.xz;
        p.y += sin(uTime * 0.18 + aSeed * 12.0) * 0.22;
        p += vec3(
          sin(uTime * 0.11 + aSeed * 21.0),
          cos(uTime * 0.09 + aSeed * 17.0),
          sin(uTime * 0.07 + aSeed * 29.0)
        ) * 0.16;
        p *= 1.0 + uAudio * 0.06;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uDpr * (46.0 / max(1.0, -mv.z)) * (1.0 + uAudio * 0.25);
        gl_Position = projectionMatrix * mv;
        vAlpha = 0.22 + 0.3 * (0.5 + 0.5 * sin(uTime * 0.6 + aSeed * 14.0));
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.02, d);
        a *= a;
        gl_FragColor = vec4(vColor, a * vAlpha * 0.55);
      }
    `
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = -1;

  return { points, material, uniforms, update: (time, audio) => {
    uniforms.uTime.value = time;
    uniforms.uAudio.value = audio;
  } };
}

/* ------------------------------------------------------------
   Accretion halo — a wide, differentially rotating dust disk
   ---------------------------------------------------------- */

export function createAccretionDust(config = {}) {
  const count = config.count ?? 1800;
  const dpr = config.dpr ?? 1;
  const inner = config.inner ?? 1.55;
  const outer = config.outer ?? 5.6;

  const radius = new Float32Array(count);
  const angle = new Float32Array(count);
  const speed = new Float32Array(count);
  const lift = new Float32Array(count);
  const sizes = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const seeds = new Float32Array(count);

  const colorInner = new THREE.Color(0x8ff6e3);
  const colorMid = new THREE.Color(0xe8c79e);
  const colorOuter = new THREE.Color(0xb9a7ff);

  for (let i = 0; i < count; i += 1) {
    const t = Math.pow(Math.random(), 0.72);
    const r = inner + t * (outer - inner);
    radius[i] = r;
    angle[i] = Math.random() * TAU;
    /* Kepler-ish: inner dust sweeps faster. */
    speed[i] = 0.055 / Math.pow(r, 1.35) * (0.8 + Math.random() * 0.4);
    lift[i] = gaussian() * (0.02 + t * 0.09);
    sizes[i] = 0.28 + Math.pow(Math.random(), 2.0) * 0.95;
    seeds[i] = Math.random();

    const color = t < 0.45
      ? colorInner.clone().lerp(colorMid, t / 0.45)
      : colorMid.clone().lerp(colorOuter, (t - 0.45) / 0.55);
    colors[i * 3] = color.r;
    colors[i * 3 + 1] = color.g;
    colors[i * 3 + 2] = color.b;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('aRadius', new THREE.BufferAttribute(radius, 1));
  geometry.setAttribute('aAngle', new THREE.BufferAttribute(angle, 1));
  geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
  geometry.setAttribute('aLift', new THREE.BufferAttribute(lift, 1));
  geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

  const uniforms = {
    uTime: { value: 0 },
    uDpr: { value: dpr },
    uAudio: { value: 0 },
    uExplode: { value: 0 }
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aRadius;
      attribute float aAngle;
      attribute float aSpeed;
      attribute float aLift;
      attribute float aSize;
      attribute float aSeed;
      attribute vec3 aColor;
      uniform float uTime;
      uniform float uDpr;
      uniform float uAudio;
      uniform float uExplode;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float r = aRadius * (1.0 + uExplode * 1.35);
        float ang = aAngle + uTime * aSpeed * (1.0 + uAudio * 0.7);
        vec3 p = vec3(cos(ang) * r, aLift * (1.0 + uExplode * 2.2), sin(ang) * r);
        p.y += sin(uTime * 0.4 + aSeed * 18.0) * 0.045;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = aSize * uDpr * (60.0 / max(1.0, -mv.z)) * (1.0 + uExplode * 0.8);
        gl_Position = projectionMatrix * mv;

        float twinkle = 0.55 + 0.45 * sin(uTime * (0.4 + aSeed) + aSeed * 31.0);
        vAlpha = (0.07 + 0.16 * twinkle) * mix(0.9, 0.3, clamp((aRadius - 1.55) / 4.4, 0.0, 1.0));
        vColor = aColor * (0.85 + 0.4 * twinkle);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - 0.5;
        float d = length(c);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.0, d);
        a = pow(a, 2.0) + pow(smoothstep(0.12, 0.0, d), 2.0) * 0.6;
        gl_FragColor = vec4(vColor, a * vAlpha);
      }
    `
  });

  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  points.renderOrder = 1;

  const group = new THREE.Group();
  group.add(points);
  group.rotation.x = -0.34;
  group.rotation.z = 0.16;

  return {
    group,
    points,
    material,
    uniforms,
    update: (time, audio, explode) => {
      uniforms.uTime.value = time;
      uniforms.uAudio.value = audio;
      uniforms.uExplode.value = explode;
    }
  };
}

/* ------------------------------------------------------------
   Pooled spark bursts
   ---------------------------------------------------------- */

export class SparkSystem {
  constructor(config = {}) {
    this.max = config.max ?? 520;
    this.dpr = config.dpr ?? 1;
    this.cursor = 0;

    this.positions = new Float32Array(this.max * 3);
    this.velocities = new Float32Array(this.max * 3);
    this.colors = new Float32Array(this.max * 3);
    this.sizes = new Float32Array(this.max);
    this.alphas = new Float32Array(this.max);
    this.life = new Float32Array(this.max);
    this.maxLife = new Float32Array(this.max);
    this.drag = new Float32Array(this.max);

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(this.colors, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(this.sizes, 1).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('aAlpha', new THREE.BufferAttribute(this.alphas, 1).setUsage(THREE.DynamicDrawUsage));

    this.geometry = geometry;
    this.uniforms = { uDpr: { value: this.dpr }, uTime: { value: 0 } };

    this.material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute vec3 aColor;
        attribute float aSize;
        attribute float aAlpha;
        uniform float uDpr;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uDpr * (120.0 / max(1.0, -mv.z)) * (0.4 + aAlpha * 0.8);
          gl_Position = projectionMatrix * mv;
          vColor = aColor;
          vAlpha = aAlpha;
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float d = length(c);
          if (d > 0.5) discard;
          float a = smoothstep(0.5, 0.0, d);
          a = pow(a, 2.2) + pow(smoothstep(0.1, 0.0, d), 2.0) * 0.8;
          gl_FragColor = vec4(vColor, a * vAlpha);
        }
      `
    });

    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 6;

    const color = new THREE.Color();
    this._color = color;
  }

  spawn(origin, options = {}) {
    const count = options.count ?? 120;
    const speed = options.speed ?? 3.2;
    const spread = options.spread ?? 0.85;
    const size = options.size ?? 1.4;
    const lifetime = options.life ?? 1.4;
    const color = options.color ?? 0x9ff6e6;
    const directional = options.direction || null;
    this._color.set(color);

    for (let n = 0; n < count; n += 1) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.max;

      const theta = Math.random() * TAU;
      const v = Math.random() * 2 - 1;
      const phi = Math.acos(v);
      let dx = Math.sin(phi) * Math.cos(theta);
      let dy = Math.sin(phi) * Math.sin(theta);
      let dz = Math.cos(phi);
      if (directional) {
        dx = directional.x + dx * spread;
        dy = directional.y + dy * spread;
        dz = directional.z + dz * spread;
      }
      const len = Math.hypot(dx, dy, dz) || 1;
      const s = speed * (0.35 + Math.random() * 0.9);
      this.velocities[i * 3] = (dx / len) * s;
      this.velocities[i * 3 + 1] = (dy / len) * s;
      this.velocities[i * 3 + 2] = (dz / len) * s;

      this.positions[i * 3] = origin.x + (dx / len) * 0.12;
      this.positions[i * 3 + 1] = origin.y + (dy / len) * 0.12;
      this.positions[i * 3 + 2] = origin.z + (dz / len) * 0.12;

      const tint = 0.75 + Math.random() * 0.5;
      this.colors[i * 3] = this._color.r * tint;
      this.colors[i * 3 + 1] = this._color.g * tint;
      this.colors[i * 3 + 2] = this._color.b * tint;

      this.sizes[i] = size * (0.4 + Math.random() * 1.2);
      this.maxLife[i] = lifetime * (0.55 + Math.random() * 0.9);
      this.life[i] = this.maxLife[i];
      this.drag[i] = 1.6 + Math.random() * 1.8;
      this.alphas[i] = 1;
    }

    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.aColor.needsUpdate = true;
    this.geometry.attributes.aSize.needsUpdate = true;
    this.geometry.attributes.aAlpha.needsUpdate = true;
  }

  update(dt, time) {
    this.uniforms.uTime.value = time;
    let active = false;
    for (let i = 0; i < this.max; i += 1) {
      if (this.life[i] <= 0) {
        if (this.alphas[i] !== 0) {
          this.alphas[i] = 0;
          active = true;
        }
        continue;
      }
      active = true;
      this.life[i] -= dt;
      const t = Math.max(this.life[i], 0) / this.maxLife[i];
      const drag = Math.exp(-this.drag[i] * dt);
      this.velocities[i * 3] *= drag;
      this.velocities[i * 3 + 1] = this.velocities[i * 3 + 1] * drag - 0.9 * dt;
      this.velocities[i * 3 + 2] *= drag;
      this.positions[i * 3] += this.velocities[i * 3] * dt;
      this.positions[i * 3 + 1] += this.velocities[i * 3 + 1] * dt;
      this.positions[i * 3 + 2] += this.velocities[i * 3 + 2] * dt;
      this.alphas[i] = Math.pow(t, 1.4);
    }
    if (!active) return;
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.aAlpha.needsUpdate = true;
  }

  setDpr(dpr) {
    this.dpr = dpr;
    this.uniforms.uDpr.value = dpr;
  }
}
