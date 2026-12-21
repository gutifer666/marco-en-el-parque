/**
 * Punto de entrada de "Marco en el Parque".
 * Bucle principal con fixed timestep a 60 FPS, precarga offscreen de SVG,
 * portada, 5 niveles + Modo Infinito, Timbre Mágico, llaves/vallas, Cisne Negro
 * y audio procedural Web Audio API.
 */

import { CONFIG } from './config.js';
import { InputManager } from './input.js';
import { AudioManager } from './audio.js';
import { LevelManager } from './levels.js';
import { EntityManager } from './entities.js';
import { Renderer } from './renderer.js';

class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.audio = new AudioManager();
    this.input = new InputManager(canvas, {
      onFirstInteraction: () => this.audio.unlock(),
      onTogglePause: () => this.togglePause(),
      onToggleAutoFire: () => this.toggleAutoFire(true),
      onGamepadConnectionChange: (connected) => this.syncGamepadIndicator(connected),
    });
    this.levels = new LevelManager();
    this.entities = new EntityManager();
    this.renderer = new Renderer(canvas);

    this.mode = 'loading'; // 'loading' | 'title' | 'playing' | 'paused' | 'nap' | 'won'
    this.currentLevelIndex = 0;
    this.autoFire = CONFIG.PLAYER.AUTO_FIRE_DEFAULT;
    this.elapsedTime = 0;
    this.lowEnergyChimeTimer = 0;
    this.autoToastTimer = 0;
    this.nearestFood = null;
    this.hudBellQueued = false;
    this.lastKeysSignature = '';

    this.running = false;
    this.rafId = null;
    this.lastTime = 0;
    this.accumulator = 0;

    this.ui = {
      hudBar: document.getElementById('hud-bar'),
      energyBox: document.getElementById('hud-energy'),
      energyFill: document.getElementById('energy-fill'),
      levelLabel: document.getElementById('level-label'),
      hudKeys: document.getElementById('hud-keys'),
      bellCount: document.getElementById('bell-count'),
      btnBellHud: document.getElementById('btn-bell-hud'),
      btnBellFloating: document.getElementById('btn-bell-floating'),
      floatingBellCount: document.getElementById('floating-bell-count'),
      btnPause: document.getElementById('btn-pause'),
      btnSound: document.getElementById('btn-sound'),
      btnAutoFire: document.getElementById('btn-autofire'),
      hungryBanner: document.getElementById('hungry-banner'),
      autoToast: document.getElementById('auto-toast'),
      gamepadIndicator: document.getElementById('gamepad-indicator'),
      loadingOverlay: document.getElementById('loading-overlay'),
      titleOverlay: document.getElementById('title-overlay'),
      btnStartGame: document.getElementById('btn-start-game'),
      napOverlay: document.getElementById('nap-overlay'),
      pauseOverlay: document.getElementById('pause-overlay'),
      pauseLevelName: document.getElementById('pause-level-name'),
      winOverlay: document.getElementById('win-overlay'),
      winTitle: document.getElementById('win-title'),
      winSummary: document.getElementById('win-summary'),
      btnWakeUp: document.getElementById('btn-wake-up'),
      btnResume: document.getElementById('btn-resume'),
      btnRestartFromPause: document.getElementById('btn-restart-from-pause'),
      btnNextLevel: document.getElementById('btn-next-level'),
      btnPlayAgainLvl1: document.getElementById('btn-play-again-lvl1'),
    };

    this.boundLoop = this.loop.bind(this);
    this.boundResize = () => {
      this.renderer.resize();
      this.input.updateTouchLayout();
    };
    this.boundVisibilityChange = () => {
      if (document.hidden) {
        this.input.reset();
        this.audio.stopMusic();
      } else {
        this.lastTime = performance.now();
        this.accumulator = 0;
        if (this.mode === 'playing') {
          this.audio.startMusic();
        }
      }
    };
  }

  async init() {
    this.renderer.resize();
    this.input.attach();
    this.bindUiEvents();

    window.addEventListener('resize', this.boundResize);
    document.addEventListener('visibilitychange', this.boundVisibilityChange);

    // Pre-renderizar todos los sprites SVG y tiles en canvases offscreen antes de mostrar portada
    await this.renderer.preloadAssets();
    this.ui.loadingOverlay?.classList.add('hidden');

    // Preparar Nivel 1 de fondo para que la portada se vea sobre el parque vivo
    this.prepareLevel(0, false);
    this.setMode('title');
    this.startLoop();
  }

  bindUiEvents() {
    this.ui.btnStartGame?.addEventListener('click', () => {
      this.audio.unlock();
      this.audio.playSfx('happy');
      this.startCampaign();
    });

    this.ui.btnAutoFire?.addEventListener('click', () => {
      this.audio.unlock();
      this.toggleAutoFire(false);
    });

    this.ui.btnPause?.addEventListener('click', () => {
      this.audio.unlock();
      this.togglePause();
    });

    this.ui.btnSound?.addEventListener('click', () => {
      this.audio.unlock();
      const muted = this.audio.toggleMute();
      this.syncSoundButton(muted);
    });

    const onTriggerBellClick = (e) => {
      e.stopPropagation();
      this.audio.unlock();
      if (this.mode === 'playing') {
        this.hudBellQueued = true;
      }
    };
    this.ui.btnBellHud?.addEventListener('click', onTriggerBellClick);
    this.ui.btnBellFloating?.addEventListener('click', onTriggerBellClick);

    this.ui.btnResume?.addEventListener('click', () => {
      this.audio.unlock();
      if (this.mode === 'paused') {
        this.setMode('playing');
      }
    });

    this.ui.btnRestartFromPause?.addEventListener('click', () => {
      this.audio.unlock();
      this.startCampaign();
    });

    this.ui.btnWakeUp?.addEventListener('click', () => {
      this.audio.unlock();
      this.wakeFromNap();
    });

    this.ui.btnNextLevel?.addEventListener('click', () => {
      this.audio.unlock();
      this.startLevel(this.currentLevelIndex + 1, true);
    });

    this.ui.btnPlayAgainLvl1?.addEventListener('click', () => {
      this.audio.unlock();
      this.startCampaign();
    });

    this.syncAutoFireButton();
    this.syncSoundButton(this.audio.muted);
    this.syncGamepadIndicator(this.input.gamepad.connected);
  }

  toggleAutoFire(onlyWhilePlaying = false) {
    if (onlyWhilePlaying && this.mode !== 'playing') return;
    this.autoFire = !this.autoFire;
    this.syncAutoFireButton();
    this.audio.playSfx('click');
    this.showAutoFireToast();
  }

  showAutoFireToast() {
    const toast = this.ui.autoToast;
    if (!toast) return;
    toast.textContent = this.autoFire ? 'Disparo Auto: SÍ' : 'Disparo Auto: NO';
    toast.classList.toggle('is-on', this.autoFire);
    toast.classList.remove('hidden');
    this.autoToastTimer = 1.2;
  }

  syncGamepadIndicator(connected) {
    this.ui.gamepadIndicator?.classList.toggle('hidden', !connected);
  }

  syncAutoFireButton() {
    const btn = this.ui.btnAutoFire;
    if (!btn) return;
    btn.textContent = this.autoFire ? 'Auto: SÍ' : 'Auto: NO';
    btn.setAttribute('aria-pressed', String(this.autoFire));
    btn.classList.toggle('is-on', this.autoFire);
  }

  syncSoundButton(muted) {
    const btn = this.ui.btnSound;
    if (!btn) return;
    btn.textContent = muted ? '🔇' : '🔊';
    btn.setAttribute('aria-pressed', String(muted));
    btn.setAttribute('aria-label', muted ? 'Sonido silenciado' : 'Sonido activado');
  }

  startCampaign() {
    this.startLevel(0, false);
  }

  prepareLevel(levelIndex, keepProgress = false) {
    this.currentLevelIndex = levelIndex;
    const def = this.levels.loadLevel(levelIndex);
    this.entities.loadFromLevelDef(def, this.levels, keepProgress);
    this.renderer.resetCamera();
    this.renderer.updateCamera(
      this.entities.player.x,
      this.entities.player.y,
      this.levels,
      1
    );
    this.input.reset();
    this.hudBellQueued = false;
    this.lowEnergyChimeTimer = 0;
    this.lastKeysSignature = '';

    if (this.ui.levelLabel) {
      this.ui.levelLabel.textContent = this.levels.isEndless
        ? `Infinito · Nivel ${def.id}`
        : `Nivel ${def.id}`;
    }
    if (this.ui.pauseLevelName) {
      this.ui.pauseLevelName.textContent = `${def.name} — El parque te espera cuando quieras volver.`;
    }
  }

  startLevel(levelIndex, keepProgress = false) {
    this.prepareLevel(levelIndex, keepProgress);
    this.setMode('playing');
    this.syncHud();
  }

  setMode(nextMode) {
    this.mode = nextMode;
    this.ui.hudBar?.classList.toggle('hidden', nextMode === 'loading' || nextMode === 'title');
    this.ui.titleOverlay?.classList.toggle('hidden', nextMode !== 'title');
    this.ui.napOverlay?.classList.toggle('hidden', nextMode !== 'nap');
    this.ui.pauseOverlay?.classList.toggle('hidden', nextMode !== 'paused');
    this.ui.winOverlay?.classList.toggle('hidden', nextMode !== 'won');

    if (this.ui.btnPause) {
      this.ui.btnPause.textContent = nextMode === 'paused' ? '▶' : '⏸';
    }

    if (nextMode === 'playing') {
      this.audio.startMusic();
    } else {
      this.audio.stopMusic();
      this.input.reset();
      this.hudBellQueued = false;
    }

    if (nextMode !== 'playing') {
      this.ui.hungryBanner?.classList.add('hidden');
      this.ui.btnBellFloating?.classList.add('hidden');
      this.ui.autoToast?.classList.add('hidden');
      this.autoToastTimer = 0;
    }
  }

  togglePause() {
    if (this.mode === 'playing') {
      this.setMode('paused');
    } else if (this.mode === 'paused') {
      this.setMode('playing');
    }
  }

  wakeFromNap() {
    const p = this.entities.player;
    p.energy = p.maxEnergy;
    p.invulnTimer = CONFIG.PLAYER.INVULNERABILITY_SECONDS;
    this.entities.pushAnimalsAwayFromPlayer(CONFIG.PLAYER.KNOCKBACK_RADIUS * 1.45);
    this.entities.emitHappyBurst(p.x, p.y, 8);
    this.audio.playSfx('happy');
    this.setMode('playing');
    this.syncHud();
  }

  handleLevelWon() {
    const num = this.levels.currentLevelNumber;
    const stars = this.entities.player.stars;
    const isCampaignComplete = num === this.levels.campaignLength;

    if (this.ui.winTitle) {
      this.ui.winTitle.textContent = isCampaignComplete
        ? '¡CAMPEÓN DEL PARQUE!'
        : '¡Yuju! ¡Llegaste al tobogán!';
    }

    if (this.ui.winSummary) {
      if (isCampaignComplete) {
        this.ui.winSummary.textContent = `¡Has completado los 5 parques con ${stars} estrella${stars === 1 ? '' : 's'}! ¿Seguimos jugando en Modo Infinito?`;
      } else {
        this.ui.winSummary.textContent =
          stars > 0
            ? `¡Nivel ${num} completado! Llevas ${stars} estrella${stars === 1 ? '' : 's'}.`
            : `¡Nivel ${num} completado!`;
      }
    }

    if (this.ui.btnNextLevel) {
      this.ui.btnNextLevel.textContent = isCampaignComplete
        ? '¡MODO INFINITO!'
        : `IR AL NIVEL ${num + 1}`;
    }

    this.ui.btnPlayAgainLvl1?.classList.toggle('hidden', !isCampaignComplete);
    this.setMode('won');
  }

  startLoop() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.accumulator = 0;
    this.rafId = requestAnimationFrame(this.boundLoop);
  }

  loop(now) {
    if (!this.running) return;

    const frameDelta = Math.min(
      (now - this.lastTime) / 1000,
      CONFIG.PERFORMANCE.MAX_FRAME_DELTA
    );
    this.lastTime = now;
    this.accumulator += frameDelta;

    const step = CONFIG.PERFORMANCE.FIXED_STEP;
    while (this.accumulator >= step) {
      this.update(step);
      this.accumulator -= step;
    }

    this.render();
    this.rafId = requestAnimationFrame(this.boundLoop);
  }

  update(dt) {
    this.elapsedTime += dt;

    // Polling de la Web Gamepad API en cada frame (también en portada, siesta, pausa y victoria)
    this.input.pollGamepad(performance.now());

    // Aviso temporal de cambio de Disparo Automático (1,2 s)
    if (this.autoToastTimer > 0) {
      this.autoToastTimer = Math.max(0, this.autoToastTimer - dt);
      if (this.autoToastTimer === 0) {
        this.ui.autoToast?.classList.add('hidden');
      }
    }

    const confirmPressed = this.input.consumeConfirmTrigger();

    if (this.mode !== 'playing') {
      if (confirmPressed) {
        this.audio.unlock();
        if (this.mode === 'title') {
          this.audio.playSfx('happy');
          this.startCampaign();
        } else if (this.mode === 'nap') {
          this.wakeFromNap();
        } else if (this.mode === 'won') {
          this.startLevel(this.currentLevelIndex + 1, true);
        }
      } else if (this.mode === 'won') {
        this.entities.updateParticles(dt);
      }
      return;
    }

    const playerScreenPos = this.renderer.worldToScreen(
      this.entities.player.x,
      this.entities.player.y
    );
    const moveVec = this.input.getMoveVector(playerScreenPos);
    const manualFire = this.input.isManualFirePressed();
    const bellTriggered = this.input.consumeBellTrigger() || this.hudBellQueued;
    this.hudBellQueued = false;

    this.entities.update(dt, {
      levels: this.levels,
      viewport: this.renderer.getViewportBounds(),
      moveVec,
      manualFire,
      autoFire: this.autoFire,
      bellTriggered,
      audio: this.audio,
      onMagicBellActivated: () => {
        this.input.vibrate(
          CONFIG.INPUT.GAMEPAD_BELL_RUMBLE_MS,
          CONFIG.INPUT.GAMEPAD_BELL_RUMBLE_INTENSITY
        );
      },
      onNapTriggered: () => this.setMode('nap'),
      onReachExit: () => this.handleLevelWon(),
    });

    this.renderer.updateCamera(
      this.entities.player.x,
      this.entities.player.y,
      this.levels,
      dt
    );

    const isLow = this.entities.player.energy < CONFIG.PLAYER.LOW_ENERGY_THRESHOLD;
    if (isLow) {
      this.nearestFood = this.entities.findNearestFood();
      this.lowEnergyChimeTimer -= dt;
      if (this.lowEnergyChimeTimer <= 0) {
        this.audio.playSfx('low_energy');
        this.lowEnergyChimeTimer = 4.5;
      }
    } else {
      this.nearestFood = null;
      this.lowEnergyChimeTimer = 0;
    }

    this.syncHud();
  }

  syncHud() {
    const p = this.entities.player;
    const pct = Math.max(0, Math.min(100, (p.energy / p.maxEnergy) * 100));
    const isLow = p.energy < CONFIG.PLAYER.LOW_ENERGY_THRESHOLD;

    if (this.ui.energyFill) {
      this.ui.energyFill.style.width = `${pct.toFixed(1)}%`;
      if (pct < 30) {
        this.ui.energyFill.style.backgroundColor = '#ff6b6b';
      } else if (pct < 60) {
        this.ui.energyFill.style.backgroundColor = '#fcc419';
      } else {
        this.ui.energyFill.style.backgroundColor = '#40c057';
      }
    }

    this.ui.energyBox?.classList.toggle('is-low', isLow);
    this.ui.hungryBanner?.classList.toggle(
      'hidden',
      !(isLow && this.mode === 'playing')
    );

    // Actualizar contador de cargas del Timbre Mágico
    if (this.ui.bellCount) {
      this.ui.bellCount.textContent = String(p.bellCharges);
    }
    this.ui.btnBellHud?.classList.toggle('has-charges', p.bellCharges > 0);

    // Botón flotante gigante en pantalla para trackpad/ratón/teclado cuando hay cargas
    const showFloatingBell =
      this.mode === 'playing' &&
      p.bellCharges > 0 &&
      this.input.mode !== 'touch' &&
      this.input.mode !== 'gamepad';
    this.ui.btnBellFloating?.classList.toggle('hidden', !showFloatingBell);
    if (this.ui.floatingBellCount) {
      this.ui.floatingBellCount.textContent = String(p.bellCharges);
    }

    // Actualizar iconos grandes de llaves solo cuando cambian (evita trabajo DOM innecesario)
    const keysSig = Array.from(p.keys).sort().join(',');
    if (keysSig !== this.lastKeysSignature && this.ui.hudKeys) {
      this.lastKeysSignature = keysSig;
      if (p.keys.size === 0) {
        this.ui.hudKeys.classList.add('hidden');
        this.ui.hudKeys.innerHTML = '';
      } else {
        this.ui.hudKeys.classList.remove('hidden');
        this.ui.hudKeys.innerHTML = '';
        for (const color of p.keys) {
          const badge = document.createElement('span');
          badge.className = `key-badge key-badge--${color}`;
          badge.textContent = '🔑';
          badge.title = `Llave ${CONFIG.KEY_COLORS[color]?.nameEs ?? color}`;
          this.ui.hudKeys.appendChild(badge);
        }
      }
    }
  }

  render() {
    this.renderer.render({
      levels: this.levels,
      entities: this.entities,
      input: this.input,
      time: this.elapsedTime,
      nearestFood: this.nearestFood,
    });
  }
}

function bootstrap() {
  const canvas = document.getElementById('game-canvas');
  if (!canvas) return;

  const game = new Game(canvas);
  game.init();
}

bootstrap();
