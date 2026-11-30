import type { MonsterKind, TargetMode } from '../../data/balance';

export type GamePhase = 'idle' | 'wave' | 'paused';

export interface MonsterState {
  id: number;
  kind: MonsterKind;
  x: number;
  y: number;
  health: number;
  maxHealth: number;
  speed: number;
  damage: number;
  gold: number;
  attackTimerMs?: number;
  slowMs?: number;
  hitFlashMs?: number;
  stuckArrows?: number;
}

export interface ProjectileState {
  id: number;
  x: number;
  y: number;
  targetId: number;
  damage: number;
  speed: number;
  kind?: 'arrow' | 'fireball';
  vx?: number;
  vy?: number;
  impactX?: number;
  impactY?: number;
}

export interface GameEvent {
  id: number;
  type: 'arrow' | 'magic' | 'hit' | 'kill' | 'gold' | 'guard' | 'frost' | 'wave' | 'castle';
  x: number;
  y: number;
  value?: number;
}

export interface GameState {
  phase: GamePhase;
  timeScale: 1 | 2;
  pausedFrom: 'idle' | 'wave';
  clearedWave: number;
  activeWave: number | null;
  gold: number;
  castleHealth: number;
  castleMaxHealth: number;
  castleLevel: number;
  archerCount: number;
  archerAttackTimersMs: number[];
  archerDamageLevel: number;
  mageCount: number;
  guardianHealth: number;
  guardianMaxHealth: number;
  guardianAttackTimerMs: number;
  mageAttackTimerMs: number;
  frostCooldownMs: number;
  waveTotal: number;
  waveDefeated: number;
  elapsedMs: number;
  events: GameEvent[];
  nextEventId: number;
  targetMode: TargetMode;
  targetZone: { start: number; end: number };
  monsters: MonsterState[];
  projectiles: ProjectileState[];
  waveRemainingToSpawn: number;
  message: string;
}
