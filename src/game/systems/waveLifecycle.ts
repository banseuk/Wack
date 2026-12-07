import { CAMPAIGN } from '../../data/campaign';
import { waveCompletionReward } from '../../data/balance';
import type { GameState } from '../state/GameState';
import { finishBattleReport } from './battleReport';
import { emitEvent } from './events';
import { HYBRID_ATTACK, mageStarPower } from '../../data/mageFusion';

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
  state.magmaPools = [];
  for (const mage of state.hybridMages)
    if (mage.kind === 'thunderstorm')
      mage.health = HYBRID_ATTACK.crystal.maxHealth * mageStarPower(mage.star);
  state.bossShots = [];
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

/** 자동 도전이 다음에 시작할 웨이브. 전진은 최고 기록 + 1, 반복은 재도전 대상(없으면 최고 기록). */
export function nextAutoWave(state: GameState): number {
  const highest = Math.max(state.highestClearedWave, state.clearedWave);
  if (state.autoWaveMode === 'advance') return highest + 1;
  return state.retryWave || Math.max(1, highest);
}

/** 실패한 웨이브보다 한 단계 낮은 재도전 대상. 1웨이브 실패는 1웨이브를 유지한다. */
export function retryWaveAfterFailure(failedWave: number): number {
  return Math.max(1, failedWave - 1);
}

/**
 * 도전 실패: 재도전 대상을 한 단계 낮춘다. 자동 전진 중이었다면 자동 도전을 끄고 자동 사냥으로
 * 돌아가며, 자동 반복 중이면 낮아진 대상을 계속 반복한다.
 */
export function failWave(state: GameState): void {
  const failedWave = state.activeWave ?? state.highestClearedWave + 1;
  finishBattleReport(state, 'defeat');
  state.activeWave = null;
  state.phase = 'idle';
  state.retryWave = retryWaveAfterFailure(failedWave);
  const stopAdvance = state.autoWave && state.autoWaveMode === 'advance';
  if (stopAdvance) state.autoWave = false;
  state.castleHealth = state.castleMaxHealth;
  state.waveRemainingToSpawn = 0;
  state.monsters = [];
  state.projectiles = [];
  state.magmaPools = [];
  for (const mage of state.hybridMages)
    if (mage.kind === 'thunderstorm')
      mage.health = HYBRID_ATTACK.crystal.maxHealth * mageStarPower(mage.star);
  state.bossShots = [];
  state.events = [];
  state.slowMotionMs = 0;
  state.hitStopMs = 0;
  state.bossDefeatMs = 0;
  state.challengeFailedMs = 3000;
  state.message = stopAdvance
    ? `도전 실패! 자동 전진을 멈추고 자동 사냥으로 돌아갑니다. 재도전 대상 ${state.retryWave} 웨이브`
    : `도전 실패! ${state.retryWave} 웨이브부터 다시 도전합니다.`;
}
