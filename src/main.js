/**
 * ASTERBATTLE v6 — Photorealistic Cockpit & Orbital Trench Edition
 * Clean runtime-only Moonskai Game Engine (zero editor UI).
 * Defaults to true 3D First-Person Starfighter Cockpit with recoiling twin cannons,
 * 1-tap 1ST/3RD camera toggle, PBR megastructure/canyon/cathedral trench walls,
 * and 11 articulated 3D enemy ships, space creatures & bosses.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

import { SKINS } from './skins/skinRegistry.js';
import { SpaceAudio } from './audio/SpaceAudio.js';
import { loadPbrMat, buildHeroShip } from './world/shipFactory.js';
import { buildFirstPersonCockpit } from './world/cockpitRig.js';
import { ENEMY_SPECS, buildSpaceEnemy, buildValkyrieMissile } from './world/spaceEnemies.js';
import {
  updateWingRig,
  updateTentacleRig,
  updateSpineRig,
  updateJawRig,
  updateTurretAim
} from './world/bioRig.js';
import { TacticalHud } from './ui/tacticalHud.js';
import { buildProceduralEnvMap, createVolumetricNebulaField, createWarpStreaks, ExplosionLightPool } from './graphics/ultraEffects.js';
import { VolumetricExplosionManager } from './graphics/explosionFx.js';
import { createKeyStarFlare } from './graphics/lensFlare.js';
import { createPhotoGradePass } from './graphics/photoGradePass.js';

/* ===== Error Display ===== */
window.addEventListener('error', (e) => {
  const box = document.getElementById('err');
  if (!box) return;
  box.style.display = 'block';
  box.textContent = (e.error && e.error.stack) ? e.error.stack : (e.message || 'Runtime error');
});

/* ===== DOM, Audio & HUD ===== */
const canvas = document.getElementById('game');
const startOverlay = document.getElementById('startOverlay');
const pauseOverlay = document.getElementById('pauseOverlay');
const gameOverOverlay = document.getElementById('gameOverOverlay');
const titleHeading = document.getElementById('titleHeading');
const finalScoreEl = document.getElementById('finalScore');
const finalBestEl = document.getElementById('finalBest');

const btnStart = document.getElementById('btnStart');
const btnResume = document.getElementById('btnResume');
const btnRestart = document.getElementById('btnRestart');
const btnRetry = document.getElementById('btnRetry');
const btnCam = document.getElementById('btnCam');
const btnGfx = document.getElementById('btnGfx');
const btnPause = document.getElementById('btnPause');
const btnFull = document.getElementById('btnFull');
const btnTilt = document.getElementById('btnTilt');
const btnLaser = document.getElementById('btnLaser');
const btnMissile = document.getElementById('btnMissile');
const btnRoll = document.getElementById('btnRoll');
const joypad = document.getElementById('joypad');
const stick = document.getElementById('stick');

const audio = new SpaceAudio();
const hud = new TacticalHud();

/* ===== Renderer & Post-Processing ===== */
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.15, 1600);
scene.add(camera); // required so First-Person 3D cockpit attached to camera renders!

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.66,
  0.42,
  0.56
);
composer.addPass(bloomPass);
const photoGradePass = createPhotoGradePass(window.innerWidth, window.innerHeight);
composer.addPass(photoGradePass);
const explosionLights = new ExplosionLightPool(scene, 4);
const explosionFx = new VolumetricExplosionManager(scene, explosionLights);
let ultraGfx = true;
let envRT = null;
let nebulaField = null;
let warpStreaks = null;
let keyStarFlare = null;

const texLoader = new THREE.TextureLoader();

/* ===== Brighter Tactical Lighting ===== */
const hemiLight = new THREE.HemisphereLight(0x9ceeff, 0x182648, 1.55);
const sunLight = new THREE.DirectionalLight(0xb4f4ff, 2.4);
sunLight.position.set(35, 65, 50);
const headLight = new THREE.PointLight(0xd8f8ff, 3.2, 165); // illuminates incoming enemies & creatures!
const rimLight = new THREE.PointLight(0xff42c8, 2.1, 140);
rimLight.position.set(-22, 16, -32);
scene.add(hemiLight, sunLight, headLight, rimLight);

/* ===== Shared PBR Materials ===== */
const enemyMaterials = {
  armorMat: loadPbrMat(texLoader, 'tex_enemy_armor', { rx: 1, ry: 1, roughness: 0.28, metalness: 0.88, envMapIntensity: 1.55 }),
  bioMat: loadPbrMat(texLoader, 'tex_bio_carapace', { rx: 1, ry: 1, roughness: 0.22, metalness: 0.35, emissive: 0x5c2299, emissiveIntensity: 0.78, envMapIntensity: 1.45 })
};
const cockpitMat = loadPbrMat(texLoader, 'tex_cockpit_interior', { rx: 1, ry: 1, roughness: 0.30, metalness: 0.78, emissive: 0x0099bb, emissiveIntensity: 0.42, envMapIntensity: 1.5 });

/* ===== World & Camera State ===== */
let currentSkin = SKINS.neon;
let rosterMode = 'mixed';
let firstPerson = true; // Defaults to First-Person Cockpit!

let skySphere = null;
let floorTiles = [];
let trenchWalls = [];
let starPoints = null;
let heroShip = null;
let cockpitRig = null;
let heroHullMat = null;

function syncCameraMode() {
  if (cockpitRig) cockpitRig.root.visible = firstPerson;
  if (heroShip) heroShip.visible = !firstPerson;
  if (btnCam) { btnCam.innerHTML = firstPerson ? '<i></i>1ST' : '<i></i>3RD'; btnCam.classList.toggle('on', firstPerson); }
}

