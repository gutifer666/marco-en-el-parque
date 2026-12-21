/**
 * Gestor de entrada híbrido unificado (Pointer Events + Teclado + DualShock 4 Web Gamepad API):
 * - Teclado: Flechas / WASD, Espacio (fruta), Enter / Shift / E (Timbre Mágico)
 * - Pantalla táctil multitouch: Joystick flotante izquierdo + 2 botones gigantes a la derecha
 * - Trackpad / ratón sencillo: Mantener pulsado en el mapa para guiar a Marco suavemente
 * - Mando DualShock 4 (Windows/Chrome): Palanca izq. + D-Pad, X (fruta / confirmar),
 *   R2 (Timbre Mágico), Cuadrado/Triángulo (Disparo Auto ON/OFF), OPTIONS (Pausa)
 */

import { CONFIG } from './config.js';

export class InputManager {
  constructor(
    canvas,
    { onFirstInteraction, onTogglePause, onToggleAutoFire, onGamepadConnectionChange } = {}
  ) {
    this.canvas = canvas;
    this.onFirstInteraction = onFirstInteraction ?? null;
    this.onTogglePause = onTogglePause ?? null;
    this.onToggleAutoFire = onToggleAutoFire ?? null;
    this.onGamepadConnectionChange = onGamepadConnectionChange ?? null;

    this.hasInteracted = false;
    this.mode = 'keyboard'; // 'keyboard' | 'touch' | 'pointer' | 'gamepad'

    this.keys = new Set();
    this.moveVector = { x: 0, y: 0 };

    // Estado de acciones
    this.manualFireHeld = false;
    this.bellQueued = false;
    this.confirmQueued = false;

    // Estado táctil multitouch
    this.joystick = {
      active: false,
      pointerId: null,
      originX: 0,
      originY: 0,
      currentX: 0,
      currentY: 0,
      dx: 0,
      dy: 0,
    };
    this.firePointerId = null;
    this.bellPointerId = null;

    // Layout dinámico de botones táctiles (actualizado en resize/draw)
    this.touchButtons = {
      fire: { x: 0, y: 0, r: CONFIG.INPUT.TOUCH_BUTTON_RADIUS + 6 },
      bell: { x: 0, y: 0, r: CONFIG.INPUT.TOUCH_BUTTON_RADIUS - 2 },
    };

    // Estado de trackpad / ratón ("seguir al puntero" al mantener pulsado)
    this.pointerDrive = {
      active: false,
      pointerId: null,
      screenX: 0,
      screenY: 0,
    };

    // Estado Web Gamepad API (DualShock 4 estándar)
    this.gamepad = {
      connected: false,
      index: -1,
      moveX: 0,
      moveY: 0,
      fireHeld: false,
      prevX: false,
      prevR2: false,
      prevSquare: false,
      prevTriangle: false,
      prevOptions: false,
      lastBellMs: -1000,
      lastAutoToggleMs: -1000,
    };

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundPointerDown = this.handlePointerDown.bind(this);
    this.boundPointerMove = this.handlePointerMove.bind(this);
    this.boundPointerUp = this.handlePointerUp.bind(this);
    this.boundContextMenu = (e) => e.preventDefault();
    this.boundBlur = () => this.reset();
    this.boundGamepadConnected = this.handleGamepadConnected.bind(this);
    this.boundGamepadDisconnected = this.handleGamepadDisconnected.bind(this);
  }

  attach() {
    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('blur', this.boundBlur);

    this.canvas.addEventListener('pointerdown', this.boundPointerDown);
    window.addEventListener('pointermove', this.boundPointerMove);
    window.addEventListener('pointerup', this.boundPointerUp);
    window.addEventListener('pointercancel', this.boundPointerUp);
    this.canvas.addEventListener('contextmenu', this.boundContextMenu);

    window.addEventListener('gamepadconnected', this.boundGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.boundGamepadDisconnected);

    // Comprobar si ya había un mando conectado antes de cargar la página
    const existing = this.getActiveGamepad();
    if (existing) {
      this.setGamepadConnected(true, existing.index);
    }

    this.updateTouchLayout();
  }

