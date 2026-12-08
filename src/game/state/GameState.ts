import type { Element } from '../../data/units';
import type { HybridKind } from '../../data/mageFusion';
import type { MonsterSpecies } from '../../data/monsters';
import type { MonsterKind, TargetMode } from '../../data/balance';
import type { BattleReport } from '../systems/battleReport';

export type GamePhase = 'idle' | 'wave' | 'paused' | 'victory';
export type AutoWaveMode = 'advance' | 'repeat';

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
  /** 성 도달 보고를 마쳤으며 근접공격 주기를 진행 중이다. */
  reachedCastle?: boolean;
  slowMs?: number;
  freezeMs?: number;
  knockbackMs?: number;
  /** 남은 넉백 면역 시간. 0보다 크면 넉백을 받지 않는다. */
  knockbackImmuneMs?: number;
  hitFlashMs?: number;
  stuckArrows?: number;
  deathMs?: number;
}

/** 보스 강공격 투사체. 발사 시 정한 피해가 성에 닿는 순간 들어간다. */
export interface BossShotState {
  id: number;
  fromX: number;
  fromY: number;
  elapsedMs: number;
  flightMs: number;
  damage: number;
}

export interface ProjectileState {
  id: number;
  x: number;
  y: number;
  targetId: number;
  damage: number;
  speed: number;
  /** storm: 3차 궁수의 중력 없는 직선 관통 에너지 화살. */
  kind?: 'arrow' | 'storm' | 'fireball' | 'tornado';
  element?: Element;
  vx?: number;
  vy?: number;
  impactX?: number;
  impactY?: number;
  magmaPool?: boolean;
  frostPillar?: boolean;
  /** 강화궁수 화살이 앞으로 더 관통할 수 있는 몬스터 수와 이미 맞힌 몬스터. */
  pierceLeft?: number;
  hitIds?: number[];
  /** 궁수 넉백 강화가 적용된 화살의 적중 확률. */
  knockbackChance?: number;
  /** 화면에 나타나기 전 남은 발사 대기 시간. */
  launchDelayMs?: number;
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
    | 'slam'
    | 'wave'
    | 'castle'
    | 'chain'
    | 'boss'
    | 'fusion';
  x: number;
  y: number;
  value?: number;
  element?: Element;
  points?: { x: number; y: number }[];
  isBossWave?: boolean;
  /** storm: 3차 궁수 화살의 관통 타격(섬광 연출용). */
  style?: 'storm';
}

export interface MageState {
  element: Element;
  attackTimerMs: number;
  skillTimerMs: number;
  /** ★ 단계(같은 속성 3명 합성). 생략하면 ★1. */
  star?: number;
}

/** 고유 스킬을 가진 확장 속성 마법사. */
export interface HybridMageState {
  kind: HybridKind;
  star: number;
  attackTimerMs: number;
  skillTimerMs: number;
  health?: number;
  /** 이 개체에 투입된 뽑기 수. 구버전 저장에는 없으며 복원 시 기존 조합 비용을 적용한다. */
  recruits?: number;
}

export interface MagmaPoolState {
  x: number;
  y: number;
  remainingMs: number;
  tickTimerMs: number;
  damage: number;
}

/** 일반 5종·조합 4종 마법사 1세트를 소모해 변신한 공중 유닛. */
export interface ElementalMageState {
  attackTimerMs: number;
  /** 재료 9명의 ★ 배율 평균. 생략하면 1. */
  power?: number;
  /** 재료가 대표하는 ★1 마법사 수. 구버전 저장에서는 5일 수 있다. */
  recruits?: number;
  /** 짧은 시전 자세를 위한 런타임 타이머. 저장하지 않아도 재계산 가능하다. */
  attackMotionMs?: number;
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
  /** 자동 도전 방식. advance: 다음 웨이브 전진(실패 시 자동 중지), repeat: 재도전 대상 반복. */
  autoWaveMode: AutoWaveMode;
  archerTiers: number[];
  archersRecruited: number;
  mages: MageState[];
  phase: GamePhase;
  timeScale: 1 | 2 | 3;
  pausedFrom: 'idle' | 'wave';
  clearedWave: number;
  highestClearedWave: number;
  /** 자동·수동 반복 도전의 대상 웨이브. */
  retryWave: number;
  /** 전장 중앙의 도전 실패 안내 타이머(실제 경과 시간). */
  challengeFailedMs: number;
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
  archerKnockbackLevel: number;
  mageCount: number;
  /** 누적 마법사 뽑기 횟수. 합체로 명단이 줄어도 뽑기 비용은 이 값으로 계산한다. */
  magesSummoned: number;
  mageDamageLevel: number;
  mageSkillLevel: number;
  elementalMages: ElementalMageState[];
  hybridMages: HybridMageState[];
  magmaPools: MagmaPoolState[];
  mageTarget: TargetCache;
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
  /** 실제 시간 기준의 보스 처치 연출 상태. 저장하지 않는 런타임 필드. */
  slowMotionMs: number;
  hitStopMs: number;
  bossDefeatMs: number;
  events: GameEvent[];
  nextEventId: number;
  targetMode: TargetMode;
  targetZone: { start: number; end: number };
  monsters: MonsterState[];
  projectiles: ProjectileState[];
  bossShots: BossShotState[];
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
