/**
 * Neon Star Run v2 — Moonskai Tactical Combat & Void Leviathans
 * Powered by the clean runtime-only Moonskai Game Engine (zero editor UI).
 * Features articulated 3D enemy craft, flapping/writhing alien space creatures,
 * Boss encounters (Dreadnought Frigate & Apex Solar Wyrm), and a Tactical Visor HUD.
 */
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

import { SKINS } from './skins/skinRegistry.js';
import { SpaceAudio } from './audio/SpaceAudio.js';
import { loadPbrMat, buildHeroShip } from './world/shipFactory.js';
import { ENEMY_SPECS, buildSpaceEnemy } from './world/spaceEnemies.js';
import {
  updateWingRig,
  updateTentacleRig,
  updateSpineRig,
  updateJawRig,
  updateTurretAim
} from './world/bioRig.js';
import { TacticalHud } from './ui/tacticalHud.js';

/* ===== Error Display ===== */
window.addEventListener('error', (e) => {
  const box = document.getElementById('err');
  if (!box) return;
  box.style.display = 'block';
  box.textContent = (e.error && e.error.stack) ? e.error.stack : (e.message || 'Runtime error');
});

/* ===== DOM & Audio & HUD ===== */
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
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 1600);
camera.position.set(0, 3.2, 10.5);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.72,
  0.52,
  0.42
);
composer.addPass(bloomPass);

const texLoader = new THREE.TextureLoader();

/* ===== Lighting ===== */
const hemiLight = new THREE.HemisphereLight(0x8ce8ff, 0x101830, 1.35);
const sunLight = new THREE.DirectionalLight(0x99f0ff, 2.2);
sunLight.position.set(35, 65, 40);
const rimLight = new THREE.PointLight(0xff42c8, 1.8, 120);
rimLight.position.set(-18, 12, -25);
scene.add(hemiLight, sunLight, rimLight);

/* ===== Shared Enemy PBR Materials ===== */
const enemyMaterials = {
  armorMat: loadPbrMat(texLoader, 'tex_enemy_armor', { rx: 1, ry: 1, roughness: 0.42, metalness: 0.78 }),
  bioMat: loadPbrMat(texLoader, 'tex_bio_carapace', { rx: 1, ry: 1, roughness: 0.34, metalness: 0.28, emissive: 0x3b1866, emissiveIntensity: 0.45 })
};

/* ===== World Objects (Swappable by Skin) ===== */
let currentSkin = SKINS.neon;
let rosterMode = 'mixed'; // 'mixed' | 'craft' | 'bio'
let skySphere = null;
let floorTiles = [];
let wallPillars = [];
let starPoints = null;
let heroShip = null;