function buildWorld(skin) {
  currentSkin = skin;
  if (titleHeading) titleHeading.textContent = skin.title;
  document.documentElement.style.setProperty('--accent', skin.accentCss);

  scene.fog = new THREE.Fog(skin.fogColor, skin.fogNear, skin.fogFar);
  hemiLight.color.setHex(skin.hemiTop);
  hemiLight.groundColor.setHex(skin.hemiBottom);
  sunLight.color.setHex(skin.sunColor);
  bloomPass.strength = skin.bloomStrength;

  // Procedural HDR Environment Reflection Map (PMREM) for AAA metallic/glass reflections
  if (envRT) envRT.dispose();
  envRT = buildProceduralEnvMap(renderer, skin);
  scene.environment = ultraGfx ? envRT.texture : null;

  // Skybox Dome
  if (skySphere) scene.remove(skySphere);
  const skyTex = texLoader.load(skin.skyTexture);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  skySphere = new THREE.Mesh(
    new THREE.SphereGeometry(950, 28, 20),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  scene.add(skySphere);

  // Scrolling PBR Trench Floor
  for (const t of floorTiles) scene.remove(t);
  floorTiles = [];
  const floorMat = loadPbrMat(texLoader, skin.floorTexture, {
    rx: 6, ry: 10, roughness: 0.36, metalness: 0.65,
    emissive: skin.floorEmissive, emissiveIntensity: skin.floorEmissiveIntensity
  });
  const tileGeo = new THREE.PlaneGeometry(130, 180);
  for (let i = 0; i < 4; i++) {
    const tile = new THREE.Mesh(tileGeo, floorMat);
    tile.rotation.x = -Math.PI / 2;
    tile.position.set(0, -14, -i * 180 + 40);
    scene.add(tile);
    floorTiles.push(tile);
  }

  // Towering PBR Megastructure / Volcanic Canyon / Crystal Cathedral Trench Walls + Overhead Arches
  for (const w of trenchWalls) scene.remove(w);
  trenchWalls = [];
  const wallMat = loadPbrMat(texLoader, skin.wallTexture, {
    rx: 2, ry: 2, roughness: 0.44, metalness: 0.68,
    emissive: skin.wallEmissive, emissiveIntensity: skin.wallEmissiveIntensity
  });
  const stripMat = new THREE.MeshBasicMaterial({ color: skin.laserColor });
  const wallGeo = new THREE.BoxGeometry(10, 56, 46);
  const archGeo = new THREE.BoxGeometry(92, 3.2, 4.5);

  for (let i = 0; i < 14; i++) {
    const segGroup = new THREE.Group();
    segGroup.position.set(0, 0, -i * 52);

    for (const sx of [-1, 1]) {
      const wall = new THREE.Mesh(wallGeo, wallMat);
      wall.position.set(sx * 45, 10, 0);
      segGroup.add(wall);

      // Vertical beacon light strip on inner trench face
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 36, 0.8), stripMat);
      strip.position.set(sx * 39.8, 6, 0);
      segGroup.add(strip);
    }

    // Glowing deck-edge energy guide rails
    for (const sx of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.55, 48), stripMat);
      rail.position.set(sx * 38.5, -13.5, 0);
      segGroup.add(rail);

      // Recessed architectural buttress rib
      const rib = new THREE.Mesh(new THREE.BoxGeometry(4.2, 46, 3.2), wallMat);
      rib.position.set(sx * 38.2, 9, -18);
      segGroup.add(rib);

      // Distant floating outer monolith spire for deep parallax scale
      if (i % 2 === 1) {
        const spire = new THREE.Mesh(new THREE.OctahedronGeometry(9 + (i % 3) * 4, 0), wallMat);
        spire.position.set(sx * (72 + (i % 4) * 14), 18 + (i % 3) * 12, -8);
        spire.scale.set(0.75, 2.4, 0.75);
        segGroup.add(spire);
      }
    }

    // Overhead megastructure light-gate arch every other segment
    if (i % 2 === 0) {
      const arch = new THREE.Mesh(archGeo, wallMat);
      arch.position.set(0, 34, 0);
      segGroup.add(arch);
      const archGlow = new THREE.Mesh(new THREE.BoxGeometry(74, 0.55, 0.9), stripMat);
      archGlow.position.set(0, 32.1, 0);
      segGroup.add(archGlow);
    }

    scene.add(segGroup);
    trenchWalls.push(segGroup);
  }

  // Volumetric Nebula / Ember / Prism Dust Field + High-Speed Warp Streaks
  if (nebulaField) scene.remove(nebulaField.group);
  nebulaField = createVolumetricNebulaField(skin, 34);
  scene.add(nebulaField.group);

  if (warpStreaks) scene.remove(warpStreaks.lines);
  warpStreaks = createWarpStreaks(skin, 220);
  scene.add(warpStreaks.lines);

  if (keyStarFlare) scene.remove(keyStarFlare.group);
  keyStarFlare = createKeyStarFlare(skin);
  scene.add(keyStarFlare.group);

  // Warp Starfield
  if (!starPoints) {
    const count = 900;
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 340;
      pos[i * 3 + 1] = (Math.random() - 0.35) * 180;
      pos[i * 3 + 2] = -Math.random() * 520 + 20;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starPoints = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: 0xcceeff, size: 1.15, transparent: true, opacity: 0.85 })
    );
    scene.add(starPoints);
  }

  // Hero Starfighter (for 3RD Person toggle) + First-Person 3D Cockpit Rig
  if (heroShip) scene.remove(heroShip);
  if (cockpitRig) camera.remove(cockpitRig.root);
  heroHullMat = loadPbrMat(texLoader, skin.hullTexture, { rx: 1, ry: 1, roughness: 0.34, metalness: 0.84 });
  heroShip = buildHeroShip(heroHullMat, skin);
  heroShip.position.set(0, 0, 0);
  scene.add(heroShip);

  cockpitRig = buildFirstPersonCockpit(cockpitMat, heroHullMat, skin);
  camera.add(cockpitRig.root);
  syncCameraMode();
}

