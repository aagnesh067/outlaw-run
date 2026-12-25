// =============================================================================
// WASTELAND RUN — Graphics, Audio & Adaptive Quality Settings Manager
// =============================================================================
import { GRAPHICS_PRESETS, AUDIO_DEFAULTS } from '../config.js';
import { clamp } from './noise.js';

const STORAGE_KEY = 'wasteland_run_settings_v8';

function detectDefaultPreset() {
  const w = window.screen?.width || 1280;
  const dpr = window.devicePixelRatio || 1;
  const cores = navigator.hardwareConcurrency || 4;
  if (cores >= 8 && w * dpr >= 1920) return 'high';
  if (cores >= 4) return 'medium';
  return 'low';
}

export class SettingsManager {
  constructor() {
    this.preset = detectDefaultPreset();
    this.graphics = { ...GRAPHICS_PRESETS[this.preset] };
    this.audio = { ...AUDIO_DEFAULTS, muted: false };
    this.difficulty = 'normal'; // 'rookie' | 'normal' | 'outlaw'
    this.listeners = new Set();

    // Adaptive scaler runtime state
    this.frameTimeSamples = [];
    this.dynamicResFactor = 1.0;
    this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed.preset && (parsed.preset === 'custom' || GRAPHICS_PRESETS[parsed.preset])) {
        this.preset = parsed.preset;
      }
      if (parsed.graphics && typeof parsed.graphics === 'object') {
        this.graphics = { ...GRAPHICS_PRESETS.high, ...parsed.graphics };
      }
      if (parsed.audio && typeof parsed.audio === 'object') {
        this.audio = { ...AUDIO_DEFAULTS, muted: false, ...parsed.audio };
      }
      if (parsed.difficulty) this.difficulty = parsed.difficulty;
    } catch (_) {}
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        preset: this.preset,
        graphics: this.graphics,
        audio: this.audio,
        difficulty: this.difficulty
      }));
    } catch (_) {}
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit() {
    this.save();
    for (const fn of this.listeners) fn(this);
  }

  applyPreset(name) {
    if (!GRAPHICS_PRESETS[name]) return;
    this.preset = name;
    this.graphics = { ...GRAPHICS_PRESETS[name] };
    this.dynamicResFactor = 1.0;
    this.frameTimeSamples.length = 0;
    this.emit();
  }

  setGraphic(key, value) {
    this.graphics[key] = value;
    this.preset = 'custom';
    this.emit();
  }

  setAudio(key, value) {
    this.audio[key] = value;
    this.emit();
  }

  setDifficulty(diff) {
    this.difficulty = diff;
    this.emit();
  }

  getEffectivePixelRatio() {
    const native = window.devicePixelRatio || 1;
    const base = Math.min(native, this.graphics.maxPixelRatio) * this.graphics.resolutionScale;
    return clamp(base * this.dynamicResFactor, 0.55, 2.0);
  }

  // Called once per frame; nudges dynamic resolution only when adaptiveQuality is enabled
  sampleFrameTime(dtSec) {
    if (!this.graphics.adaptiveQuality) {
      if (this.dynamicResFactor !== 1.0) {
        this.dynamicResFactor = 1.0;
        return true;
      }
      return false;
    }
    this.frameTimeSamples.push(dtSec);
    if (this.frameTimeSamples.length < 45) return false;
    let sum = 0;
    for (let i = 0; i < this.frameTimeSamples.length; i++) sum += this.frameTimeSamples[i];
    const avgMs = (sum / this.frameTimeSamples.length) * 1000;
    this.frameTimeSamples.length = 0;

    const prev = this.dynamicResFactor;
    if (avgMs > 28 && this.dynamicResFactor > 0.65) {
      this.dynamicResFactor = clamp(this.dynamicResFactor - 0.08, 0.65, 1.0);
    } else if (avgMs < 17.5 && this.dynamicResFactor < 1.0) {
      this.dynamicResFactor = clamp(this.dynamicResFactor + 0.05, 0.65, 1.0);
    }
    return Math.abs(this.dynamicResFactor - prev) > 0.01;
  }
}
