import { PROGRESSION } from '../../data/progression';
import { mageUnlocked } from './unlocks';
import { BALANCE } from '../../data/balance';
import { ELEMENTS, FUSION, magePositions, mageStaffPosition } from '../../data/units';
import type { GameState } from '../state/GameState';
import { chooseTarget } from './targeting';
import { damageMonster } from './combat';
import { emitEvent } from './events';

export function updateMagic(state: GameState, delta: number, nextId: () => number): void {
  if (state.phase === 'paused' || !mageUnlocked(state)) return;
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
    // 승급 마법사의 평타는 스킬 판정을 쓰며 등급당 FUSION.magePower(2.0배)로 증폭된다.
    const tierPower = FUSION.magePower ** mage.tier;
    const power = (1 + state.mageDamageLevel * BALANCE.mage.damageUpgradeGrowth) * tierPower;
    const skillPower = (1 + state.mageSkillLevel * BALANCE.mage.skillUpgradeGrowth) * tierPower;
    const skill = ELEMENTS[mage.element];
    const radius =
      skill.radius *
      Math.min(
        PROGRESSION.maxRadiusMultiplier,
        1 + state.mageSkillLevel * PROGRESSION.skillRadiusPerLevel,
      );
    const castSkill = () => {
      for (const monster of state.monsters) {
        if (monster.health <= 0 || Math.hypot(monster.x - target.x, monster.y - target.y) > radius)
          continue;
        if (mage.element === 'ice')
          monster.slowMs = Math.min(
            PROGRESSION.maxSlowMs,
            BALANCE.frost.slowMs + state.mageSkillLevel * PROGRESSION.slowPerLevelMs,
          );
        damageMonster(state, monster, skill.damage * BALANCE.mage.skillPower * skillPower);
      }
      emitEvent(
        state,
        'skill',
        target.x,
        target.y,
        skill.damage * BALANCE.mage.skillPower * skillPower,
        mage.element,
      );
    };
    if (mage.attackTimerMs === 0 && mage.tier > 0) {
      castSkill();
      mage.attackTimerMs = BALANCE.mage.attackIntervalMs;
    }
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
    castSkill();
    mage.skillTimerMs = skill.intervalMs;
  });
}
