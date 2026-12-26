import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import createTree from './tree.js';
import { createDaYoungRing } from './hangul.js';
import { createLavenderLanterns } from './lanterns.js';
import { createSnowfall } from './snowfall.js';
import { createCinematic } from './cinematic.js';
import { wind } from './wind.js';
import { TREE, MOON_DIR } from './layout.js';

const canvas = document.getElementById('canvas');

// ---------------------------------------------------------------- renderer & post-processing
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060a14);
scene.fog = new THREE.FogExp2(0x091022, 0.011);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.25;

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.2, 300);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.55,  // strength
  0.55,  // radius
  0.72   // threshold
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// ---------------------------------------------------------------- lights (matching the night arena)
const moon = new THREE.DirectionalLight(0xa9c1ff, 2.2);
moon.position.set(MOON_DIR[0] * 40, MOON_DIR[1] * 40, MOON_DIR[2] * 40);
moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048);
Object.assign(moon.shadow.camera, { left: -22, right: 22, top: 32, bottom: -16, near: 1, far: 100 });
moon.shadow.bias = -0.0005;
moon.shadow.normalBias = 0.04;
moon.shadow.radius = 2.5;

const hemi = new THREE.HemisphereLight(0x3f5a92, 0x263248, 1.05);
const fill = new THREE.DirectionalLight(0xb4a4ac, 0.75);
fill.position.set(-18, 10, 24);

const treeLight = new THREE.PointLight(0xffb45a, 42, 70, 2);
treeLight.position.set(0, 9, 8);
treeLight.castShadow = true;
treeLight.shadow.mapSize.set(1024, 1024);
treeLight.shadow.bias = -0.0012;
treeLight.shadow.normalBias = 0.03;
scene.add(moon, hemi, fill, treeLight);

