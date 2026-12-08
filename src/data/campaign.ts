/** 캠페인과 중장갑 보스의 조정 가능한 성장 수치. */
export const CAMPAIGN = {
  maxWave: 150,
  damageGrowth: 0.008,
  lateWave: {
    firstWave: 60,
    transitionWaves: 50,
    spawnIntervalMs: 900,
    speedGrowthCapWave: 50,
    healthGrowthAfter: 0.006,
  },
  armoredBoss: {
    firstWave: 110,
    health: 300000,
    healthGrowth: 0.03,
    armor: 350,
    armorPerWave: 6,
    speed: 7,
    finalHealthMultiplier: 1.35,
    finalArmorBonus: 100,
  },
} as const;
export function armoredBossStats(wave: number) {
  const c = CAMPAIGN.armoredBoss;
  const steps = Math.max(0, wave - c.firstWave);
  const final = wave === CAMPAIGN.maxWave;
  return {
    health: Math.round(
      c.health * (1 + c.healthGrowth) ** steps * (final ? c.finalHealthMultiplier : 1),
    ),
    armor: c.armor + steps * c.armorPerWave + (final ? c.finalArmorBonus : 0),
    speed: c.speed,
  };
}
