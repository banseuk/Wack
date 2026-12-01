export const FUSION = { archerCount: 10 } as const;

/**
 * 관통 화살 피해: 첫 대상 100%, 이후 대상마다 직전 대비 falloff배(50%).
 * 감쇠 결과가 minDamage보다 작으면 minDamage를 준다.
 */
export const ARCHER_PIERCE = { falloff: 0.5, minDamage: 1 } as const;

export interface ArcherTierStats {
  projectileCount: number;
  damageMultiplier: number;
  intervalMultiplier: number;
  dpsBudgetMultiplier: number;
  /** 화살 하나가 첫 대상 이후 추가로 관통하는 몬스터 수. */
  pierce: number;
  /** 일반 궁수 대비 파워·공속 강화 레벨당 효율. */
  powerEfficiency: number;
  speedEfficiency: number;
}

const BASIC = { pierce: 0, powerEfficiency: 1, speedEfficiency: 1 } as const;
const UPGRADED = { pierce: 3, powerEfficiency: 1.5, speedEfficiency: 1.4 } as const;

export const ARCHER_TIERS: ArcherTierStats[] = [
  {
    projectileCount: 1,
    damageMultiplier: 1,
    intervalMultiplier: 1,
    dpsBudgetMultiplier: 1,
    ...BASIC,
  },
  {
    projectileCount: 3,
    damageMultiplier: 1.25,
    intervalMultiplier: 0.88,
    dpsBudgetMultiplier: 0.72,
    ...UPGRADED,
  },
  {
    projectileCount: 3,
    damageMultiplier: 1.95,
    intervalMultiplier: 0.78,
    dpsBudgetMultiplier: 0.62,
    ...UPGRADED,
  },
  {
    projectileCount: 4,
    damageMultiplier: 2.7,
    intervalMultiplier: 0.7,
    dpsBudgetMultiplier: 0.52,
    ...UPGRADED,
  },
];

export function archerTierStats(tier: number): ArcherTierStats {
  return (
    ARCHER_TIERS[tier] ?? {
      projectileCount: 4,
      damageMultiplier: 2.7 * 1.42 ** (tier - 3),
      intervalMultiplier: Math.max(0.58, 0.7 * 0.94 ** (tier - 3)),
      dpsBudgetMultiplier: Math.max(0.28, 0.52 * 0.92 ** (tier - 3)),
      ...UPGRADED,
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
 * 조감도 마법사 대형. 속성마다 한 블록을 쓰고, 블록 안에서 앞줄부터 columns명씩 채운 뒤
 * 뒷줄로 물러난다. 뒷줄은 rowDepth만큼 위(화면 안쪽), rowSkew만큼 오른쪽으로 비껴 서고
 * 홀수 줄은 반 칸 엇갈려 앞사람과 겹치지 않는다. 블록 정원(columns × depthRows)을 넘는 인원은
 * 같은 자리를 공유하며(overflow) 전투에는 그대로 참여한다.
 */
export const MAGE_FORMATION = {
  originX: 68,
  originY: 196,
  blockSpacing: 27,
  columns: 3,
  columnSpacing: 9,
  depthRows: 5,
  rowDepth: 11,
  rowSkew: 2,
} as const;

export const MAGE_SLOTS_PER_ELEMENT = MAGE_FORMATION.columns * MAGE_FORMATION.depthRows;

export interface MagePosition {
  x: number;
  y: number;
  /** 블록 정원을 넘어 앞선 마법사와 자리를 공유하는지 여부(화면에는 한 번만 그린다). */
  overflow: boolean;
}

export function mageFormationSlot(element: Element, slot: number): { x: number; y: number } {
  const f = MAGE_FORMATION;
  const place = slot % MAGE_SLOTS_PER_ELEMENT;
  const row = Math.floor(place / f.columns);
  const column = place % f.columns;
  const stagger = row % 2 ? f.columnSpacing / 2 : 0;
  return {
    x:
      f.originX +
      ELEMENT_IDS.indexOf(element) * f.blockSpacing +
      column * f.columnSpacing +
      row * f.rowSkew +
      stagger,
    y: f.originY - row * f.rowDepth + (column % 2) * 2,
  };
}

/** 명단 순서대로 각 마법사의 발 위치. 같은 속성은 같은 블록에 모인다. */
export function magePositions(mages: readonly { element: Element }[]): MagePosition[] {
  const slots: Partial<Record<Element, number>> = {};
  return mages.map(({ element }) => {
    const slot = slots[element] ?? 0;
    slots[element] = slot + 1;
    return { ...mageFormationSlot(element, slot), overflow: slot >= MAGE_SLOTS_PER_ELEMENT };
  });
}

/** Staff orb offset from a mage's feet, where spells are launched. */
export function mageStaffPosition(feet: { x: number; y: number }): { x: number; y: number } {
  return { x: feet.x + 11, y: feet.y - 37 };
}
export const MONSTER_DEPTH = { lanes: 5, spacing: 7, horizontalSpacing: 5 } as const;