// ---------------------------------------------------------------- snow ground plane (with procedural normal & sparkle)
const groundGeo = new THREE.CircleGeometry(55, 96);
groundGeo.rotateX(-Math.PI / 2);
const groundMat = new THREE.MeshStandardMaterial({
  color: 0x9eb2d4,
  roughness: 0.72,
  metalness: 0.05,
});
groundMat.onBeforeCompile = (sh) => {
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vSnowW;')
    .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvSnowW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  sh.fragmentShader = sh.fragmentShader
    .replace('#include <common>', `#include <common>
      varying vec3 vSnowW;
      float snowHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float snowNoise(vec2 p){
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(snowHash(i), snowHash(i + vec2(1.0, 0.0)), f.x),
                   mix(snowHash(i + vec2(0.0, 1.0)), snowHash(i + vec2(1.0, 1.0)), f.x), f.y);
      }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        float n1 = snowNoise(vSnowW.xz * 0.45);
        float n2 = snowNoise(vSnowW.xz * 2.1 + 4.3);
        vec3 sn = vec3((n1 - 0.5) * 0.32 + (n2 - 0.5) * 0.14, 0.0, (snowNoise(vSnowW.xz * 0.45 + 9.7) - 0.5) * 0.32);
        normal = normalize(normal + (viewMatrix * vec4(sn, 0.0)).xyz);
      }`)
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        float glint = step(0.986, snowHash(floor(vSnowW.xz * 22.0)));
        float viewSpec = pow(max(0.0, dot(normalize(vViewPosition), normal)), 6.0);
        totalEmissiveRadiance += vec3(0.75, 0.88, 1.0) * glint * viewSpec * 0.9;
      }`);
};
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.position.y = 0;
ground.receiveShadow = true;
scene.add(ground);

// ---------------------------------------------------------------- tree
const G = {
  scene,
  renderer,
  quality: 'high',
  state: 'title',
  practice: false,
  attempt: 1,
  rdt: 0.016,
  snow: { heightAt: () => 0 },
  music: { level: 0, beatPulse: 0, barPulse: 0 },
};

const tree = createTree(G);
scene.add(tree.object);
tree.init();
tree.reset();

const daYoungRing = createDaYoungRing({ x: 0, y: 10.2, z: 6.15, scale: 0.88 });
scene.add(daYoungRing.object);

const lavenderLanterns = createLavenderLanterns({ turns: 4.2, lanternCount: 54 });
scene.add(lavenderLanterns.object);

const snowfall = createSnowfall(1400);
scene.add(snowfall.object);

// ---------------------------------------------------------------- orbit camera controller
const orbit = {
  theta: 0.18,
  phi: 1.38,
  radius: 34,
  target: new THREE.Vector3(0, TREE.h * 0.46, 0),
  autoRotate: true,
  dragging: false,
  panning: false,
  lastX: 0,
  lastY: 0,
};

const keys = new Set();
const camForward = new THREE.Vector3();
const camRight = new THREE.Vector3();
const camUp = new THREE.Vector3();

function updateCamera(dt) {
  if (cinematic.active) return;

  if (orbit.autoRotate && !orbit.dragging) {
    orbit.theta += dt * 0.14;
  }

  // WASD / Arrow movement relative to camera horizontal facing
  const moveSpeed = Math.max(8, orbit.radius * 0.6) * dt;
  camForward.set(-Math.sin(orbit.theta), 0, -Math.cos(orbit.theta));
  camRight.set(Math.cos(orbit.theta), 0, -Math.sin(orbit.theta));
  if (keys.has('KeyW') || keys.has('ArrowUp')) orbit.target.addScaledVector(camForward, moveSpeed);
  if (keys.has('KeyS') || keys.has('ArrowDown')) orbit.target.addScaledVector(camForward, -moveSpeed);
  if (keys.has('KeyA') || keys.has('ArrowLeft')) orbit.target.addScaledVector(camRight, -moveSpeed);
  if (keys.has('KeyD') || keys.has('ArrowRight')) orbit.target.addScaledVector(camRight, moveSpeed);
  orbit.target.y = Math.max(0.5, Math.min(30, orbit.target.y));

  const sinPhi = Math.sin(orbit.phi);
  const camY = Math.max(0.6, orbit.target.y + orbit.radius * Math.cos(orbit.phi));
  camera.position.set(
    orbit.target.x + orbit.radius * sinPhi * Math.sin(orbit.theta),
    camY,
    orbit.target.z + orbit.radius * sinPhi * Math.cos(orbit.theta)
  );
  camera.lookAt(orbit.target);
}

canvas.addEventListener('pointerdown', (e) => {
  orbit.dragging = true;
  orbit.panning = e.button === 2 || e.shiftKey;
  orbit.lastX = e.clientX;
  orbit.lastY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', (e) => {
  if (!orbit.dragging) return;
  const dx = e.clientX - orbit.lastX;
  const dy = e.clientY - orbit.lastY;
  orbit.lastX = e.clientX;
  orbit.lastY = e.clientY;
  if (orbit.panning) {
    const panScale = orbit.radius * 0.0016;
    camRight.setFromMatrixColumn(camera.matrixWorld, 0);
    camUp.setFromMatrixColumn(camera.matrixWorld, 1);
    orbit.target.addScaledVector(camRight, -dx * panScale);
    orbit.target.addScaledVector(camUp, dy * panScale);
    orbit.target.y = Math.max(0.5, Math.min(30, orbit.target.y));
  } else {
    orbit.theta -= dx * 0.0065;
    orbit.phi = Math.max(0.08, Math.min(Math.PI - 0.12, orbit.phi - dy * 0.0065));
  }
});

function endDrag(e) {
  orbit.dragging = false;
  orbit.panning = false;
  if (e && canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  orbit.radius = Math.max(3, Math.min(80, orbit.radius + e.deltaY * 0.025));
}, { passive: false });

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
});

// ---------------------------------------------------------------- UI controls
const $ = (id) => document.getElementById(id);
let isDark = false;
let isBurning = false;
let isStorm = false;

$('btn-collapse').addEventListener('click', () => {
  const collapsed = $('hud').classList.toggle('collapsed');
  $('btn-collapse').textContent = collapsed ? '+' : '−';
});

function toggleCandles() {
  isDark = !isDark;
  if (isDark) {
    tree.goDark(1.2);
    $('btn-dark').textContent = 'Relight Candles (C)';
  } else {
    tree.setLit(1);
    $('btn-dark').textContent = 'Extinguish Candles (C)';
  }
}

function toggleFire() {
  isBurning = !isBurning;
  if (isBurning) {
    tree.ignite(5);
    $('btn-burn').textContent = 'Put Out Fire (F)';
  } else {
    tree.setLit(1);
    $('btn-burn').textContent = 'Ignite Tree (F)';
  }
}

function triggerGust() {
  const a = orbit.theta;
  tree.gust({ x: Math.sin(a) * 14, z: Math.cos(a) * 14 }, 0.9);
}

function toggleOrbit() {
  orbit.autoRotate = !orbit.autoRotate;
  $('btn-orbit').textContent = orbit.autoRotate ? 'Pause Orbit (Space)' : 'Auto Orbit (Space)';
}

function resetAll() {
  isDark = false;
  isBurning = false;
  $('btn-dark').textContent = 'Extinguish Candles (C)';
  $('btn-burn').textContent = 'Ignite Tree (F)';
  $('cages').value = '0';
  $('cages-val').textContent = '0';
  orbit.target.set(0, TREE.h * 0.46, 0);
  orbit.radius = 34;
  orbit.phi = 1.38;
  tree.setDeaths(0);
  tree.reset();
}

const cinematic = createCinematic({
  tree,
  daYoungRing,
  lavenderLanterns,
  camera,
  orbit,
  bloomPass,
  onStateChange(active) {
    document.body.classList.toggle('cinematic', active);
    $('btn-cinematic').textContent = active ? 'Stop Cinematic (P)' : 'Play Cinematic (P)';
    if (!active) {
      isDark = false;
      isBurning = false;
      isStorm = false;
      $('btn-dark').textContent = 'Extinguish Candles (C)';
      $('btn-burn').textContent = 'Ignite Tree (F)';
      $('btn-storm').textContent = 'Storm Wind';
    }
  },
});

function toggleCinematic() {
  if (cinematic.active) cinematic.stop();
  else cinematic.start();
}

$('btn-cinematic').addEventListener('click', toggleCinematic);
$('btn-gust').addEventListener('click', triggerGust);
$('btn-dark').addEventListener('click', toggleCandles);
$('btn-burn').addEventListener('click', toggleFire);
$('btn-orbit').addEventListener('click', toggleOrbit);
$('btn-reset').addEventListener('click', resetAll);

$('btn-storm').addEventListener('click', () => {
  isStorm = !isStorm;
  wind.setStorm(isStorm ? 1.0 : 0.25, 1.5);
  $('btn-storm').textContent = isStorm ? 'Calm Wind' : 'Storm Wind';
});

$('cages').addEventListener('input', (e) => {
  const n = Number(e.target.value);
  $('cages-val').textContent = n;
  tree.setDeaths(n);
});

$('btn-release').addEventListener('click', () => {
  tree.release({ x: 0, z: 14 });
});

window.addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'KeyP') toggleCinematic();
  else if (e.code === 'Escape' && cinematic.active) cinematic.stop();
  else if (e.code === 'KeyC') toggleCandles();
  else if (e.code === 'KeyG') triggerGust();
  else if (e.code === 'KeyF') toggleFire();
  else if (e.code === 'KeyR') resetAll();
  else if (e.code === 'Space') { e.preventDefault(); toggleOrbit(); }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

window.addEventListener('blur', () => keys.clear());

// ---------------------------------------------------------------- loop
let last = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;
  G.rdt = dt;

  wind.update(dt);
  cinematic.update(dt);
  tree.update(dt);
  daYoungRing.update(dt);
  lavenderLanterns.update(dt);
  snowfall.update(dt);

  const glow = tree.glow;
  const fire = tree.fire;
  treeLight.intensity = 38 * glow + 55 * fire;
  treeLight.color.setHex(0xffb45a).lerp(new THREE.Color(0xff6b22), fire);

  updateCamera(dt);
  composer.render();
}
requestAnimationFrame(animate);
