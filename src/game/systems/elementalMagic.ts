import { BALANCE } from '../../data/balance';
import {
  ELEMENTAL_MAGE,
  elementalAttackDamage,
  elementalCastPosition,
  elementalSkyPosition,
  voidTickDamage,
} from '../../data/elemental';
import type { GameState, MonsterState, ShadowOrbState } from '../state/GameState';
import { damageMonster } from './combat';
import { emitEvent } from './events';
import { cachedTarget } from './targetCache';
import { mageUnlocked } from './unlocks';

/**
 * 엘리멘털 마법사 공격: 어둠 구체 발사 → 착탄 시 닿은 몬스터에 평타 피해 → 블랙홀 생성.
 * 블랙홀은 반경 안을 지나는 모든 몬스터에게 초당 평타 공격력의 50%를 준다.
 */
export function updateElementalMages(state: GameState, delta: number, nextId: () => number): void {
  if (state.phase === 'paused' || !mageUnlocked(state)) return;
  launchOrbs(state, delta, nextId);
  moveShadowOrbs(state, delta, nextId);
  updateVoidZones(state, delta);
}

function launchOrbs(state: GameState, delta: number, nextId: () => number): void {
  if (state.elementalMages.length === 0) return;
  const casts = state.elementalMages.map((_, index) =>
    elementalCastPosition(elementalSkyPosition(index)),
  );
  const frontX = casts.reduce((max, cast) => Math.max(max, cast.x), -Infinity);
  const target = cachedTarget(
    state.elementalTarget,
    state.monsters,
    frontX,
    ELEMENTAL_MAGE.range,
    delta,
    BALANCE.mage.retargetMs,
  );
  const damage = elementalAttackDamage(state.mageSkillLevel);
  state.elementalMages.forEach((unit, index) => {
    unit.attackTimerMs = Math.max(0, unit.attackTimerMs - delta);
    if (!target || target.health <= 0 || unit.attackTimerMs > 0) return;
    const from = casts[index]!;
    if (Math.abs(target.x - from.x) > ELEMENTAL_MAGE.range) return;
    state.shadowOrbs.push({
      id: nextId(),
      x: from.x,
      y: from.y,
      targetId: target.id,
      impactX: target.x,
      impactY: target.y,
      damage,
    });
    unit.attackTimerMs = ELEMENTAL_MAGE.attackIntervalMs;
    emitEvent(state, 'shadow', from.x, from.y);
  });
}

function moveShadowOrbs(state: GameState, delta: number, nextId: () => number): void {
  if (state.shadowOrbs.length === 0) return;
  const survivors: ShadowOrbState[] = [];
  for (const orb of state.shadowOrbs) {
    const target = state.monsters.find((monster) => monster.id === orb.targetId);
    if (target && target.health > 0) {
      orb.impactX = target.x;
      orb.impactY = target.y;
    }
    const dx = orb.impactX - orb.x;
    const dy = orb.impactY - orb.y;
    const distance = Math.hypot(dx, dy);
    const step = (ELEMENTAL_MAGE.projectileSpeed * delta) / 1000;
    if (distance <= step + 8) {
      detonate(state, orb, nextId);
      continue;
    }
    orb.x += (dx / distance) * step;
    orb.y += (dy / distance) * step;
    survivors.push(orb);
  }
  state.shadowOrbs = survivors;
}

function contactVictim(state: GameState, orb: ShadowOrbState): MonsterState | undefined {
  let victim: MonsterState | undefined;
  let best: number = ELEMENTAL_MAGE.contactRadius;
  for (const monster of state.monsters) {
    if (monster.health <= 0) continue;
    const distance = Math.hypot(monster.x - orb.impactX, monster.y - orb.impactY);
    if (monster.id === orb.targetId && distance <= ELEMENTAL_MAGE.contactRadius) return monster;
    if (distance <= best) {
      victim = monster;
      best = distance;
    }
  }
  return victim;
}

function detonate(state: GameState, orb: ShadowOrbState, nextId: () => number): void {
  const victim = contactVictim(state, orb);
  if (victim) damageMonster(state, victim, orb.damage, 'elemental');
  if (state.voidZones.length >= ELEMENTAL_MAGE.maxVoidZones) state.voidZones.shift();
  state.voidZones.push({
    id: nextId(),
    x: orb.impactX,
    y: orb.impactY,
    radius: ELEMENTAL_MAGE.voidRadius,
    remainingMs: ELEMENTAL_MAGE.voidDurationMs,
    tickTimerMs: ELEMENTAL_MAGE.voidTickMs,
    tickDamage: voidTickDamage(orb.damage),
  });
  emitEvent(state, 'void', orb.impactX, orb.impactY, orb.damage);
}

/** 블랙홀 틱: 지속시간 동안 voidTickMs마다 반경 안의 살아 있는 몬스터 전부에게 피해. */
export function updateVoidZones(state: GameState, delta: number): void {
  if (state.voidZones.length === 0) return;
  for (const zone of state.voidZones) {
    zone.remainingMs -= delta;
    zone.tickTimerMs -= delta;
    while (zone.tickTimerMs <= 0 && zone.remainingMs > -ELEMENTAL_MAGE.voidTickMs) {
      for (const monster of state.monsters) {
        if (monster.health <= 0) continue;
        if (Math.hypot(monster.x - zone.x, monster.y - zone.y) > zone.radius) continue;
        damageMonster(state, monster, zone.tickDamage, 'elemental');
      }
      zone.tickTimerMs += ELEMENTAL_MAGE.voidTickMs;
    }
  }
  state.voidZones = state.voidZones.filter((zone) => zone.remainingMs > 0);
}
