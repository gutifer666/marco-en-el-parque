/**
 * Mapas de parque (5 niveles diseñados a mano + Modo Infinito) y resolución
 * de colisiones con corner-sliding + apertura automática de vallas de colores.
 */

import { CONFIG } from './config.js';

export const TILE_TYPES = Object.freeze({
  GRASS: 0,
  HEDGE: 1,
  PATH: 2,
  SAND: 3,
  BENCH: 4,
  FOUNTAIN: 5,
  EXIT: 6,
  GATE_YELLOW: 7,
  GATE_RED: 8,
  GATE_BLUE: 9,
});

const CHAR_TO_TILE = Object.freeze({
  '.': TILE_TYPES.GRASS,
  '#': TILE_TYPES.HEDGE,
  '=': TILE_TYPES.PATH,
  '~': TILE_TYPES.SAND,
  B: TILE_TYPES.BENCH,
  F: TILE_TYPES.FOUNTAIN,
  E: TILE_TYPES.EXIT,
  Y: TILE_TYPES.GATE_YELLOW,
  R: TILE_TYPES.GATE_RED,
  U: TILE_TYPES.GATE_BLUE,
});

export function gateTileToColor(tile) {
  if (tile === TILE_TYPES.GATE_YELLOW) return 'yellow';
  if (tile === TILE_TYPES.GATE_RED) return 'red';
  if (tile === TILE_TYPES.GATE_BLUE) return 'blue';
  return null;
}

