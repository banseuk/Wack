import type { Element } from './units';

/**
 * 같은 속성 ★ 합성 (사용자 확정 2026-12-07): 같은 속성·같은 ★ 3명 → ★1 상승, 최대 ★3.
 * power는 ★별 평타·스킬 피해 배율(임시값). 재료 3명보다 조금 강하게 잡았다.
 */
export const MAGE_STAR = {
  mergeCount: 3,
  maxStar: 3,
  power: [1, 3.5, 12] as readonly number[],
} as const;

export function mageStarPower(star = 1): number {
  return MAGE_STAR.power[Math.min(MAGE_STAR.maxStar, Math.max(1, star)) - 1]!;
}

/** ★ 합성 단계의 재료 수(일반 마법사 몇 명분인지). */
export function mageStarRecruits(star = 1): number {
  return MAGE_STAR.mergeCount ** (Math.max(1, star) - 1);
}

export type HybridKind = 'steam' | 'magma' | 'thunderstorm' | 'frostbolt';

export interface HybridSpec {
  name: string;
  recipe: readonly [Element, Element];
  color: number;
  skill: string;
  /** 평타 피해 배율(일반 마법사 평타 기준). */
  attackMultiplier: number;
  intervalMs: number;
  damage: number;
  radius: number;
  /** 스킬에 둔화가 붙는지. */
  slows: boolean;
}

/**
 * 두 속성 조합 마법사(사용자 확정: 몇 종 추가, 표·수치는 임시안).
 * 같은 ★의 두 속성 마법사 1명씩 → 같은 ★의 조합 마법사 1명. 스킬 초당 피해는
 * 재료 두 속성 합보다 약 1.3~1.4배 강하다.
 */
export const HYBRIDS: Record<HybridKind, HybridSpec> = {
  steam: {
    name: '증기',
    recipe: ['fire', 'water'],
    color: 0xe8e2f2,
    skill: '열증기 폭발',
    attackMultiplier: 2.6,
    intervalMs: 9000,
    damage: 160,
    radius: 135,
    slows: false,
  },
  magma: {
    name: '용암',
    recipe: ['fire', 'earth'],
    color: 0xff5a2a,
    skill: '용암 분출',
    attackMultiplier: 2.6,
    intervalMs: 8500,
    damage: 170,
    radius: 110,
    slows: false,
  },
  thunderstorm: {
    name: '뇌우',
    recipe: ['water', 'lightning'],
    color: 0x7f9cff,
    skill: '뇌우 강타',
    attackMultiplier: 2.6,
    intervalMs: 7000,
    damage: 190,
    radius: 90,
    slows: false,
  },
  frostbolt: {
    name: '빙뢰',
    recipe: ['ice', 'lightning'],
    color: 0xb6fff4,
    skill: '빙뢰 낙하',
    attackMultiplier: 2.6,
    intervalMs: 7500,
    damage: 150,
    radius: 95,
    slows: true,
  },
};

export const HYBRID_IDS = Object.keys(HYBRIDS) as HybridKind[];
