import { FUSION } from '../../data/units';
import type { GameState } from '../state/GameState';

export function fuseArchers(state: GameState): void {
  for (let tier = 0; tier <= Math.max(...state.archerTiers); tier += 1) {
    while (state.archerTiers.filter((value) => value === tier).length >= FUSION.archerCount) {
      const indices = state.archerTiers
        .flatMap((value, index) => (value === tier ? [index] : []))
        .slice(0, FUSION.archerCount);
      const timer = Math.max(...indices.map((index) => state.archerAttackTimersMs[index] ?? 0));
      for (const index of indices.reverse()) {
        state.archerTiers.splice(index, 1);
        state.archerAttackTimersMs.splice(index, 1);
      }
      state.archerTiers.push(tier + 1);
      state.archerAttackTimersMs.push(timer);
      state.message = `궁수 ${FUSION.archerCount}명이 ${tier + 1}강화 궁수로 승급했습니다!`;
    }
  }
  state.archerCount = state.archerTiers.length;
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
