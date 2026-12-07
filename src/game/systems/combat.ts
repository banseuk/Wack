import { CAMPAIGN } from '../../data/campaign';
import { isFinished } from './castle';
import { guardianRange, mitigatedDamage } from '../../data/progression';
import { guardianAttackDamage, regenerateGuardian } from './guardianGrowth';
import { ARCHER_PIERCE, STORM_ARCHER, STRONG_ARCHER, archerTierStats } from '../../data/units';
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
import { applyKnockback, knockbackImmune } from './knockback';
import { acquireProjectile, releaseProjectile } from './projectilePool';
import { type DamageSource } from './battleReport';
import { HYBRID_ATTACK, MAGMA_POOL } from '../../data/mageFusion';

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

  const tier = state.archerTiers[index] ?? 0;
  const stats = archerTierStats(tier);
  const damage = archerTierDamage(tier, state.archerDamageLevel);
  const singleTarget =
    stats.projectileCount > 1 &&
    !state.monsters.some((monster) => monster.health > 0 && monster.id !== target.id);
  for (let shot = 0; shot < stats.projectileCount; shot += 1) {
    const originY = bow.y + (tier === 1 ? (shot - 1) * STRONG_ARCHER.shotOffsetY : 0);
    const spread = singleTarget ? 0 : (shot - (stats.projectileCount - 1) / 2) * 0.055;
    const dx = target.x - bow.x;
    const dy = target.y - originY;
    const angle = Math.atan2(dy, dx) + spread;
    state.projectiles.push(
      acquireProjectile({
        id: nextId(),
        x: bow.x,
        y: originY,
        targetId: target.id,
        damage,
        speed: BALANCE.archer.projectileSpeed,
        kind: 'arrow',
        knockbackChance: archerKnockbackChance(state.archerKnockbackLevel),
        ...(tier === 1 ? { launchDelayMs: shot * STRONG_ARCHER.burstIntervalMs } : {}),
        ...(stats.pierce > 0 ? { pierceLeft: stats.pierce, hitIds: [] } : {}),
        vx: Math.cos(angle) * BALANCE.archer.projectileSpeed,
        vy: Math.sin(angle) * BALANCE.archer.projectileSpeed,
      }),
    );
    if (shot === 0) emitEvent(state, 'arrow', bow.x, originY);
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
      applyKnockback(
        target,
        BALANCE.guardian.knockback,
        target.isBoss
          ? BALANCE.guardian.knockbackMs * BALANCE.guardian.bossKnockbackMultiplier
          : BALANCE.guardian.knockbackMs,
      );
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
  const delay = projectile.launchDelayMs ?? 0;
  if (delay > 0) {
    projectile.launchDelayMs = Math.max(0, delay - deltaMs);
    if (projectile.launchDelayMs === 0) emitEvent(state, 'arrow', projectile.x, projectile.y);
    if (delay >= deltaMs) return true;
    deltaMs -= delay;
  }
  if (projectile.kind === 'tornado') {
    const nextX = projectile.x + (projectile.speed * deltaMs) / 1000;
    const hitIds = (projectile.hitIds ??= []);
    for (const monster of state.monsters) {
      if (
        monster.health <= 0 ||
        hitIds.includes(monster.id) ||
        monster.x < projectile.x - HYBRID_ATTACK.wind.hitRadius ||
        monster.x > nextX + HYBRID_ATTACK.wind.hitRadius
      )
        continue;
      hitIds.push(monster.id);
      damageMonster(state, monster, projectile.damage, 'mage');
    }
    projectile.x = nextX;
    return nextX < BALANCE.fieldWidth + HYBRID_ATTACK.wind.hitRadius;
  }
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
    let hit = false;
    let frozen = 0;
    for (const monster of state.monsters) {
      if (monster.health <= 0) continue;
      const radius = projectile.frostPillar ? HYBRID_ATTACK.frost.radius : BALANCE.mage.radius;
      if (Math.hypot(monster.x - impactX, monster.y - impactY) > radius) continue;
      if (projectile.frostPillar && frozen >= HYBRID_ATTACK.frost.maxTargets) continue;
      hit = true;
      if (projectile.frostPillar) {
        monster.freezeMs = HYBRID_ATTACK.frost.freezeMs;
        frozen += 1;
      }
      damageMonster(state, monster, projectile.damage, 'mage');
    }
    if (hit && projectile.magmaPool) {
      state.magmaPools.push({
        x: impactX,
        y: impactY,
        remainingMs: MAGMA_POOL.durationMs,
        tickTimerMs: MAGMA_POOL.tickMs,
        damage: projectile.damage * MAGMA_POOL.tickDamageMultiplier,
      });
    }
    emitEvent(state, 'magic', impactX, impactY, projectile.damage, projectile.element);
    return false;
  }
  projectile.x += (dx / distance) * step;
  projectile.y += (dy / distance) * step;
  return true;
}

