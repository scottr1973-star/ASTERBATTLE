/**
 * Articulated 3D Space Enemy Craft & Alien Bio-Creature Factory
 * Zero flat posters/billboards — every craft and creature is a multi-part
 * PBR-textured 3D articulated rig with real motion and telegraphed attacks.
 */
import * as THREE from 'three';

export const ENEMY_SPECS = {
  viper: {
    name: 'VIPER INTERCEPTOR',
    cls: 'INTERCEPTOR',
    kind: 'craft',
    hp: 3,
    score: 180,
    radius: 1.8,
    speed: 38,
    fireRate: 1.9,
    radarColor: '#ff9e3d',
    isBoss: false
  },
  mantis: {
    name: 'MANTIS GUNSHIP',
    cls: 'HEAVY GUNSHIP',
    kind: 'craft',
    hp: 7,
    score: 360,
    radius: 2.5,
    speed: 24,
    fireRate: 2.2,
    radarColor: '#ff5a3d',
    isBoss: false
  },
  frigate: {
    name: 'DREADNOUGHT FRIGATE',
    cls: 'CAPITAL SHIP',
    kind: 'craft',
    hp: 26,
    score: 1400,
    radius: 4.8,
    speed: 14,
    fireRate: 2.6,
    radarColor: '#ff2b55',
    isBoss: true
  },
  warhead: {
    name: 'SEEKER WARHEAD',
    cls: 'ORDNANCE',
    kind: 'warhead',
    hp: 1,
    score: 120,
    radius: 1.1,
    speed: 44,
    fireRate: 999,
    radarColor: '#ff2442',
    isBoss: false
  },
  manta: {
    name: 'VOID MANTA',
    cls: 'BIO-RAY',
    kind: 'creature',
    hp: 5,
    score: 320,
    radius: 2.6,
    speed: 30,
    fireRate: 2.1,
    radarColor: '#e040ff',
    isBoss: false
  },
  kraken: {
    name: 'NEBULA KRAKEN',
    cls: 'VOID STALKER',
    kind: 'creature',
    hp: 10,
    score: 540,
    radius: 3.1,
    speed: 20,
    fireRate: 2.4,
    radarColor: '#c44dff',
    isBoss: false
  },
  wyrm: {
    name: 'SOLAR WYRM',
    cls: 'APEX LEVIATHAN',
    kind: 'creature',
    hp: 36,
    score: 2200,
    radius: 4.4,
    speed: 18,
    fireRate: 2.2,
    radarColor: '#ff38c8',
    isBoss: true
  }
};

function makeGlowMat(color, intensity = 1.4) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.2,
    metalness: 0.2
  });
}

function makeChargeCore(color) {
  const mesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 14, 12),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending
    })
  );
  mesh.scale.setScalar(0.2);
  return mesh;
}

/**
 * Build an articulated 3D enemy craft or space creature.
 * Returns { group, rig, chargeCore, engines, hitFlashMats }
 */
