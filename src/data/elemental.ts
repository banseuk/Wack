import { BALANCE } from './balance';
import { ELEMENT_IDS, type Element } from './units';

/**
 * 엘리멘털 마법사: 물·불·얼음·전기·땅 마법사 각 1명을 소모해 수동 변신한다.
 * 평타 어둠 구체는 닿은 몬스터에게 큰 피해를 주고, 그 자리에 블랙홀을 남긴다.
 * 블랙홀 도트 피해는 초당 평타 공격력의 50%다. 수치는 사용자 확정 비율(50%)을 제외하면 임시값이다.
 */
export const ELEMENTAL_MAGE = {
  attackDamage: 150,
  attackIntervalMs: 1400,
  range: 760,
  projectileSpeed: 300,
  /** 어둠 구체가 착탄 지점에서 몬스터와 닿았다고 보는 거리. */
  contactRadius: 24,
  voidRadius: 70,
  voidDurationMs: 3000,
  voidTickMs: 500,
  /** 블랙홀 도트 피해: 초당 평타 공격력 × 0.5. */
  dotRatioPerSecond: 0.5,
  /** 동시에 존재하는 블랙홀 상한. 넘으면 가장 오래된 것부터 사라진다. */
  maxVoidZones: 24,
  /** 하늘 라인에 개별로 그리는 자리 수. 그 이상은 자리를 공유한다. */
  skySlots: 8,
} as const;

/** 변신에 필요한 속성 세트(각 1명). */
export const ELEMENTAL_SET: readonly Element[] = ELEMENT_IDS;

export function elementalAttackDamage(skillLevel: number): number {
  return ELEMENTAL_MAGE.attackDamage * (1 + skillLevel * BALANCE.mage.skillUpgradeGrowth);
}

/** 블랙홀 1틱 피해 = 평타 공격력 × 초당 비율 × 틱 길이(초). */
export function voidTickDamage(attackDamage: number): number {
  return attackDamage * ELEMENTAL_MAGE.dotRatioPerSecond * (ELEMENTAL_MAGE.voidTickMs / 1000);
}

/** 궁수 성벽(1~2)과 성(3) 위쪽 하늘. 두 높이를 번갈아 써서 겹침을 줄인다. */
export function elementalSkyPosition(index: number): { x: number; y: number } {
  const slot = index % ELEMENTAL_MAGE.skySlots;
  return { x: 50 + slot * 24, y: 74 - (slot % 2) * 14 };
}

/** 어둠 구체가 출발하는 손끝 위치. */
export function elementalCastPosition(feet: { x: number; y: number }): { x: number; y: number } {
  return { x: feet.x + 12, y: feet.y - 26 };
}