/** 용암지대는 고정 간격마다 안에 있는 적에게 피해를 주고 시간이 다하면 사라진다. */
export function updateMagmaPools(state: GameState, deltaMs: number): void {
  state.magmaPools = state.magmaPools.filter((pool) => {
    const activeMs = Math.min(deltaMs, pool.remainingMs);
    pool.remainingMs -= activeMs;
    pool.tickTimerMs -= activeMs;
    while (pool.tickTimerMs <= 0) {
      for (const monster of state.monsters) {
        if (
          monster.health > 0 &&
          Math.hypot(monster.x - pool.x, monster.y - pool.y) <= MAGMA_POOL.radius
        )
          damageMonster(state, monster, pool.damage, 'mage');
      }
      pool.tickTimerMs += MAGMA_POOL.tickMs;
    }
    return pool.remainingMs > 0;
  });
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
      projectile.kind === 'storm' ? STORM_ARCHER.hitRadius : ARROW_HIT_RADIUS,
    );
    if (!hit) return false;
    const storm = projectile.kind === 'storm';
    damageMonster(
      state,
      hit,
      pierceDamage(
        projectile.damage,
        projectile.hitIds?.length ?? 0,
        storm ? STORM_ARCHER.pierceFalloff : ARCHER_PIERCE.falloff,
      ),
      'archer',
      storm ? 'storm' : undefined,
    );
    if (
      hit.health > 0 &&
      !knockbackImmune(hit) &&
      (projectile.knockbackChance ?? 0) > 0 &&
      random() < (projectile.knockbackChance ?? 0)
    ) {
      const boss = hit.isBoss ? BALANCE.archer.knockbackBossMultiplier : 1;
      applyKnockback(hit, BALANCE.archer.knockback * boss, BALANCE.archer.knockbackMs * boss);
    }
    if (!projectile.pierceLeft) {
      if (storm) return true;
      hit.stuckArrows = Math.min(3, (hit.stuckArrows ?? 0) + 1);
      return true;
    }
    projectile.pierceLeft -= 1;
    if (projectile.hitIds) projectile.hitIds.push(hit.id);
    else projectile.hitIds = [hit.id];
  }
}

/**
 * 관통 순번(0=첫 대상)마다 직전 피해에 falloff를 곱한다.
 * 하한은 ARCHER_PIERCE.minDamage이며 방어력은 이후 damageMonster가 적용한다.
 */
export function pierceDamage(
  initialDamage: number,
  pierceIndex: number,
  falloff: number = ARCHER_PIERCE.falloff,
): number {
  return Math.max(ARCHER_PIERCE.minDamage, initialDamage * falloff ** pierceIndex);
}

const ARROW_HIT_RADIUS = 13;

/** 이번 틱 이동 구간(선분)과 가장 먼저 겹치는 몬스터. 빠른 화살도 구간 전체를 검사해 통과 누락이 없다. */
function firstArrowHit(
  monsters: MonsterState[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  ignoredIds: readonly number[] = [],
  radius = ARROW_HIT_RADIUS,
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
    if (Math.hypot(monster.x - closestX, monster.y - closestY) <= radius && time < firstTime) {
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
  style?: 'storm',
): void {
  if (isFinished(state) || monster.health <= 0) return;
  if (monster.armor) damage = mitigatedDamage(damage, monster.armor);
  if (state.battleReport) state.battleReport.damage[source] += Math.min(monster.health, damage);
  monster.health = Math.max(0, monster.health - damage);
  monster.hitFlashMs = 110;
  emitEvent(state, 'hit', monster.x, monster.y, damage, undefined, style ? { style } : undefined);
  if (monster.health === 0) {
    if (monster.isBoss && monster.deathMs === undefined) {
      const final = state.activeWave === CAMPAIGN.maxWave;
      monster.deathMs = final ? 2400 : 1100;
      state.slowMotionMs = final ? 1800 : 900;
      state.hitStopMs = final ? 180 : 90;
      state.bossDefeatMs = final ? 2400 : 1100;
      state.message = final ? '최종 보스 격파! 남은 적을 소탕하세요.' : '보스 처치!';
      emitEvent(state, 'boss', monster.x, monster.y, final ? CAMPAIGN.maxWave : undefined);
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