const LEVEL_DEFINITIONS = [
  // NIVEL 1: Parque abierto de bienvenida (sin vallas cerradas ni Cisne Negro)
  {
    id: 1,
    name: 'El Jardín de las Merendolas',
    maxEnemies: 8,
    spawnInterval: 5.6,
    playerStart: { col: 4.5, row: 3.5 },
    layout: [
      '##########################',
      '#..........##............#',
      '#..======..##..========..#',
      '#..======..##..========..#',
      '#..======......===...===.#',
      '#..======......===...===.#',
      '#..======......===...===.#',
      '#..===..##........##.===.#',
      '#..===..##........##.===.#',
      '#..===...............===.#',
      '#..===.......F.......===.#',
      '#..===...............===.#',
      '#..===..##........##.===.#',
      '#..===..##........##.===.#',
      '#..======......===...===.#',
      '#..======......===.~~~~~.#',
      '#..======......===.~~E~~.#',
      '#..===.....##..===.~~~~~.#',
      '#.........B##......~~~~~.#',
      '##########################',
    ],
    spawners: [
      { kind: 'burrow', col: 5.5, row: 10.5 },
      { kind: 'tree', col: 16.5, row: 3.5 },
      { kind: 'rock', col: 5.5, row: 16.0 },
      { kind: 'pond', col: 22.0, row: 9.5 },
    ],
    initialAnimals: [
      { species: 'mouse', col: 6.5, row: 8.5 },
      { species: 'pigeon', col: 14.5, row: 5.5 },
      { species: 'bird', col: 16.5, row: 10.5 },
    ],
    pickups: [
      { kind: 'food_apple', col: 9.5, row: 5.0 },
      { kind: 'food_apple', col: 13.5, row: 14.5 },
      { kind: 'food_apple', col: 21.5, row: 5.0 },
      { kind: 'food_apple', col: 16.5, row: 16.5 },
      { kind: 'food_cookie', col: 3.5, row: 13.5 },
      { kind: 'food_cookie', col: 19.5, row: 11.0 },
      { kind: 'food_cookie', col: 14.5, row: 2.5 },
      { kind: 'magic_juice', col: 2.5, row: 17.5 },
      { kind: 'magic_juice', col: 22.5, row: 3.0 },
      { kind: 'star', col: 7.5, row: 3.5 },
      { kind: 'star', col: 13.5, row: 7.5 },
      { kind: 'star', col: 16.5, row: 12.5 },
      { kind: 'star', col: 20.5, row: 14.5 },
    ],
  },

  // NIVEL 2: Introduce la Llave Amarilla y la Valla Amarilla
  {
    id: 2,
    name: 'El Parque de la Llave Dorada',
    maxEnemies: 10,
    spawnInterval: 5.2,
    playerStart: { col: 3.5, row: 3.5 },
    layout: [
      '##########################',
      '#.................#......#',
      '#..=============..#..===.#',
      '#..=============..#..===.#',
      '#..===.......===..#..===.#',
      '#..===..###..===..#..===.#',
      '#..===..###..===..#..===.#',
      '#..===.......===..#..===.#',
      '#..=============..Y..===.#',
      '#..=============..Y..===.#',
      '#..===...F...===..Y..===.#',
      '#..===.......===..Y..===.#',
      '#..===..###..===..#..===.#',
      '#..===..###..===..#..~~~.#',
      '#..===.......===..#..~~~.#',
      '#..=============..#.~E~~.#',
      '#..=============..#..~~~.#',
      '#..........B......#..~~~.#',
      '#.................#......#',
      '##########################',
    ],
    spawners: [
      { kind: 'burrow', col: 14.5, row: 4.5 },
      { kind: 'tree', col: 14.5, row: 14.5 },
      { kind: 'rock', col: 4.5, row: 10.5 },
      { kind: 'pond', col: 22.0, row: 4.5 },
      { kind: 'burrow', col: 11.5, row: 16.5 },
    ],
    initialAnimals: [
      { species: 'mouse', col: 9.5, row: 3.5 },
      { species: 'pigeon', col: 14.5, row: 9.5 },
      { species: 'turtle', col: 5.5, row: 14.5 },
      { species: 'white_swan', col: 22.0, row: 9.5 },
    ],
    pickups: [
      { kind: 'key_yellow', col: 4.5, row: 16.5 },
      { kind: 'food_apple', col: 14.5, row: 2.5 },
      { kind: 'food_apple', col: 5.5, row: 8.5 },
      { kind: 'food_apple', col: 14.5, row: 16.5 },
      { kind: 'food_cookie', col: 10.5, row: 14.5 },
      { kind: 'food_cookie', col: 21.5, row: 11.5 },
      { kind: 'magic_juice', col: 15.5, row: 8.5 },
      { kind: 'magic_juice', col: 22.5, row: 2.5 },
      { kind: 'star', col: 7.5, row: 3.5 },
      { kind: 'star', col: 10.5, row: 8.5 },
      { kind: 'star', col: 21.5, row: 7.5 },
    ],
  },

  // NIVEL 3: ¡Aparece el Cisne Negro (Mini-jefe) + Llave Roja!
  {
    id: 3,
    name: 'La Laguna del Cisne Negro',
    maxEnemies: 11,
    spawnInterval: 5.0,
    playerStart: { col: 3.5, row: 10.0 },
    layout: [
      '##########################',
      '#.........##.............#',
      '#..=====..##..=========..#',
      '#..=====..##..=========..#',
      '#..===........===...===..#',
      '#..===........===...===..#',
      '#..===..##....===...===..#',
      '#..===..##..........===..#',
      '#..===.......F......===..#',
      '#..===..............===..#',
      '#..===..............===..#',
      '#..===..##....#########..#',
      '#..===..##....#..........#',
      '#..===........R...~~~~~..#',
      '#..===........R...~~~~~..#',
      '#..=====......R...~~E~~..#',
      '#..=====......R...~~~~~..#',
      '#..=====..B...#...~~~~~..#',
      '#.............#..........#',
      '##########################',
    ],
    spawners: [
      { kind: 'pond', col: 17.0, row: 8.5 },
      { kind: 'tree', col: 6.0, row: 3.5 },
      { kind: 'burrow', col: 6.0, row: 16.5 },
      { kind: 'rock', col: 22.0, row: 7.5 },
      { kind: 'pond', col: 12.5, row: 15.5 },
    ],
    initialAnimals: [
      { species: 'black_swan', col: 14.5, row: 5.5 },
      { species: 'white_swan', col: 16.5, row: 10.0 },
      { species: 'bird', col: 6.5, row: 5.5 },
      { species: 'turtle', col: 8.5, row: 15.5 },
    ],
    pickups: [
      { kind: 'key_red', col: 22.0, row: 3.5 },
      { kind: 'magic_juice', col: 4.5, row: 4.5 },
      { kind: 'magic_juice', col: 11.5, row: 9.5 },
      { kind: 'magic_juice', col: 21.5, row: 9.5 },
      { kind: 'food_apple', col: 4.5, row: 15.5 },
      { kind: 'food_apple', col: 14.5, row: 2.5 },
      { kind: 'food_apple', col: 18.5, row: 5.5 },
      { kind: 'food_cookie', col: 11.5, row: 14.5 },
      { kind: 'food_cookie', col: 17.5, row: 15.5 },
      { kind: 'star', col: 8.5, row: 9.5 },
      { kind: 'star', col: 16.5, row: 3.5 },
      { kind: 'star', col: 19.5, row: 13.5 },
    ],
  },

  // NIVEL 4: Dos llaves de colores (Amarilla y Azul) + Cisne Negro
  {
    id: 4,
    name: 'El Laberinto de Colores',
    maxEnemies: 13,
    spawnInterval: 4.7,
    playerStart: { col: 3.5, row: 16.5 },
    layout: [
      '##########################',
      '#........#........#......#',
      '#..====..#..====..#..==..#',
      '#..====..#..====..U..==..#',
      '#..====..#..====..U..==..#',
      '#..====..#..====..U..==..#',
      '#..====..#..====..U..==..#',
      '#..====..#........#..==..#',
      '#..====..Y..====..#..==..#',
      '#..====..Y..====..#..==..#',
      '#..====..Y...F....#..==..#',
      '#..====..Y..====..#..==..#',
      '#..====..#..====..#..==..#',
      '#..====..#..====..#..~~..#',
      '#..====..#..====..#.~~~~.#',
      '#..====..#..====..#.~~~~.#',
      '#..====..#..====..#.~E~~.#',
      '#..===..B#..====..#.~~~~.#',
      '#........#........#......#',
      '##########################',
    ],
    spawners: [
      { kind: 'burrow', col: 5.5, row: 9.5 },
      { kind: 'tree', col: 14.5, row: 3.5 },
      { kind: 'rock', col: 14.5, row: 14.5 },
      { kind: 'pond', col: 22.0, row: 10.5 },
      { kind: 'tree', col: 6.0, row: 4.5 },
      { kind: 'burrow', col: 22.0, row: 4.5 },
    ],
    initialAnimals: [
      { species: 'black_swan', col: 14.5, row: 8.5 },
      { species: 'mouse', col: 5.5, row: 12.5 },
      { species: 'pigeon', col: 5.5, row: 6.5 },
      { species: 'turtle', col: 13.5, row: 12.5 },
      { species: 'white_swan', col: 22.0, row: 8.5 },
    ],
    pickups: [
      { kind: 'key_yellow', col: 4.5, row: 3.5 },
      { kind: 'key_blue', col: 14.5, row: 16.5 },
      { kind: 'magic_juice', col: 6.5, row: 15.5 },
      { kind: 'magic_juice', col: 12.5, row: 6.5 },
      { kind: 'magic_juice', col: 22.0, row: 6.5 },
      { kind: 'food_apple', col: 3.5, row: 9.5 },
      { kind: 'food_apple', col: 16.5, row: 10.5 },
      { kind: 'food_apple', col: 21.5, row: 13.5 },
      { kind: 'food_cookie', col: 6.5, row: 2.5 },
      { kind: 'food_cookie', col: 12.5, row: 16.5 },
      { kind: 'star', col: 5.5, row: 6.5 },
      { kind: 'star', col: 14.5, row: 5.5 },
      { kind: 'star', col: 22.0, row: 12.5 },
    ],
  },

  // NIVEL 5: Gran Fiesta del Parque (3 llaves de colores + Cisne Negro)
  {
    id: 5,
    name: 'La Gran Fiesta del Parque',
    maxEnemies: 14,
    spawnInterval: 4.4,
    playerStart: { col: 3.5, row: 3.5 },
    layout: [
      '##########################',
      '#.......#.........#......#',
      '#..===..#..=====..#..~~..#',
      '#..===..#..=====..#..~~..#',
      '#..===..#..=====..#..~~..#',
      '#..===..#..=====..#..~~..#',
      '#..===..#..=====..#..~~..#',
      '#..===..#....F....#..~~..#',
      '#..===..Y.........U..~~..#',
      '#..===..Y..=====..U.~~~~.#',
      '#..===..Y..=====..U.~E~~.#',
      '#..===..Y..=====..U.~~~~.#',
      '#..===..#.........#..~~..#',
      '#..===..###RRRR####..~~..#',
      '#..===..#.........#..~~..#',
      '#..===..#..=====..#..~~..#',
      '#..===..#..=====..#..~~..#',
      '#..===.B#..=====..#..~~..#',
      '#.......#.........#......#',
      '##########################',
    ],
    spawners: [
      { kind: 'burrow', col: 4.5, row: 10.5 },
      { kind: 'tree', col: 14.0, row: 4.5 },
      { kind: 'rock', col: 11.5, row: 10.5 },
      { kind: 'pond', col: 16.5, row: 10.5 },
      { kind: 'burrow', col: 12.0, row: 16.5 },
      { kind: 'pond', col: 22.5, row: 4.5 },
    ],
    initialAnimals: [
      { species: 'black_swan', col: 21.5, row: 10.0 },
      { species: 'white_swan', col: 14.5, row: 9.5 },
      { species: 'pigeon', col: 5.5, row: 7.5 },
      { species: 'bird', col: 12.5, row: 5.5 },
      { species: 'turtle', col: 16.0, row: 16.0 },
    ],
    pickups: [
      { kind: 'key_yellow', col: 4.5, row: 16.5 },
      { kind: 'key_red', col: 14.0, row: 3.0 },
      { kind: 'key_blue', col: 14.0, row: 16.5 },
      { kind: 'magic_juice', col: 4.5, row: 7.5 },
      { kind: 'magic_juice', col: 16.5, row: 5.5 },
      { kind: 'magic_juice', col: 16.5, row: 15.5 },
      { kind: 'food_apple', col: 5.5, row: 13.5 },
      { kind: 'food_apple', col: 11.5, row: 5.5 },
      { kind: 'food_apple', col: 14.0, row: 11.5 },
      { kind: 'food_apple', col: 22.0, row: 15.5 },
      { kind: 'food_cookie', col: 2.5, row: 16.5 },
      { kind: 'food_cookie', col: 11.5, row: 15.5 },
      { kind: 'food_cookie', col: 22.0, row: 6.5 },
      { kind: 'star', col: 4.5, row: 12.5 },
      { kind: 'star', col: 14.0, row: 8.5 },
      { kind: 'star', col: 22.0, row: 13.5 },
    ],
  },
];

