/**
 * Entidades del juego con Object Pooling para proyectiles y partículas:
 * - Marco (jugador)
 * - Proyectiles de bolsita de fruta (auto-apuntado + Disparo Automático)
 * - Onda arcoíris del Timbre Mágico
 * - Animales del parque + Cisne Negro (mini-jefe desde Nivel 3)
 * - Generadores (spawners que florecen tras 3 impactos)
 * - Coleccionables (manzanas, galletas, zumos mágicos, llaves de colores, estrellas)
 */

import { CONFIG } from './config.js';

const SPAWNER_SPECIES = Object.freeze({
  burrow: ['mouse'],
  tree: ['pigeon', 'bird'],
  rock: ['turtle'],
  pond: ['white_swan'],
});

const SPAWNER_SPRITES = Object.freeze({
  burrow: 'spawner_burrow',
  tree: 'spawner_tree',
  rock: 'spawner_rock',
  pond: 'spawner_pond',
});

export class Player {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.facingX = 1;
    this.facingY = 0;
    this.aimAngle = 0;
    this.radius = CONFIG.PLAYER.RADIUS;
    this.energy = CONFIG.PLAYER.MAX_ENERGY;
    this.maxEnergy = CONFIG.PLAYER.MAX_ENERGY;
    this.invulnTimer = 0;
    this.shootCooldown = 0;
    this.bellCharges = 0;
    this.stars = 0;
    this.keys = new Set();
  }

  resetForLevel(x, y, keepProgress = false) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facingX = 1;
    this.facingY = 0;
    this.aimAngle = 0;
    this.invulnTimer = 1.0;
    this.shootCooldown = 0;
    this.energy = this.maxEnergy;
    this.keys.clear();
    if (!keepProgress) {
      this.bellCharges = 0;
      this.stars = 0;
    }
  }
}

export class FruitProjectile {
  constructor() {
    this.active = false;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.radius = CONFIG.PROJECTILE.RADIUS;
    this.rotation = 0;
    this.life = 0;
  }

  spawn(x, y, angle) {
    this.active = true;
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * CONFIG.PROJECTILE.SPEED;
    this.vy = Math.sin(angle) * CONFIG.PROJECTILE.SPEED;
    this.rotation = angle;
    this.life = CONFIG.PROJECTILE.MAX_LIFETIME;
  }
}

export class ParkAnimal {
  constructor(species, x, y, homeX = x, homeY = y) {
    const spec = CONFIG.ANIMALS[species] ?? CONFIG.ANIMALS.mouse;
    this.active = true;
    this.state = 'active'; // 'active' | 'happy'
    this.species = species;
    this.spriteKey = spec.sprite;
    this.isMiniBoss = Boolean(spec.isMiniBoss);
    this.x = x;
    this.y = y;
    this.homeX = homeX;
    this.homeY = homeY;
    this.vx = 0;
    this.vy = 0;
    this.knockVx = 0;
    this.knockVy = 0;
    this.facingX = 1;
    this.speed = spec.speed;
    this.radius = spec.radius;
    this.drawSize = spec.drawSize;
    this.hits = 0;
    this.hitsNeeded = spec.hitsNeeded;
    this.bumpDamage = spec.bumpDamage;
    this.hitFlash = 0;
    this.shellBounceTimer = 0;
    this.happyTimer = 0;
    this.honkTimer = 2.0 + Math.random() * 2.5;
    this.wobblePhase = Math.random() * Math.PI * 2;
  }
}

export class Spawner {
  constructor(kind, x, y, interval = CONFIG.SPAWNERS.BASE_INTERVAL) {
    this.kind = kind;
    this.spriteKey = SPAWNER_SPRITES[kind] ?? 'spawner_burrow';
    this.speciesPool = SPAWNER_SPECIES[kind] ?? ['mouse'];
    this.x = x;
    this.y = y;
    this.radius = CONFIG.SPAWNERS.RADIUS;
    this.hits = 0;
    this.bloomed = false;
    this.hitFlash = 0;
    this.interval = interval;
    this.cooldown = 2.2 + Math.random() * 2.2;
    this.heartTimer = 1.2 + Math.random() * 2.0;
  }
}

