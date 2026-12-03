import { CAMPAIGN } from '../../data/campaign';
import { BALANCE } from '../../data/balance';
import type { GameState } from '../state/GameState';
import { guardianDamageTaken } from './guardianGrowth';
import { recordCastleDamage } from './battleReport';
import { emitEvent } from './events';
import { updateMonsterBehavior } from './monsterBehaviors';

export function moveMonsters(state: GameState, deltaMs: number): boolean {
  if (state.phase === 'paused') return false;
  for (const monster of state.monsters) {
    if (monster.health <= 0) {
      monster.deathMs = Math.max(0, (monster.deathMs ?? 0) - deltaMs);
      continue;
    }
    monster.hitFlashMs = Math.max(0, (monster.hitFlashMs ?? 0) - deltaMs);
    monster.slowMs = Math.max(0, (monster.slowMs ?? 0) - deltaMs);
    if (monster.knockbackImmuneMs)
      monster.knockbackImmuneMs = Math.max(0, monster.knockbackImmuneMs - deltaMs);
    if (monster.knockbackMs && monster.knockbackMs > 0) {
      const duration = Math.min(deltaMs, monster.knockbackMs);
      monster.x = Math.min(
        BALANCE.spawnX,
        monster.x + (BALANCE.guardian.knockback / BALANCE.guardian.knockbackMs) * duration,
      );
      monster.knockbackMs -= duration;
      continue;
    }
    const movementScale = updateMonsterBehavior(state, monster, deltaMs);
    if (state.phase === 'wave' && state.castleHealth === 0) return true;
    const blocked =
      monster.kind === 'ground' &&
      state.guardianSummoned &&
      state.guardianHealth > 0 &&
      Math.abs(monster.x - BALANCE.guardian.blockX) <= BALANCE.guardian.blockRange;
    if (blocked) {
      monster.attackTimerMs =
        (monster.attackTimerMs ?? BALANCE.guardian.enemyAttackIntervalMs) - deltaMs;
      if (monster.attackTimerMs <= 0) {
        state.guardianHealth = Math.max(
          0,
          state.guardianHealth - guardianDamageTaken(state, monster.damage),
        );
        if (state.guardianHealth === 0 && state.battleReport)
          state.battleReport.guardianFell = true;
        monster.attackTimerMs = BALANCE.guardian.enemyAttackIntervalMs;
        emitEvent(state, 'guard', BALANCE.guardian.blockX, BALANCE.groundY, monster.damage);
        if (state.guardianHealth === 0)
          state.message = '수호기사 퇴장 · 웨이브 종료 후 부활합니다.';
      }
      if (state.guardianHealth > 0) continue;
    }
    monster.x -= (monster.speed * movementScale * (monster.slowMs ? 0.42 : 1) * deltaMs) / 1000;
    if (monster.x <= BALANCE.castleX + 22) {
      if (state.activeWave === CAMPAIGN.maxWave) {
        monster.x = BALANCE.castleX + 22;
        monster.attackTimerMs = (monster.attackTimerMs ?? 0) - deltaMs;
        if (monster.attackTimerMs > 0) continue;
        monster.attackTimerMs = BALANCE.guardian.enemyAttackIntervalMs;
      } else monster.health = 0;
      if (state.phase === 'wave') {
        if (state.battleReport) state.battleReport.leaked += 1;
        const damage = Math.max(
          1,
          Math.round((monster.damage * 100) / (100 + state.castleDefense)),
        );
        recordCastleDamage(state, damage);
        state.castleHealth = Math.max(0, state.castleHealth - damage);
        state.message = `성이 공격받았습니다. -${damage} HP`;
        emitEvent(state, 'castle', BALANCE.castleX, BALANCE.groundY, damage);
        if (state.castleHealth === 0) return true;
      }
    }
  }
  return false;
}