buildWorld(SKINS.neon);

/* ===== Game State ===== */
const MAX_HP = 100;
const MAX_SHIELD = 100;
const MAX_MISSILES = 3;

let started = false;
let paused = false;
let gameOver = false;
let elapsed = 0;
let score = 0;
let best = Number(localStorage.getItem('nsr_v2_best') || 0);
let combo = 1;
let comboTimer = 0;
let hp = MAX_HP;
let shield = MAX_SHIELD;
let shieldDelay = 0;

let missiles = MAX_MISSILES;
let missileRecharge = 0;
let laserCooldown = 0;
let rollTimer = 0;
let rollCooldown = 0;
let rollDir = 1;
let shakeTime = 0;
let shakeMag = 0;

const playerPos = new THREE.Vector3(0, 0, 0);
const aimInput = { x: 0, y: 0 };
const joyInput = { x: 0, y: 0, active: false };
const tiltInput = { enabled: false, x: 0, y: 0 };
let controlMode = 'neutral';
let lastTouchMs = 0;
const keys = new Set();
let firingLaser = false;

let enemies = [];
let playerShots = [];
let enemyShots = [];
let explosions = [];
let spawnTimer = 1.0;
let bossCooldown = 26;
let bossIndex = 0;
let activeBoss = null;
let lockedTarget = null;

function getPhaseInfo(tSec) {
  if (tSec < 180) return { idx: 1, name: 'SECTOR 1 • SCOUT WING', rate: 1.4, maxEnemies: 7 };
  if (tSec < 360) return { idx: 2, name: 'SECTOR 2 • VOID RIFT', rate: 1.1, maxEnemies: 10 };
  if (tSec < 540) return { idx: 3, name: 'SECTOR 3 • DREADNOUGHT LINE', rate: 0.88, maxEnemies: 13 };
  return { idx: 4, name: 'SECTOR 4 • APEX SWARM', rate: 0.74, maxEnemies: 16 };
}

/* ===== Particle Explosions & Shockwave Rings ===== */
const sparkGeo = new THREE.OctahedronGeometry(0.28, 0);
const ringGeo = new THREE.RingGeometry(0.4, 0.75, 24);

function spawnExplosion(pos, colorHex, scale = 1.0, isBossKill = false) {
  if (isBossKill) explosionFx.spawnBossCascade(pos, colorHex, ultraGfx);
  else explosionFx.spawn(pos, colorHex, scale, ultraGfx);
}

/* ===== Enemy Spawner ===== */
function pickEnemyType() {
  if (rosterMode === 'craft') {
    const pool = ['viper', 'viper', 'phantom', 'mantis', 'warhead'];
    return pool[(Math.random() * pool.length) | 0];
  }
  if (rosterMode === 'bio') {
    const pool = ['manta', 'scarab', 'medusa', 'kraken'];
    return pool[(Math.random() * pool.length) | 0];
  }
  const pool = ['viper', 'phantom', 'mantis', 'manta', 'scarab', 'medusa', 'kraken', 'warhead'];
  return pool[(Math.random() * pool.length) | 0];
}

function spawnEnemy(type, customPos = null) {
  const spec = ENEMY_SPECS[type];
  if (!spec) return null;
  const built = buildSpaceEnemy(type, enemyMaterials, currentSkin);
  const g = built.group;

  if (customPos) {
    g.position.copy(customPos);
  } else {
    const spreadX = spec.isBoss ? 14 : 22;
    const spreadY = spec.isBoss ? 5.5 : 8.5;
    g.position.set(
      (Math.random() - 0.5) * spreadX * 2,
      (Math.random() - 0.45) * spreadY * 2,
      spec.isBoss ? -215 : -185 - Math.random() * 48
    );
  }

  scene.add(g);
  const enemy = {
    type, spec, group: g, rig: built.rig, chargeCore: built.chargeCore, engines: built.engines, strobes: built.strobes || [], bioNodes: built.bioNodes || [], hitShell: built.hitShell || null, hitFlash: 0,
    hp: spec.hp, maxHp: spec.hp, dead: false, age: Math.random() * 10,
    anchorX: g.position.x, anchorY: g.position.y,
    swayAmpX: spec.isBoss ? 15 : 6 + Math.random() * 8,
    swayAmpY: spec.isBoss ? 5.2 : 2.5 + Math.random() * 4,
    swayFreq: spec.isBoss ? 0.65 : 1.05 + Math.random() * 0.9,
    fireTimer: 1.0 + Math.random() * spec.fireRate,
    chargeTime: 0
  };
  enemies.push(enemy);

  if (spec.isBoss) {
    activeBoss = enemy;
    hud.showWarning(`WARNING // ${spec.name} INBOUND`);
  }
  return enemy;
}

/* ===== Player Weapons ===== */
const laserGeo = new THREE.CylinderGeometry(0.085, 0.085, 4.2, 6);
laserGeo.rotateX(Math.PI / 2);

