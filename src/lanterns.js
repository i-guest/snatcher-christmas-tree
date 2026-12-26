import * as THREE from 'three';
import { TREE } from './layout.js';

/**
 * Creates a spiraling lavender strip of wire lanterns draped around the Christmas tree.
 * Supports linear progressive light-up via `setProgress(0..1)`.
 */
export function createLavenderLanterns({ turns = 4.2, lanternCount = 54 } = {}) {
  const group = new THREE.Group();
  group.name = 'lavender-wire-lanterns';

  const H = TREE.h;
  const R0 = TREE.r;
  const radiusAt = (y) => R0 * 1.06 * Math.pow(1 - Math.min(1, Math.max(0, (y - 3.6) / (H - 4.8))), 0.86) + 0.55;

  const pathPoints = [];
  const steps = 160;
  for (let i = 0; i <= steps; i++) {
    const k = i / steps;
    const y = 3.8 + k * (H - 6.0);
    const a = k * turns * Math.PI * 2;
    const sag = Math.sin(k * lanternCount * Math.PI) * 0.12;
    const r = radiusAt(y);
    pathPoints.push(new THREE.Vector3(Math.sin(a) * r, y - Math.abs(sag), Math.cos(a) * r));
  }

  const curve = new THREE.CatmullRomCurve3(pathPoints);
  const wireGeo = new THREE.TubeGeometry(curve, 220, 0.025, 6, false);
  const wireMat = new THREE.MeshStandardMaterial({
    color: 0x1e1829,
    roughness: 0.55,
    metalness: 0.75,
  });
  const wireMesh = new THREE.Mesh(wireGeo, wireMat);
  wireMesh.castShadow = true;
  group.add(wireMesh);

  const bulbGeo = new THREE.SphereGeometry(0.14, 14, 12);
  bulbGeo.scale(0.85, 1.25, 0.85);

  const uProgress = { value: 1.0 };
  const uPulse = { value: 2.3 };

  const bulbMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6d9ff,
    emissive: 0xa67dff,
    emissiveIntensity: 1.0,
    roughness: 0.12,
    metalness: 0.05,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });

  bulbMat.onBeforeCompile = (sh) => {
    sh.uniforms.uProgress = uProgress;
    sh.uniforms.uPulse = uPulse;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aT;\nvarying float vLanternT;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLanternT = aT;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uProgress;\nuniform float uPulse;\nvarying float vLanternT;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float litFactor = smoothstep(vLanternT - 0.035, vLanternT + 0.015, uProgress);
        totalEmissiveRadiance *= litFactor * uPulse;`
      );
  };

  const capGeo = new THREE.CylinderGeometry(0.07, 0.11, 0.09, 10);
  const capMat = new THREE.MeshStandardMaterial({
    color: 0x261f33,
    roughness: 0.35,
    metalness: 0.85,
  });

  const aT = new Float32Array(lanternCount);
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lanternCount);
  const caps = new THREE.InstancedMesh(capGeo, capMat, lanternCount);
  caps.castShadow = true;

  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3(1, 1, 1);
  const p = new THREE.Vector3();

  for (let i = 0; i < lanternCount; i++) {
    const t = (i + 0.5) / lanternCount;
    aT[i] = t;
    curve.getPointAt(t, p);
    m.compose(p.clone().add(new THREE.Vector3(0, -0.15, 0)), q, s);
    bulbs.setMatrixAt(i, m);
    m.compose(p.clone().add(new THREE.Vector3(0, -0.02, 0)), q, s);
    caps.setMatrixAt(i, m);
  }
  bulbGeo.setAttribute('aT', new THREE.InstancedBufferAttribute(aT, 1));
  bulbs.instanceMatrix.needsUpdate = true;
  caps.instanceMatrix.needsUpdate = true;

  group.add(bulbs, caps);

  const lavLightA = new THREE.PointLight(0xb28dff, 14, 28, 2);
  lavLightA.position.set(5.5, 8.5, 5.5);
  const lavLightB = new THREE.PointLight(0xb28dff, 14, 28, 2);
  lavLightB.position.set(-5.5, 11.5, -4.5);
  group.add(lavLightA, lavLightB);

  let time = 0;
  return {
    object: group,
    setProgress(v) {
      uProgress.value = Math.max(0, Math.min(1, v));
    },
    update(dt) {
      time += dt;
      uPulse.value = 2.15 + 0.28 * Math.sin(time * 1.9);
      const pLight = uProgress.value;
      lavLightA.intensity = pLight * (12 + 2.5 * Math.sin(time * 1.9));
      lavLightB.intensity = pLight * (12 + 2.5 * Math.cos(time * 1.7));
      group.rotation.y = Math.sin(time * 0.45) * 0.006;
    },
  };
}
