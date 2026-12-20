/**
 * Articulated 3D Space Enemy Craft & Alien Bio-Creature Factory (v3 Expanded Roster)
 * 10 distinct multi-part PBR-textured 3D articulated ships, creatures & ordnance:
 *   Craft: viper, phantom, mantis, frigate (boss), carrier (boss), warhead
 *   Creatures: manta, scarab, medusa, kraken, wyrm (boss)
 */
import * as THREE from 'three';

export const ENEMY_SPECS = {
  viper: { name: 'VIPER-X INTERCEPTOR', cls: 'INTERCEPTOR', kind: 'craft', hp: 3, score: 180, radius: 1.85, speed: 38, fireRate: 1.85, radarColor: '#ff9e3d', isBoss: false },
  phantom: { name: 'PHANTOM-9 BOMBER', cls: 'STEALTH WING', kind: 'craft', hp: 5, score: 290, radius: 2.35, speed: 32, fireRate: 2.0, radarColor: '#ff6644', isBoss: false },
  mantis: { name: 'MANTIS GUNSHIP', cls: 'HEAVY GUNSHIP', kind: 'craft', hp: 7, score: 380, radius: 2.6, speed: 24, fireRate: 2.1, radarColor: '#ff5a3d', isBoss: false },
  frigate: { name: 'DREADNOUGHT FRIGATE', cls: 'CAPITAL SHIP', kind: 'craft', hp: 28, score: 1500, radius: 4.8, speed: 14, fireRate: 2.4, radarColor: '#ff2b55', isBoss: true },
  carrier: { name: 'AEGIS CARRIER', cls: 'BATTLECRUISER', kind: 'craft', hp: 34, score: 1850, radius: 5.2, speed: 13, fireRate: 2.3, radarColor: '#00f0ff', isBoss: true },
  warhead: { name: 'SEEKER WARHEAD', cls: 'ORDNANCE', kind: 'warhead', hp: 1, score: 120, radius: 1.15, speed: 44, fireRate: 999, radarColor: '#ff2442', isBoss: false },
  manta: { name: 'VOID MANTA', cls: 'BIO-RAY', kind: 'creature', hp: 5, score: 320, radius: 2.6, speed: 30, fireRate: 2.1, radarColor: '#e040ff', isBoss: false },
  scarab: { name: 'PLASMA SCARAB', cls: 'VOID PREDATOR', kind: 'creature', hp: 6, score: 360, radius: 2.4, speed: 34, fireRate: 1.9, radarColor: '#48f5ff', isBoss: false },
  medusa: { name: 'ASTRAL MEDUSA', cls: 'BIO-LEVIATHAN', kind: 'creature', hp: 8, score: 440, radius: 2.9, speed: 22, fireRate: 2.2, radarColor: '#ff52e0', isBoss: false },
  kraken: { name: 'NEBULA KRAKEN', cls: 'VOID STALKER', kind: 'creature', hp: 10, score: 540, radius: 3.1, speed: 20, fireRate: 2.35, radarColor: '#c44dff', isBoss: false },
  wyrm: { name: 'SOLAR WYRM', cls: 'APEX LEVIATHAN', kind: 'creature', hp: 38, score: 2400, radius: 4.5, speed: 18, fireRate: 2.1, radarColor: '#ff38c8', isBoss: true }
};

function makeGlowMat(color, intensity = 1.65) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.2,
    metalness: 0.25
  });
}

function makeChargeCore(color) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 14, 12),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending })
  );
  mesh.scale.setScalar(0.2);
  return mesh;
}

