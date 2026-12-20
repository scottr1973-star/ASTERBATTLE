/**
 * First-Person 3D Starfighter Cockpit Rig v4 (cockpitRig.js)
 * Ultra Graphics Edition:
 * - Curved clearcoat glass canopy with Fresnel reflection sheen
 * - Live animated holographic console MFD (artificial horizon, thruster bars, heat gauge)
 * - Recoiling twin cannons with glowing plasma-heating coils & dynamic muzzle flash light
 * - Barrel-roll holographic energy deflector shimmer
 */
import * as THREE from 'three';

function createLiveMfdDisplay(accentCss) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  let accum = 0;
  function redraw(time, bankZ, pitchX, heat, shieldPct, rolling) {
    ctx.clearRect(0, 0, 256, 128);
    ctx.fillStyle = 'rgba(4, 14, 28, 0.92)';
    ctx.fillRect(0, 0, 256, 128);

    // Subtle holographic grid
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 16; x < 256; x += 24) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 128); ctx.stroke();
    }
    for (let y = 16; y < 128; y += 24) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(256, y); ctx.stroke();
    }

    // Center Artificial Horizon Pitch/Roll Ladder
    ctx.save();
    ctx.translate(128, 64);
    ctx.rotate(-bankZ * 1.15);
    const py = pitchX * 38;
    ctx.strokeStyle = rolling ? '#ffe066' : accentCss;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-42, py); ctx.lineTo(-12, py);
    ctx.moveTo(12, py); ctx.lineTo(42, py);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.2;
    for (const dy of [-20, 20]) {
      ctx.beginPath();
      ctx.moveTo(-22, py + dy); ctx.lineTo(22, py + dy);
      ctx.stroke();
    }
    ctx.restore();

    // Left: Dual Thruster Pulse Bars
    ctx.fillStyle = '#00f6ff';
    for (let i = 0; i < 6; i++) {
      const h = 24 + Math.sin(time * 9 + i * 1.1) * 14 + (rolling ? 22 : 0);
      ctx.fillRect(14 + i * 9, 108 - h, 6, h);
    }

    // Right: Cannon Heat & Shield Core Bars
    const heatH = Math.min(82, 12 + heat * 70);
    ctx.fillStyle = heat > 0.65 ? '#ff4255' : '#ffaa33';
    ctx.fillRect(202, 108 - heatH, 16, heatH);

    const shH = Math.max(4, shieldPct * 82);
    ctx.fillStyle = '#38d9ff';
    ctx.fillRect(224, 108 - shH, 16, shH);

    // Top telemetry header
    ctx.fillStyle = rolling ? '#ffe066' : '#c8f8ff';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(rolling ? 'DEFLECTOR ACTIVE' : 'MGE-V4 FLIGHT SYS', 64, 15);

    tex.needsUpdate = true;
  }

  return {
    tex,
    update(dt, time, bankZ, pitchX, heat, shieldPct, rolling) {
      accum += dt;
      if (accum >= 0.033) {
        accum = 0;
        redraw(time, bankZ, pitchX, heat, shieldPct, rolling);
      }
    }
  };
}

