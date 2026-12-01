import type { GameState } from '../state/GameState';

export type DamageSource = 'archer' | 'mage' | 'elemental' | 'guardian' | 'castle' | 'other';
export interface BattleReport {
  wave: number;
  startedAt: number;
  durationMs: number;
  kills: number;
  leaked: number;
  earnedGold: number;
  castleDamage: number;
  castleHealth: number;
  guardianFell: boolean;
  outcome: 'fighting' | 'victory' | 'defeat';
  damage: Record<DamageSource, number>;
}

export function beginBattleReport(state: GameState, wave: number): void {
  state.battleReport = {
    wave,
    startedAt: state.elapsedMs,
    durationMs: 0,
    kills: 0,
    leaked: 0,
    earnedGold: 0,
    castleDamage: 0,
    castleHealth: state.castleHealth,
    guardianFell: false,
    outcome: 'fighting',
    damage: { archer: 0, mage: 0, elemental: 0, guardian: 0, castle: 0, other: 0 },
  };
}

export function finishBattleReport(
  state: GameState,
  outcome: 'victory' | 'defeat',
  reward = 0,
): void {
  const report = state.battleReport;
  if (!report || report.outcome !== 'fighting') return;
  report.durationMs = state.elapsedMs - report.startedAt;
  report.earnedGold += reward;
  report.castleHealth = state.castleHealth;
  report.outcome = outcome;
  state.lastBattleReport = structuredClone(report);
  state.battleReport = undefined;
}

export function recordCastleDamage(state: GameState, damage: number): void {
  if (state.battleReport) state.battleReport.castleDamage += Math.min(state.castleHealth, damage);
}
