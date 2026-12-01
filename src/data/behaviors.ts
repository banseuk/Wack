/** 특수 행동의 첫 구현 수치. 최종 밸런스 확정 전까지 조정 가능한 임시값이다. */
export const BEHAVIORS = {
  wolf: { intervalMs: 6000, warningMs: 600, dashMs: 1000, speedMultiplier: 2.2 },
  troll: { intervalMs: 1000, healFraction: 0.01 },
  boss: { warningMs: 1200, damageMultiplier: 1.8 },
} as const;
