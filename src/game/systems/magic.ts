import { PROGRESSION } from '../../data/progression';
import { mageUnlocked } from './unlocks';
import { BALANCE } from '../../data/balance';
import { ELEMENTS, magePositions, mageStaffPosition } from '../../data/units';
import type { GameState } from '../state/GameState';
import { damageMonster } from './combat';
import { emitEvent } from './events';
import { acquireProjectile } from './projectilePool';
import { cachedTarget } from './targetCache';

/**
 * 일반 속성 마법사의 평타(속성 투사체)와 자동 스킬.
 * 대상은 마법사 무리가 공유하는 캐시로 찾으므로 마법사 수만큼 몬스터를 전수 탐색하지 않는다.
 */
export function updateMagic(state: GameState, delta: number, nextId: () => number): void {
  if (state.phase === 'paused' || !mageUnlocked(state)) return;
  const active = state.mages.slice(0, state.mageCount);
  if (active.length === 0) return;
  const feet = magePositions(state.mages);
  const staffs = active.map((_, index) => mageStaffPosition(feet[index]!));
  const frontX = staffs.reduce((max, staff) => Math.max(max, staff.x), -Infinity);
  const target = cachedTarget(
    state.mageTarget,
    state.monsters,
    frontX,
    BALANCE.mage.range,
    delta,
    BALANCE.mage.retargetMs,
  );
  const power = 1 + state.mageDamageLevel * BALANCE.mage.damageUpgradeGrowth;
  const skillPower = 1 + state.mageSkillLevel * BALANCE.mage.skillUpgradeGrowth;
  const radiusScale = Math.min(
    PROGRESSION.maxRadiusMultiplier,
    1 + state.mageSkillLevel * PROGRESSION.skillRadiusPerLevel,
  );

  active.forEach((mage, index) => {
    mage.attackTimerMs = Math.max(0, mage.attackTimerMs - delta);
    mage.skillTimerMs = Math.max(0, mage.skillTimerMs - delta);
    const position = staffs[index]!;
    if (!target || target.health <= 0) return;
    if (Math.abs(target.x - position.x) > BALANCE.mage.range) return;
    if (mage.attackTimerMs === 0) {
      state.projectiles.push(
        acquireProjectile({
          id: nextId(),
          ...position,
          targetId: target.id,
          damage: BALANCE.mage.damage * power,
          speed: BALANCE.mage.projectileSpeed,
          kind: 'fireball',
          element: mage.element,
          impactX: target.x,
          impactY: target.y,
        }),
      );
      mage.attackTimerMs = BALANCE.mage.attackIntervalMs;
      emitEvent(state, 'cast', position.x, position.y, undefined, mage.element);
    }
    if (mage.skillTimerMs > 0) return;
    const skill = ELEMENTS[mage.element];
    const radius = skill.radius * radiusScale;
    const damage = skill.damage * BALANCE.mage.skillPower * skillPower;
    const { x, y } = target;
    for (const monster of state.monsters) {
      if (monster.health <= 0 || Math.hypot(monster.x - x, monster.y - y) > radius) continue;
      if (mage.element === 'ice')
        monster.slowMs = Math.min(
          PROGRESSION.maxSlowMs,
          BALANCE.frost.slowMs + state.mageSkillLevel * PROGRESSION.slowPerLevelMs,
        );
      damageMonster(state, monster, damage, 'mage');
    }
    emitEvent(state, 'skill', x, y, damage, mage.element);
    mage.skillTimerMs = skill.intervalMs;
  });
}
