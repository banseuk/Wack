import { PROGRESSION } from '../../data/progression';
import type { GameState } from '../state/GameState';

export const currentWave = (state: GameState): number => state.activeWave ?? state.clearedWave + 1;
export const mageUnlocked = (state: GameState): boolean =>
  currentWave(state) >= PROGRESSION.mageWave;
export const guardianUnlocked = (state: GameState): boolean =>
  currentWave(state) >= PROGRESSION.guardianWave;
