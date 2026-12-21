/**
 * Gestor de entrada híbrido unificado (Pointer Events + Teclado):
 * - Teclado: Flechas / WASD, Espacio (fruta), Enter / Shift / E (Timbre Mágico)
 * - Táctil multitouch: Joystick flotante izquierdo + 2 botones gigantes a la derecha
 * - Trackpad / ratón sencillo: Mantener pulsado en el mapa para guiar a Marco suavemente
 */

import { CONFIG } from './config.js';

export class InputManager {
  constructor(canvas, { onFirstInteraction, onTogglePause } = {}) {
    this.canvas = canvas;
    this.onFirstInteraction = onFirstInteraction ?? null;
    this.onTogglePause = onTogglePause ?? null;

    this.hasInteracted = false;
    this.mode = 'keyboard'; // 'keyboard' | 'touch' | 'pointer'

    this.keys = new Set();
    this.moveVector = { x: 0, y: 0 };

    // Estado de acciones
    this.manualFireHeld = false;
    this.bellQueued = false;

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

    this.boundKeyDown = this.handleKeyDown.bind(this);
    this.boundKeyUp = this.handleKeyUp.bind(this);
    this.boundPointerDown = this.handlePointerDown.bind(this);
    this.boundPointerMove = this.handlePointerMove.bind(this);
    this.boundPointerUp = this.handlePointerUp.bind(this);
    this.boundContextMenu = (e) => e.preventDefault();
    this.boundBlur = () => this.reset();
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

    this.reset();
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
   * Calcula el vector normalizado de movimiento combinando teclado,
   * joystick táctil y modo "seguir al puntero" de trackpad/ratón.
   */
  getMoveVector(playerScreenPos) {
    let x = 0;
    let y = 0;

    // 1. Teclado (prioritario si hay teclas pulsadas)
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

    // 2. Joystick táctil multitouch
    if (this.joystick.active) {
      this.moveVector.x = this.joystick.dx;
      this.moveVector.y = this.joystick.dy;
      return this.moveVector;
    }

    // 3. Trackpad / ratón sencillo ("seguir al puntero" mientras se mantiene pulsado)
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
    return this.keys.has('Space') || this.manualFireHeld;
  }

  consumeBellTrigger() {
    if (!this.bellQueued) return false;
    this.bellQueued = false;
    return true;
  }

  reset() {
    this.keys.clear();
    this.moveVector.x = 0;
    this.moveVector.y = 0;
    this.manualFireHeld = false;
    this.bellQueued = false;
    this.joystick.active = false;
    this.joystick.pointerId = null;
    this.joystick.dx = 0;
    this.joystick.dy = 0;
    this.firePointerId = null;
    this.bellPointerId = null;
    this.pointerDrive.active = false;
    this.pointerDrive.pointerId = null;
  }
}
