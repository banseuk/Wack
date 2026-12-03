import type { GameEvent } from '../game/state/GameState';

/** 같은 종류 효과음의 최소 간격(초)과 동시 재생 상한. 마법사가 많아도 오실레이터가 폭증하지 않는다. */
export const SOUND_LIMITS = { minGapSeconds: 0.04, maxVoices: 16 } as const;

export class SoundEngine {
  private context?: AudioContext;
  private lastPlayed = new Map<GameEvent['type'], number>();
  private voices = 0;
  muted = false;

  constructor() {
    try {
      this.muted = window.localStorage.getItem('castle-defense.muted') === 'true';
    } catch {
      /* 저장 불가 환경에서도 소리는 동작한다. */
    }
  }

  unlock(): void {
    if (this.muted) return;
    this.context ??= new AudioContext();
    if (this.context.state === 'suspended') void this.context.resume();
  }

  toggle(): boolean {
    this.muted = !this.muted;
    try {
      window.localStorage.setItem('castle-defense.muted', String(this.muted));
    } catch {
      /* 음소거는 현재 세션에 적용한다. */
    }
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
      slam: [105, 0.18, 'sawtooth', 0.05],
      wave: [220, 0.42, 'sawtooth', 0.045],
      castle: [70, 0.22, 'sawtooth', 0.045],
      chain: [680, 0.16, 'square', 0.035],
      boss: [78, 0.5, 'sawtooth', 0.06],
      fusion: [620, 0.6, 'triangle', 0.05],
    };
    const preset = presets[event.type];
    if (!preset) return;
    const now = this.context.currentTime;
    const last = this.lastPlayed.get(event.type) ?? -Infinity;
    if (now - last < SOUND_LIMITS.minGapSeconds || this.voices >= SOUND_LIMITS.maxVoices) return;
    this.lastPlayed.set(event.type, now);
    this.voices += 1;
    const [frequency, duration, type, volume] = preset;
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
    oscillator.onended = () => {
      this.voices -= 1;
    };
    oscillator.start(now);
    oscillator.stop(now + duration);
  }
}
