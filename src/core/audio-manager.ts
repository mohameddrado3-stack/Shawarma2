import { storage } from './storage';
import { MusicEngine, type MusicScene } from './music-engine';

export interface AudioSettings {
  musicVolume: number;
  effectsVolume: number;
  muted: boolean;
}
const DEFAULTS: AudioSettings = { musicVolume: 0.48, effectsVolume: 0.78, muted: false };

function volumeFrom(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(1, Math.max(0, value))
    : fallback;
}

function readSettings(): AudioSettings {
  const saved = storage.get<unknown>('audio', null);
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return { ...DEFAULTS };
  const value = saved as Record<string, unknown>;
  return {
    musicVolume: volumeFrom(value.musicVolume, DEFAULTS.musicVolume),
    effectsVolume: volumeFrom(value.effectsVolume, DEFAULTS.effectsVolume),
    muted: typeof value.muted === 'boolean' ? value.muted : DEFAULTS.muted
  };
}

class AudioManager {
  private settings = readSettings();
  private context: AudioContext | null = null;
  private music: HTMLAudioElement | null = null;
  private pausedByApp = false;
  private readonly sequencer = new MusicEngine();
  private currentScene: MusicScene | null = null;

  getSettings(): AudioSettings {
    return { ...this.settings };
  }

  setMusicVolume(value: number): void {
    this.settings.musicVolume = this.clamp(value);
    this.applyMusicVolume();
    this.sequencer.setVolume(this.settings.muted ? 0 : this.settings.musicVolume);
    this.persist();
  }

  setEffectsVolume(value: number): void {
    this.settings.effectsVolume = this.clamp(value);
    this.persist();
  }

  setMuted(muted: boolean): void {
    this.settings.muted = muted;
    this.applyMusicVolume();
    this.sequencer.setVolume(muted ? 0 : this.settings.musicVolume);
    this.persist();
    if (!muted && !this.pausedByApp) {
      const context = this.getContext();
      if (context?.state === 'suspended') {
        void context.resume().then(() => this.resumeScene()).catch(() => undefined);
      } else {
        this.resumeScene();
      }
    }
  }

  toggleMute(): boolean {
    this.setMuted(!this.settings.muted);
    return this.settings.muted;
  }

  playScene(scene: MusicScene): void {
    this.currentScene = scene;
    const previous = this.music;
    this.music = null;
    if (previous) {
      this.fadeVolume(previous, 0, 260, () => {
        previous.pause();
        previous.currentTime = 0;
      });
    }
    if (this.pausedByApp) {
      this.sequencer.stop();
      return;
    }
    const context = this.getContext();
    if (!context) return;
    this.sequencer.play(scene, context, this.settings.muted ? 0 : this.settings.musicVolume);
  }

  playMusic(source: string): void {
    if (!source.trim()) return;
    this.currentScene = null;
    this.sequencer.stop();
    if (this.music?.src.endsWith(source)) {
      if (!this.settings.muted && this.music.paused && !this.pausedByApp) {
        void this.music.play().catch(() => undefined);
      }
      return;
    }

    const previous = this.music;
    const next = new Audio(source);
    next.loop = true;
    next.preload = 'none';
    next.volume = 0;
    this.music = next;

    void next.play().then(() => {
      if (this.music !== next) {
        next.pause();
        return;
      }
      this.fadeVolume(next, this.settings.muted ? 0 : this.settings.musicVolume, 420);
      if (previous) {
        this.fadeVolume(previous, 0, 320, () => {
          previous.pause();
          previous.currentTime = 0;
        });
      }
    }).catch(() => {
      if (this.music === next) this.music = previous;
    });
  }

  stopMusic(): void {
    this.currentScene = null;
    this.sequencer.stop();
    const current = this.music;
    this.music = null;
    if (!current) return;
    this.fadeVolume(current, 0, 260, () => {
      current.pause();
      current.currentTime = 0;
    });
  }

  pause(): void {
    this.pausedByApp = true;
    this.music?.pause();
    this.sequencer.pause();
    if (this.context?.state === 'running') void this.context.suspend();
  }

  resume(): void {
    this.pausedByApp = false;
    if (!this.settings.muted && this.music?.paused) {
      void this.music.play().catch(() => undefined);
    }
    if (this.context?.state === 'suspended') {
      void this.context.resume().then(() => this.resumeScene()).catch(() => undefined);
    } else {
      this.resumeScene();
    }
  }

  private resumeScene(): void {
    if (this.currentScene) {
      const context = this.context ?? this.getContext();
      if (context && this.sequencer.currentScene !== this.currentScene) {
        this.sequencer.play(
          this.currentScene,
          context,
          this.settings.muted ? 0 : this.settings.musicVolume
        );
      } else {
        this.sequencer.resume();
      }
      return;
    }
    this.sequencer.resume();
  }

  play(effect: 'tap' | 'open' | 'blocked' | 'success' | 'save' = 'tap'): void {
    if (this.settings.muted || this.settings.effectsVolume <= 0 || this.pausedByApp) return;
    const context = this.getContext();
    if (!context) return;
    const notes = effect === 'success' ? [523.25, 659.25, 783.99] :
      effect === 'open' ? [392, 587.33] :
      effect === 'blocked' ? [185] :
      effect === 'save' ? [740, 880] : [660];
    const now = context.currentTime;
    notes.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = now + index * 0.075;
      oscillator.type = effect === 'blocked' ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      const peak = (effect === 'blocked' ? 0.035 : 0.022) * this.settings.effectsVolume;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), start + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.2);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.21);
    });
  }

  private getContext(): AudioContext | null {
    try {
      this.context ??= new AudioContext();
      if (this.context.state === 'suspended') {
        void this.context.resume().catch(() => undefined);
      }
      return this.context;
    } catch {
      return null;
    }
  }

  private applyMusicVolume(): void {
    if (this.music) this.music.volume = this.settings.muted ? 0 : this.settings.musicVolume;
  }

  private fadeVolume(
    element: HTMLAudioElement,
    target: number,
    duration: number,
    onComplete?: () => void
  ): void {
    const from = element.volume;
    const start = performance.now();
    const tick = (now: number): void => {
      const progress = Math.min(1, (now - start) / duration);
      element.volume = from + (target - from) * progress;
      if (progress < 1) window.requestAnimationFrame(tick);
      else onComplete?.();
    };
    window.requestAnimationFrame(tick);
  }

  private persist(): void {
    storage.set('audio', this.settings);
  }

  private clamp(value: number): number {
    return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  }
}

export const audio = new AudioManager();