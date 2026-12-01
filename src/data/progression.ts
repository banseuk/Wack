export type GuardianUpgrade = 'regen' | 'damage' | 'defense';

/**
 * 해금 웨이브와 수호기사 성장 수치. 기사 강화 레벨은 내부 0부터 저장하고 화면에는 Lv.1부터 표시한다.
 * 회복·공격·방어 공식은 2026-12-01 사용자 초안 수치이며 최종 밸런스는 미확정이다.
 */
export const PROGRESSION = {
  mageWave: 6,
  guardianWave: 10,
  guardianRangeRatio: 2 / 10,
  /** 0.5초 틱마다 초당 회복률의 절반을 회복한다. */
  regenIntervalMs: 500,
  regenRatePerSecond: 0.008,
  regenRatePerLevel: 0.0012,
  maxHealthPerRegenLevel: 0.05,
  damageFlatPerLevel: 15,
  damageGrowthPerLevel: 1.02,
  baseDefense: 10,
  defensePerLevel: 4,
  guardianMaxLevels: { regen: 29, damage: 49, defense: 49 } satisfies Record<
    GuardianUpgrade,
    number
  >,
  upgradeCost: 80,
  upgradeCostGrowth: 1.17,
  skillRadiusPerLevel: 0.03,
  maxRadiusMultiplier: 1.6,
  slowPerLevelMs: 150,
  maxSlowMs: 6000,
} as const;

export const guardianRange = (worldWidth: number): number =>
  worldWidth * PROGRESSION.guardianRangeRatio;

export const guardianMaxHealthAt = (baseHealth: number, regenLevel: number): number =>
  Math.round(baseHealth * (1 + regenLevel * PROGRESSION.maxHealthPerRegenLevel));

export const guardianRegenRateAt = (regenLevel: number): number =>
  PROGRESSION.regenRatePerSecond + regenLevel * PROGRESSION.regenRatePerLevel;

export const guardianDamageAt = (baseDamage: number, damageLevel: number): number =>
  Math.round(
    (baseDamage + damageLevel * PROGRESSION.damageFlatPerLevel) *
      PROGRESSION.damageGrowthPerLevel ** damageLevel,
  );

export const guardianDefenseAt = (defenseLevel: number): number =>
  PROGRESSION.baseDefense + defenseLevel * PROGRESSION.defensePerLevel;

/** 실제 피해 = 원본 피해 × 100 / (100 + 방어력). */
export const mitigatedDamage = (rawDamage: number, defense: number): number =>
  (rawDamage * 100) / (100 + defense);
