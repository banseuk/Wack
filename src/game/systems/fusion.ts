import { FUSION } from '../../data/units';
import type { GameState } from '../state/GameState';

/** 같은 등급 10명 이상이 모인 가장 낮은 등급. 승급할 수 없으면 null. */
export function archerPromotionTier(state: GameState): number | null {
  const counts = new Map<number, number>();
  for (const tier of state.archerTiers) counts.set(tier, (counts.get(tier) ?? 0) + 1);
  const ready = [...counts].filter(([, count]) => count >= FUSION.archerCount);
  return ready.length ? Math.min(...ready.map(([tier]) => tier)) : null;
}

/**
 * '궁수 레벨 강화' 1회: 가장 낮은 승급 가능 등급에서 가장 최근에 들어온 10명을 소모하고,
 * 소모한 궁수 중 가장 앞 슬롯에 상위 궁수 1명을 세운다. 연쇄 승급은 하지 않는다.
 */
export function promoteArchers(state: GameState): boolean {
  const tier = archerPromotionTier(state);
  if (tier === null) {
    state.message = `같은 등급 궁수 ${FUSION.archerCount}명이 모여야 승급할 수 있습니다.`;
    return false;
  }
  const indices = state.archerTiers
    .flatMap((value, index) => (value === tier ? [index] : []))
    .slice(-FUSION.archerCount);
  const timer = Math.max(...indices.map((index) => state.archerAttackTimersMs[index] ?? 0));
  for (const index of [...indices].reverse()) {
    state.archerTiers.splice(index, 1);
    state.archerAttackTimersMs.splice(index, 1);
  }
  const slot = indices[0]!;
  state.archerTiers.splice(slot, 0, tier + 1);
  state.archerAttackTimersMs.splice(slot, 0, timer);
  state.archerCount = state.archerTiers.length;
  state.message = `궁수 ${FUSION.archerCount}명이 ${tier + 1}강화 궁수로 승급했습니다!`;
  return true;
}

export function fuseMages(state: GameState): void {
  let merged = true;
  while (merged) {
    merged = false;
    for (const mage of state.mages) {
      const group = state.mages
        .filter((unit) => unit.element === mage.element && unit.tier === mage.tier)
        .slice(0, FUSION.mageCount);
      if (group.length < FUSION.mageCount) continue;
      state.mages = state.mages.filter((unit) => !group.includes(unit));
      state.mages.push({
        element: mage.element,
        tier: mage.tier + 1,
        attackTimerMs: Math.max(...group.map((unit) => unit.attackTimerMs)),
        skillTimerMs: Math.max(...group.map((unit) => unit.skillTimerMs)),
      });
      state.message = `같은 속성 마법사 ${FUSION.mageCount}명이 ${mage.tier + 1}강화 마법사로 승급했습니다!`;
      merged = true;
      break;
    }
  }
  state.mageCount = state.mages.length;
}