export class LevelManager {
  constructor() {
    this.tileSize = CONFIG.WORLD.TILE_SIZE;
    this.currentLevelNumber = 1; // 1..5 y 6+ para Modo Infinito
    this.isEndless = false;
    this.currentDef = null;
    this.grid = [];
    this.cols = 0;
    this.rows = 0;
    this.widthPx = 0;
    this.heightPx = 0;
    this.exitPos = { x: 0, y: 0 };
  }

  get campaignLength() {
    return LEVEL_DEFINITIONS.length;
  }

  /**
   * Carga el nivel indicado (0-based). A partir del índice 5 entra en Modo Infinito
   * rotando los 5 parques con enemigos al tope amable (14) y Cisne Negro garantizado.
   */
  loadLevel(levelIndex = 0) {
    this.currentLevelNumber = levelIndex + 1;
    this.isEndless = levelIndex >= LEVEL_DEFINITIONS.length;

    const baseDef = LEVEL_DEFINITIONS[levelIndex % LEVEL_DEFINITIONS.length];
    const cycle = Math.floor(levelIndex / LEVEL_DEFINITIONS.length);

    // En Modo Infinito garantizamos presencia del Cisne Negro y ritmo dinámico sin perder suavidad
    const initialAnimals = [...(baseDef.initialAnimals ?? [])];
    if (this.isEndless && !initialAnimals.some((a) => a.species === 'black_swan')) {
      initialAnimals.push({ species: 'black_swan', col: 14.5, row: 9.5 });
    }

    const def = {
      ...baseDef,
      id: this.currentLevelNumber,
      name: this.isEndless ? `Parque Infinito ${this.currentLevelNumber}` : baseDef.name,
      maxEnemies: this.isEndless ? 14 : baseDef.maxEnemies,
      spawnInterval: Math.max(3.6, baseDef.spawnInterval - cycle * 0.25),
      initialAnimals,
    };

    this.currentDef = def;
    this.rows = def.layout.length;
    this.cols = def.layout[0].length;
    this.widthPx = this.cols * this.tileSize;
    this.heightPx = this.rows * this.tileSize;

    this.grid = new Array(this.rows);
    for (let r = 0; r < this.rows; r++) {
      const rowStr = def.layout[r];
      const rowArr = new Uint8Array(this.cols);
      for (let c = 0; c < this.cols; c++) {
        const tile = CHAR_TO_TILE[rowStr[c]] ?? TILE_TYPES.GRASS;
        rowArr[c] = tile;
        if (tile === TILE_TYPES.EXIT) {
          this.exitPos.x = (c + 0.5) * this.tileSize;
          this.exitPos.y = (r + 0.5) * this.tileSize;
        }
      }
      this.grid[r] = rowArr;
    }

    return def;
  }