export class Pickup {
  constructor(kind, x, y) {
    this.active = true;
    this.kind = kind; // 'food_apple' | 'food_cookie' | 'magic_juice' | 'star' | 'key_yellow' | 'key_red' | 'key_blue'
    this.spriteKey = kind;
    this.x = x;
    this.y = y;
    this.radius = CONFIG.PICKUPS.RADIUS;
  }

  get isFood() {
    return this.kind === 'food_apple' || this.kind === 'food_cookie';
  }

  get keyColor() {
    if (this.kind === 'key_yellow') return 'yellow';
    if (this.kind === 'key_red') return 'red';
    if (this.kind === 'key_blue') return 'blue';
    return null;
  }
}

class Particle {
  constructor() {
    this.active = false;
    this.kind = 'splash'; // 'splash' | 'heart' | 'star' | 'text'
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.size = 6;
    this.color = '#ff922b';
    this.life = 0;
    this.maxLife = 0.5;
    this.rotation = 0;
    this.rotSpeed = 0;
    this.text = '';
  }
}

export class EntityManager {
  constructor() {
    this.player = new Player();

    // Pools pre-asignados para evitar pausas de garbage collection
    this.projectiles = Array.from(
      { length: CONFIG.PERFORMANCE.PROJECTILE_POOL_SIZE },
      () => new FruitProjectile()
    );
    this.particles = Array.from(
      { length: CONFIG.PERFORMANCE.PARTICLE_POOL_SIZE },
      () => new Particle()
    );

    // Onda expansiva arcoíris reutilizable del Timbre Mágico
    this.magicWave = {
      active: false,
      x: 0,
      y: 0,
      radius: 0,
      maxRadius: CONFIG.MAGIC_BELL.MAX_RADIUS,
      timer: 0,
      duration: CONFIG.MAGIC_BELL.DURATION,
    };

    this.animals = [];
    this.spawners = [];
    this.pickups = [];
    this.maxActiveEnemies = 8;
    this.particleCursor = 0;
    this.gateHintCooldown = 0;
  }

  loadFromLevelDef(levelDef, levels, keepProgress = false) {
    this.clearDynamic();
    this.maxActiveEnemies = levelDef.maxEnemies ?? 8;
    this.gateHintCooldown = 0;

    const start = levels.tileToWorld(levelDef.playerStart.col, levelDef.playerStart.row);
    this.player.resetForLevel(start.x, start.y, keepProgress);

    for (const sp of levelDef.spawners ?? []) {
      const pos = levels.tileToWorld(sp.col, sp.row);
      this.spawners.push(new Spawner(sp.kind, pos.x, pos.y, levelDef.spawnInterval));
    }

    for (const an of levelDef.initialAnimals ?? []) {
      const pos = levels.tileToWorld(an.col, an.row);
      this.animals.push(new ParkAnimal(an.species, pos.x, pos.y));
    }

    for (const pk of levelDef.pickups ?? []) {
      const pos = levels.tileToWorld(pk.col, pk.row);
      this.pickups.push(new Pickup(pk.kind, pos.x, pos.y));
    }
  }