function buildWorld(skin) {
  currentSkin = skin;
  if (titleHeading) titleHeading.textContent = skin.title;
  document.documentElement.style.setProperty('--accent', skin.accentCss);

  scene.fog = new THREE.Fog(skin.fogColor, skin.fogNear, skin.fogFar);
  hemiLight.color.setHex(skin.hemiTop);
  hemiLight.groundColor.setHex(skin.hemiBottom);
  sunLight.color.setHex(skin.sunColor);
  bloomPass.strength = skin.bloomStrength;

  // Skybox Dome
  if (skySphere) scene.remove(skySphere);
  const skyTex = texLoader.load(skin.skyTexture);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  skySphere = new THREE.Mesh(
    new THREE.SphereGeometry(950, 28, 20),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
  );
  scene.add(skySphere);

  // Scrolling Cyber-Trench Floor Tiles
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

  // Trench Side Megastructure Pillars for speed perception
  for (const p of wallPillars) scene.remove(p);
  wallPillars = [];
  const pillarMat = new THREE.MeshStandardMaterial({
    color: 0x162238,
    emissive: skin.floorEmissive,
    emissiveIntensity: 0.28,
    roughness: 0.45,
    metalness: 0.7
  });
  const pillarGeo = new THREE.BoxGeometry(6, 48, 8);
  for (let i = 0; i < 16; i++) {
    for (const sx of [-1, 1]) {
      const p = new THREE.Mesh(pillarGeo, pillarMat);
      p.position.set(sx * 46, 4, -i * 44);
      scene.add(p);
      wallPillars.push(p);
    }
  }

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

  // Hero Starfighter
  if (heroShip) scene.remove(heroShip);
  const hullMat = loadPbrMat(texLoader, skin.hullTexture, { rx: 1, ry: 1, roughness: 0.34, metalness: 0.84 });
  heroShip = buildHeroShip(hullMat, skin);
  heroShip.position.set(0, 0, 0);
  scene.add(heroShip);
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
const keys = new Set();
let firingLaser = false;

let enemies = [];
let playerShots = [];
let enemyShots = [];
let explosions = [];
let spawnTimer = 1.0;
let bossCooldown = 26;
let nextBossIsWyrm = true;
let activeBoss = null;
let lockedTarget = null;

/* ===== Phase Curve (Preserves 3-Minute Escalation) ===== */
function getPhaseInfo(tSec) {
  if (tSec < 180) return { idx: 1, name: 'SECTOR 1 • SCOUT WING', rate: 1.45, maxEnemies: 7 };
  if (tSec < 360) return { idx: 2, name: 'SECTOR 2 • VOID RIFT', rate: 1.15, maxEnemies: 10 };
  if (tSec < 540) return { idx: 3, name: 'SECTOR 3 • DREADNOUGHT LINE', rate: 0.92, maxEnemies: 13 };
  return { idx: 4, name: 'SECTOR 4 • APEX SWARM', rate: 0.78, maxEnemies: 16 };
}

/* ===== Particle Explosions & Shockwave Rings ===== */
const sparkGeo = new THREE.OctahedronGeometry(0.28, 0);
const ringGeo = new THREE.RingGeometry(0.4, 0.75, 24);

function spawnExplosion(pos, colorHex, scale = 1.0) {
  const group = new THREE.Group();
  group.position.copy(pos);

  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending })
  );
  ring.scale.setScalar(scale);
  group.add(ring);

  const sparks = [];
  const count = Math.round(12 * Math.min(2.2, scale));
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(
      sparkGeo,
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? colorHex : 0xffffff, transparent: true, opacity: 1.0, blending: THREE.AdditiveBlending })
    );
    const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
    const spd = (10 + Math.random() * 24) * scale;
    m.userData.vel = dir.multiplyScalar(spd);
    m.scale.setScalar(0.5 + Math.random() * 0.9 * scale);
    group.add(m);
    sparks.push(m);
  }
  scene.add(group);
  explosions.push({ group, ring, sparks, life: 0, maxLife: 0.65 * Math.min(1.6, scale) });
}

/* ===== Enemy Spawner ===== */
function pickEnemyType(phaseIdx) {
  if (rosterMode === 'craft') {
    const r = Math.random();
    if (r < 0.58) return 'viper';
    if (r < 0.88) return 'mantis';
    return 'warhead';
  }
  if (rosterMode === 'bio') {
    return Math.random() < 0.62 ? 'manta' : 'kraken';
  }
  // Mixed: Fleet + Void Creatures!
  const r = Math.random();
  if (phaseIdx === 1) {
    if (r < 0.34) return 'viper';
    if (r < 0.66) return 'manta';
    if (r < 0.86) return 'mantis';
    return 'kraken';
  }
  if (r < 0.26) return 'viper';
  if (r < 0.48) return 'manta';
  if (r < 0.68) return 'mantis';
  if (r < 0.88) return 'kraken';
  return 'warhead';
}

function spawnEnemy(type, customPos = null) {
  const spec = ENEMY_SPECS[type];
  if (!spec) return null;
  const built = buildSpaceEnemy(type, enemyMaterials, currentSkin);
  const g = built.group;

  if (customPos) {
    g.position.copy(customPos);
  } else {
    const spreadX = spec.isBoss ? 14 : 26;
    const spreadY = spec.isBoss ? 6 : 11;
    g.position.set(
      (Math.random() - 0.5) * spreadX * 2,
      (Math.random() - 0.45) * spreadY * 2,
      spec.isBoss ? -215 : -190 - Math.random() * 50
    );
  }

  scene.add(g);
  const enemy = {
    type,
    spec,
    group: g,
    rig: built.rig,
    chargeCore: built.chargeCore,
    engines: built.engines,
    hp: spec.hp,
    maxHp: spec.hp,
    dead: false,
    age: Math.random() * 10,
    anchorX: g.position.x,
    anchorY: g.position.y,
    swayAmpX: spec.isBoss ? 16 : 6 + Math.random() * 8,
    swayAmpY: spec.isBoss ? 5.5 : 2.5 + Math.random() * 4,
    swayFreq: spec.isBoss ? 0.65 : 1.1 + Math.random() * 0.9,
    fireTimer: 1.0 + Math.random() * spec.fireRate,
    chargeTime: 0,
    hitFlash: 0
  };
  enemies.push(enemy);

  if (spec.isBoss) {
    activeBoss = enemy;
    hud.showWarning(type === 'wyrm' ? 'WARNING // APEX SOLAR WYRM DETECTED' : 'WARNING // DREADNOUGHT FRIGATE INBOUND');
  }
  return enemy;
}