  detach() {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('blur', this.boundBlur);

    this.canvas.removeEventListener('pointerdown', this.boundPointerDown);
    window.removeEventListener('pointermove', this.boundPointerMove);
    window.removeEventListener('pointerup', this.boundPointerUp);
    window.removeEventListener('pointercancel', this.boundPointerUp);
    this.canvas.removeEventListener('contextmenu', this.boundContextMenu);

    window.removeEventListener('gamepadconnected', this.boundGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this.boundGamepadDisconnected);

    this.reset();
  }

  setGamepadConnected(connected, index = -1) {
    const changed = this.gamepad.connected !== connected;
    this.gamepad.connected = connected;
    this.gamepad.index = connected ? index : -1;
    if (!connected) {
      this.gamepad.moveX = 0;
      this.gamepad.moveY = 0;
      this.gamepad.fireHeld = false;
      this.gamepad.prevX = false;
      this.gamepad.prevR2 = false;
      this.gamepad.prevSquare = false;
      this.gamepad.prevTriangle = false;
      this.gamepad.prevOptions = false;
    }
    if (changed) {
      this.onGamepadConnectionChange?.(connected);
    }
  }

  handleGamepadConnected(e) {
    const gp = e?.gamepad;
    if (!gp) return;
    if (!this.gamepad.connected || this.gamepad.index < 0) {
      this.setGamepadConnected(true, gp.index);
    }
  }

  handleGamepadDisconnected(e) {
    const gp = e?.gamepad;
    if (gp && gp.index !== this.gamepad.index) return;
    const fallback = this.getActiveGamepad(gp?.index);
    if (fallback) {
      this.setGamepadConnected(true, fallback.index);
    } else {
      this.setGamepadConnected(false, -1);
    }
  }

  getActiveGamepad(excludeIndex = -1) {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return null;
    }
    const pads = navigator.getGamepads();
    if (!pads) return null;