  tileToWorld(col, row) {
    return {
      x: col * this.tileSize,
      y: row * this.tileSize,
    };
  }

  getTileAt(col, row) {
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) {
      return TILE_TYPES.HEDGE;
    }
    return this.grid[row][col];
  }

  isGateTile(tile) {
    return (
      tile === TILE_TYPES.GATE_YELLOW ||
      tile === TILE_TYPES.GATE_RED ||
      tile === TILE_TYPES.GATE_BLUE
    );
  }

  isSolid(col, row) {
    const tile = this.getTileAt(col, row);
    return (
      tile === TILE_TYPES.HEDGE ||
      tile === TILE_TYPES.BENCH ||
      tile === TILE_TYPES.FOUNTAIN ||
      this.isGateTile(tile)
    );
  }

  isPointSolid(x, y) {
    const col = Math.floor(x / this.tileSize);
    const row = Math.floor(y / this.tileSize);
    return this.isSolid(col, row);
  }

  /**
   * Busca si hay una valla cerrada al alcance de Marco.
   * Si Marco tiene la llave de ese color, abre toda la valla conectada y devuelve su info.
   * Si no tiene la llave, devuelve { lockedColor } para avisar de forma amable.
   */
  checkGateInteraction(x, y, keysOwned) {
    const ts = this.tileSize;
    const reach = CONFIG.PLAYER.GATE_UNLOCK_REACH;
    const minCol = Math.max(0, Math.floor((x - reach) / ts));
    const maxCol = Math.min(this.cols - 1, Math.floor((x + reach) / ts));
    const minRow = Math.max(0, Math.floor((y - reach) / ts));
    const maxRow = Math.min(this.rows - 1, Math.floor((y + reach) / ts));

    let blockedColor = null;

    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        const tile = this.grid[r][c];
        const color = gateTileToColor(tile);
        if (!color) continue;

        const cx = (c + 0.5) * ts;
        const cy = (r + 0.5) * ts;
        const dx = cx - x;
        const dy = cy - y;
        if (dx * dx + dy * dy > (reach + ts * 0.4) * (reach + ts * 0.4)) continue;

        if (keysOwned.has(color)) {
          const openedTiles = this.openConnectedGate(c, r, tile);
          return { opened: true, color, tiles: openedTiles };
        }
        blockedColor = color;
      }
    }

    if (blockedColor) {
      return { opened: false, color: blockedColor, tiles: [] };
    }
    return null;
  }

  openConnectedGate(startCol, startRow, gateTile) {
    const opened = [];
    const stack = [[startCol, startRow]];
    while (stack.length > 0) {
      const [c, r] = stack.pop();
      if (r < 0 || r >= this.rows || c < 0 || c >= this.cols) continue;
      if (this.grid[r][c] !== gateTile) continue;
      this.grid[r][c] = TILE_TYPES.PATH;
      opened.push({
        x: (c + 0.5) * this.tileSize,
        y: (r + 0.5) * this.tileSize,
      });
      stack.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
    }
    return opened;
  }

  overlapsSolid(x, y, radius) {
    const ts = this.tileSize;
    const minCol = Math.floor((x - radius) / ts);
    const maxCol = Math.floor((x + radius) / ts);
    const minRow = Math.floor((y - radius) / ts);
    const maxRow = Math.floor((y + radius) / ts);

    for (let r = minRow; r <= maxRow; r++) {
      for (let c = minCol; c <= maxCol; c++) {
        if (!this.isSolid(c, r)) continue;
        const nearestX = Math.max(c * ts, Math.min(x, (c + 1) * ts));
        const nearestY = Math.max(r * ts, Math.min(y, (r + 1) * ts));
        const dx = x - nearestX;
        const dy = y - nearestY;
        if (dx * dx + dy * dy < radius * radius) {
          return true;
        }
      }
    }
    return false;
  }

  resolveMovementWithCornerSliding(entity, dx, dy, enableSlide = true) {
    const r = entity.radius;
    const ts = this.tileSize;
    const tol = CONFIG.WORLD.CORNER_SLIDE_TOLERANCE;
    const slideSpeed = Math.hypot(dx, dy) * CONFIG.WORLD.CORNER_SLIDE_FACTOR;

    if (dx !== 0) {
      const nextX = entity.x + dx;
      if (!this.overlapsSolid(nextX, entity.y, r)) {
        entity.x = nextX;
      } else if (enableSlide && Math.abs(dy) < Math.abs(dx) * 0.5) {
        const probeCol = Math.floor((nextX + Math.sign(dx) * r) / ts);
        const centerRow = Math.floor(entity.y / ts);
        const topRow = Math.floor((entity.y - r) / ts);
        const botRow = Math.floor((entity.y + r) / ts);

        if (this.isSolid(probeCol, topRow) && !this.isSolid(probeCol, centerRow)) {
          const edgeY = (topRow + 1) * ts;
          if (edgeY - (entity.y - r) <= tol) entity.y += slideSpeed;
        } else if (this.isSolid(probeCol, botRow) && !this.isSolid(probeCol, centerRow)) {
          const edgeY = botRow * ts;
          if (entity.y + r - edgeY <= tol) entity.y -= slideSpeed;
        }
      }
    }

    if (dy !== 0) {
      const nextY = entity.y + dy;
      if (!this.overlapsSolid(entity.x, nextY, r)) {
        entity.y = nextY;
      } else if (enableSlide && Math.abs(dx) < Math.abs(dy) * 0.5) {
        const probeRow = Math.floor((nextY + Math.sign(dy) * r) / ts);
        const centerCol = Math.floor(entity.x / ts);
        const leftCol = Math.floor((entity.x - r) / ts);
        const rightCol = Math.floor((entity.x + r) / ts);

        if (this.isSolid(leftCol, probeRow) && !this.isSolid(centerCol, probeRow)) {
          const edgeX = (leftCol + 1) * ts;
          if (edgeX - (entity.x - r) <= tol) entity.x += slideSpeed;
        } else if (this.isSolid(rightCol, probeRow) && !this.isSolid(centerCol, probeRow)) {
          const edgeX = rightCol * ts;
          if (entity.x + r - edgeX <= tol) entity.x -= slideSpeed;
        }
      }
    }

    this.pushOutOfSolids(entity);
  }

  pushOutOfSolids(entity) {
    const ts = this.tileSize;
    const r = entity.radius;
    const minCol = Math.floor((entity.x - r) / ts);
    const maxCol = Math.floor((entity.x + r) / ts);
    const minRow = Math.floor((entity.y - r) / ts);
    const maxRow = Math.floor((entity.y + r) / ts);

    for (let row = minRow; row <= maxRow; row++) {
      for (let col = minCol; col <= maxCol; col++) {
        if (!this.isSolid(col, row)) continue;

        const left = col * ts;
        const right = left + ts;
        const top = row * ts;
        const bottom = top + ts;

        const nearestX = Math.max(left, Math.min(entity.x, right));
        const nearestY = Math.max(top, Math.min(entity.y, bottom));
        const dx = entity.x - nearestX;
        const dy = entity.y - nearestY;
        const distSq = dx * dx + dy * dy;

        if (distSq < r * r) {
          if (distSq > 0.0001) {
            const dist = Math.sqrt(distSq);
            const overlap = r - dist;
            entity.x += (dx / dist) * overlap;
            entity.y += (dy / dist) * overlap;
          } else {
            const dLeft = Math.abs(entity.x - left);
            const dRight = Math.abs(right - entity.x);
            const dTop = Math.abs(entity.y - top);
            const dBottom = Math.abs(bottom - entity.y);
            const m = Math.min(dLeft, dRight, dTop, dBottom);
            if (m === dLeft) entity.x = left - r;
            else if (m === dRight) entity.x = right + r;
            else if (m === dTop) entity.y = top - r;
            else entity.y = bottom + r;
          }
        }
      }
    }
  }
}