  clearDynamic() {
    for (let i = 0; i < this.projectiles.length; i++) {
      this.projectiles[i].active = false;
    }
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].active = false;
    }
    this.magicWave.active = false;
    this.animals.length = 0;
    this.spawners.length = 0;
    this.pickups.length = 0;
  }

  countActiveThreats() {
    let count = 0;
    for (let i = 0; i < this.animals.length; i++) {
      const a = this.animals[i];
      if (a.active && a.state === 'active') count++;
    }
    return count;
  }

  spawnParticle({
    kind = 'splash',
    x,
    y,
    vx = 0,
    vy = 0,
    size = 7,
    color = '#ff922b',
    life = 0.45,
    text = '',
  }) {
    const pool = this.particles;
    const len = pool.length;
    let slot = null;
    for (let i = 0; i < len; i++) {
      const idx = (this.particleCursor + i) % len;
      if (!pool[idx].active) {
        slot = pool[idx];
        this.particleCursor = (idx + 1) % len;
        break;
      }
    }
    if (!slot) {
      slot = pool[this.particleCursor];
      this.particleCursor = (this.particleCursor + 1) % len;
    }

    slot.active = true;
    slot.kind = kind;
    slot.x = x;
    slot.y = y;
    slot.vx = vx;
    slot.vy = vy;
    slot.size = size;
    slot.color = color;
    slot.life = life;
    slot.maxLife = life;
    slot.rotation = Math.random() * Math.PI * 2;
    slot.rotSpeed = (Math.random() - 0.5) * 6;
    slot.text = text;
  }

  emitFruitSplash(x, y) {
    const colors = ['#ff922b', '#ffd43b', '#ffa94d', '#51cf66'];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 65 + Math.random() * 95;
      this.spawnParticle({
        kind: 'splash',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        size: 5 + Math.random() * 4.5,
        color: colors[i % colors.length],
        life: 0.28 + Math.random() * 0.16,
      });
    }
  }

  emitHappyBurst(x, y, count = 6) {
    for (let i = 0; i < count; i++) {
      this.spawnParticle({
        kind: i % 2 === 0 ? 'heart' : 'star',
        x: x + (Math.random() - 0.5) * 28,
        y: y - 10 + (Math.random() - 0.5) * 16,
        vx: (Math.random() - 0.5) * 65,
        vy: -55 - Math.random() * 50,
        size: 9 + Math.random() * 4,
        color: i % 2 === 0 ? '#ff6b9d' : '#ffd43b',
        life: 0.75 + Math.random() * 0.35,
      });
    }
  }

  emitConfettiBurst(x, y, count = 18) {
    const colors = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#b833ff', '#ff922b'];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 70 + Math.random() * 175;
      this.spawnParticle({
        kind: i % 3 === 0 ? 'star' : 'splash',
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 50,
        size: 6 + Math.random() * 5,
        color: colors[i % colors.length],
        life: 0.7 + Math.random() * 0.5,
      });
    }
  }

  emitFloatingText(x, y, text, color = '#ffffff') {
    this.spawnParticle({
      kind: 'text',
      x,
      y: y - 18,
      vx: 0,
      vy: -42,
      size: 20,
      color,
      life: 0.95,
      text,
    });
  }

  /**
   * ¡El Timbre Mágico! Consume 1 carga de Zumo Mágico, suena un "ring-ring"
   * de bici y lanza una onda expansiva arcoíris que alimenta y calma a todos
   * los animales en pantalla (incluido el Cisne Negro).
   */
  triggerMagicBell(viewport, audio) {
    const p = this.player;
    if (p.bellCharges <= 0 || this.magicWave.active) return false;

    p.bellCharges -= 1;
    const screenDiag = viewport
      ? Math.hypot(viewport.width, viewport.height) * 0.65
      : CONFIG.MAGIC_BELL.MAX_RADIUS;

    this.magicWave.active = true;
    this.magicWave.x = p.x;
    this.magicWave.y = p.y;
    this.magicWave.radius = 24;
    this.magicWave.maxRadius = Math.max(CONFIG.MAGIC_BELL.MAX_RADIUS, screenDiag);
    this.magicWave.timer = CONFIG.MAGIC_BELL.DURATION;
    this.magicWave.duration = CONFIG.MAGIC_BELL.DURATION;

    this.emitFloatingText(p.x, p.y - 24, '¡RING-RING!', '#ffd43b');
    this.emitConfettiBurst(p.x, p.y, 24);
    audio.playSfx('bell');

    // Calmar instantáneamente a todos los animales visibles en pantalla
    const pad = 70;
    for (let i = 0; i < this.animals.length; i++) {
      const a = this.animals[i];
      if (!a.active || a.state !== 'active') continue;
      const inView = viewport
        ? a.x >= viewport.left - pad &&
          a.x <= viewport.right + pad &&
          a.y >= viewport.top - pad &&
          a.y <= viewport.bottom + pad
        : Math.hypot(a.x - p.x, a.y - p.y) <= this.magicWave.maxRadius;

      if (inView) {
        this.makeAnimalHappy(a, audio, true);
      }
    }

    return true;
  }

  findAutoFireTarget() {
    const p = this.player;
    const maxDistSq = CONFIG.PLAYER.AUTO_FIRE_RANGE * CONFIG.PLAYER.AUTO_FIRE_RANGE;
    let best = null;
    let bestDistSq = maxDistSq;

    for (let i = 0; i < this.animals.length; i++) {
      const a = this.animals[i];
      if (!a.active || a.state !== 'active') continue;
      const dx = a.x - p.x;
      const dy = a.y - p.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = a;
      }
    }

    if (best) return best;

    for (let i = 0; i < this.spawners.length; i++) {
      const sp = this.spawners[i];
      if (sp.bloomed) continue;
      const dx = sp.x - p.x;
      const dy = sp.y - p.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = sp;
      }
    }

    return best;
  }

  computeAssistedAimAngle(baseAngle) {
    const p = this.player;
    const maxDistSq = CONFIG.PLAYER.AUTO_AIM_RANGE * CONFIG.PLAYER.AUTO_AIM_RANGE;
    const maxAngle = CONFIG.PLAYER.AUTO_AIM_MAX_ANGLE;

    let bestAngle = baseAngle;
    let bestScore = Infinity;

    const consider = (tx, ty, weight = 1) => {
      const dx = tx - p.x;
      const dy = ty - p.y;
      const dSq = dx * dx + dy * dy;
      if (dSq > maxDistSq || dSq < 4) return;

      const angleToTarget = Math.atan2(dy, dx);
      let diff = angleToTarget - baseAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      if (Math.abs(diff) <= maxAngle) {
        const score = Math.sqrt(dSq) * weight + Math.abs(diff) * 160;
        if (score < bestScore) {
          bestScore = score;
          bestAngle = angleToTarget;
        }
      }
    };

    for (let i = 0; i < this.animals.length; i++) {
      const a = this.animals[i];
      if (a.active && a.state === 'active') consider(a.x, a.y, 1);
    }
    for (let i = 0; i < this.spawners.length; i++) {
      const sp = this.spawners[i];
      if (!sp.bloomed) consider(sp.x, sp.y, 1.15);
    }

    return bestAngle;
  }

  spawnFruitProjectile(angle) {
    const p = this.player;
    for (let i = 0; i < this.projectiles.length; i++) {
      if (!this.projectiles[i].active) {
        const offsetX = Math.cos(angle) * 26;
        const offsetY = Math.sin(angle) * 26;
        this.projectiles[i].spawn(p.x + offsetX, p.y + offsetY, angle);
        p.shootCooldown = CONFIG.PLAYER.SHOOT_COOLDOWN;
        return true;
      }
    }
    return false;
  }

  pushAnimalsAwayFromPlayer(radius = CONFIG.PLAYER.KNOCKBACK_RADIUS) {
    const p = this.player;
    const rSq = radius * radius;
    for (let i = 0; i < this.animals.length; i++) {
      const a = this.animals[i];
      if (!a.active || a.state !== 'active') continue;
      const dx = a.x - p.x;
      const dy = a.y - p.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < rSq) {
        const dist = Math.max(1, Math.sqrt(dSq));
        const push = CONFIG.PLAYER.KNOCKBACK_IMPULSE * (1 - (dist / radius) * 0.4);
        a.knockVx = (dx / dist) * push;
        a.knockVy = (dy / dist) * push;
      }
    }
  }

  findNearestFood() {
    const p = this.player;
    let nearest = null;
    let bestDistSq = Infinity;
    for (let i = 0; i < this.pickups.length; i++) {
      const pk = this.pickups[i];
      if (!pk.active || !pk.isFood) continue;
      const dx = pk.x - p.x;
      const dy = pk.y - p.y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        nearest = pk;
      }
    }
    return nearest;
  }

  update(
    dt,
    {
      levels,
      viewport,
      moveVec,
      manualFire,
      autoFire,
      bellTriggered,
      audio,
      onMagicBellActivated,
      onNapTriggered,
      onReachExit,
    }
  ) {
    const p = this.player;

    // 1. Movimiento de Marco con corner-sliding
    const speed = CONFIG.PLAYER.SPEED;
    p.vx = moveVec.x * speed;
    p.vy = moveVec.y * speed;

    if (Math.hypot(moveVec.x, moveVec.y) > 0.08) {
      p.facingX = moveVec.x;
      p.facingY = moveVec.y;
      p.aimAngle = Math.atan2(moveVec.y, moveVec.x);
    }

    levels.resolveMovementWithCornerSliding(p, p.vx * dt, p.vy * dt, true);

    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.shootCooldown > 0) p.shootCooldown = Math.max(0, p.shootCooldown - dt);
    if (this.gateHintCooldown > 0) this.gateHintCooldown = Math.max(0, this.gateHintCooldown - dt);

    // 2. Interacción automática con vallas de colores
    const gateRes = levels.checkGateInteraction(p.x, p.y, p.keys);
    if (gateRes) {
      if (gateRes.opened) {
        p.keys.delete(gateRes.color);
        const colInfo = CONFIG.KEY_COLORS[gateRes.color];
        for (const t of gateRes.tiles) {
          this.emitConfettiBurst(t.x, t.y, 10);
        }
        const first = gateRes.tiles[0] ?? p;
        this.emitFloatingText(first.x, first.y, '¡VALLA ABIERTA!', colInfo?.fill ?? '#ffd43b');
        audio.playSfx('gate_open');
      } else if (this.gateHintCooldown <= 0) {
        const colInfo = CONFIG.KEY_COLORS[gateRes.color];
        this.emitFloatingText(
          p.x,
          p.y - 24,
          `¡Busca la llave ${colInfo?.nameEs ?? ''}!`,
          colInfo?.fill ?? '#ffd43b'
        );
        audio.playSfx('locked');
        this.gateHintCooldown = 2.2;
      }
    }

    // 3. Salud como reloj ("Energía de Merienda": -1 punto cada 2,5 s)
    p.energy = Math.max(0, p.energy - CONFIG.PLAYER.ENERGY_DRAIN_PER_SEC * dt);

    // 4. Timbre Mágico (onda expansiva arcoíris)
    if (bellTriggered && this.triggerMagicBell(viewport, audio)) {
      onMagicBellActivated?.();
    }
    this.updateMagicWave(dt, audio);

    // 5. Disparo manual o Disparo Automático (ON por defecto)
    if (p.shootCooldown <= 0) {
      if (manualFire) {
        const assistedAngle = this.computeAssistedAimAngle(p.aimAngle);
        if (this.spawnFruitProjectile(assistedAngle)) {
          audio.playSfx('throw');
        }
      } else if (autoFire) {
        const target = this.findAutoFireTarget();
        if (target) {
          const angle = Math.atan2(target.y - p.y, target.x - p.x);
          if (Math.hypot(moveVec.x, moveVec.y) <= 0.08) {
            p.facingX = Math.cos(angle);
          }
          if (this.spawnFruitProjectile(angle)) {
            audio.playSfx('throw');
          }
        }
      }
    }

    // 6. Actualizar Spawners, Proyectiles, Animales, Pickups y Partículas
    this.updateSpawners(dt, levels);
    this.updateProjectiles(dt, levels, audio);
    this.updateAnimals(dt, levels, audio);
    this.updatePickups(audio);
    this.updateParticles(dt);

    // 7. Comprobar meta (Tobogán brillante)
    const ex = levels.exitPos.x - p.x;
    const ey = levels.exitPos.y - p.y;
    if (ex * ex + ey * ey < 48 * 48) {
      this.emitConfettiBurst(levels.exitPos.x, levels.exitPos.y, 38);
      audio.playSfx('victory');
      onReachExit?.();
      return;
    }

    // 8. Si energía llega a 0 -> Mini siesta amable (sin Game Over)
    if (p.energy <= 0) {
      audio.playSfx('nap');
      onNapTriggered?.();
    }
  }

  updateMagicWave(dt, audio) {
    const wave = this.magicWave;
    if (!wave.active) return;

    wave.timer -= dt;
    wave.radius = Math.min(wave.maxRadius, wave.radius + CONFIG.MAGIC_BELL.EXPAND_SPEED * dt);

    // También calma a cualquier animal nuevo que toque el frente de la onda expansiva
    for (let i = 0; i < this.animals.length; i++) {
      const a = this.animals[i];
      if (!a.active || a.state !== 'active') continue;
      const dist = Math.hypot(a.x - wave.x, a.y - wave.y);
      if (dist <= wave.radius + a.radius) {
        this.makeAnimalHappy(a, audio, true);
      }
    }

    if (wave.timer <= 0) {
      wave.active = false;
    }
  }

  updateSpawners(dt, levels) {
    const p = this.player;
    const activeRangeSq = CONFIG.SPAWNERS.ACTIVATION_RANGE * CONFIG.SPAWNERS.ACTIVATION_RANGE;

    for (let i = 0; i < this.spawners.length; i++) {
      const sp = this.spawners[i];
      if (sp.hitFlash > 0) sp.hitFlash = Math.max(0, sp.hitFlash - dt);

      if (sp.bloomed) {
        sp.heartTimer -= dt;
        if (sp.heartTimer <= 0) {
          sp.heartTimer = 2.4 + Math.random() * 2.0;
          this.spawnParticle({
            kind: 'heart',
            x: sp.x + (Math.random() - 0.5) * 26,
            y: sp.y - 12,
            vx: (Math.random() - 0.5) * 14,
            vy: -32,
            size: 7,
            color: '#ff6b9d',
            life: 0.9,
          });
        }
        continue;
      }

      const dx = p.x - sp.x;
      const dy = p.y - sp.y;
      const distSq = dx * dx + dy * dy;
      if (distSq > activeRangeSq) continue;

      sp.cooldown -= dt;
      if (sp.cooldown <= 0) {
        sp.cooldown = sp.interval + Math.random() * 1.4;
        if (this.countActiveThreats() < this.maxActiveEnemies && distSq > 95 * 95) {
          const species =
            sp.speciesPool[Math.floor(Math.random() * sp.speciesPool.length)];
          const angle = Math.random() * Math.PI * 2;
          const sx = sp.x + Math.cos(angle) * 34;
          const sy = sp.y + Math.sin(angle) * 34;
          const animal = new ParkAnimal(species, sx, sy, sp.x, sp.y);
          levels.pushOutOfSolids(animal);
          this.animals.push(animal);
        }
      }
    }
  }

  updateProjectiles(dt, levels, audio) {
    for (let i = 0; i < this.projectiles.length; i++) {
      const proj = this.projectiles[i];
      if (!proj.active) continue;

      proj.x += proj.vx * dt;
      proj.y += proj.vy * dt;
      proj.rotation += CONFIG.PROJECTILE.SPIN_SPEED * dt;
      proj.life -= dt;

      if (proj.life <= 0 || levels.isPointSolid(proj.x, proj.y)) {
        proj.active = false;
        this.emitFruitSplash(proj.x, proj.y);
        continue;
      }

      let consumed = false;
      for (let j = 0; j < this.animals.length; j++) {
        const a = this.animals[j];
        if (!a.active || a.state !== 'active') continue;
        const dx = proj.x - a.x;
        const dy = proj.y - a.y;
        const hitR = proj.radius + a.radius + 6;
        if (dx * dx + dy * dy <= hitR * hitR) {
          proj.active = false;
          consumed = true;
          this.handleAnimalFed(a, proj.vx, proj.vy, audio);
          break;
        }
      }
      if (consumed) continue;

      for (let j = 0; j < this.spawners.length; j++) {
        const sp = this.spawners[j];
        if (sp.bloomed) continue;
        const dx = proj.x - sp.x;
        const dy = proj.y - sp.y;
        const hitR = proj.radius + sp.radius;
        if (dx * dx + dy * dy <= hitR * hitR) {
          proj.active = false;
          sp.hits += 1;
          sp.hitFlash = 0.24;
          this.emitFruitSplash(proj.x, proj.y);
          audio.playSfx('splash');

          if (sp.hits >= CONFIG.SPAWNERS.HITS_TO_BLOOM) {
            sp.bloomed = true;
            this.emitHappyBurst(sp.x, sp.y, 8);
            this.emitConfettiBurst(sp.x, sp.y, 14);
            this.pickups.push(new Pickup('star', sp.x, sp.y + 8));
            audio.playSfx('happy');
          }
          break;
        }
      }
    }
  }

  makeAnimalHappy(animal, audio, fromMagicBell = false) {
    if (animal.state === 'happy') return;

    animal.state = 'happy';
    animal.happyTimer = animal.isMiniBoss ? 1.8 : 1.4;
    const awayX = animal.x - this.player.x;
    const awayY = animal.y - this.player.y;
    const dist = Math.max(1, Math.hypot(awayX, awayY));
    const exitSpeed = animal.isMiniBoss ? 220 : 190;
    animal.vx = (awayX / dist) * exitSpeed;
    animal.vy = (awayY / dist) * exitSpeed - 45;
    animal.facingX = animal.vx >= 0 ? 1 : -1;

    this.emitHappyBurst(animal.x, animal.y, animal.isMiniBoss ? 12 : 6);

    if (animal.isMiniBoss) {
      this.emitConfettiBurst(animal.x, animal.y, 24);
      this.emitFloatingText(animal.x, animal.y - 22, '¡HONK FELIZ!', '#ffd43b');
      this.pickups.push(new Pickup('food_apple', animal.x, animal.y + 8));
      if (!fromMagicBell) audio.playSfx('happy');
    } else if (!fromMagicBell) {
      if (animal.species === 'bird' || animal.species === 'pigeon') {
        audio.playSfx('chirp');
      } else if (animal.species === 'mouse') {
        audio.playSfx('squeak');
      } else {
        audio.playSfx('happy');
      }
    }
  }

  handleAnimalFed(animal, hitVx, hitVy, audio) {
    animal.hits += 1;
    animal.hitFlash = 0.22;
    this.emitFruitSplash(animal.x, animal.y);

    if (animal.hits < animal.hitsNeeded) {
      const mag = Math.max(1, Math.hypot(hitVx, hitVy));
      if (animal.species === 'turtle') {
        animal.shellBounceTimer = 0.7;
        animal.knockVx = (hitVx / mag) * 190;
        animal.knockVy = (hitVy / mag) * 190;
        audio.playSfx('shell_bonk');
        this.spawnParticle({
          kind: 'star',
          x: animal.x,
          y: animal.y - 16,
          vx: 0,
          vy: -40,
          size: 9,
          color: '#ffd43b',
          life: 0.55,
        });
      } else {
        audio.playSfx(animal.isMiniBoss ? 'honk' : 'splash');
        animal.knockVx = (hitVx / mag) * (animal.isMiniBoss ? 85 : 115);
        animal.knockVy = (hitVy / mag) * (animal.isMiniBoss ? 85 : 115);
      }
      return;
    }

    this.makeAnimalHappy(animal, audio, false);
  }

  updateAnimals(dt, levels, audio) {
    const p = this.player;
    const decay = Math.exp(-6.5 * dt);

    for (let i = this.animals.length - 1; i >= 0; i--) {
      const a = this.animals[i];
      if (!a.active) {
        this.animals.splice(i, 1);
        continue;
      }

      if (a.hitFlash > 0) a.hitFlash = Math.max(0, a.hitFlash - dt);
      if (a.shellBounceTimer > 0) a.shellBounceTimer = Math.max(0, a.shellBounceTimer - dt);

      if (a.state === 'happy') {
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        a.happyTimer -= dt;
        if (Math.random() < dt * 7) {
          this.spawnParticle({
            kind: Math.random() < 0.65 ? 'heart' : 'star',
            x: a.x,
            y: a.y - 14,
            vx: (Math.random() - 0.5) * 20,
            vy: -45,
            size: 7.5,
            color: '#ff6b9d',
            life: 0.6,
          });
        }
        if (a.happyTimer <= 0) {
          a.active = false;
          this.animals.splice(i, 1);
        }
        continue;
      }

      a.wobblePhase += dt * 3.2;
      const dxP = p.x - a.x;
      const dyP = p.y - a.y;
      const distP = Math.max(1, Math.hypot(dxP, dyP));

      // Cisne Negro (Mini-jefe): grazna "¡HONK!" gracioso mientras persigue
      if (a.isMiniBoss && distP < 540) {
        a.honkTimer -= dt;
        if (a.honkTimer <= 0) {
          a.honkTimer = 3.8 + Math.random() * 2.2;
          this.emitFloatingText(a.x, a.y - 34, '¡HONK!', '#ffd43b');
          audio.playSfx('honk');
        }
      }

      let dirX = dxP / distP;
      let dirY = dyP / distP;

      if (a.species === 'white_swan' && distP > 350) {
        const targetX = a.homeX + Math.cos(a.wobblePhase * 0.5) * 85;
        const targetY = a.homeY + Math.sin(a.wobblePhase * 0.5) * 65;
        const dHome = Math.max(1, Math.hypot(targetX - a.x, targetY - a.y));
        dirX = (targetX - a.x) / dHome;
        dirY = (targetY - a.y) / dHome;
      } else if (a.species === 'pigeon' || a.species === 'bird') {
        const perpX = -dirY;
        const perpY = dirX;
        const sway = Math.sin(a.wobblePhase * 1.4) * 0.35;
        dirX += perpX * sway;
        dirY += perpY * sway;
        const len = Math.max(1, Math.hypot(dirX, dirY));
        dirX /= len;
        dirY /= len;
      }

      let sepX = 0;
      let sepY = 0;
      for (let j = 0; j < this.animals.length; j++) {
        if (i === j) continue;
        const other = this.animals[j];
        if (!other.active || other.state !== 'active') continue;
        const ox = a.x - other.x;
        const oy = a.y - other.y;
        const dSq = ox * ox + oy * oy;
        const minSep = a.radius + other.radius + 10;
        if (dSq > 0.1 && dSq < minSep * minSep) {
          const d = Math.sqrt(dSq);
          const push = (minSep - d) / minSep;
          sepX += (ox / d) * push * 55;
          sepY += (oy / d) * push * 55;
        }
      }

      const moveScale = a.shellBounceTimer > 0 ? 0.15 : 1;
      a.vx = dirX * a.speed * moveScale + sepX + a.knockVx;
      a.vy = dirY * a.speed * moveScale + sepY + a.knockVy;
      a.knockVx *= decay;
      a.knockVy *= decay;

      if (Math.abs(a.vx) > 6) a.facingX = a.vx >= 0 ? 1 : -1;

      levels.resolveMovementWithCornerSliding(a, a.vx * dt, a.vy * dt, false);

      const hitDist = a.radius + p.radius - 2;
      const cdx = a.x - p.x;
      const cdy = a.y - p.y;
      if (p.invulnTimer <= 0 && cdx * cdx + cdy * cdy < hitDist * hitDist) {
        p.energy = Math.max(0, p.energy - a.bumpDamage);
        p.invulnTimer = CONFIG.PLAYER.INVULNERABILITY_SECONDS;
        this.pushAnimalsAwayFromPlayer();
        this.emitFloatingText(p.x, p.y - 16, `-${a.bumpDamage}`, '#ff6b6b');
        audio.playSfx(a.isMiniBoss ? 'honk' : 'bump');
      }
    }
  }

  updatePickups(audio) {
    const p = this.player;
    for (let i = 0; i < this.pickups.length; i++) {
      const pk = this.pickups[i];
      if (!pk.active) continue;

      const dx = pk.x - p.x;
      const dy = pk.y - p.y;
      const r = pk.radius + p.radius + 6;
      if (dx * dx + dy * dy <= r * r) {
        pk.active = false;
        if (pk.isFood) {
          p.energy = Math.min(p.maxEnergy, p.energy + CONFIG.PICKUPS.FOOD_ENERGY_RESTORE);
          this.emitFloatingText(pk.x, pk.y, '+25', '#51cf66');
          this.emitHappyBurst(pk.x, pk.y, 5);
          audio.playSfx('eat');
        } else if (pk.kind === 'magic_juice') {
          p.bellCharges += 1;
          this.emitFloatingText(pk.x, pk.y, '+1 TIMBRE', '#d0bfff');
          this.emitConfettiBurst(pk.x, pk.y, 12);
          audio.playSfx('pickup');
        } else if (pk.keyColor) {
          p.keys.add(pk.keyColor);
          const col = CONFIG.KEY_COLORS[pk.keyColor];
          this.emitFloatingText(pk.x, pk.y, `¡LLAVE ${col.nameEs.toUpperCase()}!`, col.fill);
          this.emitConfettiBurst(pk.x, pk.y, 16);
          audio.playSfx('key');
        } else if (pk.kind === 'star') {
          p.stars += 1;
          this.emitFloatingText(pk.x, pk.y, '¡ESTRELLA!', '#ffd43b');
          this.emitConfettiBurst(pk.x, pk.y, 14);
          audio.playSfx('pickup');
        }
      }
    }
  }

  updateParticles(dt) {
    for (let i = 0; i < this.particles.length; i++) {
      const pt = this.particles[i];
      if (!pt.active) continue;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rotation += pt.rotSpeed * dt;
      pt.life -= dt;
      if (pt.life <= 0) {
        pt.active = false;
      }
    }
  }
}
