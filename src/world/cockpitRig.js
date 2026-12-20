/**
 * First-Person 3D Starfighter Cockpit Rig v6 (cockpitRig.js)
 * Panoramic Set-Back Edition:
 * - Slimmer, narrower titanium canopy struts pushed wider & farther back for maximum combat visibility
 * - Subtle curved clearcoat glass canopy dome catching HDR reflections & explosion flashes
 * - Live 30fps holographic console MFD (artificial horizon, thruster bars, weapon heat, shield core)
 * - Recoiling twin forward plasma cannons with heating coils & dynamic muzzle point light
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
    ctx.fillStyle = 'rgba(4, 14, 26, 0.94)';
    ctx.fillRect(0, 0, 256, 128);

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
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = 1.2;
    for (const dy of [-20, 20]) {
      ctx.beginPath();
      ctx.moveTo(-22, py + dy); ctx.lineTo(22, py + dy);
      ctx.stroke();
    }
    ctx.restore();

    // Left: Thruster Waveform Bars
    ctx.fillStyle = '#00f6ff';
    for (let i = 0; i < 6; i++) {
      const h = 24 + Math.sin(time * 9 + i * 1.1) * 14 + (rolling ? 22 : 0);
      ctx.fillRect(14 + i * 9, 108 - h, 6, h);
    }

    // Right: Cannon Heat & Shield Bars
    const heatH = Math.min(82, 12 + heat * 70);
    ctx.fillStyle = heat > 0.65 ? '#ff4255' : '#ffaa33';
    ctx.fillRect(202, 108 - heatH, 16, heatH);

    const shH = Math.max(4, shieldPct * 82);
    ctx.fillStyle = '#38d9ff';
    ctx.fillRect(224, 108 - shH, 16, shH);

    ctx.fillStyle = rolling ? '#ffe066' : '#c8f8ff';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(rolling ? 'DEFLECTOR ACTIVE' : 'MGE-V6 TELEMETRY', 64, 15);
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
    opacity: 0.9
  });
  const strutMat = new THREE.MeshStandardMaterial({
    color: 0x161f30,
    roughness: 0.26,
    metalness: 0.92,
    envMapIntensity: 1.75
  });

  // Lower sculpted PBR cockpit dashboard cowl (kept low & sleek for maximum forward visibility!)
  const dash = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.48, 1.15), cockpitMat);
  dash.position.set(0, -1.04, -1.42);
  dash.rotation.x = 0.26;
  root.add(dash);

  // Center holographic instrument hood + live MFD display screen
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.11, 0.62), strutMat);
  hood.position.set(0, -0.78, -1.42);
  hood.rotation.x = 0.18;
  root.add(hood);

  const mfd = createLiveMfdDisplay(skin.accentCss || '#00f6ff');
  const mfdScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.31),
    new THREE.MeshBasicMaterial({
      map: mfd.tex,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending
    })
  );
  mfdScreen.position.set(0, -0.80, -1.10);
  mfdScreen.rotation.x = -0.32;
  root.add(mfdScreen);

  const dashStrip = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.018, 0.03), accentMat);
  dashStrip.position.set(0, -0.78, -1.20);
  root.add(dashStrip);

  // Curved physical glass canopy dome (subtle Fresnel reflection & explosion catch!)
  const canopyGlass = new THREE.Mesh(
    new THREE.SphereGeometry(1.95, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshPhysicalMaterial({
      color: skin.hemiTop,
      transparent: true,
      opacity: 0.06,
      roughness: 0.05,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.9,
      side: THREE.BackSide,
      depthWrite: false
    })
  );
  canopyGlass.position.set(0, -0.25, -0.25);
  canopyGlass.rotation.x = Math.PI * 0.42;
  root.add(canopyGlass);

  // Barrel-Roll Energy Deflector Shimmer Shell
  const rollShieldMat = new THREE.MeshBasicMaterial({
    color: skin.laserColor,
    wireframe: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const rollShield = new THREE.Mesh(new THREE.IcosahedronGeometry(1.78, 2), rollShieldMat);
  rollShield.position.set(0, 0, -0.45);
  root.add(rollShield);

  // SLIM, SET-BACK, NARROWER Canopy Struts (pushed wide & back for unobstructed combat view!)
  for (const sx of [-1, 1]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.042, 2.38, 0.065), strutMat);
    strut.position.set(sx * 1.48, 0.18, -0.96);
    strut.rotation.z = sx * 0.18;
    strut.rotation.x = 0.14;
    root.add(strut);

    const strutGlow = new THREE.Mesh(new THREE.BoxGeometry(0.012, 2.08, 0.018), accentMat);
    strutGlow.position.set(sx * 1.44, 0.18, -0.93);
    strutGlow.rotation.z = sx * 0.18;
    strutGlow.rotation.x = 0.14;
    root.add(strutGlow);

    // Sleek lower side console cheek panels
    const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 1.12), cockpitMat);
    cheek.position.set(sx * 1.32, -0.88, -1.04);
    cheek.rotation.z = sx * -0.42;
    root.add(cheek);
  }

  // Slim set-back top canopy brow arch (raised high out of main sightline!)
  const brow = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.042, 0.08), strutMat);
  brow.position.set(0, 1.38, -0.98);
  root.add(brow);

  // Twin Forward Recoiling Plasma Cannons (pushed slightly wider for cleaner central sightline)
  const cannons = [];
  const flashes = [];
  const coilMats = [];
  for (const sx of [-1, 1]) {
    const cGroup = new THREE.Group();
    cGroup.position.set(sx * 1.06, -0.66, -1.88);

    const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.17, 1.4), hullMat);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.072, 1.9, 12), strutMat);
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
    const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.46, 12), cMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.set(0, 0.02, -1.26);

    const flash = new THREE.Mesh(
      new THREE.SphereGeometry(0.25, 10, 8),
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
  const dashLight = new THREE.PointLight(skin.laserColor, 0.85, 4.8);
  dashLight.position.set(0, -0.52, -0.92);
  root.add(dashLight);

  const muzzleLight = new THREE.PointLight(skin.laserColor, 0, 9.5);
  muzzleLight.position.set(0, -0.42, -2.4);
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
          c.position.z = -1.88 + this.recoil * 0.25;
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

      root.rotation.z = THREE.MathUtils.lerp(root.rotation.z, bankZ * 0.14, Math.min(1, dt * 10));
      root.rotation.x = THREE.MathUtils.lerp(root.rotation.x, pitchX * 0.12, Math.min(1, dt * 10));
      root.position.y = Math.sin(speedBob * 6.5) * 0.01;

      mfd.update(dt, speedBob, bankZ, pitchX, this.heat, shieldPct, rolling);
    }
  };
}
