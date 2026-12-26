import * as THREE from 'three';
import { wind } from './wind.js';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const easeInOut = (t) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const lerp = (a, b, t) => a + (b - a) * t;

const DURATION = 26.0;

/**
 * Single continuous Catmull-Rom spline cinematic (~26s, OBS-ready):
 *  - Starts low at the front with sparse candles & transparent "다영"
 *  - Smoothly rises and orbits 360° around the tree with one gentle breeze
 *  - Ignites fast (2.5s burn) mid-orbit, while lavender wire lanterns light up linearly
 *  - Reveals the glowing "다영" ornament, then zooms out & revolves to frame the entire tree + star
 */
export function createCinematic({ tree, daYoungRing, lavenderLanterns, camera, orbit, bloomPass, onStateChange }) {
  // Continuous 3D camera path (zero cuts, zero shaky filler)
  const posCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 2.2, 15.0),      // low-angle front start
    new THREE.Vector3(10.5, 8.5, 16.5),   // sweeping right & rising
    new THREE.Vector3(23.0, 15.0, 4.0),   // east side, high view
    new THREE.Vector3(12.0, 17.5, -21.0), // behind tree, looking over boughs
    new THREE.Vector3(-21.0, 13.5, -8.0), // west side, during fast fire
    new THREE.Vector3(-10.0, 11.2, 16.5), // coming back around front
    new THREE.Vector3(0, 10.8, 18.5),     // close reveal of glowing 다영
    new THREE.Vector3(24.0, 15.5, 29.0),  // zooming out & revolving right
    new THREE.Vector3(38.0, 16.5, 0.0),   // full-tree + star wide revolve
    new THREE.Vector3(24.0, 16.0, -30.0), // continuing wide revolve
    new THREE.Vector3(-24.0, 15.5, 30.0), // wide front-left
    new THREE.Vector3(0, 15.0, 39.0),     // final wide hero shot showing entire tree + star
  ], false, 'catmullrom', 0.5);

  const targetCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 6.5, 0),
    new THREE.Vector3(0, 12.5, 0),
    new THREE.Vector3(0, 13.5, 0),
    new THREE.Vector3(0, 13.0, 0),
    new THREE.Vector3(0, 11.8, 0),
    new THREE.Vector3(0, 10.6, 2.5),
    new THREE.Vector3(0, 10.2, 4.8),
    new THREE.Vector3(0, 13.0, 0),
    new THREE.Vector3(0, 13.2, 0),
    new THREE.Vector3(0, 13.2, 0),
    new THREE.Vector3(0, 13.2, 0),
    new THREE.Vector3(0, 13.2, 0),
  ], false, 'catmullrom', 0.5);

  const tmpPos = new THREE.Vector3();
  const tmpTarget = new THREE.Vector3();

  let active = false;
  let t = 0;
  let gustDone = false;
  let ignited = false;
  let extinguishedFire = false;

  function syncOrbitFromCamera() {
    const offset = camera.position.clone().sub(orbit.target);
    orbit.radius = offset.length();
    orbit.phi = Math.acos(Math.max(-1, Math.min(1, offset.y / Math.max(0.001, orbit.radius))));
    orbit.theta = Math.atan2(offset.x, offset.z);
  }

  function start() {
    if (active) return;
    active = true;
    t = 0;
    gustDone = ignited = extinguishedFire = false;

    tree.reset();
    tree.setLit(0.16);
    if (daYoungRing) daYoungRing.setReveal(0);
    if (lavenderLanterns) lavenderLanterns.setProgress(0);
    wind.setStorm(0.2, 0.5);
    if (onStateChange) onStateChange(true);
  }

  function stop() {
    if (!active) return;
    active = false;
    wind.setStorm(0.25, 1.5);
    bloomPass.strength = 0.52;
    if (daYoungRing) daYoungRing.setReveal(1.0);
    if (lavenderLanterns) lavenderLanterns.setProgress(1.0);
    syncOrbitFromCamera();
    if (onStateChange) onStateChange(false);
  }

  function update(dt) {
    if (!active) return false;
    t += dt;

    if (t >= DURATION) {
      stop();
      return false;
    }

    const u = easeInOut(t / DURATION);
    posCurve.getPointAt(u, tmpPos);
    targetCurve.getPointAt(u, tmpTarget);

    camera.position.copy(tmpPos);
    orbit.target.copy(tmpTarget);
    camera.lookAt(tmpTarget);

    // Candles light up smoothly in the first 5.5 seconds
    if (t < 6.0) {
      tree.setLit(lerp(0.16, 1.0, easeInOut(t / 5.5)));
    }

    // Lavender strip lights up linearly across the shot so it's 100% lit before the wide revolve
    if (lavenderLanterns) {
      lavenderLanterns.setProgress(clamp01((t - 1.5) / 16.5));
    }

    // Single gentle breeze at t = 6.5s
    if (!gustDone && t >= 6.5) {
      gustDone = true;
      wind.setStorm(0.65, 1.2);
      tree.gust({ x: 18, z: 4 }, 0.42);
    }

    // Fast fire (burns within 2.5s) at t = 9.8s, then back to warm candles at t = 13.8s
    if (!ignited && t >= 9.8) {
      ignited = true;
      tree.ignite(2.5);
    }
    if (!extinguishedFire && t >= 13.8) {
      extinguishedFire = true;
      wind.setStorm(0.22, 1.5);
      tree.setLit(1);
    }

    // Bloom gently swells during fire, then settles
    const fireBell = Math.exp(-Math.pow((t - 11.8) / 2.2, 2));
    bloomPass.strength = 0.52 + fireBell * 0.26;

    // "다영" stays transparent at start, then fades in and lights up before & during the final wide revolve
    if (daYoungRing) {
      daYoungRing.setReveal(easeInOut((t - 14.0) / 3.2));
    }

    return true;
  }

  return {
    get active() { return active; },
    start,
    stop,
    update,
  };
}
