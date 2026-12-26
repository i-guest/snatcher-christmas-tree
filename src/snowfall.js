import * as THREE from 'three';
import { wind } from './wind.js';

export function createSnowfall(count = 1400) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  const seed = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 70;
    pos[i * 3 + 1] = Math.random() * 38;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 70;
    seed[i] = Math.random();
  }

  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));

  const mat = new THREE.PointsMaterial({
    color: 0xd8e6ff,
    size: 0.16,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const points = new THREE.Points(geo, mat);
  points.name = 'snowfall';
  points.frustumCulled = false;

  let time = 0;
  return {
    object: points,
    update(dt) {
      time += dt;
      const wx = wind.x * 0.45;
      const wz = wind.z * 0.45;
      const arr = geo.attributes.position.array;

      for (let i = 0; i < count; i++) {
        const idx = i * 3;
        const s = seed[i];
        const fallSpeed = 1.6 + s * 1.8;
        arr[idx] += (wx + Math.sin(time * 1.3 + s * 20) * 0.45) * dt;
        arr[idx + 1] -= fallSpeed * dt;
        arr[idx + 2] += (wz + Math.cos(time * 1.1 + s * 17) * 0.45) * dt;

        if (arr[idx + 1] < 0) arr[idx + 1] += 38;
        if (arr[idx] > 35) arr[idx] -= 70;
        else if (arr[idx] < -35) arr[idx] += 70;
        if (arr[idx + 2] > 35) arr[idx + 2] -= 70;
        else if (arr[idx + 2] < -35) arr[idx + 2] += 70;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