function fireLaser() {
  if (laserCooldown > 0) return;
  laserCooldown = 0.13;
  audio.play('laser', 0.34, 0.95 + Math.random() * 0.14);
  if (cockpitRig && firstPerson) cockpitRig.triggerFire();

  const mat = new THREE.MeshBasicMaterial({ color: currentSkin.laserColor });
  const offsetX = firstPerson ? 0.92 : 1.25;
  const offsetY = firstPerson ? -0.52 : -0.08;
  for (const sx of [-offsetX, offsetX]) {
    const bolt = new THREE.Mesh(laserGeo, mat);
    bolt.position.set(playerPos.x + sx, playerPos.y + offsetY, playerPos.z - 2.2);
    scene.add(bolt);
    playerShots.push({
      mesh: bolt,
      vel: (() => {
        const baseVel = new THREE.Vector3(-sx * 1.35, -offsetY * 1.15, -205);
        if (lockedTarget && !lockedTarget.dead && lockedTarget.group.position.z < -8) {
          const aimDir = new THREE.Vector3().subVectors(lockedTarget.group.position, new THREE.Vector3(playerPos.x + sx, playerPos.y + offsetY, playerPos.z - 2.2));
          if (Math.hypot(aimDir.x, aimDir.y) < 16) {
            return aimDir.normalize().multiplyScalar(210);
          }
        }
        return baseVel;
      })(),
      dmg: 1,
      homing: false,
      target: null,
      life: 1.55
    });
  }
}

function fireMissile() {
  if (missiles <= 0) return;
  missiles -= 1;
  audio.play('missile', 0.48, 1.0);
  if (cockpitRig && firstPerson) cockpitRig.triggerFire();

  const target = lockedTarget && !lockedTarget.dead ? lockedTarget : findBestTarget();
  const m = buildValkyrieMissile(heroHullMat, currentSkin);
  m.position.set(playerPos.x, playerPos.y - 0.55, playerPos.z - 2.0);
  scene.add(m);
  playerShots.push({
    mesh: m,
    vel: new THREE.Vector3(0, 0, -125),
    dmg: 6,
    homing: true,
    target,
    life: 2.9
  });
}

function triggerBarrelRoll() {
  if (rollCooldown > 0) return;
  rollTimer = 0.65;
  rollCooldown = 2.6;
  rollDir = aimInput.x >= 0 ? -1 : 1;
  audio.play('laser', 0.25, 1.55);
}

/* ===== Enemy Firing & Damage ===== */
const enemyBoltGeo = new THREE.SphereGeometry(0.38, 10, 8);

function spawnEnemyShot(origin, targetPos, colorHex, speed = 74, dmg = 14) {
  const mesh = new THREE.Mesh(enemyBoltGeo, new THREE.MeshBasicMaterial({ color: colorHex }));
  mesh.position.copy(origin);
  const dir = new THREE.Vector3().subVectors(targetPos, origin).normalize();
  scene.add(mesh);
  enemyShots.push({ mesh, vel: dir.multiplyScalar(speed), dmg, life: 4.0 });
}

function damagePlayer(amount) {
  if (rollTimer > 0 || gameOver) return;
  shieldDelay = 3.2;
  let rem = amount;
  if (shield > 0) {
    const absorbed = Math.min(shield, rem);
    shield -= absorbed;
    rem -= absorbed;
  }
  if (rem > 0) hp = Math.max(0, hp - rem);
  combo = 1;
  comboTimer = 0;
  shakeTime = 0.28;
  shakeMag = firstPerson ? 0.42 : 0.7;
  hud.flashDamage();
  audio.play('explosion', 0.42, 0.72);

  if (hp <= 0) {
    gameOver = true;
    if (score > best) {
      best = Math.floor(score);
      localStorage.setItem('nsr_v2_best', String(best));
    }
    if (finalScoreEl) finalScoreEl.textContent = Math.floor(score).toLocaleString();
    if (finalBestEl) finalBestEl.textContent = Math.floor(best).toLocaleString();
    if (gameOverOverlay) gameOverOverlay.style.display = 'grid';
  }
}

function findBestTarget() {
  let bestT = null;
  let bestScore = Infinity;
  for (const e of enemies) {
    if (e.dead || e.group.position.z > -4 || e.group.position.z < -220) continue;
    const dx = e.group.position.x - playerPos.x;
    const dy = e.group.position.y - playerPos.y;
    const dz = Math.abs(e.group.position.z);
    const metric = Math.hypot(dx, dy) * 3.2 + dz * 0.45 - (e.spec.isBoss ? 25 : 0);
    if (metric < bestScore) { bestScore = metric; bestT = e; }
  }
  return bestT;
}

function resetRun() {
  for (const e of enemies) scene.remove(e.group);
  for (const s of playerShots) scene.remove(s.mesh);
  for (const s of enemyShots) scene.remove(s.mesh);
  explosionFx.clear();
  enemies = []; playerShots = []; enemyShots = []; explosions = [];
  activeBoss = null; lockedTarget = null;

  elapsed = 0; score = 0; combo = 1; comboTimer = 0;
  hp = MAX_HP; shield = MAX_SHIELD; shieldDelay = 0;
  missiles = MAX_MISSILES; missileRecharge = 0;
  rollTimer = 0; rollCooldown = 0;
  spawnTimer = 0.75; bossCooldown = 26;
  gameOver = false; paused = false;
  playerPos.set(0, 0, 0);
  aimInput.x = 0; aimInput.y = 0;
  joyInput.x = 0; joyInput.y = 0; joyInput.active = false;
  controlMode = 'neutral';
  if (pauseOverlay) pauseOverlay.style.display = 'none';
  if (gameOverOverlay) gameOverOverlay.style.display = 'none';
}

