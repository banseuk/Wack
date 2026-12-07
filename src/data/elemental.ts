import { BALANCE } from './balance';
import { ELEMENT_IDS, type Element } from './units';

/** 엘리멘털 마법사: 다수의 적에게 즉발 연쇄 광선을 연결한다. */
export const ELEMENTAL_MAGE = {
  attackDamage: 120,
  attackIntervalMs: 1400,
  range: 760,
  maxTargets: 20,
  /** 체인이 다음 대상으로 넘어갈 때마다 피해에 곱하는 값(1%씩 감소, 사용자 확정). */
  chainFalloff: 0.99,
  /** 하늘 라인에 개별로 그리는 자리 수. 그 이상은 자리를 공유한다. */
  skySlots: 8,
} as const;

/** 변신에 필요한 속성 세트(각 1명). */
export const ELEMENTAL_SET: readonly Element[] = ELEMENT_IDS;

export function elementalAttackDamage(skillLevel: number): number {
  return ELEMENTAL_MAGE.attackDamage * (1 + skillLevel * BALANCE.mage.skillUpgradeGrowth);
}

/** 수호기사 머리 위의 안전한 공중 배치. 슬롯을 좌우로 분산해 스프라이트가 겹치지 않는다. */
export function elementalSkyPosition(index: number): { x: number; y: number } {
  const slot = index % ELEMENTAL_MAGE.skySlots;
  const center = BALANCE.guardian.blockX;
  return {
    x: center - 56 + (slot % 5) * 28,
    y: BALANCE.groundY - 88 - Math.floor(slot / 5) * 18,
  };
}
