import { CAMPAIGN } from './campaign';
import { fieldX } from './field';
import { STORM_ARCHER, archerTierStats } from './units';

export const BALANCE = {
  fieldWidth: 960,
  fieldHeight: 480,
  castleX: fieldX(3, 960),
  spawnX: fieldX(10, 960) - 24,
  groundY: 364,
  airY: 216,
  initialGold: 120,
  /** 처치·웨이브 완료 골드 공통 하향 배율(사양 45~65%의 중앙값, 임시). */
  goldRewardMultiplier: 0.55,
  castleHealth: 1000,
  /** 넉백된 몬스터가 다시 넉백되지 않는 게임 시간(궁수·기사·석궁 공통). */
  knockbackImmunityMs: 3000,
  castle: {
    upgradeCost: 100,
    costGrowth: 1.45,
    healthPerLevel: 120,
    regenPerSecond: 1,
    regenPerLevel: 0.15,
    defensePerLevel: 4,
    modernLevel: 10,
    /** 성 외형 티어의 시작 레벨. 레벨이 최대치를 넘어도 마지막 티어를 유지한다. */
    appearanceLevels: [1, 2, 4, 6, 8, 9, 10],
  },
  crossbow: {
    unlockLevel: 10,
    chargeMs: 8000,
    damage: 180,
    splashRadius: 78,
    knockback: 42,
    bossKnockbackMultiplier: 0.2,
  },
  archer: {
    initialCount: 3,
    squadSize: 5,
    squadsPerCompany: 5,
    /** 성벽에 나란히 서는 중대 수. 이 인원(5×5×4=100)을 넘으면 배치 슬롯을 순환한다. */
    companiesPerWall: 4,
    baseDamage: 14,
    attackIntervalMs: 1100,
    range: 680,
    projectileSpeed: 420,
    purchaseCost: 65,
    purchaseGrowth: 1.12,
    upgradeCost: 90,
    upgradeGrowth: 1.5,
    damagePerUpgrade: 4,
    speedUpgradeCost: 80,
    speedUpgradeGrowth: 1.55,
    intervalMultiplierPerUpgrade: 0.88,
    minAttackIntervalMs: 300,
    knockbackUnlockWave: 30,
    knockbackUpgradeCost: 15000,
    knockbackChancePerLevel: 0.02,
    knockbackMaxLevel: 5,
    knockback: 28,
    knockbackMs: 240,
    knockbackBossMultiplier: 0.35,
  },
  mage: {
    initialCount: 0,
    /** 마법사 뽑기 비용은 누적 횟수와 관계없이 5000G로 고정. */
    purchaseCost: 5000,
    purchaseStep: 0,
    damage: 4.8,
    skillPower: 0.32,
    damageUpgradeGrowth: 0.11,
    skillUpgradeGrowth: 0.2,
    /** 마법사 1회 강화: 첫 강화 2500G, 이후 레벨마다 ×1.2(점진 상승률은 임시값). */
    upgradeCost: 2500,
    upgradeGrowth: 1.2,
    radius: 64,
    range: 680,
    attackIntervalMs: 1540,
    projectileSpeed: 330,
    /** 마법사 공용 대상 캐시를 다시 탐색하는 게임 시간 간격. */
    retargetMs: 200,
  },
  guardian: {
    initialHealth: 1200,
    recruitCost: 5000,
    damage: 85,
    attackIntervalMs: 1111,
    blockX: fieldX(4, 960),
    blockRange: 30,
    knockback: 24,
    knockbackMs: 260,
    bossKnockbackMultiplier: 0.35,
    maxTargets: 10,
    enemyAttackIntervalMs: 1250,
  },
  frost: {
    damage: 28,
    radius: 105,
    slowMs: 3500,
    cooldownMs: 12000,
  },
  monster: {
    ground: { health: 38, speed: 36, damage: 12, gold: 9 },
    air: { health: 29, speed: 54, damage: 10, gold: 12 },
  },
  monsterCastleAttack: {
    /** 초당 0.5회. 첫 타격은 성 도달 순간에 적용한다. */
    intervalMs: 2000,
    motionMs: 260,
    baseDamage: 2,
    damageGrowthPerWave: 0.04,
    damageMultiplier: 0.75,
  },
  boss: {
    healthMultiplier: 36,
    armorMultiplier: 1.5,
    speedMultiplier: 0.42,
    damageMultiplier: 2.4,
    goldMultiplier: 12,
    skillIntervalMs: 6500,
    skillDamage: 55,
    skillRange: 720,
    /** 강공격 피해는 10웨이브 기준으로 웨이브마다 이 비율만큼 늘어난다(임시값). */
    skillDamageGrowthPerWave: 0.05,
    /** 투사체 비행 속도(px/s)와 비행 시간 범위. 피해는 성에 닿는 순간 들어간다. */
    shotSpeed: 520,
    shotMinFlightMs: 450,
    shotMaxFlightMs: 1400,
    /** 보스 그림은 같은 종의 일반 몬스터 그림을 이 배율로 키워 쓴다. */
    displayScale: 1.5,
  },
  idle: {
    groupIntervalMs: 4200,
    groupSize: [4, 6] as const,
    spawnIntervalMs: 600,
    maxActiveMonsters: 24,
    goldMultiplier: 0.8,
  },
  wave: {
    countMultiplier: 4,
    maxActiveMonsters: 96,
    baseCount: 8,
    countPerWave: 1,
    spawnIntervalMs: 900,
    minSpawnIntervalMs: 320,
    speedMultiplier: 1.35,
    speedGrowth: 0.012,
    healthGrowth: 0.08,
    healthExponentialGrowth: 0.015,
    completionGold: 50,
    completionGrowth: 18,
    airFirstWave: 20,
    airRatioAtFirst: 0.02,
    airRatioAtHundred: 0.3,
  },
} as const;