/* ===== Player Weapons ===== */
const laserGeo = new THREE.CylinderGeometry(0.08, 0.08, 3.6, 6);
laserGeo.rotateX(Math.PI / 2);
const missileGeo = new THREE.ConeGeometry(0.22, 1.5, 8);
missileGeo.rotateX(-Math.PI / 2);

function fireLaser() {
  if (laserCooldown > 0) return;
  laserCooldown = 0.13;
  audio.play('laser', 0.34, 0.95 + Math.random() * 0.14);

  const mat = new THREE.MeshBasicMaterial({ color: currentSkin.laserColor });
  for (const sx of [-1.25, 1.25]) {
    const bolt = new THREE.Mesh(laserGeo, mat);
    bolt.position.set(playerPos.x + sx, playerPos.y - 0.08, playerPos.z - 1.2);
    scene.add(bolt);
    playerShots.push({
      mesh: bolt,
      vel: new THREE.Vector3(0, 0, -185),
      dmg: 1,
      homing: false,
      target: null,
      life: 1.6
    });
  }
}

function fireMissile() {
  if (missiles <= 0) return;
  missiles -= 1;
  audio.play('missile', 0.48, 1.0);

  const target = lockedTarget && !lockedTarget.dead ? lockedTarget : findBestTarget();
  const mat = new THREE.MeshBasicMaterial({ color: currentSkin.missileColor });
  const m = new THREE.Mesh(missileGeo, mat);
  m.position.set(playerPos.x, playerPos.y - 0.35, playerPos.z - 1.4);
  scene.add(m);
  playerShots.push({
    mesh: m,
    vel: new THREE.Vector3(0, 0, -120),
    dmg: 5,
    homing: true,
    target,
    life: 2.8
  });
}

function triggerBarrelRoll() {
  if (rollCooldown > 0) return;
  rollTimer = 0.65;
  rollCooldown = 2.6;
  rollDir = aimInput.x >= 0 ? -1 : 1;
  audio.play('laser', 0.25, 1.55);
}

/* ===== Enemy Firing ===== */
const enemyBoltGeo = new THREE.SphereGeometry(0.36, 10, 8);

function spawnEnemyShot(origin, targetPos, colorHex, speed = 74, dmg = 14) {
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  const mesh = new THREE.Mesh(enemyBoltGeo, mat);
  mesh.position.copy(origin);
  const dir = new THREE.Vector3().subVectors(targetPos, origin).normalize();
  scene.add(mesh);
  enemyShots.push({ mesh, vel: dir.multiplyScalar(speed), dmg, life: 4.0 });
}

function damagePlayer(amount) {
  if (rollTimer > 0 || gameOver) return; // invulnerability frames during barrel roll!
  shieldDelay = 3.2;
  let rem = amount;
  if (shield > 0) {
    const absorbed = Math.min(shield, rem);
    shield -= absorbed;
    rem -= absorbed;
  }
  if (rem > 0) {
    hp = Math.max(0, hp - rem);
  }
  combo = 1;
  comboTimer = 0;
  shakeTime = 0.28;
  shakeMag = 0.7;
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
    if (metric < bestScore) {
      bestScore = metric;
      bestT = e;
    }
  }
  return bestT;
}

