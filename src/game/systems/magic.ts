import { PROGRESSION } from '../../data/progression';
import { mageUnlocked } from './unlocks';
import { BALANCE } from '../../data/balance';
import {
  HYBRIDS,
  HYBRID_ATTACK,
  hybridBattlePosition,
  mageStarPower,
  type HybridKind,
} from '../../data/mageFusion';
import { ELEMENTS, magePositions, mageStaffPosition, type Element } from '../../data/units';
import type { GameState, MonsterState } from '../state/GameState';
import { damageMonster } from './combat';
import { emitEvent } from './events';
import { acquireProjectile } from './projectilePool';
import { cachedTarget } from './targetCache';
import { chooseTarget } from './targeting';

interface Caster {
  attackTimerMs: number;
  skillTimerMs: number;
}

interface CastProfile {
  hybridKind?: HybridKind;
  /** 투사체·이펙트 색에 쓰는 속성. 조합 마법사는 첫 재료 속성을 쓴다. */
  element: Element;
  attackDamage: number;
  skillDamage: number;
  radius: number;
  intervalMs: number;
  slows: boolean;
}

/**
 * 일반 속성 마법사와 조합 마법사의 평타(속성 투사체)와 자동 스킬.
 * 대상은 마법사 무리가 공유하는 캐시로 찾으므로 마법사 수만큼 몬스터를 전수 탐색하지 않는다.
 */
export function updateMagic(state: GameState, delta: number, nextId: () => number): void {
  if (state.phase === 'paused' || !mageUnlocked(state)) return;
  const active = state.mages.slice(0, state.mageCount);
  if (active.length === 0 && state.hybridMages.length === 0) return;
  const feet = magePositions(state.mages);
  const staffs = active.map((_, index) => mageStaffPosition(feet[index]!));
  const hybridStaffs = state.hybridMages.map((mage, index) =>
    mageStaffPosition(hybridBattlePosition(mage.kind, index)),
  );
  const frontX = [...staffs, ...hybridStaffs].reduce((max, s) => Math.max(max, s.x), -Infinity);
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
  const cast = (caster: Caster, position: { x: number; y: number }, profile: CastProfile) =>
    castMage(state, caster, position, target, profile, delta, nextId);

  active.forEach((mage, index) => {
    const skill = ELEMENTS[mage.element];
    const star = mageStarPower(mage.star);
    cast(mage, staffs[index]!, {
      element: mage.element,
      attackDamage: BALANCE.mage.damage * power * star,
      skillDamage: skill.damage * BALANCE.mage.skillPower * skillPower * star,
      radius: skill.radius * radiusScale,
      intervalMs: skill.intervalMs,
      slows: mage.element === 'ice',
    });
  });
  state.hybridMages.forEach((mage, index) => {
    if (mage.kind === 'thunderstorm' && mage.health === 0) return;
    const spec = HYBRIDS[mage.kind];
    const star = mageStarPower(mage.star);
    const crystal = mage.kind === 'thunderstorm';
    const hybridTarget = crystal
      ? chooseTarget(
          state.monsters.filter((monster) => monster.kind === 'ground'),
          hybridBattlePosition(mage.kind, index).x,
          HYBRID_ATTACK.crystal.range,
          state.targetMode,
          state.targetZone,
        )
      : target;
    castMage(
      state,
      mage,
      hybridStaffs[index]!,
      hybridTarget,
      {
        hybridKind: mage.kind,
        element: spec.recipe[0],
        attackDamage: BALANCE.mage.damage * power * spec.attackMultiplier * star,
        skillDamage: spec.damage * BALANCE.mage.skillPower * skillPower * star,
        radius: spec.radius * radiusScale,
        intervalMs: spec.intervalMs,
        slows: spec.slows,
      },
      delta,
      nextId,
    );
  });
}

function castMage(
  state: GameState,
  caster: Caster,
  position: { x: number; y: number },
  target: MonsterState | null | undefined,
  profile: CastProfile,
  delta: number,
  nextId: () => number,
): void {
  caster.attackTimerMs = Math.max(0, caster.attackTimerMs - delta);
  caster.skillTimerMs = Math.max(0, caster.skillTimerMs - delta);
  if (!target || target.health <= 0) return;
  if (
    Math.abs(target.x - position.x) >
    (profile.hybridKind === 'thunderstorm' ? HYBRID_ATTACK.crystal.range : BALANCE.mage.range)
  )
    return;
  if (caster.attackTimerMs === 0) {
    if (profile.hybridKind === 'thunderstorm') {
      damageMonster(state, target, profile.attackDamage, 'mage');
      emitEvent(state, 'magic', target.x, target.y, profile.attackDamage, profile.element);
    } else {
      state.projectiles.push(
        acquireProjectile({
          id: nextId(),
          ...position,
          targetId: target.id,
          damage: profile.attackDamage,
          speed:
            profile.hybridKind === 'steam'
              ? HYBRID_ATTACK.wind.speed
              : BALANCE.mage.projectileSpeed,
          kind: profile.hybridKind === 'steam' ? 'tornado' : 'fireball',
          element: profile.element,
          ...(profile.hybridKind === 'magma' ? { magmaPool: true } : {}),
          ...(profile.hybridKind === 'frostbolt' ? { frostPillar: true } : {}),
          impactX: target.x,
          impactY: target.y,
        }),
      );
    }
    caster.attackTimerMs = BALANCE.mage.attackIntervalMs;
    emitEvent(state, 'cast', position.x, position.y, undefined, profile.element);
  }
  if (profile.hybridKind === 'thunderstorm') return;
  if (caster.skillTimerMs > 0) return;
  const { x, y } = target;
  for (const monster of state.monsters) {
    if (monster.health <= 0 || Math.hypot(monster.x - x, monster.y - y) > profile.radius) continue;
    if (profile.slows)
      monster.slowMs = Math.min(
        PROGRESSION.maxSlowMs,
        BALANCE.frost.slowMs + state.mageSkillLevel * PROGRESSION.slowPerLevelMs,
      );
    damageMonster(state, monster, profile.skillDamage, 'mage');
  }
  emitEvent(state, 'skill', x, y, profile.skillDamage, profile.element);
  caster.skillTimerMs = profile.intervalMs;
}
