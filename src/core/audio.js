// =============================================================================
// WASTELAND RUN — Spatial Cinematic Web Audio Engine + Custom RDR2 MP3 Slots
// =============================================================================
import { clamp } from './noise.js';

export class AudioEngine {
  constructor(settings) {
    this.settings = settings;
    this.ctx = null;
    this.started = false;
    this.masterGain = null;
    this.engineBus = null;
    this.sfxBus = null;
    this.ambienceBus = null;

    // Player layered V8 nodes
    this.v8Sub = null;
    this.v8Growl = null;
    this.v8Harm = null;
    this.v8Filter = null;
    this.v8Gain = null;
    this.blowerOsc = null;
    this.blowerGain = null;

    // Surface / VFX continuous loops
    this.driftGain = null;
    this.gravelGain = null;
    this.waterGain = null;
    this.nitroGain = null;
    this.windGain = null;
    this.windFilter = null;

    // Gear simulation for believable engine pitch
    this.currentGear = 1;
    this.rpmSmooth = 0.2;
    this.lastGearShift = 0;

    // Preserved custom MP3 slots (RDR2 soundtrack & honor SFX)
    this.customUrls = { enter: null, pickup: null, hit: null };
    this.customNames = {
      enter: 'american-venom-from-rdr2.mp3',
      pickup: 'red-dead-2-high-honor-sound.mp3',
      hit: 'red-dead-2-low-honor-sound.mp3'
    };
    this.themeAudio = null;
    this.lastHitAudioTime = 0;
    this.onSlotUpdate = null;

    this.settings.onChange(() => this.applyVolumes());
  }

  init() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.started = true;

      // Compressor prevents clipping during massive explosions & multi-car rams
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.005;
      comp.release.value = 0.14;
      comp.connect(this.ctx.destination);

      this.masterGain = this.ctx.createGain();
      this.engineBus = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.ambienceBus = this.ctx.createGain();

      this.engineBus.connect(this.masterGain);
      this.sfxBus.connect(this.masterGain);
      this.ambienceBus.connect(this.masterGain);
      this.masterGain.connect(comp);

