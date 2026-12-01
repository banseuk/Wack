export const PROGRESSION = {
  mageWave: 6,
  guardianWave: 10,
  guardianRangeRatio: 2 / 10,
  regenIntervalMs: 1000,
  regenPerTick: 1,
  regenPerLevel: 1,
  guardianDamagePerLevel: 4,
  defensePerLevel: 0.04,
  guardianMaxLevel: 10,
  upgradeCost: 80,
  upgradeCostGrowth: 1.4,
  skillRadiusPerLevel: 0.03,
  maxRadiusMultiplier: 1.6,
  slowPerLevelMs: 150,
  maxSlowMs: 6000,
} as const;

export type GuardianUpgrade = 'regen' | 'damage' | 'defense';
export const guardianRange = (worldWidth: number): number =>
  worldWidth * PROGRESSION.guardianRangeRatio;
