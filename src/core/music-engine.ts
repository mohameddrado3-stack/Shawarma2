export type MusicScene = 'home' | 'art-studio' | 'memory-garden';
export type MusicWave = 'sine' | 'triangle';

export interface MusicPattern {
  bpm: number;
  wave: MusicWave;
  level: number;
  steps: number[][];
}

export const MUSIC_LIBRARY: Record<MusicScene, MusicPattern> = {
  home: {
    bpm: 70, wave: 'sine', level: 0.48,
    steps: [
      [55, 62, 67, 74], [], [58, 65, 70, 77], [],
      [60, 67, 72, 79], [], [58, 65, 70, 77], [],
      [53, 60, 65, 72], [], [55, 62, 67, 74], [],
      [58, 65, 70, 77], [], [60, 67, 72, 79], []
    ]
  },
  'art-studio': {
    bpm: 70, wave: 'sine', level: 0.5,
    steps: [
      [60, 64, 67, 76], [], [64, 67, 72, 79], [],
      [57, 60, 64, 72], [], [55, 59, 62, 71], [],
      [60, 64, 67, 76], [], [64, 67, 72, 79], [],
      [57, 60, 64, 72], [], [55, 59, 62, 71], []
    ]
  },
  'memory-garden': {
    bpm: 78, wave: 'sine', level: 0.52,
    steps: [
      [60, 67, 72, 79], [], [64, 71, 76, 83], [],
      [62, 69, 74, 81], [], [59, 67, 74, 79], [],
      [60, 67, 72, 79], [], [64, 71, 76, 83], [],
      [62, 69, 74, 81], [], [59, 67, 74, 79], []
    ]
  },
};

const midiToFrequency = (note: number): number => 440 * Math.pow(2, (note - 69) / 12);

export class MusicEngine {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private interval: number | null = null;
  private activeScene: MusicScene | null = null;
  private step = 0;
  private volume = 0.48;
  private paused = false;

  play(scene: MusicScene, context: AudioContext, volume: number): void {
    this.volume = this.clamp(volume);
    if (this.activeScene === scene && this.context === context && this.interval !== null) {
      this.applyVolume();
      return;
    }
    this.stop();
    this.activeScene = scene;
    this.context = context;
    this.step = 0;
    this.paused = false;
    this.master = context.createGain();
    this.master.gain.value = 0;
    this.master.connect(context.destination);
    this.applyVolume();
    this.startClock();
  }

  setVolume(volume: number): void {
    this.volume = this.clamp(volume);
    this.applyVolume();
  }

  pause(): void {
    if (this.paused) return;
    this.paused = true;
    this.stopClock();
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(0, this.context.currentTime, 0.08);
    }
  }

  resume(): void {
    if (!this.activeScene || !this.context || !this.paused) return;
    this.paused = false;
    this.applyVolume();
    this.startClock();
  }

  stop(): void {
    this.stopClock();
    const previousMaster = this.master;
    const previousContext = this.context;
    if (previousMaster) {
      try {
        if (previousContext) {
          const now = previousContext.currentTime;
          previousMaster.gain.cancelScheduledValues(now);
          previousMaster.gain.setTargetAtTime(0, now, 0.045);
        }
      } catch {
        // The context may already be closed by the platform.
      }
      window.setTimeout(() => {
        try { previousMaster.disconnect(); } catch { /* Already disconnected. */ }
      }, 240);
    }
    this.master = null;
    this.context = null;
    this.activeScene = null;
    this.step = 0;
    this.paused = false;
  }

  get currentScene(): MusicScene | null {
    return this.activeScene;
  }

  private startClock(): void {
    if (!this.context || !this.activeScene || this.interval !== null) return;
    this.tick();
    const pattern = MUSIC_LIBRARY[this.activeScene];
    const intervalMs = 60_000 / pattern.bpm / 2;
    this.interval = window.setInterval(() => this.tick(), intervalMs);
  }

  private stopClock(): void {
    if (this.interval === null) return;
    window.clearInterval(this.interval);
    this.interval = null;
  }

  private tick(): void {
    if (!this.context || !this.master || !this.activeScene || this.paused) return;
    if (this.context.state !== 'running') return;
    const pattern = MUSIC_LIBRARY[this.activeScene];
    const notes = pattern.steps[this.step % pattern.steps.length] ?? [];
    const duration = 60 / pattern.bpm;
    notes.forEach((midiNote, index) => {
      const frequency = midiToFrequency(midiNote);
      const noteDuration = duration * (index === 0 ? 1.7 : 1.15);
      this.playTone(frequency, noteDuration, pattern.level / (index > 2 ? 2.2 : 1.5), pattern.wave);
    });
    this.step = (this.step + 1) % pattern.steps.length;
  }

  private playTone(frequency: number, duration: number, velocity: number, wave: MusicWave): void {
    const context = this.context;
    const master = this.master;
    if (!context || !master) return;
    const now = context.currentTime + 0.015;
    const oscillator = context.createOscillator();
    const overtone = context.createOscillator();
    const filter = context.createBiquadFilter();
    const envelope = context.createGain();
    const overtoneGain = context.createGain();

    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(frequency, now);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(frequency * 2.01, now);
    overtoneGain.gain.value = wave === 'triangle' ? 0.14 : 0.08;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(wave === 'triangle' ? 2600 : 3800, now);
    envelope.gain.setValueAtTime(0.0001, now);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, velocity * 0.055), now + 0.035);
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0001, velocity * 0.018), now + duration * 0.62);
    envelope.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    oscillator.connect(filter);
    overtone.connect(overtoneGain);
    overtoneGain.connect(filter);
    filter.connect(envelope);
    envelope.connect(master);
    oscillator.start(now);
    overtone.start(now);
    oscillator.stop(now + duration + 0.02);
    overtone.stop(now + duration + 0.02);
    oscillator.onended = () => {
      oscillator.disconnect();
      overtone.disconnect();
      overtoneGain.disconnect();
      filter.disconnect();
      envelope.disconnect();
    };
  }

  private applyVolume(): void {
    if (!this.master || !this.context) return;
    const level = this.paused ? 0 : this.volume;
    this.master.gain.setTargetAtTime(level, this.context.currentTime, 0.1);
  }

  private clamp(value: number): number {
    return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  }
}