/* ===== Reset & Start ===== */
function resetRun() {
  for (const e of enemies) scene.remove(e.group);
  for (const s of playerShots) scene.remove(s.mesh);
  for (const s of enemyShots) scene.remove(s.mesh);
  for (const ex of explosions) scene.remove(ex.group);
  enemies = [];
  playerShots = [];
  enemyShots = [];
  explosions = [];
  activeBoss = null;
  lockedTarget = null;

  elapsed = 0;
  score = 0;
  combo = 1;
  comboTimer = 0;
  hp = MAX_HP;
  shield = MAX_SHIELD;
  shieldDelay = 0;
  missiles = MAX_MISSILES;
  missileRecharge = 0;
  rollTimer = 0;
  rollCooldown = 0;
  spawnTimer = 0.8;
  bossCooldown = 26;
  gameOver = false;
  paused = false;
  playerPos.set(0, 0, 0);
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
btnRestart?.addEventListener('click', () => { resetRun(); });
btnRetry?.addEventListener('click', () => { resetRun(); });
btnPause?.addEventListener('click', () => {
  if (!started || gameOver) return;
  paused = !paused;
  pauseOverlay.style.display = paused ? 'grid' : 'none';
});
btnFull?.addEventListener('click', () => {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  else document.exitFullscreen?.().catch(() => {});
});

// Theme & Roster chip pickers
document.querySelectorAll('#skinRow .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#skinRow .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const skin = SKINS[btn.dataset.skin] || SKINS.neon;
    buildWorld(skin);
  });
});
document.querySelectorAll('#rosterRow .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#rosterRow .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    rosterMode = btn.dataset.roster || 'mixed';
  });
});

// Tilt steering (iOS & Android safe)
btnTilt?.addEventListener('click', async () => {
  if (tiltInput.enabled) {
    tiltInput.enabled = false;
    btnTilt.textContent = 'TILT: OFF';
    return;
  }
  if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
    try {
      const res = await DeviceOrientationEvent.requestPermission();
      if (res !== 'granted') return;
    } catch { return; }
  }
  tiltInput.enabled = true;
  btnTilt.textContent = 'TILT: ON';
});
window.addEventListener('deviceorientation', (e) => {
  if (!tiltInput.enabled) return;
  const g = THREE.MathUtils.clamp((e.gamma || 0) / 28, -1, 1);
  const b = THREE.MathUtils.clamp(((e.beta || 35) - 35) / 28, -1, 1);
  tiltInput.x = g;
  tiltInput.y = -b;
});

// Desktop Mouse & Keyboard
window.addEventListener('mousemove', (e) => {
  if (!started || paused || joyInput.active) return;
  aimInput.x = (e.clientX / window.innerWidth) * 2 - 1;
  aimInput.y = -((e.clientY / window.innerHeight) * 2 - 1);
});
window.addEventListener('mousedown', (e) => {
  if (!started || paused || gameOver) return;
  if (e.target.closest('button, .overlay, #joypad')) return;
  if (e.button === 2) fireMissile();
  else firingLaser = true;
});
window.addEventListener('mouseup', () => { firingLaser = false; });
window.addEventListener('contextmenu', (e) => e.preventDefault());

window.addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (e.code === 'Space') firingLaser = true;
  if (e.code === 'KeyM') fireMissile();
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

// Touch-Safe Mobile Buttons & Joystick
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
  let dx = clientX - cx;
  let dy = clientY - cy;
  const d = Math.hypot(dx, dy);
  if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
  joyInput.x = dx / maxR;
  joyInput.y = -dy / maxR;
  stick.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
}
joypad?.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  joyPointerId = e.pointerId;
  joyInput.active = true;
  joypad.setPointerCapture(e.pointerId);
  updateStick(e.clientX, e.clientY);
});
joypad?.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joyPointerId) return;
  updateStick(e.clientX, e.clientY);
});
const endStick = (e) => {
  if (e.pointerId !== joyPointerId) return;
  joyPointerId = null;
  joyInput.active = false;
  joyInput.x = 0;
  joyInput.y = 0;
  stick.style.transform = 'translate(-50%, -50%)';
};
joypad?.addEventListener('pointerup', endStick);
joypad?.addEventListener('pointercancel', endStick);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

