import { PROGRESSION, type GuardianUpgrade } from '../../data/progression';
import type { GameState } from '../state/GameState';

const fields = {
  regen: 'guardianRegenLevel',
  damage: 'guardianDamageLevel',
  defense: 'guardianDefenseLevel',
} as const;
export const guardianLevel = (state: GameState, kind: GuardianUpgrade): number =>
  state[fields[kind]];
export const guardianUpgradeCost = (state: GameState, kind: GuardianUpgrade): number =>
  Math.floor(PROGRESSION.upgradeCost * PROGRESSION.upgradeCostGrowth ** guardianLevel(state, kind));

export function upgradeGuardian(state: GameState, kind: GuardianUpgrade): boolean {
  const cost = guardianUpgradeCost(state, kind);
  if (
    state.phase === 'paused' ||
    !state.guardianSummoned ||
    guardianLevel(state, kind) >= PROGRESSION.guardianMaxLevel ||
    state.gold < cost
  )
    return false;
  state.gold -= cost;
  state[fields[kind]] += 1;
  state.message = '수호기사 전용 강화 완료';
  return true;
}

export function regenerateGuardian(state: GameState, delta: number): void {
  if (
    !state.guardianSummoned ||
    state.phase === 'paused' ||
    (state.guardianHealth <= 0 && state.activeWave !== null)
  )
    return;
  state.guardianRegenTimerMs += delta;
  const ticks = Math.floor(state.guardianRegenTimerMs / PROGRESSION.regenIntervalMs);
  state.guardianRegenTimerMs %= PROGRESSION.regenIntervalMs;
  state.guardianHealth = Math.min(
    state.guardianMaxHealth,
    state.guardianHealth +
      ticks * (PROGRESSION.regenPerTick + state.guardianRegenLevel * PROGRESSION.regenPerLevel),
  );
}
