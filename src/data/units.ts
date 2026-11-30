export const FUSION = { count: 5, power: 6 } as const;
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
 * Mages stand outside the castle walls, grouped by element: each element owns a column
 * and its mages stack back into the field. Returns feet positions in roster order.
 */
export function magePositions(mages: readonly { element: Element }[]): { x: number; y: number }[] {
  const slots: Partial<Record<Element, number>> = {};
  return mages.map(({ element }) => {
    const slot = slots[element] ?? 0;
    slots[element] = slot + 1;
    const column = ELEMENT_IDS.indexOf(element);
    return { x: 190 + column * 38 + (slot % 2) * 11, y: 408 - slot * 15 };
  });
}

/** Staff orb offset from a mage's feet, where spells are launched. */
export function mageStaffPosition(feet: { x: number; y: number }): { x: number; y: number } {
  return { x: feet.x + 11, y: feet.y - 37 };
}
export const MONSTER_DEPTH = { lanes: 5, spacing: 7, horizontalSpacing: 5 } as const;
