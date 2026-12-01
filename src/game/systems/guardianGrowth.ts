import { BALANCE } from '../../data/balance';
import {
  PROGRESSION,
  guardianDamageAt,
  guardianDefenseAt,
  guardianMaxHealthAt,
  guardianRegenRateAt,
  mitigatedDamage,
  type GuardianUpgrade,
} from '../../data/progression';
import type { GameState } from '../state/GameState';

const fields = {
  regen: 'guardianRegenLevel',
  damage: 'guardianDamageLevel',
  defense: 'guardianDefenseLevel',
} as const;
export const guardianLevel = (state: GameState, kind: GuardianUpgrade): number =>
  state[fields[kind]];
export const guardianLevelMaxed = (state: GameState, kind: GuardianUpgrade): boolean =>
  guardianLevel(state, kind) >= PROGRESSION.guardianMaxLevels[kind];
export const guardianUpgradeCost = (state: GameState, kind: GuardianUpgrade): number =>
  Math.floor(PROGRESSION.upgradeCost * PROGRESSION.upgradeCostGrowth ** guardianLevel(state, kind));

export const guardianAttackDamage = (state: GameState): number =>
  guardianDamageAt(BALANCE.guardian.damage, state.guardianDamageLevel);

export const guardianDamageTaken = (state: GameState, rawDamage: number): number =>
  mitigatedDamage(rawDamage, guardianDefenseAt(state.guardianDefenseLevel));

/** 회복 강화 레벨에서 최대 체력을 다시 계산하고 늘어난 만큼 현재 체력도 채운다. */
export function syncGuardianMaxHealth(state: GameState): void {
  const next = guardianMaxHealthAt(BALANCE.guardian.initialHealth, state.guardianRegenLevel);
  if (state.guardianHealth > 0) state.guardianHealth += next - state.guardianMaxHealth;
  state.guardianMaxHealth = next;
  state.guardianHealth = Math.min(state.guardianHealth, next);
}

export function upgradeGuardian(state: GameState, kind: GuardianUpgrade): boolean {
  const cost = guardianUpgradeCost(state, kind);
  if (
    state.phase === 'paused' ||
    !state.guardianSummoned ||
    guardianLevelMaxed(state, kind) ||
    state.gold < cost
  )
    return false;
  state.gold -= cost;
  state[fields[kind]] += 1;
  if (kind === 'regen') syncGuardianMaxHealth(state);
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
  if (ticks === 0) return;
  const perTick =
    (state.guardianMaxHealth *
      guardianRegenRateAt(state.guardianRegenLevel) *
      PROGRESSION.regenIntervalMs) /
    1000;
  state.guardianHealth = Math.min(state.guardianMaxHealth, state.guardianHealth + ticks * perTick);
}
