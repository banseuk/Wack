import { BALANCE } from '../../data/balance';
import { BEHAVIORS } from '../../data/behaviors';
import type { GameState, MonsterState } from '../state/GameState';
import { recordCastleDamage } from './battleReport';
import { emitEvent } from './events';

/** 반환값은 해당 시간 구간의 이동 배율. 보스 기술 타이머는 근접 반격과 분리한다. */
export function updateMonsterBehavior(
  state: GameState,
  monster: MonsterState,
  delta: number,
): number {
  if (state.phase !== 'wave' || monster.health <= 0) return 1;
  if (monster.isBoss) {
    const before = monster.bossSkillTimerMs ?? BALANCE.boss.skillIntervalMs;
    monster.bossSkillTimerMs = before - delta;
    if (monster.x - BALANCE.castleX > BALANCE.boss.skillRange) {
      monster.bossSkillTimerMs = Math.max(BEHAVIORS.boss.warningMs, monster.bossSkillTimerMs);
      monster.warningMs = 0;
      return 1;
    }
    const movingMs = Math.min(delta, Math.max(0, before - BEHAVIORS.boss.warningMs));
    monster.warningMs = Math.max(0, Math.min(BEHAVIORS.boss.warningMs, monster.bossSkillTimerMs));
    if (monster.bossSkillTimerMs > BEHAVIORS.boss.warningMs) {
      monster.warningMs = 0;
      return 1;
    }
    if (monster.bossSkillTimerMs <= 0) {
      const damage = Math.max(
        1,
        Math.round(
          (BALANCE.boss.skillDamage * BEHAVIORS.boss.damageMultiplier * 100) /
            (100 + state.castleDefense),
        ),
      );
      recordCastleDamage(state, damage);
      state.castleHealth = Math.max(0, state.castleHealth - damage);
      monster.bossSkillTimerMs += BALANCE.boss.skillIntervalMs;
      monster.warningMs = 0;
      state.message = `보스 강공격! 성 -${damage} HP`;
      emitEvent(state, 'castle', BALANCE.castleX, 120, damage);
    }
    return delta > 0 ? movingMs / delta : 0;
  }
  if (monster.species === 'troll') {
    monster.behaviorTimerMs = (monster.behaviorTimerMs ?? BEHAVIORS.troll.intervalMs) - delta;
    while (monster.behaviorTimerMs <= 0) {
      monster.health = Math.min(
        monster.maxHealth,
        monster.health + monster.maxHealth * BEHAVIORS.troll.healFraction,
      );
      monster.behaviorTimerMs += BEHAVIORS.troll.intervalMs;
    }
  }
  if (monster.species !== 'wolf') return 1;
  // 주기를 시간 구간으로 적분해 돌진 경계에서 FPS별 이동 거리 차이를 만들지 않는다.
  const config = BEHAVIORS.wolf;
  const period = config.intervalMs + config.warningMs + config.dashMs;
  let elapsed = monster.behaviorTimerMs ?? 0;
  let remaining = delta;
  let distanceTime = 0;
  while (remaining > 0) {
    const inDash = elapsed >= config.intervalMs + config.warningMs;
    const boundary =
      elapsed < config.intervalMs
        ? config.intervalMs
        : inDash
          ? period
          : config.intervalMs + config.warningMs;
    const step = Math.min(remaining, boundary - elapsed);
    distanceTime += step * (inDash ? config.speedMultiplier : 1);
    elapsed = (elapsed + step) % period;
    remaining -= step;
  }
  monster.behaviorTimerMs = elapsed;
  monster.warningMs =
    elapsed >= config.intervalMs && elapsed < config.intervalMs + config.warningMs
      ? config.intervalMs + config.warningMs - elapsed
      : 0;
  monster.dashRemainingMs = elapsed >= config.intervalMs + config.warningMs ? period - elapsed : 0;
  return delta > 0 ? distanceTime / delta : 1;
}
