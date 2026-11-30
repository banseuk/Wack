import { BALANCE } from '../../data/balance';
import { ELEMENTS, FUSION, magePositions, mageStaffPosition } from '../../data/units';
import type { GameState } from '../state/GameState';
import { chooseTarget } from './targeting';
import { damageMonster } from './combat';
import { emitEvent } from './events';

export function updateMagic(state: GameState, delta: number, nextId: () => number): void {
  if (state.phase === 'paused') return;
  const feet = magePositions(state.mages);
  state.mages.slice(0, state.mageCount).forEach((mage, index) => {
    mage.attackTimerMs = Math.max(0, mage.attackTimerMs - delta);
    mage.skillTimerMs = Math.max(0, mage.skillTimerMs - delta);
    const position = mageStaffPosition(feet[index]!);
    const target = chooseTarget(
      state.monsters,
      position.x,
      BALANCE.mage.range,
      'nearest',
      state.targetZone,
    );
    if (!target) return;
    const power = FUSION.power ** mage.tier;
    if (mage.attackTimerMs === 0) {
      state.projectiles.push({
        id: nextId(),
        ...position,
        targetId: target.id,
        damage: BALANCE.mage.damage * power,
        speed: BALANCE.mage.projectileSpeed,
        kind: 'fireball',
        element: mage.element,
        impactX: target.x,
        impactY: target.y,
      });
      mage.attackTimerMs = BALANCE.mage.attackIntervalMs;
      emitEvent(state, 'cast', position.x, position.y, undefined, mage.element);
    }
    if (mage.skillTimerMs > 0) return;
    const skill = ELEMENTS[mage.element];
    const { x, y } = target;
    for (const monster of state.monsters) {
      if (monster.health <= 0 || Math.hypot(monster.x - x, monster.y - y) > skill.radius) continue;
      if (mage.element === 'ice') monster.slowMs = BALANCE.frost.slowMs;
      damageMonster(state, monster, skill.damage * power);
    }
    mage.skillTimerMs = skill.intervalMs;
    emitEvent(state, 'skill', x, y, skill.damage * power, mage.element);
  });
}
