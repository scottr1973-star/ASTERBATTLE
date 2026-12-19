/**
 * Brand-New Tactical Starfighter HUD Controller
 * Drives curved Hull/Shield/Roll telemetry arcs, live 60fps Canvas Radar Minimap,
 * 3D-to-2D Dynamic Target Lock-On brackets, Boss Health Bar, Hitmarkers & Killfeed.
 */
import * as THREE from 'three';

const _proj = new THREE.Vector3();

export class TacticalHud {
  constructor() {
    this.scoreEl = document.getElementById('score');
    this.bestEl = document.getElementById('best');
    this.comboEl = document.getElementById('combo');
    this.phaseEl = document.getElementById('phaseLabel');
    this.hullArc = document.getElementById('hullArc');
    this.shieldArc = document.getElementById('shieldArc');
    this.rollArc = document.getElementById('rollArc');
    this.hullText = document.getElementById('hullPct');
    this.shieldText = document.getElementById('shieldPct');
    this.missilePips = [
      document.getElementById('mPip0'),
      document.getElementById('mPip1'),
      document.getElementById('mPip2')
    ];
    this.btnMissileCount = document.getElementById('missileCount');

    // Dynamic target lock-on bracket
    this.lockEl = document.getElementById('lockBracket');
    this.lockName = document.getElementById('lockName');
    this.lockMeta = document.getElementById('lockMeta');
    this.lockHpFill = document.getElementById('lockHpFill');

    // Boss bar & warning
    this.bossBarWrap = document.getElementById('bossBarWrap');
    this.bossNameEl = document.getElementById('bossName');
    this.bossClassEl = document.getElementById('bossClass');
    this.bossHpFill = document.getElementById('bossHpFill');
    this.warningBanner = document.getElementById('warningBanner');

    // Feedback overlays
    this.hitmarker = document.getElementById('hitmarker');
    this.damageFlash = document.getElementById('damageFlash');
    this.killfeed = document.getElementById('killfeed');

    // Radar canvas
    this.radarCanvas = document.getElementById('radarCanvas');
    this.radarCtx = this.radarCanvas ? this.radarCanvas.getContext('2d') : null;
    this.radarSweep = 0;

    this._hitTimer = 0;
    this._dmgTimer = 0;
    this._warnTimer = 0;
    this._arcLen = 157; // matches SVG stroke-dasharray
  }

  updateStats({ score, best, combo, phaseName, hp, maxHp, shield, maxShield, rollReadyPct, missiles }) {
    if (this.scoreEl) this.scoreEl.textContent = Math.floor(score).toLocaleString();
    if (this.bestEl) this.bestEl.textContent = Math.floor(best).toLocaleString();
    if (this.comboEl) {
      this.comboEl.textContent = `x${combo}`;
      this.comboEl.parentElement.classList.toggle('hot', combo >= 3);
    }
    if (this.phaseEl) this.phaseEl.textContent = phaseName;

    const hpFrac = Math.max(0, Math.min(1, hp / maxHp));
    const shFrac = Math.max(0, Math.min(1, shield / maxShield));
    const rlFrac = Math.max(0, Math.min(1, rollReadyPct));

    if (this.hullArc) {
      this.hullArc.style.strokeDashoffset = String(this._arcLen * (1 - hpFrac));
      this.hullArc.style.stroke = hpFrac < 0.35 ? '#ff3358' : hpFrac < 0.65 ? '#ffb838' : '#00f0ff';
    }
    if (this.shieldArc) {
      this.shieldArc.style.strokeDashoffset = String(this._arcLen * (1 - shFrac));
    }
    if (this.rollArc) {
      this.rollArc.style.strokeDashoffset = String(this._arcLen * (1 - rlFrac));
    }
    if (this.hullText) this.hullText.textContent = `${Math.ceil(hpFrac * 100)}%`;
    if (this.shieldText) this.shieldText.textContent = `${Math.ceil(shFrac * 100)}%`;

    for (let i = 0; i < this.missilePips.length; i++) {
      if (this.missilePips[i]) {
        this.missilePips[i].classList.toggle('ready', i < missiles);
      }
    }
    if (this.btnMissileCount) {
      this.btnMissileCount.textContent = String(missiles);
    }
  }

  flashHit(isKill = false) {
    if (!this.hitmarker) return;
    this._hitTimer = isKill ? 0.24 : 0.14;
    this.hitmarker.classList.add('active');
    this.hitmarker.classList.toggle('kill', isKill);
  }

  flashDamage() {
    if (!this.damageFlash) return;
    this._dmgTimer = 0.28;
    this.damageFlash.classList.add('active');
  }

  showWarning(text) {
    if (!this.warningBanner) return;
    this.warningBanner.textContent = text;
    this.warningBanner.classList.add('active');
    this._warnTimer = 2.6;
  }

  pushKill(label, points) {
    if (!this.killfeed) return;
    const item = document.createElement('div');
    item.className = 'kf-item';
    item.innerHTML = `<span class="kf-pts">+${points}</span> ${label}`;
    this.killfeed.prepend(item);
    while (this.killfeed.children.length > 4) {
      this.killfeed.lastChild.remove();
    }
    setTimeout(() => item.remove(), 2800);
  }