      // Shared white/pink-ish noise buffer
      const bufLen = this.ctx.sampleRate * 2;
      this.noiseBuf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
      const ch = this.noiseBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufLen; i++) {
        const w = Math.random() * 2 - 1;
        lastOut = (lastOut + 0.04 * w) / 1.04;
        ch[i] = w * 0.65 + lastOut * 2.2;
      }

      this._initV8Engine();
      this._initSurfaceLoops();
      this._initAmbience();
      this.applyVolumes();
    } catch (_) {}
  }

  _initV8Engine() {
    const ctx = this.ctx;
    this.v8Sub = ctx.createOscillator();
    this.v8Growl = ctx.createOscillator();
    this.v8Harm = ctx.createOscillator();
    this.v8Sub.type = 'triangle';
    this.v8Growl.type = 'sawtooth';
    this.v8Harm.type = 'square';

    // Mild waveshaper saturation for authentic muscle-car exhaust grit
    const shaper = ctx.createWaveShaper();
    const curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i / 127.5) - 1;
      curve[i] = Math.tanh(x * 2.4);
    }
    shaper.curve = curve;

    this.v8Filter = ctx.createBiquadFilter();
    this.v8Filter.type = 'lowpass';
    this.v8Filter.frequency.value = 320;
    this.v8Filter.Q.value = 1.6;

    const subG = ctx.createGain(); subG.gain.value = 0.55;
    const grwG = ctx.createGain(); grwG.gain.value = 0.38;
    const hrmG = ctx.createGain(); hrmG.gain.value = 0.08;

    this.v8Gain = ctx.createGain();
    this.v8Gain.gain.value = 0.0;

    this.v8Sub.connect(subG); subG.connect(shaper);
    this.v8Growl.connect(grwG); grwG.connect(shaper);
    this.v8Harm.connect(hrmG); hrmG.connect(shaper);
    shaper.connect(this.v8Filter);
    this.v8Filter.connect(this.v8Gain);
    this.v8Gain.connect(this.engineBus);

    // Supercharger blower whine
    this.blowerOsc = ctx.createOscillator();
    this.blowerOsc.type = 'sine';
    this.blowerGain = ctx.createGain();
    this.blowerGain.gain.value = 0.0;
    this.blowerOsc.connect(this.blowerGain);
    this.blowerGain.connect(this.engineBus);

    this.v8Sub.start();
    this.v8Growl.start();
    this.v8Harm.start();
    this.blowerOsc.start();
  }

  _initSurfaceLoops() {
    const makeNoiseLoop = (type, freq, q) => {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      src.loop = true;
      const flt = this.ctx.createBiquadFilter();
      flt.type = type;
      flt.frequency.value = freq;
      flt.Q.value = q;
      const gain = this.ctx.createGain();
      gain.gain.value = 0;
      src.connect(flt);
      flt.connect(gain);
      gain.connect(this.sfxBus);
      src.start();
      return gain;
    };

    this.driftGain = makeNoiseLoop('bandpass', 1250, 2.2);
    this.gravelGain = makeNoiseLoop('bandpass', 460, 0.9);
    this.waterGain = makeNoiseLoop('lowpass', 920, 0.7);
    this.nitroGain = makeNoiseLoop('bandpass', 580, 0.65);
  }

  _initAmbience() {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    this.windFilter = this.ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 280;
    this.windFilter.Q.value = 0.9;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.14;
    src.connect(this.windFilter);
    this.windFilter.connect(this.windGain);
    this.windGain.connect(this.ambienceBus);
    src.start();
  }

  applyVolumes() {
    const a = this.settings.audio;
    const m = a.muted ? 0 : a.master;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(m, this.ctx.currentTime, 0.05);
      this.engineBus.gain.setTargetAtTime(a.engine, this.ctx.currentTime, 0.05);
      this.sfxBus.gain.setTargetAtTime(a.sfx, this.ctx.currentTime, 0.05);
      this.ambienceBus.gain.setTargetAtTime(a.ambience, this.ctx.currentTime, 0.05);
    }
    if (this.themeAudio) {
      this.themeAudio.muted = a.muted;
      this.themeAudio.volume = clamp(a.master * a.music, 0, 1);
    }
  }

  setMuted(muted) {
    this.settings.setAudio('muted', muted);
    this.applyVolumes();
  }

  assignFile(slot, file) {
    if (!file) return;
    if (this.customUrls[slot]) URL.revokeObjectURL(this.customUrls[slot]);
    this.customUrls[slot] = URL.createObjectURL(file);
    this.customNames[slot] = file.name;
    if (this.onSlotUpdate) this.onSlotUpdate(slot, file.name, true);
    if (slot === 'enter' && this.themeAudio) {
      this.playEnterTheme();
    }
  }

  autoAssignFiles(fileList) {
    if (!fileList || !fileList.length) return;
    let matched = 0;
    for (const file of fileList) {
      const lower = file.name.toLowerCase();
      if (lower.includes('venom') || lower.includes('american') || lower.includes('theme') || lower.includes('enter')) {
        this.assignFile('enter', file);
        matched++;
      } else if (lower.includes('high') || lower.includes('collect') || lower.includes('pickup')) {
        this.assignFile('pickup', file);
        matched++;
      } else if (lower.includes('low') || lower.includes('hit') || lower.includes('dead') || lower.includes('death')) {
        this.assignFile('hit', file);
        matched++;
      }
    }
    if (matched === 0) {
      const slots = ['enter', 'pickup', 'hit'];
      for (let i = 0; i < Math.min(3, fileList.length); i++) {
        this.assignFile(slots[i], fileList[i]);
      }
    }
  }

  playEnterTheme() {
    this.init();
    const a = this.settings.audio;
    if (this.customUrls.enter) {
      if (this.themeAudio) {
        this.themeAudio.pause();
        this.themeAudio = null;
      }
      const el = new Audio(this.customUrls.enter);
      el.loop = true;
      el.volume = clamp(a.master * a.music, 0, 1);
      el.muted = a.muted;
      el.play().catch(() => {});
      this.themeAudio = el;
      return;
    }
    // Outlaw Western Brass & Twangy Bass Synth Fallback (American Venom tribute)
    if (!this.ctx || a.muted || a.music <= 0.01) return;
    const now = this.ctx.currentTime;
    const notes = [110, 110, 130.8, 146.8, 130.8, 110, 98, 110];
    notes.forEach((freq, idx) => {
      const t0 = now + idx * 0.22;
      const osc = this.ctx.createOscillator();
      const sub = this.ctx.createOscillator();
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      sub.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t0);
      sub.frequency.setValueAtTime(freq * 0.5, t0);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(680, t0);
      flt.frequency.exponentialRampToValueAtTime(190, t0 + 0.20);
      const peak = 0.14 * a.music;
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.21);
      osc.connect(flt); sub.connect(flt); flt.connect(g); g.connect(this.masterGain);
      osc.start(t0); sub.start(t0); osc.stop(t0 + 0.22); sub.stop(t0 + 0.22);
    });
  }

  playPickup() {
    const a = this.settings.audio;
    if (a.muted) return;
    if (this.customUrls.pickup) {
      const el = new Audio(this.customUrls.pickup);
      el.volume = clamp(a.master * a.sfx, 0, 1);
      el.play().catch(() => {});
      return;
    }
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [392.0, 493.88, 587.33, 783.99].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + i * 0.045;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.14, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.56);
      osc.connect(g); g.connect(this.sfxBus);
      osc.start(t0); osc.stop(t0 + 0.58);
    });
  }

  playHitOrDead(isFatal = false) {
    const a = this.settings.audio;
    if (a.muted) return;
    const tNow = performance.now();
    if (!isFatal && tNow - this.lastHitAudioTime < 500) return;
    this.lastHitAudioTime = tNow;

    if (this.customUrls.hit) {
      const el = new Audio(this.customUrls.hit);
      el.volume = clamp(a.master * a.sfx * (isFatal ? 1.0 : 0.85), 0, 1);
      el.play().catch(() => {});
      return;
    }
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    [110.0, 103.83, 73.42].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const flt = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      const t0 = now + i * 0.05;
      osc.frequency.setValueAtTime(freq, t0);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.84, t0 + (isFatal ? 0.92 : 0.44));
      flt.type = 'lowpass'; flt.frequency.value = 340;
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(isFatal ? 0.22 : 0.14, t0 + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + (isFatal ? 0.95 : 0.48));
      osc.connect(flt); flt.connect(g); g.connect(this.sfxBus);
      osc.start(t0); osc.stop(t0 + (isFatal ? 1.0 : 0.52));
    });
  }

  _playShiftPop() {
    if (!this.ctx || this.settings.audio.muted) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = 260;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.16, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    src.connect(flt); flt.connect(g); g.connect(this.engineBus);
    src.start(now); src.stop(now + 0.10);
  }

  updateEngine(speedMs, throttle, isNitro, isDrift, surface, active, timeSec) {
    if (!this.ctx || !this.v8Gain) return;
    const now = this.ctx.currentTime;

    // Gentle desert wind breathing even on title screen
    this.windFilter.frequency.setTargetAtTime(220 + Math.sin(timeSec * 0.35) * 90 + (active ? speedMs * 4.5 : 0), now, 0.2);
    this.windGain.gain.setTargetAtTime(active ? (0.10 + clamp(speedMs / 80, 0, 1) * 0.16) : 0.16, now, 0.15);

    if (this.settings.audio.muted || !active) {
      this.v8Gain.gain.setTargetAtTime(0, now, 0.08);
      this.blowerGain.gain.setTargetAtTime(0, now, 0.08);
      this.driftGain.gain.setTargetAtTime(0, now, 0.06);
      this.gravelGain.gain.setTargetAtTime(0, now, 0.06);
      this.waterGain.gain.setTargetAtTime(0, now, 0.06);
      this.nitroGain.gain.setTargetAtTime(0, now, 0.06);
      return;
    }

    // Simulated 5-speed automatic gear ratios for realistic pitch modulation
    const mph = speedMs * 2.2369;
    const gearThresholds = [0, 32, 62, 95, 130, 210];
    let gear = 1;
    for (let g = 1; g <= 5; g++) {
      if (mph >= gearThresholds[g - 1]) gear = g;
    }
    if (gear !== this.currentGear && now - this.lastGearShift > 0.35) {
      if (gear > this.currentGear && throttle > 0.5) this._playShiftPop();
      this.currentGear = gear;
      this.lastGearShift = now;
    }
    const gMin = gearThresholds[gear - 1];
    const gMax = gearThresholds[gear];
    const gearNorm = clamp((mph - gMin) / Math.max(18, gMax - gMin), 0, 1);
    const targetRpm = clamp(0.18 + gearNorm * 0.78 + (throttle > 0.1 ? 0.08 : -0.05) + (isNitro ? 0.16 : 0), 0.15, 1.15);
    this.rpmSmooth += (targetRpm - this.rpmSmooth) * 0.16;

    const baseFreq = 36 + this.rpmSmooth * 68;
    this.v8Sub.frequency.setTargetAtTime(baseFreq, now, 0.03);
    this.v8Growl.frequency.setTargetAtTime(baseFreq * 1.98, now, 0.03);
    this.v8Harm.frequency.setTargetAtTime(baseFreq * 3.01, now, 0.03);
    this.v8Filter.frequency.setTargetAtTime(220 + this.rpmSmooth * 520 + (throttle * 260) + (isNitro ? 340 : 0), now, 0.05);
    this.v8Gain.gain.setTargetAtTime(0.08 + this.rpmSmooth * 0.085 + throttle * 0.04, now, 0.06);

    // Supercharger whine rises strongly under load / nitro
    this.blowerOsc.frequency.setTargetAtTime(620 + this.rpmSmooth * 1800 + (isNitro ? 700 : 0), now, 0.05);
    this.blowerGain.gain.setTargetAtTime(clamp((throttle * 0.014 + (isNitro ? 0.025 : 0)) * this.rpmSmooth, 0, 0.042), now, 0.06);

    const spdNorm = clamp(speedMs / 55, 0, 1);
    this.driftGain.gain.setTargetAtTime(isDrift && speedMs > 10 ? 0.11 * spdNorm : 0, now, 0.05);
    this.gravelGain.gain.setTargetAtTime((surface === 'sand' || surface === 'rock') && speedMs > 6 ? 0.11 * spdNorm : (surface === 'hardpack' && speedMs > 12 ? 0.045 * spdNorm : 0), now, 0.08);
    this.waterGain.gain.setTargetAtTime(surface === 'water' && speedMs > 3 ? 0.22 * spdNorm : 0, now, 0.06);
    this.nitroGain.gain.setTargetAtTime(isNitro ? 0.16 : 0, now, 0.05);
  }

  // Spatialized 3D audio listener sync
  updateListener(camPos, camForward) {
    if (!this.ctx || !this.ctx.listener) return;
    const l = this.ctx.listener;
    if (l.positionX) {
      l.positionX.value = camPos.x;
      l.positionY.value = camPos.y;
      l.positionZ.value = camPos.z;
      l.forwardX.value = camForward.x;
      l.forwardY.value = camForward.y;
      l.forwardZ.value = camForward.z;
      l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0;
    }
  }

  crash(intensity = 0.7, worldPos = null) {
    if (!this.ctx || this.settings.audio.muted) return;
    const now = this.ctx.currentTime;
    const p = clamp(intensity, 0.3, 1.3);

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(125 * p, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 0.28);
    g.gain.setValueAtTime(0.24 * p, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.30);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.value = 680;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.28 * p, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    const dest = this._spatialize(worldPos);
    osc.connect(g); g.connect(dest);
    src.connect(flt); flt.connect(ng); ng.connect(dest);
    osc.start(now); osc.stop(now + 0.32);
    src.start(now); src.stop(now + 0.24);
  }

  explode(worldPos = null) {
    if (!this.ctx || this.settings.audio.muted) return;
    const now = this.ctx.currentTime;
    const dest = this._spatialize(worldPos);

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(105, now);
    osc.frequency.exponentialRampToValueAtTime(16, now + 0.85);
    g.gain.setValueAtTime(0.36, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.90);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const flt = this.ctx.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(1400, now);
    flt.frequency.exponentialRampToValueAtTime(120, now + 1.05);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.42, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 1.15);

    osc.connect(g); g.connect(dest);
    src.connect(flt); flt.connect(ng); ng.connect(dest);
    osc.start(now); osc.stop(now + 0.92);
    src.start(now); src.stop(now + 1.18);
  }

  _spatialize(worldPos) {
    if (!worldPos || !this.ctx.createPanner) return this.sfxBus;
    const pan = this.ctx.createPanner();
    pan.panningModel = 'HRTF';
    pan.distanceModel = 'inverse';
    pan.refDistance = 14;
    pan.maxDistance = 240;
    pan.rolloffFactor = 1.2;
    pan.positionX.value = worldPos.x;
    pan.positionY.value = worldPos.y;
    pan.positionZ.value = worldPos.z;
    pan.connect(this.sfxBus);
    return pan;
  }
}
