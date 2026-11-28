import * as THREE from 'three';

/* ============================================================
   DISASSEMBLING LATTICE
   ------------------------------------------------------------
   The core is wrapped in a geodesic shell of metal plates. Each
   triangle is an InstancedMesh entry with its own orientation,
   spin and tumble, so the shell can breathe, hover and shatter
   outward without a single draw call per plate.
   ============================================================ */

export function createPlateShell(config = {}) {
  const radius = config.radius ?? 1.5;
  const low = Boolean(config.low);
  const palette = config.palette || [0xe8c79e, 0x8ff6e3, 0xcfd8d2];

  const source = new THREE.IcosahedronGeometry(1, 2);
  const position = source.attributes.position;
  const faceCount = Math.floor(position.count / 3);

  /* Unit equilateral triangle, centroid at origin, facing +Z. */
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0.577, 0,
    -0.5, -0.289, 0,
    0.5, -0.289, 0
  ], 3));
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.45,
    roughness: 0.38,
    emissive: 0x143c38,
    emissiveIntensity: 0.85,
    envMapIntensity: 0.75,
    side: THREE.DoubleSide,
    flatShading: true
  });

  const stride = config.stride ?? 3;
  const faceIndices = [];
  for (let f = 0; f < faceCount; f += 1) {
    if (f % stride === 0 || f === faceCount - 1) faceIndices.push(f);
  }

  const mesh = new THREE.InstancedMesh(geometry, material, faceIndices.length);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;

  const plates = [];
  const dummy = new THREE.Object3D();
  const centroid = new THREE.Vector3();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const color = new THREE.Color();

  for (let n = 0; n < faceIndices.length; n += 1) {
    const f = faceIndices[n];
    const i = f * 3;
    a.fromBufferAttribute(position, i);
    b.fromBufferAttribute(position, i + 1);
    c.fromBufferAttribute(position, i + 2);
    centroid.copy(a).add(b).add(c).divideScalar(3);
    const dir = centroid.clone().normalize();
    const edge = a.distanceTo(b) * radius;

    const quat = new THREE.Quaternion().setFromUnitVectors(zAxis, dir);
    const spinQuat = new THREE.Quaternion().setFromAxisAngle(zAxis, Math.random() * Math.PI * 2);
    quat.multiply(spinQuat);

    const scale = edge * (0.56 + Math.random() * 0.14);
    plates.push({
      dir,
      quat,
      scale,
      depth: Math.random(),
      spin: (Math.random() - 0.5) * 0.35,
      tumble: new THREE.Vector3(
        Math.random() - 0.5,
        Math.random() - 0.5,
        Math.random() - 0.5
      ).multiplyScalar(2.2),
      phase: Math.random() * Math.PI * 2
    });

    color.set(palette[f % palette.length]).multiplyScalar(0.7 + Math.random() * 0.3);
    mesh.setColorAt(n, color);

    dummy.position.copy(dir).multiplyScalar(radius);
    dummy.quaternion.copy(quat);
    dummy.scale.setScalar(scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(n, dummy.matrix);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  source.dispose();

  function update(time, explode, hover) {
    for (let f = 0; f < plates.length; f += 1) {
      const plate = plates[f];
      const push = radius * (1 + hover * 0.025 + explode * (0.85 + plate.depth * 1.35) +
        Math.sin(time * 0.42 + plate.phase) * 0.008);
      dummy.position.copy(plate.dir).multiplyScalar(push);
      dummy.quaternion.copy(plate.quat);
      dummy.rotateZ(time * plate.spin + plate.phase * 0.15);
      if (explode > 0.001) {
        dummy.rotateX(explode * plate.tumble.x);
        dummy.rotateY(explode * plate.tumble.y);
        dummy.rotateZ(explode * plate.tumble.z);
      }
      dummy.scale.setScalar(plate.scale * (1 + explode * 0.22));
      dummy.updateMatrix();
      mesh.setMatrixAt(f, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  return { mesh, plates, material, update };
}

/* ------------------------------------------------------------
   Orbital debris (shards)
   ---------------------------------------------------------- */

export function createShardField(config = {}) {
  const count = config.count ?? 64;
  const low = Boolean(config.low);
  const palette = config.palette || [0xe8c79e, 0x8ff6e3, 0xb9a7ff];

  const geometry = new THREE.TetrahedronGeometry(0.045, 0);
  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.7,
    roughness: 0.3,
    emissive: 0x2a6a62,
    emissiveIntensity: 1.9,
    envMapIntensity: 1.2
  });

  const mesh = new THREE.InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.castShadow = true;
  mesh.frustumCulled = false;

  const shards = [];
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < count; i += 1) {
    const orbit = 1.5 + Math.pow(Math.random(), 0.8) * 1.5;
    const angle = Math.random() * Math.PI * 2;
    const y = (Math.random() - 0.5) * 2.6;
    shards.push({
      base: new THREE.Vector3(Math.cos(angle) * orbit, y, Math.sin(angle) * orbit),
      phase: Math.random() * Math.PI * 2,
      speed: 0.18 + Math.random() * 0.55,
      scale: 0.3 + Math.pow(Math.random(), 1.6) * 1.0,
      tumble: new THREE.Vector3(Math.random(), Math.random(), Math.random())
    });
    color.set(palette[i % palette.length]).multiplyScalar(0.7 + Math.random() * 0.5);
    mesh.setColorAt(i, color);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

  function update(time, explode, hover) {
    for (let i = 0; i < shards.length; i += 1) {
      const shard = shards[i];
      const factor = 1 + explode * (1.6 + shard.scale) + hover * 0.02 +
        Math.sin(time * shard.speed + shard.phase) * 0.035;
      dummy.position.copy(shard.base).multiplyScalar(factor);
      dummy.rotation.set(
        time * shard.speed * 0.7 + shard.phase,
        time * shard.speed * 0.45,
        shard.phase + explode * shard.tumble.x * 3
      );
      dummy.scale.setScalar(shard.scale * (1 + explode * 0.9));
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  update(0, 0, 0);

  return { mesh, shards, material, update };
}