    // Priorizar el índice ya enlazado si sigue conectado
    if (this.gamepad.index >= 0 && this.gamepad.index !== excludeIndex) {
      const bound = pads[this.gamepad.index];
      if (bound && bound.connected) return bound;
    }

    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (p && p.connected && p.index !== excludeIndex) {
        return p;
      }
    }
    return null;
  }

  /**
   * Polling por fotograma del primer mando DualShock 4 conectado.
   * Debe llamarse en cada frame del bucle principal (también en portada/siesta/pausa).
   */
  pollGamepad(nowMs = performance.now()) {
    const gp = this.getActiveGamepad();
    if (!gp) {
      if (this.gamepad.connected) {
        this.setGamepadConnected(false, -1);
      }
      return;
    }

    if (!this.gamepad.connected || this.gamepad.index !== gp.index) {
      this.setGamepadConnected(true, gp.index);
    }

    const g = this.gamepad;
    const buttons = gp.buttons || [];
    const axes = gp.axes || [];

    // 1. Movimiento analógico (palanca izquierda) con deadzone radial de 0.25
    const deadzone = CONFIG.INPUT.GAMEPAD_DEADZONE;
    const rawX = axes[0] || 0;
    const rawY = axes[1] || 0;
    const mag = Math.hypot(rawX, rawY);

    let mx = 0;
    let my = 0;
    let hasActiveInput = false;

    if (mag > deadzone) {
      const scaled = Math.min(1, (mag - deadzone) / (1 - deadzone));
      mx = (rawX / mag) * scaled;
      my = (rawY / mag) * scaled;
      hasActiveInput = true;
    } else {
      // 2. Respaldo con cruceta D-Pad (12 arriba, 13 abajo, 14 izquierda, 15 derecha)
      let dx = 0;
      let dy = 0;
      if (buttons[12]?.pressed) dy -= 1;
      if (buttons[13]?.pressed) dy += 1;
      if (buttons[14]?.pressed) dx -= 1;
      if (buttons[15]?.pressed) dx += 1;
      if (dx !== 0 || dy !== 0) {
        const dLen = Math.hypot(dx, dy);
        mx = dx / dLen;
        my = dy / dLen;
        hasActiveInput = true;
      }
    }

    g.moveX = mx;
    g.moveY = my;

    // Comprobar si cualquier botón del mando está pulsado (desbloqueo de AudioContext + cambio de modo)
    let anyButtonPressed = false;
    for (let i = 0; i < buttons.length; i++) {
      const b = buttons[i];
      if (b && (b.pressed || b.value > CONFIG.INPUT.GAMEPAD_R2_THRESHOLD)) {
        anyButtonPressed = true;
        break;
      }
    }

    if (anyButtonPressed) {
      hasActiveInput = true;
      this.notifyInteraction();
    }

    if (hasActiveInput && this.mode !== 'gamepad') {
      this.mode = 'gamepad';
      // Ocultar controles táctiles/puntero activos si el niño pasa al mando
      this.joystick.active = false;
      this.joystick.pointerId = null;
      this.joystick.dx = 0;
      this.joystick.dy = 0;
      this.firePointerId = null;
      this.bellPointerId = null;
      this.manualFireHeld = false;
      this.pointerDrive.active = false;
      this.pointerDrive.pointerId = null;
    }

    // 3. Botón X (buttons[0]): disparo continuo + flanco de subida para confirmar en portada/siesta
    const xDown = Boolean(buttons[0]?.pressed);
    g.fireHeld = xDown;
    if (xDown && !g.prevX) {
      this.confirmQueued = true;
    }
    g.prevX = xDown;

    // 4. Gatillo R2 (buttons[7]): Timbre Mágico por flanco de subida + debounce 400 ms
    const b7 = buttons[7];
    const r2Down = Boolean(b7 && (b7.pressed || b7.value > CONFIG.INPUT.GAMEPAD_R2_THRESHOLD));
    if (r2Down && !g.prevR2 && nowMs - g.lastBellMs >= CONFIG.INPUT.GAMEPAD_BELL_DEBOUNCE_MS) {
      g.lastBellMs = nowMs;
      this.bellQueued = true;
    }
    g.prevR2 = r2Down;

    // 5. Cuadrado (buttons[2]) o Triángulo (buttons[3]): toggle Disparo Auto + debounce 350 ms
    const sqDown = Boolean(buttons[2]?.pressed);
    const triDown = Boolean(buttons[3]?.pressed);
    const autoEdge = (sqDown && !g.prevSquare) || (triDown && !g.prevTriangle);
    if (autoEdge && nowMs - g.lastAutoToggleMs >= CONFIG.INPUT.GAMEPAD_AUTO_DEBOUNCE_MS) {
      g.lastAutoToggleMs = nowMs;
      this.onToggleAutoFire?.();
    }
    g.prevSquare = sqDown;
    g.prevTriangle = triDown;

    // 6. Botón OPTIONS (buttons[9]): alterna Pausa por flanco de subida
    const optDown = Boolean(buttons[9]?.pressed);
    if (optDown && !g.prevOptions) {
      this.onTogglePause?.();
    }
    g.prevOptions = optDown;
  }

  /**
   * Vibración suave y corta del mando (envuelta en try/catch para compatibilidad total).
   */
  vibrate(
    durationMs = CONFIG.INPUT.GAMEPAD_BELL_RUMBLE_MS,
    intensity = CONFIG.INPUT.GAMEPAD_BELL_RUMBLE_INTENSITY
  ) {
    try {
      const gp = this.getActiveGamepad();
      const actuator = gp && gp.vibrationActuator;
      if (actuator && typeof actuator.playEffect === 'function') {
        const res = actuator.playEffect('dual-rumble', {
          startDelay: 0,
          duration: durationMs,
          weakMagnitude: intensity,
          strongMagnitude: intensity,
        });
        if (res && typeof res.catch === 'function') {
          res.catch(() => {});
        }
      }
    } catch {
      // Silenciar si el navegador o el mando no soportan vibración
    }
  }

  updateTouchLayout() {
    const rect = this.canvas.getBoundingClientRect();
    const w = rect.width || window.innerWidth;
    const h = rect.height || window.innerHeight;
    const margin = Math.max(24, Math.min(40, w * 0.04));

    const fireR = CONFIG.INPUT.TOUCH_BUTTON_RADIUS + 6;
    const bellR = CONFIG.INPUT.TOUCH_BUTTON_RADIUS - 2;

    this.touchButtons.fire.x = w - margin - fireR;
    this.touchButtons.fire.y = h - margin - fireR;
    this.touchButtons.fire.r = fireR;

    this.touchButtons.bell.x = this.touchButtons.fire.x - fireR - bellR - 18;
    this.touchButtons.bell.y = h - margin - bellR - 10;
    this.touchButtons.bell.r = bellR;
  }

  notifyInteraction() {
    if (this.hasInteracted) return;
    this.hasInteracted = true;
    this.onFirstInteraction?.();
  }

  handleKeyDown(e) {
    this.notifyInteraction();

    if (
      e.code === 'ArrowUp' ||
      e.code === 'ArrowDown' ||
      e.code === 'ArrowLeft' ||
      e.code === 'ArrowRight' ||
      e.code === 'Space'
    ) {
      e.preventDefault();
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (!e.repeat) this.onTogglePause?.();
      return;
    }

    if (
      (e.code === 'Enter' ||
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight' ||
        e.code === 'KeyE') &&
      !e.repeat
    ) {
      this.bellQueued = true;
    }

    this.keys.add(e.code);
    this.mode = 'keyboard';
  }

  handleKeyUp(e) {
    this.keys.delete(e.code);
  }

  getCanvasCoords(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      w: rect.width,
      h: rect.height,
    };
  }

  hitCircle(x, y, btn, extraPad = 14) {
    const dx = x - btn.x;
    const dy = y - btn.y;
    const r = btn.r + extraPad;
    return dx * dx + dy * dy <= r * r;
  }

  handlePointerDown(e) {
    if (e.target !== this.canvas) return;
    e.preventDefault();
    this.notifyInteraction();
    this.updateTouchLayout();

    const pos = this.getCanvasCoords(e);

    if (e.pointerType === 'touch') {
      this.mode = 'touch';

      // Comprobar botones derechos gigantes (fruta / timbre)
      if (this.firePointerId === null && this.hitCircle(pos.x, pos.y, this.touchButtons.fire)) {
        this.firePointerId = e.pointerId;
        this.manualFireHeld = true;
        return;
      }

      if (this.bellPointerId === null && this.hitCircle(pos.x, pos.y, this.touchButtons.bell)) {
        this.bellPointerId = e.pointerId;
        this.bellQueued = true;
        return;
      }

      // Zona izquierda/central: joystick flotante donde apoye el dedito
      if (!this.joystick.active) {
        this.joystick.active = true;
        this.joystick.pointerId = e.pointerId;
        this.joystick.originX = pos.x;
        this.joystick.originY = pos.y;
        this.joystick.currentX = pos.x;
        this.joystick.currentY = pos.y;
        this.joystick.dx = 0;
        this.joystick.dy = 0;
      }
      return;
    }

    // Trackpad / Ratón sencillo: mantener pulsado para conducir hacia el cursor
    if (e.button === 0) {
      this.mode = 'pointer';
      this.pointerDrive.active = true;
      this.pointerDrive.pointerId = e.pointerId;
      this.pointerDrive.screenX = pos.x;
      this.pointerDrive.screenY = pos.y;
    }
  }

  handlePointerMove(e) {
    if (this.joystick.active && e.pointerId === this.joystick.pointerId) {
      const pos = this.getCanvasCoords(e);
      const maxR = CONFIG.INPUT.JOYSTICK_MAX_RADIUS;
      let dx = pos.x - this.joystick.originX;
      let dy = pos.y - this.joystick.originY;
      const dist = Math.hypot(dx, dy);

      if (dist > maxR) {
        dx = (dx / dist) * maxR;
        dy = (dy / dist) * maxR;
      }

      this.joystick.currentX = this.joystick.originX + dx;
      this.joystick.currentY = this.joystick.originY + dy;

      if (dist < CONFIG.INPUT.TOUCH_DEADZONE_PX) {
        this.joystick.dx = 0;
        this.joystick.dy = 0;
      } else {
        this.joystick.dx = dx / maxR;
        this.joystick.dy = dy / maxR;
      }
      return;
    }

    if (this.pointerDrive.active && e.pointerId === this.pointerDrive.pointerId) {
      const pos = this.getCanvasCoords(e);
      this.pointerDrive.screenX = pos.x;
      this.pointerDrive.screenY = pos.y;
    }
  }

  handlePointerUp(e) {
    if (this.joystick.active && e.pointerId === this.joystick.pointerId) {
      this.joystick.active = false;
      this.joystick.pointerId = null;
      this.joystick.dx = 0;
      this.joystick.dy = 0;
    }

    if (e.pointerId === this.firePointerId) {
      this.firePointerId = null;
      this.manualFireHeld = false;
    }

    if (e.pointerId === this.bellPointerId) {
      this.bellPointerId = null;
    }

    if (this.pointerDrive.active && e.pointerId === this.pointerDrive.pointerId) {
      this.pointerDrive.active = false;
      this.pointerDrive.pointerId = null;
    }
  }

  /**
   * Calcula el vector normalizado de movimiento combinando mando DualShock 4,
   * teclado, joystick táctil y modo "seguir al puntero" de trackpad/ratón.
   */
  getMoveVector(playerScreenPos) {
    // 1. Mando DualShock 4 (si la palanca o la cruceta están activas)
    if (this.gamepad.moveX !== 0 || this.gamepad.moveY !== 0) {
      this.moveVector.x = this.gamepad.moveX;
      this.moveVector.y = this.gamepad.moveY;
      return this.moveVector;
    }

    // 2. Teclado
    let x = 0;
    let y = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) x += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) y -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) y += 1;

    if (x !== 0 || y !== 0) {
      const len = Math.hypot(x, y);
      this.moveVector.x = x / len;
      this.moveVector.y = y / len;
      return this.moveVector;
    }

    // 3. Joystick táctil multitouch
    if (this.joystick.active) {
      this.moveVector.x = this.joystick.dx;
      this.moveVector.y = this.joystick.dy;
      return this.moveVector;
    }

    // 4. Trackpad / ratón sencillo ("seguir al puntero" mientras se mantiene pulsado)
    if (this.pointerDrive.active && playerScreenPos) {
      const dx = this.pointerDrive.screenX - playerScreenPos.x;
      const dy = this.pointerDrive.screenY - playerScreenPos.y;
      const dist = Math.hypot(dx, dy);
      if (dist > CONFIG.INPUT.POINTER_STOP_RADIUS) {
        const ramp = Math.min(1, (dist - CONFIG.INPUT.POINTER_STOP_RADIUS) / 48);
        this.moveVector.x = (dx / dist) * ramp;
        this.moveVector.y = (dy / dist) * ramp;
        return this.moveVector;
      }
    }

    this.moveVector.x = 0;
    this.moveVector.y = 0;
    return this.moveVector;
  }

  isManualFirePressed() {
    return this.keys.has('Space') || this.manualFireHeld || this.gamepad.fireHeld;
  }

  consumeBellTrigger() {
    if (!this.bellQueued) return false;
    this.bellQueued = false;
    return true;
  }

  consumeConfirmTrigger() {
    if (!this.confirmQueued) return false;
    this.confirmQueued = false;
    return true;
  }

  reset() {
    this.keys.clear();
    this.moveVector.x = 0;
    this.moveVector.y = 0;
    this.manualFireHeld = false;
    this.bellQueued = false;
    this.confirmQueued = false;
    this.joystick.active = false;
    this.joystick.pointerId = null;
    this.joystick.dx = 0;
    this.joystick.dy = 0;
    this.firePointerId = null;
    this.bellPointerId = null;
    this.pointerDrive.active = false;
    this.pointerDrive.pointerId = null;
    // Mantener prevButtons y timestamps del mando para no disparar falsos flancos al cambiar de pantalla
  }
}