function launchGame() {
  audio.start();
  started = true;
  if (startOverlay) startOverlay.style.display = 'none';
  resetRun();
}

/* ===== Controls Binding ===== */
btnStart?.addEventListener('click', launchGame);
btnResume?.addEventListener('click', () => { paused = false; pauseOverlay.style.display = 'none'; });
btnRestart?.addEventListener('click', () => resetRun());
btnRetry?.addEventListener('click', () => resetRun());
btnCam?.addEventListener('click', () => { firstPerson = !firstPerson; syncCameraMode(); });
function toggleUltraGfx() {
  ultraGfx = !ultraGfx;
  if (btnGfx) { btnGfx.innerHTML = ultraGfx ? '<i></i>ULTRA' : '<i></i>HIGH'; btnGfx.classList.toggle('on', ultraGfx); }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, ultraGfx ? 2 : 1.25));
  scene.environment = ultraGfx && envRT ? envRT.texture : null;
  photoGradePass.enabled = ultraGfx;
  bloomPass.strength = ultraGfx ? (currentSkin.bloomStrength + 0.08) : (currentSkin.bloomStrength * 0.55);
}
btnGfx?.addEventListener('click', toggleUltraGfx);
btnPause?.addEventListener('click', () => {
  if (!started || gameOver) return;
  paused = !paused;
  pauseOverlay.style.display = paused ? 'grid' : 'none';
});
btnFull?.addEventListener('click', () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.().catch(() => {});
});

document.querySelectorAll('#skinRow .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#skinRow .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    buildWorld(SKINS[btn.dataset.skin] || SKINS.neon);
  });
});
document.querySelectorAll('#rosterRow .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#rosterRow .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    rosterMode = btn.dataset.roster || 'mixed';
  });
});

btnTilt?.addEventListener('click', async () => {
  if (tiltInput.enabled) { tiltInput.enabled = false; controlMode = 'neutral'; btnTilt.innerHTML = '<i></i>TILT'; btnTilt.classList.remove('on'); return; }
  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
    try { if ((await DeviceOrientationEvent.requestPermission()) !== 'granted') return; } catch { return; }
  }
  tiltInput.enabled = true; controlMode = 'tilt'; btnTilt.innerHTML = '<i></i>TILT'; btnTilt.classList.add('on');
});
window.addEventListener('deviceorientation', (e) => {
  if (!tiltInput.enabled) return;
  tiltInput.x = THREE.MathUtils.clamp((e.gamma || 0) / 28, -1, 1);
  tiltInput.y = -THREE.MathUtils.clamp(((e.beta || 35) - 35) / 28, -1, 1);
});

window.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') {
    lastTouchMs = Date.now();
    aimInput.x = 0; aimInput.y = 0;
    if (controlMode === 'mouse') controlMode = 'neutral';
  }
}, { passive: true });
window.addEventListener('mousemove', (e) => {
  if (!started || paused || joyInput.active || tiltInput.enabled) return;
  if (Date.now() - lastTouchMs < 900) return;
  if (e.target && e.target.closest && e.target.closest('button, .overlay, #joypad, #weaponPod, #hudTopLeft, #cockpitDeck')) return;
  controlMode = 'mouse';
  aimInput.x = (e.clientX / window.innerWidth) * 2 - 1;
  aimInput.y = -((e.clientY / window.innerHeight) * 2 - 1);
});
window.addEventListener('mousedown', (e) => {
  if (!started || paused || gameOver || e.target.closest('button, .overlay, #joypad')) return;
  if (e.button === 2) fireMissile();
  else firingLaser = true;
});
window.addEventListener('mouseup', () => { firingLaser = false; });
window.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (e.code === 'Space') firingLaser = true;
  if (e.code === 'KeyM') fireMissile();
  if (e.code === 'KeyV') { firstPerson = !firstPerson; syncCameraMode(); }
  if (e.code === 'KeyG') toggleUltraGfx();
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') triggerBarrelRoll();
  if (e.code === 'KeyP' && started && !gameOver) {
    paused = !paused;
    pauseOverlay.style.display = paused ? 'grid' : 'none';
  }
});
window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (e.code === 'Space') firingLaser = false;
});

const bindHold = (el, onDown, onUp) => {
  if (!el) return;
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); onDown(); });
  el.addEventListener('pointerup', (e) => { e.preventDefault(); onUp?.(); });
  el.addEventListener('pointercancel', () => onUp?.());
};
bindHold(btnLaser, () => { firingLaser = true; }, () => { firingLaser = false; });
bindHold(btnMissile, () => fireMissile());
bindHold(btnRoll, () => triggerBarrelRoll());