export function buildFirstPersonCockpit(cockpitMat, hullMat, skin) {
  const root = new THREE.Group();

  const accentMat = new THREE.MeshBasicMaterial({
    color: skin.laserColor,
    transparent: true,
    opacity: 0.94
  });
  const strutMat = new THREE.MeshStandardMaterial({
    color: 0x1c283d,
    roughness: 0.24,
    metalness: 0.92,
    envMapIntensity: 1.65
  });

  // Lower sculpted PBR cockpit dashboard cowl
  const dash = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.56, 1.18), cockpitMat);
  dash.position.set(0, -0.96, -1.35);
  dash.rotation.x = 0.28;
  root.add(dash);

  // Center holographic instrument hood + live MFD display screen
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.14, 0.68), strutMat);
  hood.position.set(0, -0.66, -1.38);
  hood.rotation.x = 0.2;
  root.add(hood);

  const mfd = createLiveMfdDisplay(skin.accentCss || '#00f6ff');
  const mfdScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.76, 0.34),
    new THREE.MeshBasicMaterial({
      map: mfd.tex,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending
    })
  );
  mfdScreen.position.set(0, -0.70, -1.04);
  mfdScreen.rotation.x = -0.32;
  root.add(mfdScreen);

  // Glowing dashboard accent edge strip
  const dashStrip = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.024, 0.04), accentMat);
  dashStrip.position.set(0, -0.67, -1.14);
  root.add(dashStrip);

  // Subtle curved physical glass canopy dome (catches HDR env reflections & blasts!)
  const canopyGlass = new THREE.Mesh(
    new THREE.SphereGeometry(1.75, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshPhysicalMaterial({
      color: skin.hemiTop,
      transparent: true,
      opacity: 0.075,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.8,
      side: THREE.BackSide,
      depthWrite: false
    })
  );
  canopyGlass.position.set(0, -0.25, -0.2);
  canopyGlass.rotation.x = Math.PI * 0.42;
  root.add(canopyGlass);

  // Barrel-Roll Energy Deflector Shimmer Shell (hidden until rolling!)
  const rollShieldMat = new THREE.MeshBasicMaterial({
    color: skin.laserColor,
    wireframe: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const rollShield = new THREE.Mesh(new THREE.IcosahedronGeometry(1.65, 2), rollShieldMat);
  rollShield.position.set(0, 0, -0.45);
  root.add(rollShield);

  // Angled left & right canopy titanium frame struts (keeps center wide open!)
  for (const sx of [-1, 1]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.09, 2.28, 0.12), strutMat);
    strut.position.set(sx * 1.18, 0.16, -1.22);
    strut.rotation.z = sx * 0.24;
    strut.rotation.x = 0.18;
    root.add(strut);

    const strutGlow = new THREE.Mesh(new THREE.BoxGeometry(0.022, 1.96, 0.03), accentMat);
    strutGlow.position.set(sx * 1.12, 0.16, -1.17);
    strutGlow.rotation.z = sx * 0.24;
    strutGlow.rotation.x = 0.18;
    root.add(strutGlow);

    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.55, 1.22), cockpitMat);
    cheek.position.set(sx * 1.12, -0.78, -1.05);
    cheek.rotation.z = sx * -0.45;
    root.add(cheek);
  }

  // Top canopy brow arch
  const brow = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.08, 0.14), strutMat);
  brow.position.set(0, 1.18, -1.18);
  root.add(brow);

  // Twin Forward Recoiling Laser Cannons with Glowing Plasma Coils
  const cannons = [];
  const flashes = [];
  const coilMats = [];
  for (const sx of [-1, 1]) {
    const cGroup = new THREE.Group();
    cGroup.position.set(sx * 0.92, -0.58, -1.85);

    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.19, 1.4), hullMat);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 1.9, 12), strutMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -0.74);

    const cMat = new THREE.MeshStandardMaterial({
      color: skin.laserColor,
      emissive: skin.laserColor,
      emissiveIntensity: 1.1,
      roughness: 0.2,
      metalness: 0.5
    });
    coilMats.push(cMat);
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.074, 0.46, 12), cMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(0, 0.02, -1.26);

    const flash = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 10, 8),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending
      })
    );
    flash.position.set(0, 0.02, -1.76);

    cGroup.add(shroud, barrel, coil, flash);
    root.add(cGroup);
    cannons.push(cGroup);
    flashes.push(flash);
  }

  // Interior instrument bounce light + dynamic muzzle flash light
  const dashLight = new THREE.PointLight(skin.laserColor, 0.95, 4.8);
  dashLight.position.set(0, -0.42, -0.9);
  root.add(dashLight);

  const muzzleLight = new THREE.PointLight(skin.laserColor, 0, 9.5);
  muzzleLight.position.set(0, -0.38, -2.4);
  root.add(muzzleLight);

  return {
    root,
    cannons,
    flashes,
    recoil: 0,
    heat: 0,
    triggerFire() {
      this.recoil = 1.0;
      this.heat = Math.min(1.0, this.heat + 0.22);
      muzzleLight.intensity = 6.5;
      for (const f of this.flashes) {
        f.material.opacity = 0.96;
        f.scale.setScalar(1.35);
      }
    },
    update(dt, bankZ, pitchX, speedBob, shieldPct = 1.0, rollTimer = 0) {
      if (this.recoil > 0) {
        this.recoil = Math.max(0, this.recoil - dt * 9.5);
        for (const c of this.cannons) {
          c.position.z = -1.85 + this.recoil * 0.25;
        }
        for (const f of this.flashes) {
          f.material.opacity = this.recoil * 0.88;
          f.scale.setScalar(0.55 + this.recoil * 0.95);
        }
        muzzleLight.intensity = this.recoil * 6.0;
      } else {
        muzzleLight.intensity = 0;
      }

      this.heat = Math.max(0, this.heat - dt * 0.45);
      for (const cm of coilMats) {
        cm.emissiveIntensity = 1.0 + this.heat * 2.8;
      }

      const rolling = rollTimer > 0;
      rollShieldMat.opacity = rolling ? Math.sin((rollTimer / 0.65) * Math.PI) * 0.34 : 0;
      if (rolling) {
        rollShield.rotation.z += dt * 4.5;
        rollShield.rotation.x += dt * 2.2;
      }

      root.rotation.z = THREE.MathUtils.lerp(root.rotation.z, bankZ * 0.16, Math.min(1, dt * 10));
      root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, pitchX * 0.14, Math.min(1, dt * 10));
      root.position.y = Math.sin(speedBob * 6.5) * 0.012;

      mfd.update(dt, speedBob, bankZ, pitchX, this.heat, shieldPct, rolling);
    }
  };
}
