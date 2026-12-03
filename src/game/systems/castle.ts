import { BALANCE } from '../../data/balance';
import type { GameState } from '../state/GameState';
export const castleRegenAt = (level: number): number =>
  BALANCE.castle.regenPerSecond + (level - 1) * BALANCE.castle.regenPerLevel;
export const isFinished = (state: GameState): boolean =>
  state.phase === 'victory' || state.phase === 'defeat';
export function regenerateCastle(state: GameState, deltaMs: number): void {
  if ((state.phase !== 'idle' && state.phase !== 'wave') || state.castleHealth <= 0) return;
  state.castleHealth = Math.min(
    state.castleMaxHealth,
    state.castleHealth + (castleRegenAt(state.castleLevel) * deltaMs) / 1000,
  );
}
