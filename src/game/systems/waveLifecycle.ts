import { CAMPAIGN } from '../../data/campaign';
import { waveCompletionReward } from '../../data/balance';
import type { GameState } from '../state/GameState';
import { finishBattleReport } from './battleReport';
import { emitEvent } from './events';

export function completeWave(state: GameState, wave: number): void {
  if (state.phase !== 'wave') return;
  state.clearedWave = Math.max(state.clearedWave, wave);
  state.highestClearedWave = Math.max(state.highestClearedWave, wave);
  state.retryWave = wave;
  const reward = waveCompletionReward(wave);
  finishBattleReport(state, 'victory', reward);
  state.gold += reward;
  state.activeWave = null;
  state.phase = wave >= CAMPAIGN.maxWave ? 'victory' : 'idle';
  if (state.phase === 'victory') state.autoWave = false;
  state.projectiles = [];
  state.slowMotionMs = 0;
  state.hitStopMs = 0;
  state.bossDefeatMs = 0;
  if (state.guardianSummoned && state.guardianHealth <= 0) {
    state.guardianHealth = state.guardianMaxHealth;
    state.guardianRegenTimerMs = 0;
    state.guardianAttackTimerMs = 0;
  }
  state.message = `${wave} 웨이브 완료 · 보상 +${reward}G`;
  emitEvent(state, 'gold', 500, 155, reward);
}

export function failWave(state: GameState): void {
  const failedWave = state.activeWave ?? state.highestClearedWave + 1;
  finishBattleReport(state, 'defeat');
  state.activeWave = null;
  state.phase = 'idle';
  state.retryWave = Math.max(1, failedWave - 1);
  state.castleHealth = state.castleMaxHealth;
  state.waveRemainingToSpawn = 0;
  state.monsters = [];
  state.projectiles = [];
  state.events = [];
  state.slowMotionMs = 0;
  state.hitStopMs = 0;
  state.bossDefeatMs = 0;
  state.challengeFailedMs = 3000;
  state.message = '도전 실패! 다음 도전을 준비합니다.';
}