export function buildSpaceEnemy(type, materials, skin) {
  const { armorMat, bioMat } = materials;
  const g = new THREE.Group();
  const rig = {};
  const engines = [];
  let chargeCore = null;

  if (type === 'viper') {
    const glowMat = makeGlowMat(0xff6e24, 1.8);
    const canopyMat = new THREE.MeshPhysicalMaterial({ color: 0x160a14, emissive: 0xff3b5c, emissiveIntensity: 0.7, roughness: 0.1, clearcoat: 1.0 });

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.64, 3.0, 6), armorMat);
    nose.rotation.x = Math.PI / 2;
    nose.scale.set(1.15, 1.0, 0.56);
    g.add(nose);

    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), canopyMat);
    canopy.scale.set(0.85, 0.55, 1.85);
    canopy.position.set(0, 0.24, 0.15);
    g.add(canopy);

    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 1.05), armorMat);
      wing.position.set(sx * 1.1, -0.04, 0.18);
      wing.rotation.y = sx * 0.36;
      wing.rotation.z = sx * -0.14;
      g.add(wing);

      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.22, 0.55), glowMat);
      intake.position.set(sx * 0.62, 0.04, 0.25);
      g.add(intake);

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 1.45), glowMat);
      blade.position.set(sx * 1.82, -0.02, 0.52);
      g.add(blade);

      const thruster = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.95, 10), new THREE.MeshBasicMaterial({ color: 0xff7824, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending }));
      thruster.rotation.x = -Math.PI / 2;
      thruster.position.set(sx * 0.42, 0, -1.55);
      g.add(thruster);
      engines.push(thruster);
    }
    chargeCore = makeChargeCore(0xff5522);
    chargeCore.position.set(0, 0, 1.5);
    g.add(chargeCore);
  } else if (type === 'phantom') {
    // Phantom-9 Stealth Flying-Wing Bomber
    const glowMat = makeGlowMat(0xff4224, 1.9);
    const wingL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 1.5), armorMat);
    wingL.position.set(-1.15, 0, -0.2);
    wingL.rotation.y = 0.45;
    const wingR = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 1.5), armorMat);
    wingR.position.set(1.15, 0, -0.2);
    wingR.rotation.y = -0.45;
    const core = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.4, 4), armorMat);
    core.rotation.x = Math.PI / 2;
    core.rotation.y = Math.PI / 4;
    core.scale.set(1.3, 1.0, 0.35);
    core.position.z = 0.45;
    const bombBay = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.26, 1.2), glowMat);
    bombBay.position.set(0, -0.22, 0.2);
    g.add(wingL, wingR, core, bombBay);

    for (const sx of [-2.15, 2.15]) {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.95), glowMat);
      tip.position.set(sx, -0.1, -0.75);
      g.add(tip);
    }
    chargeCore = makeChargeCore(0xff4822);
    chargeCore.position.set(0, -0.2, 1.35);
    g.add(chargeCore);
  } else if (type === 'mantis') {
    const glowMat = makeGlowMat(0xff9e24, 1.6);
    const coreMat = makeGlowMat(0x00f6ff, 1.8);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.0, 2.9), armorMat);
    g.add(hull);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.13, 10, 22), coreMat);
    ring.position.set(0, 0, -0.1);
    g.add(ring);
    rig.spinners = [ring];

    rig.turrets = [];
    for (const sx of [-1, 1]) {
      const boom = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.65, 3.4), armorMat);
      boom.position.set(sx * 1.7, -0.08, 0.25);
      g.add(boom);

      const turretPivot = new THREE.Group();
      turretPivot.position.set(sx * 1.7, 0.34, 1.38);
      const housing = new THREE.Mesh(new THREE.SphereGeometry(0.34, 12, 10), armorMat);
      const barrelL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.25, 8), coreMat);
      barrelL.rotation.x = Math.PI / 2;
      barrelL.position.set(-0.12, 0, 0.58);
      const barrelR = barrelL.clone();
      barrelR.position.x = 0.12;
      turretPivot.add(housing, barrelL, barrelR);
      g.add(turretPivot);
      rig.turrets.push(turretPivot);
    }
    chargeCore = makeChargeCore(0x00f6ff);
    chargeCore.position.set(0, 0.15, 1.8);
    g.add(chargeCore);
  } else if (type === 'frigate') {
    const glowMat = makeGlowMat(0xff3822, 2.0);
    const trimMat = makeGlowMat(0xffaa33, 1.4);
    const mainHull = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.5, 11.8), armorMat);
    g.add(mainHull);

    const prow = new THREE.Mesh(new THREE.ConeGeometry(3.2, 4.4, 4), armorMat);
    prow.rotation.x = Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.scale.set(1.25, 1.0, 0.54);
    prow.position.set(0, -0.1, 7.8);
    g.add(prow);

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.6, 3.2), armorMat);
    bridge.position.set(0, 1.9, -1.2);
    const bridgeVisor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.34, 0.25), trimMat);
    bridgeVisor.position.set(0, 2.1, 0.45);
    g.add(bridge, bridgeVisor);

    const reactor = new THREE.Mesh(new THREE.OctahedronGeometry(1.25, 1), glowMat);
    reactor.position.set(0, 0, 2.5);
    const rRing = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.15, 10, 24), trimMat);
    rRing.position.set(0, 0, 2.5);
    g.add(reactor, rRing);
    rig.spinners = [reactor, rRing];

    rig.turrets = [];
    for (const [tx, ty, tz] of [[-2.4, 1.3, 2.6], [2.4, 1.3, 2.6], [0, -1.4, 3.6]]) {
      const tPivot = new THREE.Group();
      tPivot.position.set(tx, ty, tz);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.54, 12, 10), armorMat);
      const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.9, 8), glowMat);
      gun.rotation.x = Math.PI / 2;
      gun.position.z = 0.9;
      tPivot.add(dome, gun);
      g.add(tPivot);
      rig.turrets.push(tPivot);
    }
    chargeCore = makeChargeCore(0xff3822);
    chargeCore.position.set(0, 0, 5.5);
    g.add(chargeCore);
  } else if (type === 'carrier') {
    // Aegis Orbital Twin-Hull Battlecruiser with spinning cyan shield ring!
    const shieldMat = makeGlowMat(0x00f6ff, 1.9);
    const gunMat = makeGlowMat(0xff5533, 1.5);

    for (const sx of [-2.8, 2.8]) {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.2, 12.2), armorMat);
      hull.position.set(sx, 0, 0);
      const prow = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.0, 4), armorMat);
      prow.rotation.x = Math.PI / 2;
      prow.rotation.y = Math.PI / 4;
      prow.position.set(sx, 0, 7.5);
      g.add(hull, prow);
    }
    const bridgeCross = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.2, 3.2), armorMat);
    bridgeCross.position.set(0, 0.8, -1.4);
    const bayLight = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 6.2), shieldMat);
    bayLight.position.set(0, -0.4, 1.2);
    g.add(bridgeCross, bayLight);

    const holoRing = new THREE.Mesh(new THREE.TorusGeometry(4.3, 0.18, 12, 36), shieldMat);
    holoRing.position.set(0, 0.2, 0.4);
    g.add(holoRing);
    rig.spinners = [holoRing];

    rig.turrets = [];
    for (const [tx, ty, tz] of [[-2.8, 1.35, 3.2], [2.8, 1.35, 3.2]]) {
      const tPivot = new THREE.Group();
      tPivot.position.set(tx, ty, tz);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), armorMat);
      const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 2.0, 8), gunMat);
      gun.rotation.x = Math.PI / 2;
      gun.position.z = 0.95;
      tPivot.add(dome, gun);
      g.add(tPivot);
      rig.turrets.push(tPivot);
    }
    chargeCore = makeChargeCore(0x00f6ff);
    chargeCore.position.set(0, 0, 4.2);
    g.add(chargeCore);
  } else if (type === 'warhead') {
    const coreMat = makeGlowMat(0xff2a38, 2.2);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 2.0, 10), armorMat);
    body.rotation.x = Math.PI / 2;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.72, 10), coreMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 1.32;
    const coreRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.08, 8, 16), coreMat);
    g.add(body, tip, coreRing);

    const finGroup = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.78, 0.58), coreMat);
      fin.rotation.z = (i * Math.PI) / 2;
      fin.position.z = -0.62;
      finGroup.add(fin);
    }
    g.add(finGroup);
    rig.spinners = [finGroup];
  } else if (type === 'manta') {
    const bioGlow = makeGlowMat(0x00f6ff, 1.9);
    const eyeGlow = makeGlowMat(0xff38d8, 2.1);
    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.98, 14, 12), bioMat);
    torso.scale.set(1.28, 0.44, 1.8);
    g.add(torso);

    for (const sx of [-0.46, 0.46]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), eyeGlow);
      eye.position.set(sx, 0.14, 1.28);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.9, 6), bioGlow);
      horn.rotation.x = Math.PI / 2;
      horn.position.set(sx * 1.15, 0, 1.72);
      g.add(eye, horn);
    }

    const leftWing = [], rightWing = [];
    for (const side of [-1, 1]) {
      let parent = g;
      const arr = side < 0 ? leftWing : rightWing;
      const widths = [1.3, 1.2, 1.0];
      const depths = [1.9, 1.38, 0.76];
      for (let s = 0; s < 3; s++) {
        const pivot = new THREE.Group();
        pivot.position.set(s === 0 ? side * 0.92 : side * widths[s - 1], 0, s === 0 ? 0.15 : -0.18);
        const panel = new THREE.Mesh(new THREE.BoxGeometry(widths[s], 0.14 - s * 0.02, depths[s]), bioMat);
        panel.position.set(side * widths[s] * 0.5, 0, 0);
        const edge = new THREE.Mesh(new THREE.BoxGeometry(widths[s] * 0.95, 0.09, 0.18), s === 2 ? eyeGlow : bioGlow);
        edge.position.set(side * widths[s] * 0.5, 0.05, depths[s] * 0.45);
        pivot.add(panel, edge);
        parent.add(pivot);
        arr.push(pivot);
        parent = pivot;
      }
    }
    rig.wings = { left: leftWing, right: rightWing };

    const tailSegs = [];
    let tParent = g;
    for (let s = 0; s < 5; s++) {
      const pivot = new THREE.Group();
      pivot.position.set(0, 0, s === 0 ? -1.48 : -0.8);
      const r = Math.max(0.08, 0.28 - s * 0.045);
      const seg = new THREE.Mesh(new THREE.ConeGeometry(r, 0.88, 8), s === 4 ? bioGlow : bioMat);
      seg.rotation.x = -Math.PI / 2;
      seg.position.z = -0.4;
      pivot.add(seg);
      tParent.add(pivot);
      tailSegs.push(pivot);
      tParent = pivot;
    }
    rig.tentacles = [{ baseAngle: 0, segments: tailSegs }];
    chargeCore = makeChargeCore(0x00f6ff);
    chargeCore.position.set(0, 0, 1.8);
    g.add(chargeCore);
  } else if (type === 'scarab') {
    // Plasma Scarab: Split chitin shells + glowing cyan insect energy wings + snapping pincers
    const wingGlow = new THREE.MeshBasicMaterial({ color: 0x38f6ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const eyeGlow = makeGlowMat(0xffaa22, 2.0);
    const body = new THREE.Mesh(new THREE.SphereGeometry(1.15, 14, 12), bioMat);
    body.scale.set(0.95, 0.75, 1.45);
    g.add(body);

    for (const sx of [-0.45, 0.45]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), eyeGlow);
      eye.position.set(sx, 0.16, 1.38);
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 1.65), bioMat);
      shell.position.set(sx * 1.45, 0.65, -0.1);
      shell.rotation.z = sx * -0.55;
      shell.rotation.y = sx * 0.25;
      g.add(eye, shell);
    }

    // Articulated flapping cyan energy wings
    const leftW = [], rightW = [];
    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 0.85, 0.22, -0.15);
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 1.15), wingGlow);
      wing.rotation.x = -Math.PI / 2;
      wing.position.set(side * 1.4, 0, 0);
      pivot.add(wing);
      g.add(pivot);
      (side < 0 ? leftW : rightW).push(pivot);
    }
    rig.wings = { left: leftW, right: rightW };

    // Snapping plasma pincer mandibles
    const leftMandible = new THREE.Group();
    leftMandible.position.set(-0.45, -0.15, 1.35);
    const lm = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.25, 6), makeGlowMat(0x00f6ff, 1.8));
    lm.rotation.x = Math.PI / 2;
    lm.position.z = 0.55;
    leftMandible.add(lm);
    const rightMandible = new THREE.Group();
    rightMandible.position.set(0.45, -0.15, 1.35);
    rightMandible.add(lm.clone());
    g.add(leftMandible, rightMandible);
    rig.jaws = { leftMandible, rightMandible };

    chargeCore = makeChargeCore(0x38f6ff);
    chargeCore.position.set(0, -0.1, 1.95);
    g.add(chargeCore);
  } else if (type === 'medusa') {
    // Astral Medusa: Translucent armored violet bell dome + glowing magenta core + 6 electrified trailing tentacles
    const coreGlow = makeGlowMat(0xff38d8, 2.2);
    const cyanGlow = makeGlowMat(0x00f6ff, 1.8);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(1.75, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), bioMat);
    bell.position.y = 0.35;
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), coreGlow);
    core.position.y = 0.25;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.14, 10, 24), cyanGlow);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.05;
    g.add(bell, core, rim);
    rig.spinners = [rim];

    rig.tentacles = [];
    for (let ti = 0; ti < 6; ti++) {
      const angle = (ti / 6) * Math.PI * 2;
      const segs = [];
      let parent = g;
      for (let s = 0; s < 4; s++) {
        const pivot = new THREE.Group();
        pivot.position.set(s === 0 ? Math.cos(angle) * 1.15 : 0, s === 0 ? -0.1 : -0.82, s === 0 ? Math.sin(angle) * 1.15 : 0);
        const r = Math.max(0.08, 0.22 - s * 0.04);
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.8, r, 0.86, 7), s % 2 === 1 ? cyanGlow : bioMat);
        seg.position.y = -0.4;
        pivot.add(seg);
        parent.add(pivot);
        segs.push(pivot);
        parent = pivot;
      }
      rig.tentacles.push({ baseAngle: angle, segments: segs });
    }
    chargeCore = makeChargeCore(0xff38d8);
    chargeCore.position.set(0, -0.3, 1.45);
    g.add(chargeCore);
  } else if (type === 'kraken') {
    const eyeMat = makeGlowMat(0xff38c8, 2.2);
    const veinMat = makeGlowMat(0x00f6ff, 1.6);
    const mantle = new THREE.Mesh(new THREE.ConeGeometry(1.38, 3.2, 8), bioMat);
    mantle.rotation.x = -Math.PI / 2;
    mantle.position.z = -0.8;
    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(1.28, 1), bioMat);
    head.scale.set(1.15, 0.95, 1.1);
    g.add(mantle, head);

    for (const [ex, ey, ez] of [[-0.58, 0.32, 0.98], [0.58, 0.32, 0.98], [-0.32, 0.56, 1.08], [0.32, 0.56, 1.08]]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), eyeMat);
      eye.position.set(ex, ey, ez);
      g.add(eye);
    }

    const leftMandible = new THREE.Group();
    leftMandible.position.set(-0.48, -0.25, 1.08);
    const lmMesh = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.2, 6), veinMat);
    lmMesh.rotation.x = Math.PI / 2;
    lmMesh.position.z = 0.52;
    leftMandible.add(lmMesh);
    const rightMandible = new THREE.Group();
    rightMandible.position.set(0.48, -0.25, 1.08);
    rightMandible.add(lmMesh.clone());
    g.add(leftMandible, rightMandible);
    rig.jaws = { leftMandible, rightMandible };

    rig.tentacles = [];
    for (let ti = 0; ti < 6; ti++) {
      const angle = (ti / 6) * Math.PI * 2;
      const segs = [];
      let parent = g;
      for (let s = 0; s < 4; s++) {
        const pivot = new THREE.Group();
        pivot.position.set(s === 0 ? Math.cos(angle) * 0.98 : 0, s === 0 ? Math.sin(angle) * 0.88 : 0, s === 0 ? 0.58 : 0.8);
        const r = Math.max(0.09, 0.25 - s * 0.045);
        const segMesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r, 0.84, 7), s === 3 ? eyeMat : bioMat);
        segMesh.rotation.x = Math.PI / 2;
        segMesh.position.z = 0.38;
        pivot.add(segMesh);
        parent.add(pivot);
        segs.push(pivot);
        parent = pivot;
      }
      rig.tentacles.push({ baseAngle: angle, segments: segs });
    }
    chargeCore = makeChargeCore(0xff38c8);
    chargeCore.position.set(0, -0.1, 1.7);
    g.add(chargeCore);
  } else if (type === 'wyrm') {
    const fireMat = makeGlowMat(0xff42b8, 2.2);
    const finMat = makeGlowMat(0x00f6ff, 1.9);
    const skull = new THREE.Mesh(new THREE.BoxGeometry(2.15, 1.2, 2.95), bioMat);
    g.add(skull);

    for (const sx of [-0.74, 0.74]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), fireMat);
      eye.position.set(sx, 0.26, 1.08);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.26, 2.35, 6), finMat);
      horn.rotation.x = -Math.PI * 0.38;
      horn.rotation.z = sx * -0.25;
      horn.position.set(sx * 1.12, 0.98, -0.9);
      g.add(eye, horn);
    }

    const upperJaw = new THREE.Group();
    upperJaw.position.set(0, 0.18, 1.28);
    const uMesh = new THREE.Mesh(new THREE.ConeGeometry(0.98, 2.25, 5), bioMat);
    uMesh.rotation.x = Math.PI / 2;
    uMesh.scale.set(1.0, 1.0, 0.45);
    uMesh.position.z = 1.0;
    upperJaw.add(uMesh);

    const lowerJaw = new THREE.Group();
    lowerJaw.position.set(0, -0.35, 1.18);
    const lMesh = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.38, 1.98), bioMat);
    lMesh.position.z = 0.9;
    lowerJaw.add(lMesh);
    g.add(upperJaw, lowerJaw);
    rig.jaws = { upper: upperJaw, lower: lowerJaw };

    const leftW = [], rightW = [];
    for (const side of [-1, 1]) {
      let wp = g;
      const arr = side < 0 ? leftW : rightW;
      for (let s = 0; s < 2; s++) {
        const pivot = new THREE.Group();
        pivot.position.set(s === 0 ? side * 1.15 : side * 2.5, 0.2, s === 0 ? -0.4 : -0.3);
        const vane = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.16, 1.85 - s * 0.5), s === 0 ? bioMat : finMat);
        vane.position.set(side * 1.25, 0, 0);
        pivot.add(vane);
        wp.add(pivot);
        arr.push(pivot);
        wp = pivot;
      }
    }
    rig.wings = { left: leftW, right: rightW };

    const spine = [];
    let parent = g;
    for (let s = 0; s < 10; s++) {
      const pivot = new THREE.Group();
      pivot.position.set(0, 0, s === 0 ? -1.68 : -1.58);
      const scale = Math.max(0.34, 1.0 - s * 0.066);
      const bodySeg = new THREE.Mesh(new THREE.DodecahedronGeometry(1.28 * scale, 1), bioMat);
      bodySeg.scale.set(1.05, 0.85, 1.35);
      const dorsalFin = new THREE.Mesh(new THREE.ConeGeometry(0.3 * scale, 1.55 * scale, 4), s % 2 === 0 ? finMat : fireMat);
      dorsalFin.position.set(0, 1.08 * scale, 0);
      dorsalFin.rotation.x = -0.35;
      pivot.add(bodySeg, dorsalFin);
      parent.add(pivot);
      spine.push(pivot);
      parent = pivot;
    }
    rig.spine = spine;
    chargeCore = makeChargeCore(0xff42b8);
    chargeCore.position.set(0, -0.05, 2.4);
    g.add(chargeCore);
  }

  // v5 Spectacular Visual Enhancement Pass (Nav Strobes, Clearcoat Canopies, Bioluminescent Nodes, Hit-Flash)
  const spec = ENEMY_SPECS[type];
  const strobes = [];
  const bioNodes = [];
  if (spec && spec.kind === 'craft') {
    const r = spec.radius || 2.0;
    // Port (red) & Starboard (emerald) wingtip navigation strobes
    const portMat = new THREE.MeshBasicMaterial({ color: 0xff2244 });
    const stbdMat = new THREE.MeshBasicMaterial({ color: 0x00ffaa });
    const sGeo = new THREE.SphereGeometry(Math.max(0.14, r * 0.06), 8, 6);
    const portL = new THREE.Mesh(sGeo, portMat);
    portL.position.set(-r * 0.88, 0.1, 0.2);
    const stbdL = new THREE.Mesh(sGeo, stbdMat);
    stbdL.position.set(r * 0.88, 0.1, 0.2);
    g.add(portL, stbdL);
    strobes.push(portL, stbdL);

    // Reflective clearcoat armored canopy dome
    if (type !== 'warhead') {
      const canopy = new THREE.Mesh(
        new THREE.SphereGeometry(r * 0.26, 12, 8),
        new THREE.MeshPhysicalMaterial({
          color: 0x081828,
          emissive: skin.laserColor,
          emissiveIntensity: 0.28,
          roughness: 0.08,
          metalness: 0.9,
          clearcoat: 1.0,
          clearcoatRoughness: 0.05,
          envMapIntensity: 1.9
        })
      );
      canopy.scale.set(0.85, 0.55, 1.45);
      canopy.position.set(0, r * 0.24, r * 0.28);
      g.add(canopy);
    }

    // Twin high-intensity plasma exhaust cores
    const exGeo = new THREE.ConeGeometry(Math.max(0.18, r * 0.11), Math.max(1.2, r * 0.65), 8);
    exGeo.rotateX(Math.PI / 2);
    const exMat = new THREE.MeshBasicMaterial({
      color: 0x88f4ff,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending
    });
    for (const sx of [-r * 0.28, r * 0.28]) {
      const plume = new THREE.Mesh(exGeo, exMat);
      plume.position.set(sx, 0, -r * 0.72);
      g.add(plume);
      engines.push(plume);
    }
  } else if (spec && spec.kind === 'creature') {
    const r = spec.radius || 2.5;
    // Glowing bioluminescent dorsal energy nodes & predator eye cluster
    const nodeGeo = new THREE.OctahedronGeometry(Math.max(0.18, r * 0.075), 0);
    const nodeMat = new THREE.MeshBasicMaterial({
      color: type === 'wyrm' ? 0xffbb33 : 0x00ffea,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending
    });
    for (let n = 0; n < 4; n++) {
      const node = new THREE.Mesh(nodeGeo, nodeMat.clone());
      node.position.set(0, r * 0.34, r * 0.35 - n * (r * 0.28));
      g.add(node);
      bioNodes.push(node);
    }
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffee55 });
    const eyeGeo = new THREE.SphereGeometry(Math.max(0.14, r * 0.065), 8, 6);
    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(sx * r * 0.24, r * 0.12, r * 0.56);
      g.add(eye);
    }
  }

  // Dedicated hit-flash shell (brief incandescent flash when player lands a shot!)
  const hitShell = new THREE.Mesh(
    new THREE.SphereGeometry((spec?.radius || 2.0) * 0.92, 12, 10),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    })
  );
  g.add(hitShell);

  return { group: g, rig, chargeCore, engines, strobes, bioNodes, hitShell };
}

/**
 * Sculpted Valkyrie Player Homing Salvo Missile (cobalt/titanium + gold bands + cyan seeker)
 */
export function buildValkyrieMissile(hullMat, skin) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.35, 10), hullMat);
  body.rotation.x = Math.PI / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 10), new THREE.MeshBasicMaterial({ color: skin.laserColor }));
  tip.rotation.x = -Math.PI / 2;
  tip.position.z = -0.88;
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.16, 10), new THREE.MeshStandardMaterial({ color: 0xffc844, metalness: 0.9, roughness: 0.25 }));
  band.rotation.x = Math.PI / 2;
  band.position.z = -0.25;
  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 8), new THREE.MeshBasicMaterial({ color: skin.laserColor, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending }));
  plume.rotation.x = Math.PI / 2;
  plume.position.z = 1.05;
  g.add(body, tip, band, plume);
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.34), hullMat);
    fin.rotation.z = (i * Math.PI) / 2;
    fin.position.z = 0.4;
    g.add(fin);
  }
  return g;
}
