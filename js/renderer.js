/**
 * Renderizador Canvas 2D ligero optimizado para portátiles Windows modestos:
 * - Pre-renderiza los 17 SVG de assets/sprites/ en canvases offscreen al arrancar.
 * - Pre-renderiza tiles de parque, vallas de colores y llaves tintadas en caché offscreen.
 * - Onda arcoíris del Timbre Mágico y aura del Cisne Negro sin ctx.filter ni blur.
 * - Viewport culling estricto + DPR máximo de 1.5.
 */

import { CONFIG } from './config.js';
import { TILE_TYPES } from './levels.js';

const RAINBOW_COLORS = [
  '#ff595e',
  '#ff922b',
  '#ffd43b',
  '#51cf66',
  '#339af0',
  '#b833ff',
];

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', {
      alpha: false,
      desynchronized: CONFIG.PERFORMANCE.USE_DESYNCHRONIZED_CANVAS,
    });

    this.spriteCache = new Map();
    this.tileCache = new Map();
    this.width = 0;
    this.height = 0;
    this.dpr = 1;

    this.camera = {
      x: 0,
      y: 0,
      initialized: false,
    };
  }

  createOffscreen(width, height) {
    if (typeof OffscreenCanvas !== 'undefined') {
      return new OffscreenCanvas(width, height);
    }
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    return c;
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, CONFIG.PERFORMANCE.MAX_DPR);
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));

    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);

    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.ctx.imageSmoothingEnabled = true;
  }

  async preloadAssets() {
    this.buildProceduralTiles();
    this.buildExtraSprites();

    const entries = Object.entries(CONFIG.SPRITE_FILES);
    await Promise.all(
      entries.map(([key, url]) => this.loadSvgIntoCache(key, url, 128))
    );

    // Generar llaves de colores en caché offscreen a partir de key_toy.svg
    this.buildColoredKeySprites();
  }

  loadSvgIntoCache(key, url, size = 128) {
    return new Promise((resolve) => {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        const off = this.createOffscreen(size, size);
        const octx = off.getContext('2d');
        octx.clearRect(0, 0, size, size);
        octx.drawImage(img, 0, 0, size, size);
        this.spriteCache.set(key, off);
        resolve();
      };
      img.onerror = () => {
        const off = this.createOffscreen(size, size);
        const octx = off.getContext('2d');
        octx.fillStyle = '#ff6b6b';
        octx.beginPath();
        octx.arc(size / 2, size / 2, size * 0.38, 0, Math.PI * 2);
        octx.fill();
        this.spriteCache.set(key, off);
        resolve();
      };
      img.src = url;
    });
  }

  buildColoredKeySprites() {
    const baseKey = this.spriteCache.get('key_toy');
    const size = 128;

    for (const [colorId, palette] of Object.entries(CONFIG.KEY_COLORS)) {
      const off = this.createOffscreen(size, size);
      const c = off.getContext('2d');

      // Halo circular del color de la llave para reconocimiento instantáneo a 4 años
      c.fillStyle = palette.fill;
      c.globalAlpha = 0.28;
      c.beginPath();
      c.arc(64, 64, 52, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = 1;

      c.strokeStyle = palette.fill;
      c.lineWidth = 6;
      c.beginPath();
      c.arc(64, 64, 48, 0, Math.PI * 2);
      c.stroke();

      if (colorId === 'yellow' && baseKey) {
        c.drawImage(baseKey, 0, 0, size, size);
      } else {
        // Dibujo vectorial nítido de la llave en rojo o azul con el mismo estilo cartoon
        c.save();
        c.translate(64, 64);
        c.rotate((-24 * Math.PI) / 180);
        c.translate(-64, -64);

        c.fillStyle = palette.fill;
        c.strokeStyle = '#1e1b18';
        c.lineWidth = 4.2;
        c.lineJoin = 'round';

        // Cabeza redonda
        c.beginPath();
        c.arc(36, 64, 24, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        // Agujero interior
        c.fillStyle = palette.dark;
        c.beginPath();
        c.arc(36, 64, 10, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        // Barra y dientes
        c.fillStyle = palette.fill;
        c.beginPath();
        c.moveTo(57, 57);
        c.lineTo(108, 57);
        c.quadraticCurveTo(115, 57, 115, 64);
        c.quadraticCurveTo(115, 71, 108, 71);
        c.lineTo(101, 71);
        c.lineTo(101, 86);
        c.quadraticCurveTo(93, 92, 86, 86);
        c.lineTo(86, 71);
        c.lineTo(80, 71);
        c.lineTo(80, 83);
        c.quadraticCurveTo(72, 89, 65, 83);
        c.lineTo(65, 71);
        c.lineTo(57, 71);
        c.closePath();
        c.fill();
        c.stroke();

        // Brillo superior
        c.strokeStyle = palette.light;
        c.lineWidth = 3.2;
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(62, 61);
        c.lineTo(105, 61);
        c.stroke();
        c.restore();
      }

      this.spriteCache.set(`key_${colorId}`, off);
    }
  }

  cacheTile(key, drawFn) {
    const ts = CONFIG.WORLD.TILE_SIZE;
    const off = this.createOffscreen(ts, ts);
    const octx = off.getContext('2d');
    drawFn(octx, ts);
    this.tileCache.set(key, off);
  }

  buildProceduralTiles() {
    this.cacheTile('grass_0', (c, ts) => {
      c.fillStyle = '#97db6b';
      c.fillRect(0, 0, ts, ts);
      c.fillStyle = '#87cd5c';
      c.fillRect(0, 0, ts / 2, ts / 2);
      c.fillRect(ts / 2, ts / 2, ts / 2, ts / 2);
      c.strokeStyle = '#6db846';
      c.lineWidth = 2;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(14, 24);
      c.lineTo(12, 18);
      c.moveTo(14, 24);
      c.lineTo(18, 19);
      c.moveTo(46, 50);
      c.lineTo(44, 44);
      c.moveTo(46, 50);
      c.lineTo(50, 45);
      c.stroke();
    });

    this.cacheTile('grass_1', (c, ts) => {
      c.fillStyle = '#9be070';
      c.fillRect(0, 0, ts, ts);
      c.fillStyle = '#8fd462';
      c.fillRect(ts / 2, 0, ts / 2, ts / 2);
      c.fillRect(0, ts / 2, ts / 2, ts / 2);
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(20, 42, 4, 0, Math.PI * 2);
      c.arc(26, 42, 4, 0, Math.PI * 2);
      c.arc(23, 39, 4, 0, Math.PI * 2);
      c.arc(23, 45, 4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffd43b';
      c.beginPath();
      c.arc(23, 42, 2.5, 0, Math.PI * 2);
      c.fill();
    });

    this.cacheTile('path', (c, ts) => {
      c.fillStyle = '#e7d5a8';
      c.fillRect(0, 0, ts, ts);
      c.fillStyle = '#f2e4be';
      c.strokeStyle = '#ccb684';
      c.lineWidth = 2;
      const stones = [
        [4, 4, 26, 26],
        [34, 4, 26, 26],
        [4, 34, 26, 26],
        [34, 34, 26, 26],
      ];
      for (const [x, y, w, h] of stones) {
        c.beginPath();
        c.roundRect(x, y, w, h, 7);
        c.fill();
        c.stroke();
      }
    });

    this.cacheTile('sand', (c, ts) => {
      c.fillStyle = '#f5da93';
      c.fillRect(0, 0, ts, ts);
      c.fillStyle = '#e6c373';
      c.beginPath();
      c.arc(14, 18, 2.5, 0, Math.PI * 2);
      c.arc(44, 14, 2, 0, Math.PI * 2);
      c.arc(26, 48, 2.5, 0, Math.PI * 2);
      c.arc(52, 42, 3, 0, Math.PI * 2);
      c.fill();
    });

    this.cacheTile('hedge', (c, ts) => {
      c.fillStyle = '#6db846';
      c.fillRect(0, 0, ts, ts);

      c.fillStyle = '#1d6931';
      c.beginPath();
      c.roundRect(2, 6, ts - 4, ts - 7, 14);
      c.fill();

      c.fillStyle = '#2fa84c';
      c.strokeStyle = '#1b3d20';
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(3, 3, ts - 6, ts - 10, 14);
      c.fill();
      c.stroke();

      c.fillStyle = '#5bd165';
      c.beginPath();
      c.arc(19, 19, 10, 0, Math.PI * 2);
      c.arc(43, 18, 11, 0, Math.PI * 2);
      c.arc(31, 31, 10, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = '#ff85a1';
      c.beginPath();
      c.arc(18, 20, 3.2, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#ffd43b';
      c.beginPath();
      c.arc(46, 36, 3.2, 0, Math.PI * 2);
      c.fill();
    });

    this.cacheTile('bench', (c, ts) => {
      c.drawImage(this.tileCache.get('grass_0'), 0, 0);
      c.fillStyle = 'rgba(24,48,21,0.22)';
      c.beginPath();
      c.roundRect(6, 44, ts - 12, 14, 6);
      c.fill();

      c.strokeStyle = '#1e1b18';
      c.lineWidth = 3;
      c.fillStyle = '#3a4350';
      c.fillRect(10, 42, 7, 14);
      c.strokeRect(10, 42, 7, 14);
      c.fillRect(ts - 17, 42, 7, 14);
      c.strokeRect(ts - 17, 42, 7, 14);

      c.fillStyle = '#c97d3b';
      c.beginPath();
      c.roundRect(6, 14, ts - 12, 14, 5);
      c.fill();
      c.stroke();
      c.fillStyle = '#e09651';
      c.beginPath();
      c.roundRect(6, 31, ts - 12, 14, 5);
      c.fill();
      c.stroke();
    });

    this.cacheTile('fountain', (c, ts) => {
      c.drawImage(this.tileCache.get('path'), 0, 0);
      const mid = ts / 2;
      c.fillStyle = '#cfd7df';
      c.strokeStyle = '#1e1b18';
      c.lineWidth = 3.2;
      c.beginPath();
      c.arc(mid, mid, 28, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#36c2f5';
      c.beginPath();
      c.arc(mid, mid, 21, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(mid, mid, 8, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#9beeff';
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(mid, mid, 14, 0.3, 2.2);
      c.stroke();
    });

    // Vallas de parque cerradas con llave (Amarilla, Roja y Azul)
    for (const [colorId, palette] of Object.entries(CONFIG.KEY_COLORS)) {
      this.cacheTile(`gate_${colorId}`, (c, ts) => {
        c.drawImage(this.tileCache.get('path'), 0, 0);

        c.strokeStyle = '#1e1b18';
        c.lineWidth = 3;

        // Travesaños horizontales
        c.fillStyle = palette.dark;
        c.fillRect(3, 18, ts - 6, 9);
        c.strokeRect(3, 18, ts - 6, 9);
        c.fillRect(3, 42, ts - 6, 9);
        c.strokeRect(3, 42, ts - 6, 9);

        // Barrotes verticales redondeados de color vivo
        c.fillStyle = palette.fill;
        for (const x of [7, 25, 43]) {
          c.beginPath();
          c.roundRect(x, 6, 14, ts - 12, 6);
          c.fill();
          c.stroke();
        }

        // Emblema grande de cerradura en el centro
        c.fillStyle = '#fffdf5';
        c.beginPath();
        c.arc(ts / 2, ts / 2, 13, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        c.fillStyle = '#1e1b18';
        c.beginPath();
        c.arc(ts / 2, ts / 2 - 2.5, 4, 0, Math.PI * 2);
        c.fill();
        c.beginPath();
        c.moveTo(ts / 2 - 3, ts / 2 + 8);
        c.lineTo(ts / 2 + 3, ts / 2 + 8);
        c.lineTo(ts / 2 + 1.5, ts / 2 - 1);
        c.lineTo(ts / 2 - 1.5, ts / 2 - 1);
        c.closePath();
        c.fill();
      });
    }
  }

  buildExtraSprites() {
    const starSize = 96;
    const starOff = this.createOffscreen(starSize, starSize);
    const sc = starOff.getContext('2d');
    const cx = starSize / 2;
    const cy = starSize / 2;
    sc.fillStyle = 'rgba(24,48,21,0.2)';
    sc.beginPath();
    sc.ellipse(cx, starSize - 12, 22, 7, 0, 0, Math.PI * 2);
    sc.fill();

    sc.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 34 : 16;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = cx + Math.cos(a) * r;
      const py = cy + Math.sin(a) * r;
      if (i === 0) sc.moveTo(px, py);
      else sc.lineTo(px, py);
    }
    sc.closePath();
    sc.fillStyle = '#ffd43b';
    sc.strokeStyle = '#1e1b18';
    sc.lineWidth = 4;
    sc.lineJoin = 'round';
    sc.fill();
    sc.stroke();

    sc.fillStyle = '#1e1b18';
    sc.beginPath();
    sc.arc(cx - 7, cy - 2, 2.8, 0, Math.PI * 2);
    sc.arc(cx + 7, cy - 2, 2.8, 0, Math.PI * 2);
    sc.fill();
    sc.strokeStyle = '#1e1b18';
    sc.lineWidth = 2.5;
    sc.beginPath();
    sc.arc(cx, cy + 3, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    sc.stroke();
    this.spriteCache.set('star', starOff);

    const bloomSize = 128;
    const bloomOff = this.createOffscreen(bloomSize, bloomSize);
    const bc = bloomOff.getContext('2d');
    const flowers = [
      { x: 40, y: 54, color: '#ff6b9d' },
      { x: 84, y: 50, color: '#ffd43b' },
      { x: 64, y: 78, color: '#a77dff' },
      { x: 44, y: 88, color: '#ff922b' },
      { x: 86, y: 86, color: '#ff6b9d' },
    ];
    bc.fillStyle = '#38b852';
    bc.strokeStyle = '#1e1b18';
    bc.lineWidth = 3.5;
    bc.beginPath();
    bc.ellipse(64, 74, 46, 32, 0, 0, Math.PI * 2);
    bc.fill();
    bc.stroke();

    for (const f of flowers) {
      bc.fillStyle = f.color;
      bc.strokeStyle = '#1e1b18';
      bc.lineWidth = 2.6;
      for (let p = 0; p < 5; p++) {
        const a = (p * Math.PI * 2) / 5;
        bc.beginPath();
        bc.arc(f.x + Math.cos(a) * 8, f.y + Math.sin(a) * 8, 6.5, 0, Math.PI * 2);
        bc.fill();
        bc.stroke();
      }
      bc.fillStyle = '#fff3b0';
      bc.beginPath();
      bc.arc(f.x, f.y, 5.5, 0, Math.PI * 2);
      bc.fill();
      bc.stroke();
    }
    this.spriteCache.set('spawner_bloomed', bloomOff);
  }

  updateCamera(targetX, targetY, levels, dt) {
    const halfW = this.width * 0.5;
    const halfH = this.height * 0.5;

    let desiredX = targetX - halfW;
    let desiredY = targetY - halfH;

    if (levels.widthPx <= this.width) {
      desiredX = -(this.width - levels.widthPx) * 0.5;
    } else {
      desiredX = Math.max(0, Math.min(desiredX, levels.widthPx - this.width));
    }

    if (levels.heightPx <= this.height) {
      desiredY = -(this.height - levels.heightPx) * 0.5;
    } else {
      desiredY = Math.max(0, Math.min(desiredY, levels.heightPx - this.height));
    }

    if (!this.camera.initialized) {
      this.camera.x = desiredX;
      this.camera.y = desiredY;
      this.camera.initialized = true;
      return;
    }

    const t = Math.min(1, CONFIG.WORLD.CAMERA_LERP * dt);
    this.camera.x += (desiredX - this.camera.x) * t;
    this.camera.y += (desiredY - this.camera.y) * t;
  }

  resetCamera() {
    this.camera.initialized = false;
  }

  getViewportBounds() {
    return {
      left: this.camera.x,
      top: this.camera.y,
      right: this.camera.x + this.width,
      bottom: this.camera.y + this.height,
      width: this.width,
      height: this.height,
    };
  }

  worldToScreen(wx, wy) {
    return {
      x: wx - this.camera.x,
      y: wy - this.camera.y,
    };
  }

  drawSprite(key, x, y, size, { flipX = false, rotation = 0, scaleX = 1, scaleY = 1, alpha = 1 } = {}) {
    const sprite = this.spriteCache.get(key);
    if (!sprite) return;

    const ctx = this.ctx;
    ctx.save();
    if (alpha < 1) ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    if (rotation !== 0) ctx.rotate(rotation);
    const sx = flipX ? -scaleX : scaleX;
    if (sx !== 1 || scaleY !== 1) ctx.scale(sx, scaleY);
    const half = size * 0.5;
    ctx.drawImage(sprite, -half, -half, size, size);
    ctx.restore();
  }

  render(state) {
    const ctx = this.ctx;
    const { levels, entities, input, time, nearestFood } = state;

    ctx.fillStyle = '#24592c';
    ctx.fillRect(0, 0, this.width, this.height);

    const camX = Math.round(this.camera.x);
    const camY = Math.round(this.camera.y);

    ctx.save();
    ctx.translate(-camX, -camY);

    // 1. Mapa de tiles visibles (viewport culling)
    this.renderTiles(levels, camX, camY, time);

    // 2. Spawners (o flores florecidas con corazones)
    this.renderSpawners(entities.spawners, time);

    // 3. Coleccionables (manzanas, galletas, zumos, llaves, estrellas)
    this.renderPickups(entities.pickups, time);

    // 4. Animales del parque + Cisne Negro mini-jefe
    this.renderAnimals(entities.animals, time);

    // 5. Marco en su triciclo
    this.renderPlayer(entities.player, time);

    // 6. Proyectiles de bolsita de fruta
    this.renderProjectiles(entities.projectiles);

    // 7. Onda expansiva arcoíris del Timbre Mágico
    if (entities.magicWave.active) {
      this.renderMagicWave(entities.magicWave);
    }

    // 8. Partículas pooled (salpicaduras, corazones, estrellas, confeti, texto)
    this.renderParticles(entities.particles);

    // 9. Flecha guía hacia comida más cercana cuando la energía < 30%
    if (entities.player.energy < CONFIG.PLAYER.LOW_ENERGY_THRESHOLD && nearestFood) {
      this.renderFoodGuideArrow(entities.player, nearestFood, time);
    }

    ctx.restore();

    // 10. Controles táctiles en pantalla cuando el niño usa pantalla táctil
    if (input.mode === 'touch') {
      this.renderTouchControls(input, entities.player.bellCharges);
    } else if (input.mode === 'pointer' && input.pointerDrive.active) {
      this.renderPointerTarget(input.pointerDrive.screenX, input.pointerDrive.screenY, time);
    }
  }

  renderTiles(levels, camX, camY, time) {
    const ts = levels.tileSize;
    const startCol = Math.max(0, Math.floor(camX / ts) - 1);
    const endCol = Math.min(levels.cols - 1, Math.ceil((camX + this.width) / ts) + 1);
    const startRow = Math.max(0, Math.floor(camY / ts) - 1);
    const endRow = Math.min(levels.rows - 1, Math.ceil((camY + this.height) / ts) + 1);

    const ctx = this.ctx;
    const grass0 = this.tileCache.get('grass_0');
    const grass1 = this.tileCache.get('grass_1');
    const pathTile = this.tileCache.get('path');
    const sandTile = this.tileCache.get('sand');
    const hedgeTile = this.tileCache.get('hedge');
    const benchTile = this.tileCache.get('bench');
    const fountainTile = this.tileCache.get('fountain');
    const gateYellow = this.tileCache.get('gate_yellow');
    const gateRed = this.tileCache.get('gate_red');
    const gateBlue = this.tileCache.get('gate_blue');

    for (let r = startRow; r <= endRow; r++) {
      const row = levels.grid[r];
      const py = r * ts;
      for (let c = startCol; c <= endCol; c++) {
        const px = c * ts;
        const tile = row[c];
        switch (tile) {
          case TILE_TYPES.HEDGE:
            ctx.drawImage(hedgeTile, px, py);
            break;
          case TILE_TYPES.PATH:
            ctx.drawImage(pathTile, px, py);
            break;
          case TILE_TYPES.SAND:
          case TILE_TYPES.EXIT:
            ctx.drawImage(sandTile, px, py);
            break;
          case TILE_TYPES.BENCH:
            ctx.drawImage(benchTile, px, py);
            break;
          case TILE_TYPES.FOUNTAIN:
            ctx.drawImage(fountainTile, px, py);
            break;
          case TILE_TYPES.GATE_YELLOW:
            ctx.drawImage(gateYellow, px, py);
            break;
          case TILE_TYPES.GATE_RED:
            ctx.drawImage(gateRed, px, py);
            break;
          case TILE_TYPES.GATE_BLUE:
            ctx.drawImage(gateBlue, px, py);
            break;
          default:
            ctx.drawImage((r + c) % 3 === 0 ? grass1 : grass0, px, py);
            break;
        }
      }
    }

    const ex = levels.exitPos.x;
    const ey = levels.exitPos.y;
    const pulse = 1 + Math.sin(time * 4) * 0.06;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 224, 102, 0.85)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(ex, ey + 14, 48 * pulse, 28 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    this.drawSprite('exit_slide', ex, ey - 8, 108, {
      scaleX: pulse,
      scaleY: pulse,
    });
  }

  renderSpawners(spawners, time) {
    const ctx = this.ctx;
    for (let i = 0; i < spawners.length; i++) {
      const sp = spawners[i];
      if (sp.bloomed) {
        const bob = Math.sin(time * 2.5 + i) * 2;
        this.drawSprite('spawner_bloomed', sp.x, sp.y + bob, 86);
        continue;
      }

      const wobble = sp.hitFlash > 0 ? Math.sin(time * 55) * 0.14 : 0;
      const scale = sp.hitFlash > 0 ? 1.09 : 1;
      this.drawSprite(sp.spriteKey, sp.x, sp.y, CONFIG.SPAWNERS.DRAW_SIZE, {
        rotation: wobble,
        scaleX: scale,
        scaleY: scale,
      });

      if (sp.hits > 0) {
        const total = CONFIG.SPAWNERS.HITS_TO_BLOOM;
        const gap = 14;
        const startX = sp.x - ((total - 1) * gap) * 0.5;
        const py = sp.y - 44;
        for (let k = 0; k < total; k++) {
          ctx.beginPath();
          ctx.arc(startX + k * gap, py, 5.5, 0, Math.PI * 2);
          ctx.fillStyle = k < sp.hits ? '#ff922b' : 'rgba(255,255,255,0.75)';
          ctx.fill();
          ctx.strokeStyle = '#1e1b18';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }
  }

  renderPickups(pickups, time) {
    for (let i = 0; i < pickups.length; i++) {
      const p = pickups[i];
      if (!p.active) continue;
      const bob = Math.sin(time * 3.6 + i * 1.3) * 4;
      const size = p.kind === 'star' ? 46 : p.keyColor ? 62 : CONFIG.PICKUPS.DRAW_SIZE;
      this.drawSprite(p.spriteKey, p.x, p.y + bob, size);
    }
  }

  renderAnimals(animals, time) {
    const ctx = this.ctx;
    for (let i = 0; i < animals.length; i++) {
      const a = animals[i];
      if (!a.active) continue;

      // Aura distinguible de mini-jefe bajo el Cisne Negro
      if (a.isMiniBoss && a.state === 'active') {
        const auraR = 42 + Math.sin(time * 6) * 4;
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 212, 59, 0.85)';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(a.x, a.y + 18, auraR, auraR * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const hop =
        a.state === 'happy'
          ? Math.abs(Math.sin(time * 12 + i)) * -12
          : Math.sin(time * 7 + i) * 3;
      const rot = a.shellBounceTimer > 0 ? Math.sin(time * 40) * 0.28 : 0;
      const scale = a.hitFlash > 0 ? 1.12 : 1;

      this.drawSprite(a.spriteKey, a.x, a.y + hop, a.drawSize, {
        flipX: a.facingX < -0.05,
        rotation: rot,
        scaleX: scale,
        scaleY: scale,
        alpha: a.state === 'happy' ? Math.max(0.25, a.happyTimer / 1.6) : 1,
      });

      // Indicador claro de progreso de alimentación en animales de >1 impacto y Cisne Negro
      if (a.state === 'active' && a.hitsNeeded > 1 && (a.hits > 0 || a.isMiniBoss)) {
        const yBar = a.y - a.drawSize * 0.54;
        const gap = 13;
        const startX = a.x - ((a.hitsNeeded - 1) * gap) * 0.5;
        for (let k = 0; k < a.hitsNeeded; k++) {
          ctx.beginPath();
          ctx.arc(startX + k * gap, yBar, 5, 0, Math.PI * 2);
          ctx.fillStyle = k < a.hits ? '#ff6b9d' : 'rgba(255,255,255,0.85)';
          ctx.fill();
          ctx.strokeStyle = '#1e1b18';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      }
    }
  }

  renderPlayer(player, time) {
    const ctx = this.ctx;

    if (player.invulnTimer > 0) {
      const ringPulse = 36 + Math.sin(time * 16) * 4;
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 224, 102, 0.9)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(player.x, player.y + 4, ringPulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const blinkAlpha =
      player.invulnTimer > 0 && Math.floor(time * 12) % 2 === 0 ? 0.65 : 1;
    const moving = Math.hypot(player.vx, player.vy) > 10;
    const bounce = moving ? Math.sin(time * 14) * 2.5 : Math.sin(time * 2.5) * 1;
    const tilt = moving ? Math.sin(time * 14) * 0.045 : 0;

    this.drawSprite('marco_trike', player.x, player.y + bounce, CONFIG.PLAYER.DRAW_SIZE, {
      flipX: player.facingX < -0.05,
      rotation: tilt,
      alpha: blinkAlpha,
    });
  }

  renderProjectiles(projectiles) {
    for (let i = 0; i < projectiles.length; i++) {
      const p = projectiles[i];
      if (!p.active) continue;
      this.drawSprite('fruit_pouch', p.x, p.y, CONFIG.PROJECTILE.DRAW_SIZE, {
        rotation: p.rotation,
      });
    }
  }

  renderMagicWave(wave) {
    const ctx = this.ctx;
    const alpha = Math.max(0, Math.min(1, (wave.timer / wave.duration) * 1.4));

    ctx.save();
    ctx.globalAlpha = alpha * 0.85;
    for (let i = 0; i < RAINBOW_COLORS.length; i++) {
      const r = wave.radius - i * 10;
      if (r <= 4) continue;
      ctx.strokeStyle = RAINBOW_COLORS[i];
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.arc(wave.x, wave.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderParticles(particles) {
    const ctx = this.ctx;
    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      if (!pt.active) continue;

      const t = pt.life / pt.maxLife;
      const alpha = Math.min(1, t * 2);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(pt.x, pt.y);

      if (pt.kind === 'heart') {
        const s = pt.size;
        ctx.fillStyle = pt.color;
        ctx.strokeStyle = '#1e1b18';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.45);
        ctx.bezierCurveTo(-s, -s * 0.2, -s * 0.6, -s, 0, -s * 0.35);
        ctx.bezierCurveTo(s * 0.6, -s, s, -s * 0.2, 0, s * 0.45);
        ctx.fill();
        ctx.stroke();
      } else if (pt.kind === 'star') {
        const s = pt.size;
        ctx.rotate(pt.rotation);
        ctx.fillStyle = pt.color;
        ctx.strokeStyle = '#1e1b18';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let k = 0; k < 10; k++) {
          const r = k % 2 === 0 ? s : s * 0.45;
          const a = (k * Math.PI) / 5;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (pt.kind === 'text') {
        ctx.font = '900 22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#1e1b18';
        ctx.strokeText(pt.text, 0, 0);
        ctx.fillStyle = pt.color;
        ctx.fillText(pt.text, 0, 0);
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(0, 0, pt.size * (0.4 + 0.6 * t), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }
  }

  renderFoodGuideArrow(player, nearestFood, time) {
    const dx = nearestFood.x - player.x;
    const dy = nearestFood.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 75) return;

    const angle = Math.atan2(dy, dx);
    const orbit = 68 + Math.sin(time * 9) * 8;
    const ax = player.x + Math.cos(angle) * orbit;
    const ay = player.y + Math.sin(angle) * orbit;

    const ctx = this.ctx;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(angle);

    ctx.fillStyle = '#ffd43b';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 3.5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-10, -14);
    ctx.lineTo(-5, -5);
    ctx.lineTo(-18, -5);
    ctx.lineTo(-18, 5);
    ctx.lineTo(-5, 5);
    ctx.lineTo(-10, 14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  renderPointerTarget(sx, sy, time) {
    const ctx = this.ctx;
    const r = 16 + Math.sin(time * 8) * 3;
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 212, 59, 0.55)';
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  renderTouchControls(input, bellCharges) {
    const ctx = this.ctx;
    const joy = input.joystick;
    const maxR = CONFIG.INPUT.JOYSTICK_MAX_RADIUS;

    const jx = joy.active ? joy.originX : 96;
    const jy = joy.active ? joy.originY : this.height - 96;
    const kx = joy.active ? joy.currentX : jx;
    const ky = joy.active ? joy.currentY : jy;

    ctx.save();
    ctx.globalAlpha = joy.active ? 0.85 : 0.42;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(jx, jy, maxR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffd43b';
    ctx.beginPath();
    ctx.arc(kx, ky, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const fire = input.touchButtons.fire;
    ctx.save();
    ctx.globalAlpha = input.firePointerId !== null ? 0.98 : 0.78;
    ctx.fillStyle = '#ff922b';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(fire.x, fire.y, fire.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const pouch = this.spriteCache.get('fruit_pouch');
    if (pouch) {
      ctx.drawImage(pouch, fire.x - 32, fire.y - 32, 64, 64);
    }
    ctx.restore();

    const bell = input.touchButtons.bell;
    ctx.save();
    ctx.globalAlpha = bellCharges > 0 ? 0.95 : 0.42;
    ctx.fillStyle = bellCharges > 0 ? '#b197fc' : '#adb5bd';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(bell.x, bell.y, bell.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const juice = this.spriteCache.get('magic_juice');
    if (juice) {
      ctx.drawImage(juice, bell.x - 26, bell.y - 26, 52, 52);
    }
    // Contador numérico grande en el botón táctil del timbre
    ctx.fillStyle = '#ffd43b';
    ctx.strokeStyle = '#1e1b18';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bell.x + bell.r * 0.62, bell.y - bell.r * 0.62, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1e1b18';
    ctx.font = '900 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(bellCharges), bell.x + bell.r * 0.62, bell.y - bell.r * 0.62 + 1);
    ctx.restore();
  }
}
