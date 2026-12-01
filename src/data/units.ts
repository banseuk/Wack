export const FUSION = { mageCount: 10, magePower: 3.2, power: 3.2, archerCount: 10 } as const;

export interface ArcherTierStats {
  projectileCount: number;
  damageMultiplier: number;
  intervalMultiplier: number;
  dpsBudgetMultiplier: number;
}

export const ARCHER_TIERS: ArcherTierStats[] = [
  { projectileCount: 1, damageMultiplier: 1, intervalMultiplier: 1, dpsBudgetMultiplier: 1 },
  {
    projectileCount: 3,
    damageMultiplier: 1.25,
    intervalMultiplier: 0.88,
    dpsBudgetMultiplier: 0.72,
  },
  {
    projectileCount: 3,
    damageMultiplier: 1.95,
    intervalMultiplier: 0.78,
    dpsBudgetMultiplier: 0.62,
  },
  { projectileCount: 4, damageMultiplier: 2.7, intervalMultiplier: 0.7, dpsBudgetMultiplier: 0.52 },
];

export function archerTierStats(tier: number): ArcherTierStats {
  return (
    ARCHER_TIERS[tier] ?? {
      projectileCount: 4,
      damageMultiplier: 2.7 * 1.42 ** (tier - 3),
      intervalMultiplier: Math.max(0.58, 0.7 * 0.94 ** (tier - 3)),
      dpsBudgetMultiplier: Math.max(0.28, 0.52 * 0.92 ** (tier - 3)),
    }
  );
}
export const ELEMENTS = {
  fire: {
    name: '불',
    color: 0xf29043,
    skill: '화염 폭발',
    intervalMs: 9000,
    damage: 65,
    radius: 85,
  },
  water: { name: '물', color: 0x409cdb, skill: '해일', intervalMs: 10000, damage: 55, radius: 120 },
  lightning: {
    name: '전기',
    color: 0xe9da55,
    skill: '낙뢰',
    intervalMs: 7000,
    damage: 95,
    radius: 45,
  },
  earth: { name: '땅', color: 0xaf895c, skill: '지진', intervalMs: 11000, damage: 80, radius: 100 },
  ice: {
    name: '얼음',
    color: 0x9ce9ff,
    skill: '빙결 폭풍',
    intervalMs: 12000,
    damage: 28,
    radius: 105,
  },
} as const;
export type Element = keyof typeof ELEMENTS;
export const ELEMENT_IDS = Object.keys(ELEMENTS) as Element[];
/**
 * Mages stand above the archer formation and group by element.
 */
export function magePositions(mages: readonly { element: Element }[]): { x: number; y: number }[] {
  const slots: Partial<Record<Element, number>> = {};
  return mages.map(({ element }) => {
    const slot = slots[element] ?? 0;
    slots[element] = slot + 1;
    const column = ELEMENT_IDS.indexOf(element);
    return { x: 118 + column * 22 + (slot % 2) * 10, y: 190 - slot * 15 };
  });
}

/** Staff orb offset from a mage's feet, where spells are launched. */
export function mageStaffPosition(feet: { x: number; y: number }): { x: number; y: number } {
  return { x: feet.x + 11, y: feet.y - 37 };
}
export const MONSTER_DEPTH = { lanes: 5, spacing: 7, horizontalSpacing: 5 } as const;
