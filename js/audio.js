/**
 * Sintetizador procedural Web Audio API (0 archivos MP3):
 * - Melodía suave y alegre de parque (silenciable)
 * - Efectos cartoon: plop/splash de fruta, timbre real "ring-ring" de bici,
 *   píos/graznidos ("¡HONK!"), mordisco de merienda, llaves, siesta y fanfarria.
 */

// Melodía pentatónica alegre de parque (en Hz, 0 = silencio)
const PARK_MELODY = [
  523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 0,
  587.33, 659.25, 783.99, 587.33, 523.25, 0, 392.0, 0,
  523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 587.33,
  659.25, 587.33, 523.25, 0, 523.25, 0, 0, 0,
];

const PARK_BASS = [
  261.63, 0, 196.0, 0, 220.0, 0, 196.0, 0,
  293.66, 0, 196.0, 0, 261.63, 0, 196.0, 0,
  261.63, 0, 261.63, 0, 220.0, 0, 196.0, 0,
  293.66, 0, 196.0, 0, 261.63, 0, 0, 0,
];

export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;

    this.unlocked = false;
    this.muted = false;

    this.musicTimer = null;
    this.musicStep = 0;
    this.musicWanted = false;
  }

  unlock() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.48;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.22;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.78;
      this.sfxGain.connect(this.masterGain);

      this.noiseBuffer = this.createNoiseBuffer();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    this.unlocked = true;
    if (this.musicWanted && !this.musicTimer) {
      this.startMusicLoop();
    }
    return true;
  }

  createNoiseBuffer() {
    const length = Math.floor(this.ctx.sampleRate * 0.25);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        this.muted ? 0 : 0.48,
        this.ctx.currentTime,
        0.03
      );
    }
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  startMusic() {
    this.musicWanted = true;
    if (!this.unlocked) return;
    this.startMusicLoop();
  }

  stopMusic() {
    this.musicWanted = false;
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  startMusicLoop() {
    if (this.musicTimer !== null) return;
    const stepMs = 310;
    this.musicTimer = setInterval(() => {
      if (!this.unlocked || this.muted || !this.ctx || this.ctx.state !== 'running') {
        return;
      }
      const idx = this.musicStep % PARK_MELODY.length;
      const melFreq = PARK_MELODY[idx];
      const bassFreq = PARK_BASS[idx];
      const now = this.ctx.currentTime;

      if (melFreq > 0) {
        this.scheduleNote(melFreq, now, 0.24, 'sine', 0.24, this.musicGain);
        this.scheduleNote(melFreq * 2, now, 0.14, 'triangle', 0.05, this.musicGain);
      }
      if (bassFreq > 0) {
        this.scheduleNote(bassFreq, now, 0.32, 'triangle', 0.18, this.musicGain);
      }

      this.musicStep = (this.musicStep + 1) % PARK_MELODY.length;
    }, stepMs);
  }

  scheduleNote(freq, startTime, duration, type, peakGain, dest) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  tone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.24, delay = 0) {
    if (!this.unlocked || this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.025);
  }

  noiseBurst(duration, filterFreq, gainPeak = 0.22, delay = 0, q = 1.8) {
    if (!this.unlocked || this.muted || !this.ctx || !this.noiseBuffer || !this.sfxGain) {
      return;
    }
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  /**
   * Timbre metálico real de bicicleta ("ring-ring!"):
   * parciales inarmónicos resonantes en dos golpes rápidos.
   */
  playBicycleBell() {
    if (!this.unlocked || this.muted || !this.ctx || !this.sfxGain) return;
    const base = 1820;
    const partials = [
      { ratio: 1.0, amp: 0.26, dur: 0.45 },
      { ratio: 2.02, amp: 0.16, dur: 0.34 },
      { ratio: 2.96, amp: 0.09, dur: 0.24 },
      { ratio: 4.18, amp: 0.05, dur: 0.16 },
    ];

    for (const strikeDelay of [0, 0.16]) {
      const t0 = this.ctx.currentTime + strikeDelay;
      for (const p of partials) {
        this.scheduleNote(base * p.ratio, t0, p.dur, 'sine', p.amp, this.sfxGain);
      }
      // Pequeño golpe metálico del martillo
      this.noiseBurst(0.025, 3400, 0.14, strikeDelay, 3.0);
    }
  }

  /**
   * Graznido gracioso "¡HONK!" del Cisne Negro (mini-jefe).
   */
  playHonk() {
    if (!this.unlocked || this.muted || !this.ctx || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(245, now);
    osc.frequency.linearRampToValueAtTime(295, now + 0.05);
    osc.frequency.exponentialRampToValueAtTime(195, now + 0.22);

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(860, now);
    filter.Q.setValueAtTime(3.2, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  playSfx(name) {
    if (!this.unlocked || this.muted || !this.ctx) return;

    switch (name) {
      case 'throw':
        // "Plop" elástico de bolsita de fruta
        this.tone(310, 640, 0.085, 'triangle', 0.17);
        break;
      case 'click':
        // Clic suave y amable para toggles del HUD / mando
        this.tone(680, 920, 0.055, 'sine', 0.16);
        break;
      case 'splash':
        // "Splash" jugoso de puré de fruta
        this.tone(440, 175, 0.09, 'sine', 0.18);
        this.noiseBurst(0.075, 1300, 0.16, 0, 1.5);
        break;
      case 'bell':
        this.playBicycleBell();
        break;
      case 'honk':
        this.playHonk();
        break;
      case 'chirp':
        this.tone(1100, 1580, 0.075, 'sine', 0.17, 0);
        this.tone(1250, 1760, 0.085, 'sine', 0.16, 0.08);
        break;
      case 'squeak':
        this.tone(920, 1450, 0.07, 'triangle', 0.16, 0);
        break;
      case 'shell_bonk':
        this.tone(290, 170, 0.1, 'triangle', 0.24, 0);
        break;
      case 'happy':
        this.tone(523.25, 659.25, 0.11, 'triangle', 0.2, 0);
        this.tone(783.99, 1046.5, 0.16, 'triangle', 0.19, 0.085);
        break;
      case 'eat':
        // Doble mordisco alegre + brillo
        this.noiseBurst(0.055, 1800, 0.18, 0, 1.4);
        this.noiseBurst(0.055, 2200, 0.16, 0.075, 1.4);
        this.tone(493.88, 783.99, 0.13, 'triangle', 0.2, 0.06);
        break;
      case 'key':
        this.tone(783.99, 783.99, 0.08, 'sine', 0.2, 0);
        this.tone(987.77, 987.77, 0.08, 'sine', 0.2, 0.07);
        this.tone(1174.66, 1174.66, 0.09, 'sine', 0.2, 0.14);
        this.tone(1567.98, 1567.98, 0.2, 'triangle', 0.22, 0.21);
        break;
      case 'gate_open':
        this.tone(392.0, 523.25, 0.12, 'triangle', 0.24, 0);
        this.tone(523.25, 783.99, 0.18, 'triangle', 0.24, 0.1);
        this.tone(783.99, 1046.5, 0.24, 'sine', 0.2, 0.2);
        break;
      case 'locked':
        this.tone(260, 220, 0.08, 'triangle', 0.18, 0);
        this.tone(220, 190, 0.1, 'triangle', 0.16, 0.09);
        break;
      case 'pickup':
        this.tone(587.33, 880.0, 0.11, 'sine', 0.18, 0);
        this.tone(880.0, 1174.66, 0.13, 'sine', 0.16, 0.08);
        break;
      case 'bump':
        this.tone(260, 145, 0.15, 'triangle', 0.22, 0);
        break;
      case 'low_energy':
        this.tone(523.25, 440.0, 0.13, 'sine', 0.18, 0);
        this.tone(440.0, 392.0, 0.16, 'sine', 0.16, 0.14);
        break;
      case 'nap':
        this.tone(659.25, 659.25, 0.18, 'sine', 0.18, 0);
        this.tone(587.33, 587.33, 0.18, 'sine', 0.18, 0.2);
        this.tone(523.25, 523.25, 0.34, 'sine', 0.18, 0.4);
        break;
      case 'victory':
        this.tone(523.25, 523.25, 0.11, 'triangle', 0.24, 0);
        this.tone(659.25, 659.25, 0.11, 'triangle', 0.24, 0.1);
        this.tone(783.99, 783.99, 0.11, 'triangle', 0.24, 0.2);
        this.tone(1046.5, 1046.5, 0.16, 'triangle', 0.26, 0.31);
        this.tone(783.99, 783.99, 0.1, 'triangle', 0.22, 0.47);
        this.tone(1046.5, 1046.5, 0.36, 'triangle', 0.28, 0.58);
        break;
      default:
        break;
    }
  }
}
