import { CAMPAIGN } from '../../data/campaign';
import { BALANCE, waveCompletionReward } from '../../data/balance';
import { emitEvent } from './events';
import type { GameState } from '../state/GameState';
import { finishBattleReport } from './battleReport';

export function completeWave(state: GameState, wave: number): void {
  if (state.phase !== 'wave') return;
  state.clearedWave = wave;
  state.highestClearedWave = Math.max(state.highestClearedWave, wave);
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
  finishBattleReport(state, 'defeat');
  state.activeWave = null;
  state.phase = 'defeat';
  state.castleHealth = 0;
  state.autoWave = false;
  state.waveRemainingToSpawn = 0;
  state.monsters = [];
  state.projectiles = [];
  state.slowMotionMs = 0;
  state.hitStopMs = 0;
  state.bossDefeatMs = 0;
  state.message = '패배하였습니다';
  emitEvent(state, 'castle', BALANCE.castleX, BALANCE.groundY);
}
