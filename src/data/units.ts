export const FUSION = { archerCount: 10 } as const;

/**
 * 관통 화살 피해: 첫 대상 100%, 이후 대상마다 직전 대비 falloff배(50%).
 * 감쇠 결과가 minDamage보다 작으면 minDamage를 준다. 3차 궁수는 STORM_ARCHER.pierceFalloff를 쓴다.
 */
export const ARCHER_PIERCE = { falloff: 0.5, minDamage: 1 } as const;
export const STRONG_ARCHER = { burstIntervalMs: 60, shotOffsetY: 10 } as const;

/**
 * 3차 궁수(★3, 폭풍 궁수). ★2 fusionCount명 + 공속 MAX + fusionCost 골드로 합성한다.
 * 묶음 발사 대신 streamIntervalMs마다 직선 에너지 화살을 1발씩 끊임없이 쏜다.
 * 합성 비용·발사 간격·관통 수치는 임시 밸런스 값이다(docs/GAME_DESIGN.md).
 */
export const STORM_ARCHER = {
  tier: 2,
  fusionCount: 5,
  fusionCost: 50_000,
  /** 공속 강화 상한(300ms)과 별개인 3차 전용 연속 발사 간격. */
  streamIntervalMs: 100,
  /** 낮은 FPS로 한 틱이 길어져도 발사가 밀리지 않도록 틱당 따라잡는 최대 발수. */
  maxShotsPerStep: 4,
  /** 첫 대상을 포함해 화살 1발이 피해를 주는 최대 몬스터 수. */
  maxTargets: 7,
  /** 관통할 때마다 직전 피해에 곱한다(1명당 35% 감소). */
  pierceFalloff: 0.65,
  projectileSpeed: 900,
  hitRadius: 15,
  /** 관통 수가 가장 많은 직선을 고를 때 검토하는 대상 주변 몬스터 수와 반경(px). */
  aimCandidates: 12,
  aimClusterRadius: 110,
  /** 'arrow' 이벤트(발사음)를 화살 몇 발마다 1번 낼지. 이벤트 버퍼 포화를 막는다. */
  arrowEventEvery: 4,
} as const;

/** 최고 등급. 이보다 높은 등급(구버전 저장)은 복원 시 이 등급으로 맞춘다. */
export const ARCHER_MAX_TIER = STORM_ARCHER.tier;

export interface ArcherTierStats {
  projectileCount: number;
  damageMultiplier: number;
  intervalMultiplier: number;
  /** 화살 하나가 첫 대상 이후 추가로 관통하는 몬스터 수. */
  pierce: number;
  /** 일반 궁수 대비 파워·공속 강화 레벨당 효율. */
  powerEfficiency: number;
  speedEfficiency: number;
}

export const ARCHER_TIERS: readonly ArcherTierStats[] = [
  {
    projectileCount: 1,
    damageMultiplier: 1,
    intervalMultiplier: 1,
    pierce: 0,
    powerEfficiency: 1,
    speedEfficiency: 1,
  },
  {
    projectileCount: 3,
    damageMultiplier: 3,
    intervalMultiplier: 0.88,
    pierce: 3,
    powerEfficiency: 1.5,
    speedEfficiency: 1.4,
  },
  {
    // ★3: 화살 1발당 ★2 화살의 5.33배 피해(16 / 3). 초당 10발 × 7명 관통.
    projectileCount: 1,
    damageMultiplier: 16,
    intervalMultiplier: 1,
    pierce: STORM_ARCHER.maxTargets - 1,
    powerEfficiency: 1.5,
    speedEfficiency: 1.4,
  },
];

export function archerTierStats(tier: number): ArcherTierStats {
  return ARCHER_TIERS[Math.max(0, Math.min(ARCHER_MAX_TIER, tier))]!;
}

/** 등급 1명이 소비한 기본 궁수 수. 저장 검증에서 누적 증원 수와 맞춘다. */
export function archerTierRecruits(tier: number): number {
  if (tier <= 0) return 1;
  if (tier === 1) return FUSION.archerCount;
  return FUSION.archerCount * STORM_ARCHER.fusionCount;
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
  return formationSlot(ELEMENT_IDS.indexOf(element), slot);
}

/** 조합 마법사는 5속성 블록 바로 오른쪽 블록에 선다. */
export function hybridFormationSlot(slot: number): { x: number; y: number } {
  return formationSlot(ELEMENT_IDS.length, slot);
}

function formationSlot(block: number, slot: number): { x: number; y: number } {
  const f = MAGE_FORMATION;
  const place = slot % MAGE_SLOTS_PER_ELEMENT;
  const row = Math.floor(place / f.columns);
  const column = place % f.columns;
  const stagger = row % 2 ? f.columnSpacing / 2 : 0;
  return {
    x: f.originX + block * f.blockSpacing + column * f.columnSpacing + row * f.rowSkew + stagger,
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
