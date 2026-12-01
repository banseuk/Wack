import type { Element } from '../../data/units';
import type { MonsterSpecies } from '../../data/monsters';
import type { MonsterKind, TargetMode } from '../../data/balance';

export type GamePhase = 'idle' | 'wave' | 'paused';

export interface MonsterState {
  id: number;
  kind: MonsterKind;
  species?: MonsterSpecies;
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
  element?: Element;
  vx?: number;
  vy?: number;
  impactX?: number;
  impactY?: number;
  /** 강화궁수 화살이 앞으로 더 관통할 수 있는 몬스터 수와 이미 맞힌 몬스터. */
  pierceLeft?: number;
  hitIds?: number[];
}

export interface GameEvent {
  id: number;
  type:
    'arrow' | 'cast' | 'magic' | 'skill' | 'hit' | 'kill' | 'gold' | 'guard' | 'wave' | 'castle';
  x: number;
  y: number;
  value?: number;
  element?: Element;
}

export interface MageState {
  element: Element;
  tier: number;
  attackTimerMs: number;
  skillTimerMs: number;
}

export interface GameState {
  autoWave: boolean;
  archerTiers: number[];
  archersRecruited: number;
  mages: MageState[];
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
  archerSpeedLevel: number;
  mageCount: number;
  /** 누적 마법사 뽑기 횟수. 합체로 명단이 줄어도 뽑기 비용은 이 값으로 계산한다. */
  magesSummoned: number;
  mageDamageLevel: number;
  mageSkillLevel: number;
  guardianSummoned: boolean;
  guardianRegenLevel: number;
  guardianDamageLevel: number;
  guardianDefenseLevel: number;
  guardianRegenTimerMs: number;
  guardianHealth: number;
  guardianMaxHealth: number;
  guardianAttackTimerMs: number;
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
  lastBatchResult?: BatchActionResult;
}

export interface BatchActionResult {
  action: 'archerRecruit' | 'mageSummon' | 'archerDamage' | 'archerSpeed' | 'mageUpgrade';
  requestedCount: number;
  completedCount: number;
  spentGold: number;
  acquiredCount: number;
  promotions: number[];
  message: string;
}
