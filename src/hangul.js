import * as THREE from 'three';

function polyShape(pts) {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
  s.closePath();
  return s;
}

function ringShape(cx, cy, rOut, rIn) {
  const s = new THREE.Shape();
  s.absarc(cx, cy, rOut, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(cx, cy, rIn, 0, Math.PI * 2, true);
  s.holes.push(hole);
  return s;
}

function buildSyllableDa() {
  // ㄷ
  const d = polyShape([
    [-0.78, 0.56],
    [-0.12, 0.56],
    [-0.12, 0.37],
    [-0.59, 0.37],
    [-0.59, -0.27],
    [-0.12, -0.27],
    [-0.12, -0.46],
    [-0.78, -0.46],
  ]);
  // ㅏ
  const a = polyShape([
    [0.10, 0.72],
    [0.29, 0.72],
    [0.29, 0.14],
    [0.64, 0.14],
    [0.64, -0.05],
    [0.29, -0.05],
    [0.29, -0.66],
    [0.10, -0.66],
  ]);
  return [d, a];
}

function buildSyllableYoung() {
  // top-left ㅇ
  const o1 = ringShape(-0.34, 0.38, 0.34, 0.17);
  // top-right ㅕ
  const yeo = polyShape([
    [0.45, 0.78],
    [0.64, 0.78],
    [0.64, -0.02],
    [0.45, -0.02],
    [0.45, 0.14],
    [0.14, 0.14],
    [0.14, 0.31],
    [0.45, 0.31],
    [0.45, 0.45],
    [0.14, 0.45],
    [0.14, 0.62],
    [0.45, 0.62],
  ]);
  // bottom ㅇ
  const o2 = ringShape(0.0, -0.50, 0.36, 0.18);
  return [o1, yeo, o2];
}

/**
 * Creates a glowing 3D "다영" (Da Young) ornament hung on the front of the Christmas tree,
 * with a brass hanging wire & bar and red/blue glowing extruded letters.
 */
export function createDaYoungRing({ x = 0, y = 10.2, z = 6.15, scale = 0.88 } = {}) {
  const group = new THREE.Group();
  group.name = 'da-young-ornament';
  group.position.set(x, y, z);

  const extrudeOpts = {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.035,
    bevelSegments: 3,
    curveSegments: 28,
  };

  const geoDa = new THREE.ExtrudeGeometry(buildSyllableDa(), extrudeOpts);
  geoDa.center();

  const geoYoung = new THREE.ExtrudeGeometry(buildSyllableYoung(), extrudeOpts);
  geoYoung.center();

  const matRed = new THREE.MeshStandardMaterial({
    color: 0xffb8c6,
    emissive: 0xff1e42,
    emissiveIntensity: 2.35,
    roughness: 0.22,
    metalness: 0.55,
    transparent: true,
    opacity: 1,
  });

  const matBlue = new THREE.MeshStandardMaterial({
    color: 0xb8e2ff,
    emissive: 0x1e88ff,
    emissiveIntensity: 2.35,
    roughness: 0.22,
    metalness: 0.55,
    transparent: true,
    opacity: 1,
  });

  const matBrass = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    roughness: 0.3,
    metalness: 0.85,
    transparent: true,
    opacity: 1,
  });

  // Pivot at the top hanger point so it sways like a real hanging ornament
  const pivot = new THREE.Group();
  pivot.position.y = 1.65;

  const word = new THREE.Group();
  word.position.y = -1.65;

  const meshDa = new THREE.Mesh(geoDa, matRed);
  meshDa.position.x = -0.92;
  meshDa.castShadow = true;
  meshDa.receiveShadow = true;
  const meshYoung = new THREE.Mesh(geoYoung, matBlue);
  meshYoung.position.x = 0.92;
  meshYoung.castShadow = true;
  meshYoung.receiveShadow = true;

  // Brass hanger wires from the tree bough down to each letter
  const wireGeo = new THREE.CylinderGeometry(0.025, 0.025, 1.05, 8);
  const wireLeft = new THREE.Mesh(wireGeo, matBrass);
  wireLeft.position.set(-0.92, 1.12, 0);
  const wireRight = new THREE.Mesh(wireGeo, matBrass);
  wireRight.position.set(0.92, 1.12, 0);

  const barGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.9, 8);
  barGeo.rotateZ(Math.PI / 2);
  const topBar = new THREE.Mesh(barGeo, matBrass);
  topBar.position.set(0, 1.65, 0);

  word.add(meshDa, meshYoung, wireLeft, wireRight, topBar);
  pivot.add(word);
  pivot.scale.setScalar(scale);
  group.add(pivot);

  let time = 0;
  let reveal = 1.0;
  return {
    object: group,
    setReveal(v) {
      reveal = Math.max(0, Math.min(1, v));
      matRed.opacity = reveal;
      matBlue.opacity = reveal;
      matBrass.opacity = reveal;
    },
    update(dt) {
      time += dt;
      pivot.rotation.z = Math.sin(time * 1.15) * 0.045;
      pivot.rotation.x = Math.sin(time * 0.85) * 0.03;
      const glowScale = Math.pow(reveal, 1.4);
      matRed.emissiveIntensity = glowScale * (2.2 + 0.4 * Math.sin(time * 2.2));
      matBlue.emissiveIntensity = glowScale * (2.2 + 0.4 * Math.sin(time * 2.2 + Math.PI));
    },
  };
}
