import type { Element } from '../../data/units';
import type { MonsterSpecies } from '../../data/monsters';
import type { MonsterKind, TargetMode } from '../../data/balance';
import type { BattleReport } from '../systems/battleReport';

export type GamePhase = 'idle' | 'wave' | 'paused';

export interface MonsterState {
  id: number;
  kind: MonsterKind;
  species?: MonsterSpecies;
  isBoss?: boolean;
  /** 10웨이브 단위 강화 단계(색상 표시용). 0단계는 생략. */
  tier?: number;
  /** 받는 피해를 피해×100/(100+방어력)으로 줄인다. */
  armor?: number;
  bossSkillTimerMs?: number;
  behaviorTimerMs?: number;
  warningMs?: number;
  dashRemainingMs?: number;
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
    | 'arrow'
    | 'cast'
    | 'magic'
    | 'skill'
    | 'hit'
    | 'kill'
    | 'gold'
    | 'guard'
    | 'wave'
    | 'castle'
    | 'shadow'
    | 'void';
  x: number;
  y: number;
  value?: number;
  element?: Element;
}

export interface MageState {
  element: Element;
  attackTimerMs: number;
  skillTimerMs: number;
}

/** 5속성 마법사 1세트를 소모해 변신한 공중 유닛. */
export interface ElementalMageState {
  attackTimerMs: number;
}

/** 엘리멘털 마법사의 어둠 구체. 닿은 지점에 블랙홀을 남긴다. */
export interface ShadowOrbState {
  id: number;
  x: number;
  y: number;
  targetId: number;
  impactX: number;
  impactY: number;
  damage: number;
}

/** 블랙홀: 반경 안을 지나는 몬스터에게 tickMs마다 tickDamage를 준다. */
export interface VoidZoneState {
  id: number;
  x: number;
  y: number;
  radius: number;
  remainingMs: number;
  tickTimerMs: number;
  tickDamage: number;
}

/** 공용 대상 캐시. 대상이 유효하면 retargetMs 동안 전수 탐색을 생략한다. */
export interface TargetCache {
  targetId: number | null;
  retargetMs: number;
}

export interface GameState {
  saveStatus?: string;
  battleReport?: BattleReport;
  lastBattleReport?: BattleReport;
  autoWave: boolean;
  archerTiers: number[];
  archersRecruited: number;
  mages: MageState[];
  phase: GamePhase;
  timeScale: 1 | 2 | 3;
  pausedFrom: 'idle' | 'wave';
  clearedWave: number;
  highestClearedWave: number;
  activeWave: number | null;
  gold: number;
  castleHealth: number;
  castleMaxHealth: number;
  castleLevel: number;
  castleDefense: number;
  crossbowChargeMs: number;
  crossbowReady: boolean;
  archerCount: number;
  archerAttackTimersMs: number[];
  archerDamageLevel: number;
  archerSpeedLevel: number;
  mageCount: number;
  /** 누적 마법사 뽑기 횟수. 합체로 명단이 줄어도 뽑기 비용은 이 값으로 계산한다. */
  magesSummoned: number;
  mageDamageLevel: number;
  mageSkillLevel: number;
  elementalMages: ElementalMageState[];
  shadowOrbs: ShadowOrbState[];
  voidZones: VoidZoneState[];
  mageTarget: TargetCache;
  elementalTarget: TargetCache;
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
