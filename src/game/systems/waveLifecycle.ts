import { BALANCE, waveCompletionReward } from '../../data/balance';
import { emitEvent } from './events';
import type { GameState } from '../state/GameState';
import { finishBattleReport } from './battleReport';

export function completeWave(state: GameState, wave: number): void {
  state.clearedWave = wave;
  state.highestClearedWave = Math.max(state.highestClearedWave, wave);
  const reward = waveCompletionReward(wave);
  finishBattleReport(state, 'victory', reward);
  state.gold += reward;
  state.activeWave = null;
  state.phase = 'idle';
  state.projectiles = [];
  state.slowMotionMs = 0;
  state.hitStopMs = 0;
  state.bossDefeatMs = 0;
  state.castleHealth = state.castleMaxHealth;
  if (state.guardianSummoned && state.guardianHealth <= 0) {
    state.guardianHealth = state.guardianMaxHealth;
    state.guardianRegenTimerMs = 0;
    state.guardianAttackTimerMs = 0;
  }
  state.message = `${wave} 웨이브 완료 · 보상 +${reward}G`;
  emitEvent(state, 'gold', 500, 155, reward);
}

export function failWave(state: GameState): void {
  finishBattleReport(state, 'defeat');
  const failedWave = state.activeWave ?? 1;
  const previousWave = Math.max(1, failedWave - 1);
  state.clearedWave = previousWave - 1;
  state.activeWave = null;
  state.phase = 'idle';
  state.waveRemainingToSpawn = 0;
  state.monsters = [];
  state.projectiles = [];
  state.slowMotionMs = 0;
  state.hitStopMs = 0;
  state.bossDefeatMs = 0;
  state.castleHealth = state.castleMaxHealth;
  if (state.guardianSummoned && state.guardianHealth <= 0) {
    state.guardianHealth = state.guardianMaxHealth;
    state.guardianRegenTimerMs = 0;
    state.guardianAttackTimerMs = 0;
  }
  state.message = `성 파괴! ${previousWave} 웨이브로 강등 · 자동 사냥 후 재도전`;
  emitEvent(state, 'castle', BALANCE.castleX, BALANCE.groundY);
}