/** Rows of archers stand on stepped castle ramparts; row 0 is the lowest, front rampart. */
export const RAMPART = {
  rows: 5,
  baseY: 304,
  rowSpacing: 36,
  columnSpacing: 26,
  left: 22,
} as const;

export function rampartY(row: number): number {
  return RAMPART.baseY - row * RAMPART.rowSpacing;
}

/** 화면에 개별로 그리는 궁수 수이자 성벽 배치 슬롯 수. 전투 계산은 인원 전체가 한다. */
export const ARCHER_WALL_SLOTS =
  BALANCE.archer.squadSize * BALANCE.archer.squadsPerCompany * BALANCE.archer.companiesPerWall;

/** 궁수 수에 상한이 없으므로 슬롯을 넘는 궁수는 같은 슬롯을 공유해 성벽 밖으로 밀리지 않는다. */
export function archerPosition(index: number): { x: number; y: number } {
  const slot = index % ARCHER_WALL_SLOTS;
  const squad = Math.floor(slot / BALANCE.archer.squadSize);
  const company = Math.floor(squad / BALANCE.archer.squadsPerCompany);
  const row = squad % BALANCE.archer.squadsPerCompany;
  return {
    x:
      fieldX(1.12, BALANCE.fieldWidth) +
      (slot % BALANCE.archer.squadSize) * 17 +
      (row % 2 ? 8 : 0) +
      company * 13,
    y: rampartY(row),
  };
}

export function archerBowPosition(index: number): { x: number; y: number } {
  const { x, y } = archerPosition(index);
  return { x: x + 12, y: y - 17 };
}

/** 공속 강화 1레벨의 간격 감소율(12%)에 효율을 곱한다. 효율 1.4면 레벨당 16.8% 감소. */
export function archerAttackInterval(speedLevel: number, efficiency = 1): number {
  const config = BALANCE.archer;
  const perLevel = 1 - (1 - config.intervalMultiplierPerUpgrade) * efficiency;
  return Math.max(
    config.minAttackIntervalMs,
    Math.round(config.attackIntervalMs * perLevel ** speedLevel),
  );
}

