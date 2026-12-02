import { ELEMENTAL_MAGE, elementalAttackDamage, elementalSkyPosition } from '../../data/elemental';
import type { GameState, MonsterState } from '../state/GameState';
import { damageMonster } from './combat';
import { emitEvent } from './events';
import { mageUnlocked } from './unlocks';

/** 엘리멘털 평타의 공격 대상을 거리순으로 최대 10명 고른다. */
export function elementalTargets(
  monsters: readonly MonsterState[],
  originX: number,
  originY: number,
): MonsterState[] {
  return monsters
    .filter(
      (monster) =>
        monster.health > 0 &&
        Math.hypot(monster.x - originX, monster.y - originY) <= ELEMENTAL_MAGE.range,
    )
    .sort(
      (left, right) =>
        Math.hypot(left.x - originX, left.y - originY) -
          Math.hypot(right.x - originX, right.y - originY) || left.id - right.id,
    )
    .slice(0, ELEMENTAL_MAGE.maxTargets);
}

/** 투사체 없이 즉시 모든 대상에게 같은 피해를 적용하고, 연쇄 광선만 이벤트로 남긴다. */
export function updateElementalMages(state: GameState, delta: number, nextId: () => number): void {
  void nextId;
  if (state.phase === 'paused' || !mageUnlocked(state)) return;
  if (state.elementalMages.length === 0) return;

  state.elementalMages.forEach((unit, index) => {
    if (unit.attackMotionMs !== undefined)
      unit.attackMotionMs = Math.max(0, unit.attackMotionMs - delta);
    unit.attackTimerMs = Math.max(0, unit.attackTimerMs - delta);
    if (unit.attackTimerMs > 0) return;
    const from = elementalSkyPosition(index);
    const targets = elementalTargets(state.monsters, from.x, from.y);
    if (targets.length === 0) return;

    const damage = elementalAttackDamage(state.mageSkillLevel);
    for (const target of targets) damageMonster(state, target, damage, 'elemental');
    emitEvent(state, 'chain', from.x, from.y, damage, undefined, {
      points: [
        { x: from.x + 12, y: from.y - 26 },
        ...targets.map((target) => ({ x: target.x, y: target.y - 18 })),
      ],
    });
    unit.attackMotionMs = 280;
    unit.attackTimerMs = ELEMENTAL_MAGE.attackIntervalMs;
  });
}