let joyPointerId = null;
function updateStick(clientX, clientY) {
  const rect = joypad.getBoundingClientRect();
  const cx = rect.left + rect.width * 0.5;
  const cy = rect.top + rect.height * 0.5;
  const maxR = rect.width * 0.36;
  let dx = clientX - cx, dy = clientY - cy;
  const d = Math.hypot(dx, dy);
  if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
  joyInput.x = dx / maxR;
  joyInput.y = -dy / maxR;
  stick.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
}
joypad?.addEventListener('pointerdown', (e) => {
  e.preventDefault(); joyPointerId = e.pointerId; joyInput.active = true;
  controlMode = 'joy'; aimInput.x = 0; aimInput.y = 0;
  joypad.setPointerCapture(e.pointerId); updateStick(e.clientX, e.clientY);
});
joypad?.addEventListener('pointermove', (e) => { if (e.pointerId === joyPointerId) updateStick(e.clientX, e.clientY); });
const endStick = (e) => {
  if (e.pointerId !== joyPointerId) return;
  joyPointerId = null; joyInput.active = false; joyInput.x = 0; joyInput.y = 0;
  stick.style.transform = 'translate(-50%, -50%)';
};
joypad?.addEventListener('pointerup', endStick);
joypad?.addEventListener('pointercancel', endStick);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
  photoGradePass.uniforms.uResolution.value.set(window.innerWidth, window.innerHeight);
});