/** 공속 강화 상한(초당 공격 횟수). 최저 간격 300ms = 초당 3.33회. */
export const ARCHER_MAX_ATTACKS_PER_SECOND = 1000 / BALANCE.archer.minAttackIntervalMs;

/** 화면 표시용 초당 공격 횟수(소수 둘째 자리 내림). 실제 간격과 같은 값에서 계산한다. */
export function archerAttacksPerSecond(speedLevel: number): number {
  return Math.floor((1000 / archerAttackInterval(speedLevel)) * 100) / 100;
}

/** 기본 궁수(가장 느린 등급)가 최저 간격에 닿으면 모든 등급이 최저 간격이므로 공속 강화가 끝난다. */
export function archerSpeedMaxed(speedLevel: number): boolean {
  return archerAttackInterval(speedLevel) <= BALANCE.archer.minAttackIntervalMs;
}

/** 실제 발사 간격. 3차 궁수는 공속 레벨과 무관한 전용 연속 발사 간격을 쓴다. */
export function archerTierAttackInterval(tier: number, speedLevel: number): number {
  if (tier >= STORM_ARCHER.tier) return STORM_ARCHER.streamIntervalMs;
  const stats = archerTierStats(tier);
  const base = archerAttackInterval(speedLevel, stats.speedEfficiency);
  return Math.max(BALANCE.archer.minAttackIntervalMs, Math.round(base * stats.intervalMultiplier));
}

/** 강화궁수는 파워 강화 1레벨당 상승폭에 효율 배율을 곱한다. */
export function archerTierDamage(tier: number, damageLevel: number): number {
  const stats = archerTierStats(tier);
  const config = BALANCE.archer;
  return (
    (config.baseDamage + damageLevel * config.damagePerUpgrade * stats.powerEfficiency) *
    stats.damageMultiplier
  );
}

export function archerKnockbackChance(level: number): number {
  return (
    Math.round(
      Math.min(
        BALANCE.archer.knockbackMaxLevel * BALANCE.archer.knockbackChancePerLevel,
        Math.max(0, level) * BALANCE.archer.knockbackChancePerLevel,
      ) * 100,
    ) / 100
  );
}

export function waveCompletionReward(wave: number): number {
  const config = BALANCE.wave;
  return Math.round(
    (config.completionGold + wave * config.completionGrowth) * BALANCE.goldRewardMultiplier,
  );
}

export type MonsterKind = 'ground' | 'air';
export type TargetMode = 'nearest' | 'zone';

export function airRatioForWave(wave: number): number {
  const config = BALANCE.wave;
  if (wave < config.airFirstWave) return 0;
  if (wave <= 100) {
    return (
      config.airRatioAtFirst +
      ((wave - config.airFirstWave) / (100 - config.airFirstWave)) *
        (config.airRatioAtHundred - config.airRatioAtFirst)
    );
  }
  return 0.3 + 0.2 * (1 - Math.exp(-(wave - 100) / 60));
}

export function waveMonsterCount(wave: number): number {
  return (BALANCE.wave.baseCount + wave * BALANCE.wave.countPerWave) * BALANCE.wave.countMultiplier;
}

export function waveAirCount(wave: number): number {
  const ratio = airRatioForWave(wave);
  if (ratio === 0) return 0;
  return Math.max(1, Math.round(waveMonsterCount(wave) * ratio));
}

export function waveSpawnInterval(wave: number): number {
  const late = CAMPAIGN.lateWave;
  if (wave > late.firstWave) {
    const progress = Math.min(1, (wave - late.firstWave) / late.transitionWaves);
    return waveSpawnInterval(late.firstWave) * (1 - progress) + late.spawnIntervalMs * progress;
  }
  return (
    Math.max(BALANCE.wave.minSpawnIntervalMs, BALANCE.wave.spawnIntervalMs - (wave - 1) * 8) /
    BALANCE.wave.countMultiplier
  );
}