  updateTargetLock(target, camera, playerPos, viewportW, viewportH) {
    if (!this.lockEl) return;
    if (!target || target.dead) {
      this.lockEl.style.opacity = '0';
      return;
    }
    _proj.copy(target.group.position).project(camera);
    if (_proj.z > 1) {
      this.lockEl.style.opacity = '0';
      return;
    }
    const sx = (_proj.x * 0.5 + 0.5) * viewportW;
    const sy = (-_proj.y * 0.5 + 0.5) * viewportH;
    const dist = Math.round(target.group.position.distanceTo(playerPos));
    const hpPct = Math.max(0, Math.min(100, (target.hp / target.maxHp) * 100));

    this.lockEl.style.opacity = '1';
    this.lockEl.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%)`;
    this.lockEl.classList.toggle('bio', target.spec.kind === 'creature');
    if (this.lockName) this.lockName.textContent = target.spec.name;
    if (this.lockMeta) this.lockMeta.textContent = `${target.spec.cls} • ${dist}M`;
    if (this.lockHpFill) this.lockHpFill.style.width = `${hpPct}%`;
  }

  updateBossBar(boss) {
    if (!this.bossBarWrap) return;
    if (!boss || boss.dead) {
      this.bossBarWrap.classList.remove('active');
      return;
    }
    this.bossBarWrap.classList.add('active');
    if (this.bossNameEl) this.bossNameEl.textContent = boss.spec.name;
    if (this.bossClassEl) this.bossClassEl.textContent = boss.spec.cls;
    if (this.bossHpFill) {
      const pct = Math.max(0, Math.min(100, (boss.hp / boss.maxHp) * 100));
      this.bossHpFill.style.width = `${pct}%`;
    }
  }

  updateRadar(dt, playerPos, enemies, accentCss = '#00e8ff') {
    if (!this.radarCtx || !this.radarCanvas) return;
    const ctx = this.radarCtx;
    const w = this.radarCanvas.width;
    const h = this.radarCanvas.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = cx - 4;

    this.radarSweep = (this.radarSweep + dt * 2.4) % (Math.PI * 2);

    ctx.clearRect(0, 0, w, h);

    // Subtle concentric range rings
    ctx.strokeStyle = 'rgba(0, 232, 255, 0.22)';
    ctx.lineWidth = 1;
    for (const frac of [0.33, 0.66, 1.0]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crosshairs
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();

    // Sweeping scanner wedge
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
    grad.addColorStop(0, 'rgba(0, 232, 255, 0.28)');
    grad.addColorStop(1, 'rgba(0, 232, 255, 0.02)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, this.radarSweep - 0.55, this.radarSweep);
    ctx.closePath();
    ctx.fill();

    // Player chevron at bottom-center of forward radar
    const py = cy + r * 0.55;
    ctx.fillStyle = accentCss;
    ctx.beginPath();
    ctx.moveTo(cx, py - 5);
    ctx.lineTo(cx - 4, py + 4);
    ctx.lineTo(cx + 4, py + 4);
    ctx.closePath();
    ctx.fill();

    // Enemy blips
    const maxRangeZ = 220;
    const maxRangeX = 55;
    for (const e of enemies) {
      if (e.dead) continue;
      const dx = (e.group.position.x - playerPos.x) / maxRangeX;
      const dz = (playerPos.z - e.group.position.z) / maxRangeZ; // positive = ahead
      const bx = cx + THREE.MathUtils.clamp(dx, -0.95, 0.95) * (r * 0.85);
      const by = py - THREE.MathUtils.clamp(dz, -0.25, 1.0) * (r * 1.35);
      if (Math.hypot(bx - cx, by - cy) > r - 3) continue;

      ctx.fillStyle = e.spec.radarColor || '#ff5555';
      if (e.spec.isBoss) {
        ctx.beginPath();
        ctx.arc(bx, by, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      } else if (e.spec.kind === 'creature') {
        // Diamond blip for alien bio-creatures
        ctx.beginPath();
        ctx.moveTo(bx, by - 4);
        ctx.lineTo(bx + 4, by);
        ctx.lineTo(bx, by + 4);
        ctx.lineTo(bx - 4, by);
        ctx.closePath();
        ctx.fill();
      } else {
        // Triangle blip for enemy craft
        ctx.beginPath();
        ctx.moveTo(bx, by + 3.5);
        ctx.lineTo(bx - 3.5, by - 3);
        ctx.lineTo(bx + 3.5, by - 3);
        ctx.closePath();
        ctx.fill();
      }
    }
  }

  tick(dt) {
    if (this._hitTimer > 0) {
      this._hitTimer -= dt;
      if (this._hitTimer <= 0 && this.hitmarker) {
        this.hitmarker.classList.remove('active', 'kill');
      }
    }
    if (this._dmgTimer > 0) {
      this._dmgTimer -= dt;
      if (this._dmgTimer <= 0 && this.damageFlash) {
        this.damageFlash.classList.remove('active');
      }
    }
    if (this._warnTimer > 0) {
      this._warnTimer -= dt;
      if (this._warnTimer <= 0 && this.warningBanner) {
        this.warningBanner.classList.remove('active');
      }
    }
  }
}
