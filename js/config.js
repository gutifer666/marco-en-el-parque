/**
 * Configuración global de "Marco en el Parque".
 * Valores afinados para un niño de 4 años y 60 FPS estables en Chrome
 * sobre portátiles Windows de recursos modestos.
 */

export const CONFIG = Object.freeze({
  PERFORMANCE: Object.freeze({
    TARGET_FPS: 60,
    FIXED_STEP: 1 / 60,
    MAX_FRAME_DELTA: 0.05,
    MAX_DPR: 1.5,
    USE_DESYNCHRONIZED_CANVAS: true,
    PROJECTILE_POOL_SIZE: 40,
    PARTICLE_POOL_SIZE: 220,
  }),

  WORLD: Object.freeze({
    TILE_SIZE: 64,
    CORNER_SLIDE_TOLERANCE: 26,
    CORNER_SLIDE_FACTOR: 0.9,
    CAMERA_LERP: 7.5,
  }),

  PLAYER: Object.freeze({
    RADIUS: 22,
    DRAW_SIZE: 78,
    SPEED: 225,
    MAX_ENERGY: 100,
    // 1 punto cada 2,5 segundos (Salud como reloj)
    ENERGY_DRAIN_PER_SEC: 1 / 2.5,
    LOW_ENERGY_THRESHOLD: 30,
    BUMP_DAMAGE: 8,
    BLACK_SWAN_BUMP_DAMAGE: 12,
    INVULNERABILITY_SECONDS: 2.0,
    KNOCKBACK_RADIUS: 160,
    KNOCKBACK_IMPULSE: 245,
    SHOOT_COOLDOWN: 0.36,
    AUTO_FIRE_DEFAULT: true,
    AUTO_FIRE_RANGE: 365,
    AUTO_AIM_RANGE: 390,
    AUTO_AIM_MAX_ANGLE: (38 * Math.PI) / 180,
    GATE_UNLOCK_REACH: 54,
  }),

  MAGIC_BELL: Object.freeze({
    EXPAND_SPEED: 760,
    MAX_RADIUS: 780,
    DURATION: 0.95,
  }),

  PROJECTILE: Object.freeze({
    SPEED: 480,
    RADIUS: 16,
    DRAW_SIZE: 44,
    MAX_LIFETIME: 1.35,
    SPIN_SPEED: 11,
  }),

  SPAWNERS: Object.freeze({
    HITS_TO_BLOOM: 3,
    RADIUS: 30,
    DRAW_SIZE: 82,
    ACTIVATION_RANGE: 680,
    BASE_INTERVAL: 5.5,
  }),

  ANIMALS: Object.freeze({
    mouse: Object.freeze({
      label: 'Ratón',
      sprite: 'mouse',
      speed: 74,
      radius: 19,
      drawSize: 56,
      hitsNeeded: 1,
      bumpDamage: 8,
    }),
    pigeon: Object.freeze({
      label: 'Paloma',
      sprite: 'pigeon',
      speed: 88,
      radius: 21,
      drawSize: 64,
      hitsNeeded: 1,
      bumpDamage: 8,
    }),
    bird: Object.freeze({
      label: 'Pajarito',
      sprite: 'bird',
      speed: 96,
      radius: 20,
      drawSize: 60,
      hitsNeeded: 1,
      bumpDamage: 8,
    }),
    turtle: Object.freeze({
      label: 'Tortuga',
      sprite: 'turtle',
      speed: 52,
      radius: 23,
      drawSize: 68,
      hitsNeeded: 2,
      bumpDamage: 8,
    }),
    white_swan: Object.freeze({
      label: 'Cisne blanco',
      sprite: 'white_swan',
      speed: 84,
      radius: 25,
      drawSize: 74,
      hitsNeeded: 2,
      bumpDamage: 8,
    }),
    black_swan: Object.freeze({
      label: 'Cisne negro',
      sprite: 'black_swan',
      speed: 108,
      radius: 30,
      drawSize: 98,
      hitsNeeded: 4,
      bumpDamage: 12,
      isMiniBoss: true,
    }),
  }),

  KEY_COLORS: Object.freeze({
    yellow: Object.freeze({
      id: 'yellow',
      nameEs: 'amarilla',
      fill: '#ffd43b',
      dark: '#d99600',
      light: '#fff3b0',
    }),
    red: Object.freeze({
      id: 'red',
      nameEs: 'roja',
      fill: '#ff5964',
      dark: '#c92a35',
      light: '#ffb3b8',
    }),
    blue: Object.freeze({
      id: 'blue',
      nameEs: 'azul',
      fill: '#339af0',
      dark: '#1864ab',
      light: '#a5d8ff',
    }),
  }),

  PICKUPS: Object.freeze({
    FOOD_ENERGY_RESTORE: 25,
    RADIUS: 28,
    DRAW_SIZE: 56,
  }),

  INPUT: Object.freeze({
    TOUCH_DEADZONE_PX: 10,
    JOYSTICK_MAX_RADIUS: 58,
    POINTER_STOP_RADIUS: 22,
    TOUCH_BUTTON_RADIUS: 44,
    GAMEPAD_DEADZONE: 0.25,
    GAMEPAD_R2_THRESHOLD: 0.35,
    GAMEPAD_BELL_DEBOUNCE_MS: 400,
    GAMEPAD_AUTO_DEBOUNCE_MS: 350,
    GAMEPAD_BELL_RUMBLE_MS: 120,
    GAMEPAD_BELL_RUMBLE_INTENSITY: 0.25,
  }),

  SPRITE_FILES: Object.freeze({
    marco_trike: './assets/sprites/marco_trike.svg',
    fruit_pouch: './assets/sprites/fruit_pouch.svg',
    mouse: './assets/sprites/mouse.svg',
    pigeon: './assets/sprites/pigeon.svg',
    bird: './assets/sprites/bird.svg',
    turtle: './assets/sprites/turtle.svg',
    white_swan: './assets/sprites/white_swan.svg',
    black_swan: './assets/sprites/black_swan.svg',
    spawner_burrow: './assets/sprites/spawner_burrow.svg',
    spawner_tree: './assets/sprites/spawner_tree.svg',
    spawner_rock: './assets/sprites/spawner_rock.svg',
    spawner_pond: './assets/sprites/spawner_pond.svg',
    food_apple: './assets/sprites/food_apple.svg',
    food_cookie: './assets/sprites/food_cookie.svg',
    magic_juice: './assets/sprites/magic_juice.svg',
    key_toy: './assets/sprites/key_toy.svg',
    exit_slide: './assets/sprites/exit_slide.svg',
  }),
});
