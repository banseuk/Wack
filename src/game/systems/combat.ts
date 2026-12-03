import { guardianRange, mitigatedDamage } from '../../data/progression';
import { guardianAttackDamage, regenerateGuardian } from './guardianGrowth';
import { ARCHER_PIERCE, archerTierStats } from '../../data/units';
import {
  BALANCE,
  archerBowPosition,
  archerKnockbackChance,
  archerPosition,
  archerTierDamage,
} from '../../data/balance';
import type { GameState, MonsterState, ProjectileState } from '../state/GameState';
import { chooseTarget } from './targeting';
import { emitEvent } from './events';
import { acquireProjectile, releaseProjectile } from './projectilePool';
import { type DamageSource } from './battleReport';

export function fireArcher(state: GameState, index: number, nextId: () => number): boolean {
  const position = archerPosition(index);
  const target = chooseTarget(
    state.monsters,
    position.x,
    BALANCE.archer.range,
    state.targetMode,
    state.targetZone,
  );
  if (!target) return false;
  const bow = archerBowPosition(index);
  emitEvent(state, 'arrow', bow.x, bow.y);

  const tier = state.archerTiers[index] ?? 0;
  const stats = archerTierStats(tier);
  const damage = archerTierDamage(tier, state.archerDamageLevel);
  for (let shot = 0; shot < stats.projectileCount; shot += 1) {
    const spread = (shot - (stats.projectileCount - 1) / 2) * 0.055;
    const dx = target.x - bow.x;
    const dy = target.y - bow.y;
    const angle = Math.atan2(dy, dx) + spread;
    state.projectiles.push(
      acquireProjectile({
        id: nextId(),
        x: bow.x,
        y: bow.y,
        targetId: target.id,
        damage,
        speed: BALANCE.archer.projectileSpeed,
        kind: 'arrow',
        knockbackChance: archerKnockbackChance(state.archerKnockbackLevel),
        ...(stats.pierce > 0 ? { pierceLeft: stats.pierce, hitIds: [] } : {}),
        vx: Math.cos(angle) * BALANCE.archer.projectileSpeed,
        vy: Math.sin(angle) * BALANCE.archer.projectileSpeed,
      }),
    );
  }
  return true;
}

export function updateGuardian(state: GameState, deltaMs: number): void {
  if (state.phase === 'paused' || !state.guardianSummoned) return;
  regenerateGuardian(state, deltaMs);
  if (state.guardianHealth <= 0) return;
  state.guardianAttackTimerMs -= deltaMs;
  if (state.guardianAttackTimerMs > 0) return;
  const targets = state.monsters
    .filter(
      (monster) =>
        monster.kind === 'ground' &&
        monster.health > 0 &&
        Math.abs(monster.x - BALANCE.guardian.blockX) <= guardianRange(BALANCE.fieldWidth),
    )
    .sort(
      (left, right) =>
        Math.abs(left.x - BALANCE.guardian.blockX) - Math.abs(right.x - BALANCE.guardian.blockX) ||
        left.id - right.id,
    )
    .slice(0, BALANCE.guardian.maxTargets);
  if (targets.length === 0) return;
  const damage = guardianAttackDamage(state);
  for (const target of targets) {
    damageMonster(state, target, damage, 'guardian');
    if (target.health > 0) {
      target.knockbackMs = target.isBoss
        ? BALANCE.guardian.knockbackMs * BALANCE.guardian.bossKnockbackMultiplier
        : BALANCE.guardian.knockbackMs;
      target.x = Math.min(BALANCE.spawnX, target.x + BALANCE.guardian.knockback);
    }
  }
  state.guardianAttackTimerMs = BALANCE.guardian.attackIntervalMs;
  emitEvent(state, 'slam', BALANCE.guardian.blockX, BALANCE.groundY, damage);
}

export function moveProjectiles(
  state: GameState,
  deltaMs: number,
  random: () => number = Math.random,
): void {
  const survivors: ProjectileState[] = [];
  for (const projectile of state.projectiles) {
    if (advanceProjectile(state, projectile, deltaMs, random)) survivors.push(projectile);
    else releaseProjectile(projectile);
  }
  state.projectiles = survivors;
}

/** 투사체 1개를 이동·판정한다. 계속 날아가면 true, 소멸하면 false. */
function advanceProjectile(
  state: GameState,
  projectile: ProjectileState,
  deltaMs: number,
  random: () => number,
): boolean {
  if (projectile.kind !== 'fireball') {
    if (projectile.vx === undefined || projectile.vy === undefined) {
      const target = state.monsters.find((monster) => monster.id === projectile.targetId);
      if (!target) return false;
      const length = Math.hypot(target.x - projectile.x, target.y - projectile.y) || 1;
      projectile.vx = ((target.x - projectile.x) / length) * projectile.speed;
      projectile.vy = ((target.y - projectile.y) / length) * projectile.speed;
    }
    const nextX = projectile.x + (projectile.vx * deltaMs) / 1000;
    const nextY = projectile.y + (projectile.vy * deltaMs) / 1000;
    if (resolveArrowHits(state, projectile, nextX, nextY, random)) return false;
    projectile.x = nextX;
    projectile.y = nextY;
    return nextX >= 0 && nextX <= BALANCE.fieldWidth && nextY >= 0 && nextY <= BALANCE.fieldHeight;
  }
  const target = state.monsters.find((monster) => monster.id === projectile.targetId);
  if (target?.health) {
    projectile.impactX = target.x;
    projectile.impactY = target.y;
  }
  const impactX = projectile.impactX ?? target?.x;
  const impactY = projectile.impactY ?? target?.y;
  if (impactX === undefined || impactY === undefined) return false;
  const dx = impactX - projectile.x;
  const dy = impactY - projectile.y;
  const distance = Math.hypot(dx, dy);
  const step = (projectile.speed * deltaMs) / 1000;
  if (distance <= step + 8) {
    for (const monster of state.monsters) {
      if (monster.health <= 0) continue;
      if (Math.hypot(monster.x - impactX, monster.y - impactY) > BALANCE.mage.radius) continue;
      damageMonster(state, monster, projectile.damage, 'mage');
    }
    emitEvent(state, 'magic', impactX, impactY, projectile.damage, projectile.element);
    return false;
  }
  projectile.x += (dx / distance) * step;
  projectile.y += (dy / distance) * step;
  return true;
}