/* ===== Main 60FPS Loop ===== */
let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  const scrollSpeed = started && !paused && !gameOver ? 82 : 38;
  for (const tile of floorTiles) {
    tile.position.z += scrollSpeed * dt;
    if (tile.position.z > 140) tile.position.z -= 720;
  }
  for (const seg of trenchWalls) {
    seg.position.z += scrollSpeed * dt;
    if (seg.position.z > 60) seg.position.z -= 14 * 52;
  }
  if (starPoints) {
    const pos = starPoints.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let z = pos.getZ(i) + scrollSpeed * 1.45 * dt;
      if (z > 25) z = -500;
      pos.setZ(i, z);
    }
    pos.needsUpdate = true;
  }
  const rollBoost = rollTimer > 0 ? 2.1 : 1.0;
  if (nebulaField) nebulaField.update(dt, scrollSpeed * rollBoost, ultraGfx);
  if (warpStreaks) warpStreaks.update(dt, scrollSpeed, rollBoost);
  if (keyStarFlare) keyStarFlare.update(now * 0.001, ultraGfx);
  photoGradePass.uniforms.uTime.value = now * 0.001;
  photoGradePass.uniforms.uWarpBoost.value = rollTimer > 0 ? (rollTimer / 0.65) : 0.0;
  explosionLights.update(dt);

  if (!started) {
    const t = now * 0.001;
    camera.position.set(Math.sin(t * 0.7) * 2.5, Math.cos(t * 1.1) * 0.8 + 0.6, 0);
    camera.rotation.set(0, 0, -Math.cos(t * 0.7) * 0.08);
    if (cockpitRig) cockpitRig.update(dt, -Math.cos(t * 0.7) * 0.4, 0, t);
    composer.render();
    return;
  }

  if (paused || gameOver) {
    composer.render();
    return;
  }

  elapsed += dt;
  hud.tick(dt);

  laserCooldown = Math.max(0, laserCooldown - dt);
  rollCooldown = Math.max(0, rollCooldown - dt);
  if (rollTimer > 0) rollTimer = Math.max(0, rollTimer - dt);

  if (missiles < MAX_MISSILES) {
    missileRecharge += dt;
    if (missileRecharge >= 4.0) { missileRecharge = 0; missiles += 1; }
  }
  if (shieldDelay > 0) shieldDelay -= dt;
  else if (shield < MAX_SHIELD) shield = Math.min(MAX_SHIELD, shield + 12 * dt);

  if (comboTimer > 0) {
    comboTimer -= dt;
    if (comboTimer <= 0) combo = 1;
  }

  let ix = joyInput.active ? joyInput.x : (tiltInput.enabled ? tiltInput.x : (controlMode === 'mouse' ? aimInput.x : 0));
  let iy = joyInput.active ? joyInput.y : (tiltInput.enabled ? tiltInput.y : (controlMode === 'mouse' ? aimInput.y : 0));
  if (keys.has('KeyA') || keys.has('ArrowLeft')) { ix = -1; controlMode = 'keys'; }
  if (keys.has('KeyD') || keys.has('ArrowRight')) { ix = 1; controlMode = 'keys'; }
  if (keys.has('KeyW') || keys.has('ArrowUp')) { iy = 1; controlMode = 'keys'; }
  if (keys.has('KeyS') || keys.has('ArrowDown')) { iy = -1; controlMode = 'keys'; }

  const targetX = THREE.MathUtils.clamp(ix * 31, -31, 31);
  const targetY = THREE.MathUtils.clamp(iy * 13.5, -10.5, 14.5);
  playerPos.x = THREE.MathUtils.lerp(playerPos.x, targetX, Math.min(1, dt * 10.5));
  playerPos.y = THREE.MathUtils.lerp(playerPos.y, targetY, Math.min(1, dt * 10.5));

  const bankZ = THREE.MathUtils.clamp((playerPos.x - targetX) * 0.085, -0.7, 0.7);
  const pitchX = THREE.MathUtils.clamp((targetY - playerPos.y) * 0.06, -0.4, 0.4);
  const rollAngle = rollTimer > 0 ? rollDir * (1 - rollTimer / 0.65) * Math.PI * 2 : 0;

  // Player Headlight tracks forward corridor to illuminate creatures & craft
  headLight.position.set(playerPos.x, playerPos.y + 2, playerPos.z - 22);

  let sx = 0, sy = 0;
  if (shakeTime > 0) {
    shakeTime -= dt;
    sx = (Math.random() - 0.5) * shakeMag;
    sy = (Math.random() - 0.5) * shakeMag;
  }

  // Dynamic FOV warp kick during barrel roll for visceral speed feel
  const targetFov = rollTimer > 0 ? 78 : 68;
  if (Math.abs(camera.fov - targetFov) > 0.05) {
    camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 11));
    camera.updateProjectionMatrix();
  }

  if (firstPerson) {
    // True First-Person Cockpit Camera!
    camera.position.set(playerPos.x + sx, playerPos.y + sy, playerPos.z);
    camera.rotation.set(pitchX * 0.35, 0, bankZ * 0.32 + rollAngle);
    if (cockpitRig) cockpitRig.update(dt, bankZ, pitchX, elapsed, shield / MAX_SHIELD, rollTimer);
  } else {
    heroShip.position.copy(playerPos);
    heroShip.rotation.set(pitchX, 0, bankZ + rollAngle);
    for (const cone of (heroShip.userData.thrusters || [])) {
      cone.scale.set(1, 0.85 + Math.sin(now * 0.03) * 0.22, 1);
    }
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, playerPos.x * 0.68, dt * 6) + sx;
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, playerPos.y * 0.62 + 3.0, dt * 6) + sy;
    camera.position.z = 10.5;
    camera.lookAt(playerPos.x * 0.35, playerPos.y * 0.3, -45);
  }

  if (firingLaser) fireLaser();

  const phase = getPhaseInfo(elapsed);
  spawnTimer -= dt;
  if (spawnTimer <= 0 && enemies.length < phase.maxEnemies) {
    spawnTimer = phase.rate * (0.75 + Math.random() * 0.5);
    spawnEnemy(pickEnemyType());
  }

  bossCooldown -= dt;
  if (bossCooldown <= 0 && (!activeBoss || activeBoss.dead)) {
    bossCooldown = 36;
    const bossPool = rosterMode === 'craft' ? ['frigate', 'carrier'] : (rosterMode === 'bio' ? ['wyrm'] : ['wyrm', 'frigate', 'carrier']);
    const bossType = bossPool[bossIndex % bossPool.length];
    bossIndex++;
    spawnEnemy(bossType);
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (e.dead) { enemies.splice(i, 1); continue; }
    e.age += dt;
    const pos = e.group.position;

    if (e.type === 'warhead') {
      const toPlayer = new THREE.Vector3().subVectors(playerPos, pos).normalize();
      pos.addScaledVector(toPlayer, e.spec.speed * dt);
      e.group.lookAt(playerPos);
    } else if (e.spec.isBoss) {
      if (pos.z < -62) pos.z += e.spec.speed * 1.6 * dt;
      else pos.z = -62 + Math.sin(e.age * 0.7) * 10;
      const prevX = pos.x;
      pos.x = Math.sin(e.age * e.swayFreq) * e.swayAmpX;
      pos.y = 1.5 + Math.sin(e.age * e.swayFreq * 1.6) * e.swayAmpY;
      e.group.rotation.z = THREE.MathUtils.clamp((prevX - pos.x) * 0.35, -0.45, 0.45);
    } else {
      pos.z += e.spec.speed * dt;
      const prevX = pos.x;
      pos.x = THREE.MathUtils.clamp(e.anchorX + Math.sin(e.age * e.swayFreq) * e.swayAmpX, -26.5, 26.5);
      pos.y = THREE.MathUtils.clamp(e.anchorY + Math.cos(e.age * e.swayFreq * 1.2) * e.swayAmpY, -8.0, 13.5);
      e.group.rotation.z = THREE.MathUtils.clamp((prevX - pos.x) * 0.42, -0.75, 0.75);
      if (e.type === 'viper' || e.type === 'phantom') e.group.rotation.y = Math.sin(e.age * 1.4) * 0.25;
    }

    if (e.rig.wings) updateWingRig(e.rig.wings, e.age, e.type === 'scarab' ? 14.0 : (e.type === 'wyrm' ? 3.2 : 5.2), e.type === 'scarab' ? 0.34 : 0.44, i);
    if (e.rig.tentacles) updateTentacleRig(e.rig.tentacles, e.age, 4.0, 0.28, e.chargeTime);
    if (e.rig.spine) updateSpineRig(e.rig.spine, e.age, 3.8, 0.26, 0.16);
    if (e.rig.jaws) updateJawRig(e.rig.jaws, e.age, e.chargeTime);
    if (e.rig.turrets) updateTurretAim(e.rig.turrets, playerPos);
    if (e.rig.spinners) for (const sp of e.rig.spinners) sp.rotation.z += dt * 4.2;
    if (e.engines && e.engines.length) {
      const pulse = 0.85 + Math.sin(e.age * 24 + i) * 0.25;
      for (const eng of e.engines) eng.scale.set(1, 1, pulse);
    }
    if (e.strobes && e.strobes.length) {
      const on = Math.sin(e.age * 9 + i) > 0.25;
      for (const st of e.strobes) st.visible = on;
    }
    if (e.bioNodes && e.bioNodes.length) {
      for (let bn = 0; bn < e.bioNodes.length; bn++) {
        e.bioNodes[bn].scale.setScalar(0.8 + Math.sin(e.age * 7 - bn * 0.8) * 0.32);
      }
    }
    if (e.hitFlash > 0 && e.hitShell) {
      e.hitFlash = Math.max(0, e.hitFlash - dt * 9.5);
      e.hitShell.material.opacity = e.hitFlash * 0.62;
    }

    if (e.type !== 'warhead' && pos.z > -155 && pos.z < -18) {
      e.fireTimer -= dt;
      if (e.fireTimer < 0.65 && e.fireTimer > 0) {
        e.chargeTime = 1 - e.fireTimer / 0.65;
        if (e.chargeCore) {
          e.chargeCore.material.opacity = e.chargeTime * 0.92;
          e.chargeCore.scale.setScalar(0.3 + e.chargeTime * 1.4);
        }
      } else if (e.fireTimer <= 0) {
        e.fireTimer = e.spec.fireRate * (0.8 + Math.random() * 0.45);
        e.chargeTime = 0;
        if (e.chargeCore) e.chargeCore.material.opacity = 0;

        const origin = pos.clone().add(new THREE.Vector3(0, 0, 2.2));
        if (e.type === 'frigate' || e.type === 'carrier') {
          spawnEnemy('warhead', pos.clone().add(new THREE.Vector3(Math.random() < 0.5 ? -3 : 3, -1, 4)));
          spawnEnemyShot(origin, playerPos, e.type === 'carrier' ? 0x00f6ff : 0xff2b55, 78, 15);
        } else if (e.type === 'wyrm' || e.type === 'kraken' || e.type === 'medusa') {
          for (const ox of [-3.4, 0, 3.4]) {
            spawnEnemyShot(origin, playerPos.clone().add(new THREE.Vector3(ox, 0, 0)), 0xff42c8, 72, 13);
          }
        } else if (e.type === 'mantis' || e.type === 'phantom') {
          spawnEnemyShot(origin.clone().add(new THREE.Vector3(-1.5, 0, 0)), playerPos, 0xff9e24, 78, 12);
          spawnEnemyShot(origin.clone().add(new THREE.Vector3(1.5, 0, 0)), playerPos, 0xff9e24, 78, 12);
        } else {
          spawnEnemyShot(origin, playerPos, e.spec.kind === 'creature' ? 0x00f6ff : currentSkin.enemyBoltColor, 76, 11);
        }
      }
    }

    if (pos.distanceTo(playerPos) < e.spec.radius + 1.35) {
      damagePlayer(e.type === 'warhead' ? 24 : 18);
      if (!e.spec.isBoss) {
        spawnExplosion(pos, 0xff4455, 1.1);
        scene.remove(e.group);
        e.dead = true;
        enemies.splice(i, 1);
        continue;
      }
    }

    if (pos.z > 18) {
      scene.remove(e.group);
      e.dead = true;
      enemies.splice(i, 1);
    }
  }

  for (let i = playerShots.length - 1; i >= 0; i--) {
    const s = playerShots[i];
    s.life -= dt;
    if (s.homing && s.target && !s.target.dead) {
      const desired = new THREE.Vector3().subVectors(s.target.group.position, s.mesh.position).normalize().multiplyScalar(140);
      s.vel.lerp(desired, Math.min(1, dt * 8.5));
      s.mesh.lookAt(s.target.group.position);
    }
    s.mesh.position.addScaledVector(s.vel, dt);

    let hit = false;
    for (let j = enemies.length - 1; j >= 0; j--) {
      const e = enemies[j];
      if (e.dead) continue;
      if (s.mesh.position.distanceTo(e.group.position) < e.spec.radius + (s.homing ? 1.5 : 1.0)) {
        e.hp -= s.dmg;
        hit = true;
        if (e.hp <= 0) {
          e.dead = true;
          const pts = e.spec.score * combo;
          score += pts;
          combo = Math.min(8, combo + 1);
          comboTimer = 4.2;
          hud.flashHit(true);
          hud.pushKill(e.spec.name, pts);
          spawnExplosion(e.group.position, e.spec.kind === 'creature' ? 0xff42d4 : 0xff8c2b, e.spec.isBoss ? 2.3 : 1.25, e.spec.isBoss);
          audio.play('explosion', e.spec.isBoss ? 0.65 : 0.42, e.spec.isBoss ? 0.65 : 1.0);
          if (e.spec.isBoss) { shakeTime = 0.45; shakeMag = firstPerson ? 0.65 : 1.1; activeBoss = null; }
          scene.remove(e.group);
          enemies.splice(j, 1);
        } else {
          hud.flashHit(false);
          e.hitFlash = 1.0;
          spawnExplosion(s.mesh.position, 0x00f0ff, 0.42);
        }
        break;
      }
    }
    if (hit || s.life <= 0) { scene.remove(s.mesh); playerShots.splice(i, 1); }
  }

  for (let i = enemyShots.length - 1; i >= 0; i--) {
    const s = enemyShots[i];
    s.life -= dt;
    s.mesh.position.addScaledVector(s.vel, dt);
    if (s.mesh.position.distanceTo(playerPos) < 1.55) {
      damagePlayer(s.dmg);
      scene.remove(s.mesh);
      enemyShots.splice(i, 1);
      continue;
    }
    if (s.life <= 0 || s.mesh.position.z > 18) { scene.remove(s.mesh); enemyShots.splice(i, 1); }
  }

  explosionFx.update(dt);

  score += dt * 12;
  if (score > best) best = Math.floor(score);

  lockedTarget = findBestTarget();
  hud.updateStats({
    score, best, combo, phaseName: phase.name,
    hp, maxHp: MAX_HP, shield, maxShield: MAX_SHIELD,
    rollReadyPct: 1 - rollCooldown / 2.6, missiles, heat: cockpitRig ? cockpitRig.heat : 0, rolling: rollTimer > 0
  });
  hud.updateTargetLock(lockedTarget, camera, playerPos, window.innerWidth, window.innerHeight);
  hud.updateBossBar(activeBoss);
  hud.updateRadar(dt, playerPos, enemies, currentSkin.accentCss);

  composer.render();
}

requestAnimationFrame(animate);