/* ===== Main 60FPS Simulation & Render Loop ===== */
let lastTime = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  // Scroll cyber-trench & starfield continuously (even behind title screen!)
  const scrollSpeed = started && !paused && !gameOver ? 76 : 36;
  for (const tile of floorTiles) {
    tile.position.z += scrollSpeed * dt;
    if (tile.position.z > 140) tile.position.z -= 720;
  }
  for (const p of wallPillars) {
    p.position.z += scrollSpeed * dt;
    if (p.position.z > 60) p.position.z -= 704;
  }
  if (starPoints) {
    const pos = starPoints.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let z = pos.getZ(i) + scrollSpeed * 1.4 * dt;
      if (z > 25) z = -500;
      pos.setZ(i, z);
    }
    pos.needsUpdate = true;
  }

  // Hero idle hover when on title screen
  if (!started) {
    const t = now * 0.001;
    heroShip.position.set(Math.sin(t * 0.9) * 2.2, Math.cos(t * 1.3) * 0.7, 0);
    heroShip.rotation.set(Math.cos(t * 1.3) * 0.08, 0, -Math.cos(t * 0.9) * 0.18);
    composer.render();
    return;
  }

  if (paused || gameOver) {
    composer.render();
    return;
  }

  elapsed += dt;
  hud.tick(dt);

  // Cooldowns & Regen
  laserCooldown = Math.max(0, laserCooldown - dt);
  rollCooldown = Math.max(0, rollCooldown - dt);
  if (rollTimer > 0) rollTimer = Math.max(0, rollTimer - dt);

  if (missiles < MAX_MISSILES) {
    missileRecharge += dt;
    if (missileRecharge >= 4.2) {
      missileRecharge = 0;
      missiles += 1;
    }
  }
  if (shieldDelay > 0) shieldDelay -= dt;
  else if (shield < MAX_SHIELD) shield = Math.min(MAX_SHIELD, shield + 12 * dt);

  if (comboTimer > 0) {
    comboTimer -= dt;
    if (comboTimer <= 0) combo = 1;
  }

  // Steering (Keyboard + Joystick + Tilt + Mouse)
  let ix = joyInput.active ? joyInput.x : (tiltInput.enabled ? tiltInput.x : aimInput.x);
  let iy = joyInput.active ? joyInput.y : (tiltInput.enabled ? tiltInput.y : aimInput.y);
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ix = -1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) ix = 1;
  if (keys.has('KeyW') || keys.has('ArrowUp')) iy = 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) iy = -1;

  const targetX = THREE.MathUtils.clamp(ix * 19, -19, 19);
  const targetY = THREE.MathUtils.clamp(iy * 10, -8.5, 10.5);
  playerPos.x = THREE.MathUtils.lerp(playerPos.x, targetX, Math.min(1, dt * 8.5));
  playerPos.y = THREE.MathUtils.lerp(playerPos.y, targetY, Math.min(1, dt * 8.5));

  heroShip.position.copy(playerPos);
  const bankZ = THREE.MathUtils.clamp((playerPos.x - targetX) * 0.085, -0.7, 0.7);
  const pitchX = THREE.MathUtils.clamp((targetY - playerPos.y) * 0.06, -0.4, 0.4);
  if (rollTimer > 0) {
    const p = 1 - rollTimer / 0.65;
    heroShip.rotation.set(pitchX, 0, bankZ + rollDir * p * Math.PI * 2);
  } else {
    heroShip.rotation.set(pitchX, 0, bankZ);
  }

  // Animate Hero Thrusters
  const thr = heroShip.userData.thrusters || [];
  for (const cone of thr) {
    const flick = 0.85 + Math.sin(now * 0.03) * 0.22;
    cone.scale.set(1, flick, 1);
  }

  // Dynamic Chase Camera + Hit Shake
  let sx = 0, sy = 0;
  if (shakeTime > 0) {
    shakeTime -= dt;
    sx = (Math.random() - 0.5) * shakeMag;
    sy = (Math.random() - 0.5) * shakeMag;
  }
  camera.position.x = THREE.MathUtils.lerp(camera.position.x, playerPos.x * 0.68, dt * 6) + sx;
  camera.position.y = THREE.MathUtils.lerp(camera.position.y, playerPos.y * 0.62 + 3.0, dt * 6) + sy;
  camera.lookAt(playerPos.x * 0.35, playerPos.y * 0.3, -45);

  // Fire Lasers if held
  if (firingLaser) fireLaser();

  // Enemy Wave & Boss Spawning
  const phase = getPhaseInfo(elapsed);
  spawnTimer -= dt;
  if (spawnTimer <= 0 && enemies.length < phase.maxEnemies) {
    spawnTimer = phase.rate * (0.75 + Math.random() * 0.5);
    spawnEnemy(pickEnemyType(phase.idx));
  }

  bossCooldown -= dt;
  if (bossCooldown <= 0 && (!activeBoss || activeBoss.dead)) {
    bossCooldown = 38;
    const bossType = rosterMode === 'craft' ? 'frigate' : (rosterMode === 'bio' ? 'wyrm' : (nextBossIsWyrm ? 'wyrm' : 'frigate'));
    nextBossIsWyrm = !nextBossIsWyrm;
    spawnEnemy(bossType);
  }

  // Update Articulated Enemies & Space Creatures
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (e.dead) { enemies.splice(i, 1); continue; }
    e.age += dt;
    const pos = e.group.position;

    if (e.type === 'warhead') {
      // Homing torpedo curves toward player
      const toPlayer = new THREE.Vector3().subVectors(playerPos, pos).normalize();
      pos.addScaledVector(toPlayer, e.spec.speed * dt);
      e.group.lookAt(playerPos);
    } else if (e.spec.isBoss) {
      // Boss cruises into combat range (-68..-52) and weaves dramatically!
      if (pos.z < -62) pos.z += e.spec.speed * 1.6 * dt;
      else pos.z = -62 + Math.sin(e.age * 0.7) * 10;
      const prevX = pos.x;
      pos.x = Math.sin(e.age * e.swayFreq) * e.swayAmpX;
      pos.y = 1.5 + Math.sin(e.age * e.swayFreq * 1.6) * e.swayAmpY;
      e.group.rotation.z = THREE.MathUtils.clamp((prevX - pos.x) * 0.35, -0.45, 0.45);
    } else {
      // Dynamic swooping flight choreography!
      pos.z += e.spec.speed * dt;
      const prevX = pos.x;
      pos.x = THREE.MathUtils.clamp(e.anchorX + Math.sin(e.age * e.swayFreq) * e.swayAmpX, -28, 28);
      pos.y = THREE.MathUtils.clamp(e.anchorY + Math.cos(e.age * e.swayFreq * 1.2) * e.swayAmpY, -9, 13);
      // Bank naturally into turns!
      e.group.rotation.z = THREE.MathUtils.clamp((prevX - pos.x) * 0.42, -0.75, 0.75);
      if (e.type === 'viper') {
        // Occasional evasive barrel-roll spin on interceptors
        e.group.rotation.y = Math.sin(e.age * 1.4) * 0.25;
      }
    }

    // Articulated 3D Creature & Craft Kinematics!
    if (e.rig.wings) updateWingRig(e.rig.wings, e.age, e.type === 'wyrm' ? 3.2 : 5.2, e.type === 'wyrm' ? 0.32 : 0.46, i);
    if (e.rig.tentacles) updateTentacleRig(e.rig.tentacles, e.age, 4.0, 0.28, e.chargeTime);
    if (e.rig.spine) updateSpineRig(e.rig.spine, e.age, 3.8, 0.26, 0.16);
    if (e.rig.jaws) updateJawRig(e.rig.jaws, e.age, e.chargeTime);
    if (e.rig.turrets) updateTurretAim(e.rig.turrets, playerPos);
    if (e.rig.spinners) {
      for (const sp of e.rig.spinners) sp.rotation.z += dt * 4.2;
    }

    // Attack Telegraph Charge + Firing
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
        if (e.type === 'frigate') {
          // Launches a homing Seeker Warhead + plasma bolt!
          spawnEnemy('warhead', pos.clone().add(new THREE.Vector3(Math.random() < 0.5 ? -3 : 3, -1, 4)));
          spawnEnemyShot(origin, playerPos, 0xff2b55, 76, 16);
        } else if (e.type === 'wyrm' || e.type === 'kraken') {
          // 3-way bio-plasma spread!
          for (const ox of [-3.5, 0, 3.5]) {
            const aimP = playerPos.clone().add(new THREE.Vector3(ox, 0, 0));
            spawnEnemyShot(origin, aimP, 0xff42c8, 72, 14);
          }
        } else if (e.type === 'mantis') {
          spawnEnemyShot(origin.clone().add(new THREE.Vector3(-1.6, 0, 0)), playerPos, 0xff9e24, 78, 12);
          spawnEnemyShot(origin.clone().add(new THREE.Vector3(1.6, 0, 0)), playerPos, 0xff9e24, 78, 12);
        } else {
          spawnEnemyShot(origin, playerPos, e.spec.kind === 'creature' ? 0x00f6ff : currentSkin.enemyBoltColor, 76, 11);
        }
      }
    }

    // Player collision check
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

    // Despawn behind camera
    if (pos.z > 18) {
      scene.remove(e.group);
      e.dead = true;
      enemies.splice(i, 1);
    }
  }

  // Update Player Shots & Hit Detection
  for (let i = playerShots.length - 1; i >= 0; i--) {
    const s = playerShots[i];
    s.life -= dt;
    if (s.homing && s.target && !s.target.dead) {
      const desired = new THREE.Vector3().subVectors(s.target.group.position, s.mesh.position).normalize().multiplyScalar(135);
      s.vel.lerp(desired, Math.min(1, dt * 8.5));
      s.mesh.lookAt(s.target.group.position);
    }
    s.mesh.position.addScaledVector(s.vel, dt);

    let hit = false;
    for (let j = enemies.length - 1; j >= 0; j--) {
      const e = enemies[j];
      if (e.dead) continue;
      const hitRad = e.spec.radius + (s.homing ? 1.4 : 0.9);
      if (s.mesh.position.distanceTo(e.group.position) < hitRad) {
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
          spawnExplosion(e.group.position, e.spec.kind === 'creature' ? 0xff42d4 : 0xff9e3d, e.spec.isBoss ? 2.4 : 1.15);
          audio.play('explosion', e.spec.isBoss ? 0.65 : 0.42, e.spec.isBoss ? 0.65 : 1.0);
          if (e.spec.isBoss) {
            shakeTime = 0.45;
            shakeMag = 1.1;
            activeBoss = null;
          }
          scene.remove(e.group);
          enemies.splice(j, 1);
        } else {
          hud.flashHit(false);
          spawnExplosion(s.mesh.position, 0x00f0ff, 0.35);
        }
        break;
      }
    }

    if (hit || s.life <= 0) {
      scene.remove(s.mesh);
      playerShots.splice(i, 1);
    }
  }

  // Update Enemy Projectiles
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
    if (s.life <= 0 || s.mesh.position.z > 18) {
      scene.remove(s.mesh);
      enemyShots.splice(i, 1);
    }
  }

  // Update Explosions
  for (let i = explosions.length - 1; i >= 0; i--) {
    const ex = explosions[i];
    ex.life += dt;
    const p = ex.life / ex.maxLife;
    ex.ring.scale.addScalar(dt * 18);
    ex.ring.material.opacity = Math.max(0, 1 - p);
    for (const sp of ex.sparks) {
      sp.position.addScaledVector(sp.userData.vel, dt);
      sp.material.opacity = Math.max(0, 1 - p);
      sp.rotation.x += dt * 6;
      sp.rotation.y += dt * 5;
    }
    if (ex.life >= ex.maxLife) {
      scene.remove(ex.group);
      explosions.splice(i, 1);
    }
  }

  // Survival score drip
  score += dt * 12;
  if (score > best) best = Math.floor(score);

  // Update Tactical HUD + Radar + Target Lock + Boss Bar
  lockedTarget = findBestTarget();
  hud.updateStats({
    score,
    best,
    combo,
    phaseName: phase.name,
    hp,
    maxHp: MAX_HP,
    shield,
    maxShield: MAX_SHIELD,
    rollReadyPct: 1 - rollCooldown / 2.6,
    missiles
  });
  hud.updateTargetLock(lockedTarget, camera, playerPos, window.innerWidth, window.innerHeight);
  hud.updateBossBar(activeBoss);
  hud.updateRadar(dt, playerPos, enemies, currentSkin.accentCss);

  composer.render();
}

requestAnimationFrame(animate);