/** 이동 구간의 충돌을 가까운 순서로 처리한다. 관통이 남아 있으면 계속 날아가고, 멈추면 true. */
function resolveArrowHits(
  state: GameState,
  projectile: ProjectileState,
  nextX: number,
  nextY: number,
  random: () => number,
): boolean {
  for (;;) {
    const hit = firstArrowHit(
      state.monsters,
      projectile.x,
      projectile.y,
      nextX,
      nextY,
      projectile.hitIds,
    );
    if (!hit) return false;
    damageMonster(
      state,
      hit,
      pierceDamage(projectile.damage, projectile.hitIds?.length ?? 0),
      'archer',
    );
    if (
      hit.health > 0 &&
      (projectile.knockbackChance ?? 0) > 0 &&
      random() < (projectile.knockbackChance ?? 0)
    ) {
      hit.knockbackMs = hit.isBoss
        ? BALANCE.archer.knockbackMs * BALANCE.archer.knockbackBossMultiplier
        : BALANCE.archer.knockbackMs;
      hit.x = Math.min(
        BALANCE.spawnX,
        hit.x +
          BALANCE.archer.knockback * (hit.isBoss ? BALANCE.archer.knockbackBossMultiplier : 1),
      );
    }
    if (!projectile.pierceLeft) {
      hit.stuckArrows = Math.min(3, (hit.stuckArrows ?? 0) + 1);
      return true;
    }
    projectile.pierceLeft -= 1;
    projectile.hitIds = [...(projectile.hitIds ?? []), hit.id];
  }
}

/** 관통 순번(0=첫 대상)마다 피해가 50%씩 줄고, 하한은 ARCHER_PIERCE.minDamage다. */
export function pierceDamage(initialDamage: number, pierceIndex: number): number {
  return Math.max(ARCHER_PIERCE.minDamage, initialDamage * ARCHER_PIERCE.falloff ** pierceIndex);
}

function firstArrowHit(
  monsters: MonsterState[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  ignoredIds: readonly number[] = [],
): MonsterState | undefined {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  let first: MonsterState | undefined;
  let firstTime = Infinity;
  for (const monster of monsters) {
    if (monster.health <= 0 || ignoredIds.includes(monster.id)) continue;
    const time = lengthSquared
      ? Math.max(0, Math.min(1, ((monster.x - x1) * dx + (monster.y - y1) * dy) / lengthSquared))
      : 0;
    const closestX = x1 + time * dx;
    const closestY = y1 + time * dy;
    if (Math.hypot(monster.x - closestX, monster.y - closestY) <= 13 && time < firstTime) {
      first = monster;
      firstTime = time;
    }
  }
  return first;
}

export function damageMonster(
  state: GameState,
  monster: MonsterState,
  damage: number,
  source: DamageSource = 'other',
): void {
  if (monster.health <= 0) return;
  if (monster.armor) damage = mitigatedDamage(damage, monster.armor);
  if (state.battleReport) state.battleReport.damage[source] += Math.min(monster.health, damage);
  monster.health = Math.max(0, monster.health - damage);
  monster.hitFlashMs = 110;
  emitEvent(state, 'hit', monster.x, monster.y, damage);
  if (monster.health === 0) {
    if (monster.isBoss && monster.deathMs === undefined) {
      monster.deathMs = 1100;
      state.slowMotionMs = 900;
      state.hitStopMs = 90;
      state.bossDefeatMs = 1100;
      state.message = '보스 처치!';
      emitEvent(state, 'boss', monster.x, monster.y);
    }
    state.gold += monster.gold;
    if (state.battleReport) {
      state.battleReport.kills += 1;
      state.battleReport.earnedGold += monster.gold;
    }
    if (state.phase === 'wave') state.waveDefeated += 1;
    emitEvent(state, 'kill', monster.x, monster.y);
    // 처치 골드는 전장의 떠오르는 +G 표시로만 알린다(하단 상태 문구는 바꾸지 않음).
    emitEvent(state, 'gold', monster.x, monster.y - 20, monster.gold);
  }
}

export function removeDefeatedMonsters(state: GameState): void {
  state.monsters = state.monsters.filter(
    (monster) => monster.health > 0 || (monster.deathMs ?? 0) > 0,
  );
}

export { moveMonsters } from './monsterCombat';