export function buildSpaceEnemy(type, materials, skin) {
  const { armorMat, bioMat } = materials;
  const accentColor = skin.enemyPalette[(Math.random() * skin.enemyPalette.length) | 0];
  const g = new THREE.Group();
  const rig = {};
  const engines = [];
  let chargeCore = null;

  if (type === 'viper') {
    const glowMat = makeGlowMat(0xff5522, 1.5);
    const canopyMat = new THREE.MeshPhysicalMaterial({
      color: 0x160812,
      emissive: 0xff2a55,
      emissiveIntensity: 0.6,
      roughness: 0.1,
      clearcoat: 1.0
    });

    // Forward-pointing armored nose
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.62, 2.9, 6), armorMat);
    nose.rotation.x = Math.PI / 2;
    nose.scale.set(1.1, 1.0, 0.55);
    g.add(nose);

    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), canopyMat);
    canopy.scale.set(0.85, 0.55, 1.8);
    canopy.position.set(0, 0.22, 0.15);
    g.add(canopy);

    // Forward-swept jagged delta wings
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, 1.05), armorMat);
      wing.position.set(sx * 1.05, -0.04, 0.1);
      wing.rotation.y = sx * 0.34;
      wing.rotation.z = sx * -0.14;
      g.add(wing);

      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 1.35), glowMat);
      blade.position.set(sx * 1.72, -0.02, 0.45);
      g.add(blade);

      const thruster = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.9, 10),
        new THREE.MeshBasicMaterial({ color: 0xff6e2b, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending })
      );
      thruster.rotation.x = -Math.PI / 2;
      thruster.position.set(sx * 0.42, 0, -1.55);
      g.add(thruster);
      engines.push(thruster);
    }

    chargeCore = makeChargeCore(0xff4455);
    chargeCore.position.set(0, 0, 1.45);
    g.add(chargeCore);
  } else if (type === 'mantis') {
    const glowMat = makeGlowMat(0xff9e24, 1.4);
    const coreMat = makeGlowMat(0x00f0ff, 1.5);

    // Armored central hull + spinning energy ring
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.95, 2.8), armorMat);
    g.add(hull);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.12, 10, 20), coreMat);
    ring.position.set(0, 0, -0.2);
    g.add(ring);
    rig.spinners = [ring];

    // Twin heavy booms + player-tracking rotary turrets!
    rig.turrets = [];
    for (const sx of [-1, 1]) {
      const boom = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.62, 3.3), armorMat);
      boom.position.set(sx * 1.65, -0.08, 0.25);
      g.add(boom);

      const turretPivot = new THREE.Group();
      turretPivot.position.set(sx * 1.65, 0.32, 1.35);
      const housing = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), armorMat);
      const barrelL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.2, 8), glowMat);
      barrelL.rotation.x = Math.PI / 2;
      barrelL.position.set(-0.12, 0, 0.55);
      const barrelR = barrelL.clone();
      barrelR.position.x = 0.12;
      turretPivot.add(housing, barrelL, barrelR);
      g.add(turretPivot);
      rig.turrets.push(turretPivot);

      const thruster = new THREE.Mesh(
        new THREE.ConeGeometry(0.26, 1.2, 10),
        new THREE.MeshBasicMaterial({ color: 0xff8822, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
      );
      thruster.rotation.x = -Math.PI / 2;
      thruster.position.set(sx * 1.65, -0.08, -1.85);
      g.add(thruster);
      engines.push(thruster);
    }

    chargeCore = makeChargeCore(0xffaa22);
    chargeCore.position.set(0, 0.15, 1.75);
    g.add(chargeCore);
  } else if (type === 'frigate') {
    const glowMat = makeGlowMat(0xff2a55, 1.7);
    const trimMat = makeGlowMat(0xffaa33, 1.2);

    // Massive capital hull
    const mainHull = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.4, 11.5), armorMat);
    g.add(mainHull);

    const prow = new THREE.Mesh(new THREE.ConeGeometry(3.1, 4.2, 4), armorMat);
    prow.rotation.x = Math.PI / 2;
    prow.rotation.y = Math.PI / 4;
    prow.scale.set(1.25, 1.0, 0.52);
    prow.position.set(0, -0.1, 7.6);
    g.add(prow);

    // Armored bridge tower
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.5, 3.2), armorMat);
    bridge.position.set(0, 1.8, -1.2);
    g.add(bridge);

    const bridgeVisor = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.32, 0.25), trimMat);
    bridgeVisor.position.set(0, 2.0, 0.45);
    g.add(bridgeVisor);

    // Exposed glowing reactor core + spinning containment rings
    const reactor = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 1), glowMat);
    reactor.position.set(0, 0, 2.2);
    g.add(reactor);
    const rRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.14, 10, 24), trimMat);
    rRing.position.set(0, 0, 2.2);
    g.add(rRing);
    rig.spinners = [reactor, rRing];

    // Dorsal & Ventral player-tracking twin turrets
    rig.turrets = [];
    for (const [tx, ty, tz] of [[-2.4, 1.25, 2.6], [2.4, 1.25, 2.6], [0, -1.35, 3.4]]) {
      const tPivot = new THREE.Group();
      tPivot.position.set(tx, ty, tz);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.52, 12, 10), armorMat);
      const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.8, 8), glowMat);
      gun.rotation.x = Math.PI / 2;
      gun.position.z = 0.85;
      tPivot.add(dome, gun);
      g.add(tPivot);
      rig.turrets.push(tPivot);
    }

    // Broadside wings + 4 capital ion drives
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 5.4), armorMat);
      wing.position.set(sx * 4.2, -0.1, -0.5);
      wing.rotation.z = sx * -0.12;
      g.add(wing);

      const strip = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 0.22), glowMat);
      strip.position.set(sx * 4.2, 0.18, 1.8);
      g.add(strip);

      const drive = new THREE.Mesh(
        new THREE.ConeGeometry(0.65, 2.8, 12),
        new THREE.MeshBasicMaterial({ color: 0xff3b5c, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending })
      );
      drive.rotation.x = -Math.PI / 2;
      drive.position.set(sx * 1.9, 0, -6.9);
      g.add(drive);
      engines.push(drive);
    }

    chargeCore = makeChargeCore(0xff2b55);
    chargeCore.position.set(0, 0, 5.2);
    g.add(chargeCore);
  } else if (type === 'warhead') {
    const coreMat = makeGlowMat(0xff1e44, 2.0);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 1.9, 10), armorMat);
    body.rotation.x = Math.PI / 2;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 10), coreMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 1.25;
    g.add(body, tip);

    const finGroup = new THREE.Group();
    for (let i = 0; i < 4; i++) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.72, 0.55), coreMat);
      fin.rotation.z = (i * Math.PI) / 2;
      fin.position.z = -0.6;
      finGroup.add(fin);
    }
    g.add(finGroup);
    rig.spinners = [finGroup];

    const plume = new THREE.Mesh(
      new THREE.ConeGeometry(0.26, 1.4, 10),
      new THREE.MeshBasicMaterial({ color: 0xff9a24, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending })
    );
    plume.rotation.x = -Math.PI / 2;
    plume.position.z = -1.55;
    g.add(plume);
    engines.push(plume);
  } else if (type === 'manta') {
    // Articulated 3D Bioluminescent Space Ray
    const bioGlow = makeGlowMat(0x00f6ff, 1.6);
    const eyeGlow = makeGlowMat(0xff2ad4, 1.9);

    const torso = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 12), bioMat);
    torso.scale.set(1.25, 0.42, 1.75);
    g.add(torso);

    // Glowing head crest + dual eyes
    for (const sx of [-0.45, 0.45]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), eyeGlow);
      eye.position.set(sx, 0.12, 1.25);
      g.add(eye);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 6), bioGlow);
      horn.rotation.x = Math.PI / 2;
      horn.position.set(sx * 1.15, 0, 1.7);
      g.add(horn);
    }

    // 3-segment articulated left & right wings
    const leftWing = [];
    const rightWing = [];
    for (const side of [-1, 1]) {
      let parent = g;
      const arr = side < 0 ? leftWing : rightWing;
      const widths = [1.25, 1.15, 0.95];
      const depths = [1.85, 1.35, 0.72];
      for (let s = 0; s < 3; s++) {
        const pivot = new THREE.Group();
        pivot.position.set(s === 0 ? side * 0.9 : side * widths[s - 1], 0, s === 0 ? 0.15 : -0.18);
        const panel = new THREE.Mesh(new THREE.BoxGeometry(widths[s], 0.14 - s * 0.02, depths[s]), bioMat);
        panel.position.set(side * widths[s] * 0.5, 0, 0);
        const edge = new THREE.Mesh(new THREE.BoxGeometry(widths[s] * 0.95, 0.08, 0.16), bioGlow);
        edge.position.set(side * widths[s] * 0.5, 0.04, depths[s] * 0.45);
        pivot.add(panel, edge);
        parent.add(pivot);
        arr.push(pivot);
        parent = pivot;
      }
    }
    rig.wings = { left: leftWing, right: rightWing };

    // 5-segment articulated whipping tail with plasma stinger
    const tailSegs = [];
    let tParent = g;
    for (let s = 0; s < 5; s++) {
      const pivot = new THREE.Group();
      pivot.position.set(0, 0, s === 0 ? -1.45 : -0.78);
      const r = Math.max(0.08, 0.28 - s * 0.045);
      const seg = new THREE.Mesh(new THREE.ConeGeometry(r, 0.85, 8), s === 4 ? eyeGlow : bioMat);
      seg.rotation.x = -Math.PI / 2;
      seg.position.z = -0.4;
      pivot.add(seg);
      tParent.add(pivot);
      tailSegs.push(pivot);
      tParent = pivot;
    }
    rig.tentacles = [{ baseAngle: 0, segments: tailSegs }];

    chargeCore = makeChargeCore(0x00f6ff);
    chargeCore.position.set(0, 0, 1.75);
    g.add(chargeCore);
  } else if (type === 'kraken') {
    // Articulated Tentacled Nebula Kraken with snapping mandibles
    const eyeMat = makeGlowMat(0xff38c8, 2.0);
    const veinMat = makeGlowMat(0x00f6ff, 1.4);

    const mantle = new THREE.Mesh(new THREE.ConeGeometry(1.35, 3.2, 8), bioMat);
    mantle.rotation.x = -Math.PI / 2;
    mantle.position.z = -0.8;
    g.add(mantle);

    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25, 1), bioMat);
    head.scale.set(1.15, 0.95, 1.1);
    g.add(head);

    // 4 glowing predator eyes
    for (const [ex, ey, ez] of [[-0.58, 0.32, 0.95], [0.58, 0.32, 0.95], [-0.32, 0.56, 1.05], [0.32, 0.56, 1.05]]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), eyeMat);
      eye.position.set(ex, ey, ez);
      g.add(eye);
    }

    // Articulated snapping mandibles
    const leftMandible = new THREE.Group();
    leftMandible.position.set(-0.48, -0.25, 1.05);
    const lmMesh = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.15, 6), veinMat);
    lmMesh.rotation.x = Math.PI / 2;
    lmMesh.position.z = 0.52;
    leftMandible.add(lmMesh);

    const rightMandible = new THREE.Group();
    rightMandible.position.set(0.48, -0.25, 1.05);
    const rmMesh = lmMesh.clone();
    rightMandible.add(rmMesh);
    g.add(leftMandible, rightMandible);
    rig.jaws = { leftMandible, rightMandible };

    // 6 multi-segment articulated writhing tentacles
    rig.tentacles = [];
    for (let ti = 0; ti < 6; ti++) {
      const angle = (ti / 6) * Math.PI * 2;
      const segs = [];
      let parent = g;
      for (let s = 0; s < 4; s++) {
        const pivot = new THREE.Group();
        if (s === 0) {
          pivot.position.set(Math.cos(angle) * 0.95, Math.sin(angle) * 0.85, 0.55);
        } else {
          pivot.position.set(0, 0, 0.78);
        }
        const r = Math.max(0.09, 0.25 - s * 0.045);
        const segMesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r, 0.82, 7), s === 3 ? eyeMat : bioMat);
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
    chargeCore.position.set(0, -0.1, 1.65);
    g.add(chargeCore);
  } else if (type === 'wyrm') {
    // Apex Boss: 10-Segment Articulated 3D Solar Wyrm (Space Dragon!)
    const fireMat = makeGlowMat(0xff42b8, 2.0);
    const finMat = makeGlowMat(0x00f6ff, 1.6);

    // Horned Dragon Skull
    const skull = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.15, 2.9), bioMat);
    g.add(skull);

    // Glowing eyes + swept horns
    for (const sx of [-0.72, 0.72]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), fireMat);
      eye.position.set(sx, 0.25, 1.05);
      g.add(eye);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.25, 2.2, 6), finMat);
      horn.rotation.x = -Math.PI * 0.38;
      horn.rotation.z = sx * -0.25;
      horn.position.set(sx * 1.1, 0.95, -0.9);
      g.add(horn);
    }

    // Articulated Upper & Lower Jaws
    const upperJaw = new THREE.Group();
    upperJaw.position.set(0, 0.18, 1.25);
    const uMesh = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.2, 5), bioMat);
    uMesh.rotation.x = Math.PI / 2;
    uMesh.scale.set(1.0, 1.0, 0.45);
    uMesh.position.z = 1.0;
    upperJaw.add(uMesh);

    const lowerJaw = new THREE.Group();
    lowerJaw.position.set(0, -0.35, 1.15);
    const lMesh = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.36, 1.95), bioMat);
    lMesh.position.z = 0.9;
    lowerJaw.add(lMesh);

    g.add(upperJaw, lowerJaw);
    rig.jaws = { upper: upperJaw, lower: lowerJaw };

    // Articulated Wing-Vanes on shoulders
    const leftW = [];
    const rightW = [];
    for (const side of [-1, 1]) {
      let wp = g;
      const arr = side < 0 ? leftW : rightW;
      for (let s = 0; s < 2; s++) {
        const pivot = new THREE.Group();
        pivot.position.set(s === 0 ? side * 1.1 : side * 2.4, 0.2, s === 0 ? -0.4 : -0.3);
        const vane = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.16, 1.8 - s * 0.5), s === 0 ? bioMat : finMat);
        vane.position.set(side * 1.2, 0, 0);
        pivot.add(vane);
        wp.add(pivot);
        arr.push(pivot);
        wp = pivot;
      }
    }
    rig.wings = { left: leftW, right: rightW };

    // 10-Segment Articulated Serpentine Spine!
    const spine = [];
    let parent = g;
    for (let s = 0; s < 10; s++) {
      const pivot = new THREE.Group();
      pivot.position.set(0, 0, s === 0 ? -1.65 : -1.55);
      const scale = Math.max(0.32, 1.0 - s * 0.068);
      const bodySeg = new THREE.Mesh(new THREE.DodecahedronGeometry(1.25 * scale, 1), bioMat);
      bodySeg.scale.set(1.05, 0.85, 1.35);
      const dorsalFin = new THREE.Mesh(new THREE.ConeGeometry(0.28 * scale, 1.5 * scale, 4), s % 2 === 0 ? finMat : fireMat);
      dorsalFin.position.set(0, 1.05 * scale, 0);
      dorsalFin.rotation.x = -0.35;
      pivot.add(bodySeg, dorsalFin);
      parent.add(pivot);
      spine.push(pivot);
      parent = pivot;
    }
    rig.spine = spine;

    chargeCore = makeChargeCore(0xff42b8);
    chargeCore.position.set(0, -0.05, 2.35);
    g.add(chargeCore);
  }

  return { group: g, rig, chargeCore, engines, accentColor };
}
