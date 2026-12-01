import { fieldX } from './field';
import { archerTierStats } from './units';

export const BALANCE = {
  fieldWidth: 960,
  fieldHeight: 480,
  castleX: fieldX(3, 960),
  spawnX: fieldX(10, 960) - 24,
  groundY: 364,
  airY: 216,
  initialGold: 120,
  castleHealth: 160,
  castle: { upgradeCost: 100, costGrowth: 1.45, healthPerLevel: 40 },
  archer: {
    initialCount: 3,
    squadSize: 5,
    squadsPerCompany: 5,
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
  },
  mage: {
    initialCount: 0,
    purchaseCost: 115,
    damage: 8,
    skillPower: 0.4,
    damageUpgradeGrowth: 0.11,
    skillUpgradeGrowth: 0.13,
    upgradeCost: 100,
    upgradeGrowth: 1.42,
    radius: 64,
    range: 680,
    attackIntervalMs: 2600,
    projectileSpeed: 330,
  },
  guardian: {
    initialHealth: 110,
    recruitCost: 75,
    damage: 13,
    attackIntervalMs: 820,
    blockX: fieldX(4, 960),
    blockRange: 30,
    knockback: 24,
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
    countPerWave: 2,
    spawnIntervalMs: 900,
    minSpawnIntervalMs: 320,
    speedMultiplier: 1.35,
    speedGrowth: 0.012,
    healthGrowth: 0.05,
    healthExponentialGrowth: 0.012,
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

export function archerPosition(index: number): { x: number; y: number } {
  const squad = Math.floor(index / BALANCE.archer.squadSize);
  const company = Math.floor(squad / BALANCE.archer.squadsPerCompany);
  const row = squad % BALANCE.archer.squadsPerCompany;
  return {
    x:
      fieldX(1.12, BALANCE.fieldWidth) +
      (index % BALANCE.archer.squadSize) * 17 +
      (row % 2 ? 8 : 0) +
      company * 13,
    y: rampartY(row),
  };
}

export function archerBowPosition(index: number): { x: number; y: number } {
  const { x, y } = archerPosition(index);
  return { x: x + 12, y: y - 17 };
}

export function archerAttackInterval(speedLevel: number): number {
  const config = BALANCE.archer;
  return Math.max(
    config.minAttackIntervalMs,
    Math.round(config.attackIntervalMs * config.intervalMultiplierPerUpgrade ** speedLevel),
  );
}

export function archerTierAttackInterval(tier: number, speedLevel: number): number {
  const base = archerAttackInterval(speedLevel);
  return Math.max(
    BALANCE.archer.minAttackIntervalMs,
    Math.round(base * archerTierStats(tier).intervalMultiplier),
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
  return (
    Math.max(BALANCE.wave.minSpawnIntervalMs, BALANCE.wave.spawnIntervalMs - (wave - 1) * 8) /
    BALANCE.wave.countMultiplier
  );
}
