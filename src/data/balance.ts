export const BALANCE = {
  fieldWidth: 960,
  fieldHeight: 480,
  castleX: 152,
  spawnX: 924,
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
    range: 530,
    projectileSpeed: 420,
    purchaseCost: 65,
    purchaseGrowth: 1.25,
    upgradeCost: 90,
    upgradeGrowth: 1.5,
    damagePerUpgrade: 4,
  },
  mage: {
    initialCount: 1,
    maxCount: 3,
    purchaseCost: 115,
    damage: 24,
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
    blockX: 248,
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
  idle: { groupIntervalMs: 8500, groupSize: [2, 3] as const, spawnIntervalMs: 1300 },
  wave: {
    baseCount: 8,
    countPerWave: 2,
    spawnIntervalMs: 900,
    minSpawnIntervalMs: 320,
    speedMultiplier: 1.35,
    speedGrowth: 0.012,
    healthGrowth: 0.085,
    completionGold: 45,
    completionGrowth: 10,
    airFirstWave: 20,
    airRatioAtFirst: 0.02,
    airRatioAtHundred: 0.3,
  },
} as const;

export function archerPosition(index: number): { x: number; y: number } {
  const squad = Math.floor(index / BALANCE.archer.squadSize);
  const company = Math.floor(squad / BALANCE.archer.squadsPerCompany);
  const squadRow = squad % BALANCE.archer.squadsPerCompany;
  return {
    x: 166 + company * 116 + (index % BALANCE.archer.squadSize) * 18 + squadRow * 9,
    y: 338 - squadRow * 26 - (index % BALANCE.archer.squadSize) * 3,
  };
}

export function archerBowPosition(index: number): { x: number; y: number } {
  const { x, y } = archerPosition(index);
  return { x: x + 14, y: y - 19 };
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
  return BALANCE.wave.baseCount + wave * BALANCE.wave.countPerWave;
}

export function waveAirCount(wave: number): number {
  const ratio = airRatioForWave(wave);
  if (ratio === 0) return 0;
  return Math.max(1, Math.round(waveMonsterCount(wave) * ratio));
}

export function waveSpawnInterval(wave: number): number {
  return Math.max(BALANCE.wave.minSpawnIntervalMs, BALANCE.wave.spawnIntervalMs - (wave - 1) * 8);
}
