import { BALANCE } from '../../data/balance';
import type { MonsterState } from '../state/GameState';

/** 넉백 면역 중인지. 한 번 넉백된 몬스터는 BALANCE.knockbackImmunityMs 동안 다시 밀리지 않는다. */
export function knockbackImmune(monster: MonsterState): boolean {
  return (monster.knockbackImmuneMs ?? 0) > 0;
}

/**
 * 모든 넉백(궁수·기사·석궁)의 공통 진입점. 면역 중이면 아무것도 하지 않고 false를 돌려준다.
 * 성공하면 distance만큼 스폰 쪽으로 밀고 즉시 면역을 시작한다. durationMs 동안은 이동을 멈춘다.
 */
export function applyKnockback(monster: MonsterState, distance: number, durationMs = 0): boolean {
  if (monster.reachedCastle || knockbackImmune(monster)) return false;
  monster.x = Math.min(BALANCE.spawnX, monster.x + distance);
  if (durationMs > 0) monster.knockbackMs = durationMs;
  monster.knockbackImmuneMs = BALANCE.knockbackImmunityMs;
  return true;
}
