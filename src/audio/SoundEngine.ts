import type { GameEvent } from '../game/state/GameState';

export class SoundEngine {
  private context?: AudioContext;
  muted = false;

  unlock(): void {
    if (this.muted) return;
    this.context ??= new AudioContext();
    if (this.context.state === 'suspended') void this.context.resume();
  }

  toggle(): boolean {
    this.muted = !this.muted;
    if (!this.muted) this.unlock();
    return this.muted;
  }

  play(event: GameEvent): void {
    if (this.muted || !this.context) return;
    const presets: Partial<Record<GameEvent['type'], [number, number, OscillatorType, number]>> = {
      arrow: [490, 0.055, 'triangle', 0.027],
      hit: [130, 0.075, 'square', 0.019],
      kill: [90, 0.1, 'sawtooth', 0.032],
      cast: [560, 0.1, 'sine', 0.025],
      magic: [330, 0.22, 'sine', 0.043],
      skill: [240, 0.4, 'triangle', 0.05],
      gold: [740, 0.14, 'sine', 0.035],
      guard: [175, 0.09, 'triangle', 0.03],
      wave: [220, 0.42, 'sawtooth', 0.045],
      castle: [70, 0.22, 'sawtooth', 0.045],
    };
    const preset = presets[event.type];
    if (!preset) return;
    const [frequency, duration, type, volume] = preset;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(50, frequency * 0.55),
      now + duration,
    );
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }
}
