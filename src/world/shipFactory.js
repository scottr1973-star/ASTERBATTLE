/**
 * Sculpted Multi-Part PBR Starfighter, Enemy Fighter, Heavy Frigate & Homing Warhead Builders
 */
import * as THREE from 'three';

export function loadPbrMat(loader, baseName, { rx = 1, ry = 1, roughness = 0.42, metalness = 0.78, emissive = 0x000000, emissiveIntensity = 0 } = {}) {
  const mk = (suf, color) => {
    const t = loader.load(`./assets/textures/${baseName}${suf}`);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const map = mk('_albedo.jpg', true);
  const normalMap = mk('_normal.jpg', false);
  const orm = mk('_orm.jpg', false);
  const cfg = { map, normalMap, roughnessMap: orm, metalnessMap: orm, aoMap: orm, roughness, metalness, envMapIntensity: 1.3 };
  if (emissive !== 0x000000) {
    cfg.emissive = new THREE.Color(emissive);
    cfg.emissiveMap = map;
    cfg.emissiveIntensity = emissiveIntensity;
  }
  return new THREE.MeshStandardMaterial(cfg);
}

export function buildHeroShip(hullMat, skin) {
  const g = new THREE.Group();

  // Sleek sculpted nose & fuselage
  const fuselage = new THREE.Mesh(new THREE.ConeGeometry(0.58, 2.5, 6), hullMat);
  fuselage.rotation.x = -Math.PI / 2;
  fuselage.scale.set(1.15, 1.0, 0.58);
  g.add(fuselage);

  // Swept delta wings
  const wingGeo = new THREE.BoxGeometry(2.8, 0.08, 0.95);
  const wings = new THREE.Mesh(wingGeo, hullMat);
  wings.position.set(0, -0.04, 0.35);
  g.add(wings);

  // Angled twin tail fins
  for (const sx of [-0.72, 0.72]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.55, 0.75), hullMat);
    fin.position.set(sx, 0.22, 0.58);
    fin.rotation.z = sx > 0 ? -0.35 : 0.35;
    g.add(fin);
  }

  // Glowing glass cockpit canopy
  const canopy = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 12),
    new THREE.MeshPhysicalMaterial({ color: 0x102840, emissive: skin.thrusterColor, emissiveIntensity: 0.35, roughness: 0.08, metalness: 0.2, clearcoat: 1.0 })
  );
  canopy.scale.set(0.85, 0.65, 1.85);
  canopy.position.set(0, 0.18, -0.1);
  g.add(canopy);

  // Twin Ion Thruster Cones + Glow
  const thrustMat = new THREE.MeshBasicMaterial({ color: skin.thrusterColor, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending });
  const thrusters = [];
  for (const sx of [-0.36, 0.36]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.95, 12), thrustMat);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(sx, -0.02, 1.35);
    g.add(cone);
    thrusters.push(cone);
  }

  // Wingtip Laser Pods
  const podMat = new THREE.MeshBasicMaterial({ color: skin.laserColor });
  for (const sx of [-1.36, 1.36]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 8), podMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(sx, -0.02, 0.05);
    g.add(pod);
  }

  g.userData.thrusters = thrusters;
  return g;
}

export function buildEnemyShip(type, hullMat, skin) {
  const color = skin.enemyPalette[(Math.random() * skin.enemyPalette.length) | 0];
  const accentMat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.85, roughness: 0.25, metalness: 0.6 });
  const g = new THREE.Group();

  if (type === 'fighter') {
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.0, 6), hullMat);
    body.rotation.x = Math.PI / 2;
    const wings = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.55), accentMat);
    wings.position.z = -0.2;
    g.add(body, wings);
    g.userData = { type, hp: 3, r: 1.25, fireCD: 1.5 };
  } else if (type === 'frigate') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 3.8), hullMat);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.65, 1.4), accentMat);
    bridge.position.set(0, 0.65, -0.5);
    const wings = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.16, 1.2), hullMat);
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 12), accentMat);
    core.position.set(0, 0, 1.85);
    g.add(hull, bridge, wings, core);
    g.userData = { type, hp: 8, r: 1.85, fireCD: 1.8 };
  } else {
    // Homing Plasma Warhead
    const shell = new THREE.Mesh(new THREE.OctahedronGeometry(0.75, 0), accentMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 20), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    g.add(shell, ring);
    g.userData = { type, hp: 2, r: 1.1, seek: 0.24, speedBoost: 1.25, ring };
  }
  return g;
}
