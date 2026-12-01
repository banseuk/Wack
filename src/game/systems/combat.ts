import { guardianRange } from '../../data/progression';
import { guardianAttackDamage, guardianDamageTaken, regenerateGuardian } from './guardianGrowth';
import { ARCHER_PIERCE, archerTierStats } from '../../data/units';
import { BALANCE, archerBowPosition, archerPosition, archerTierDamage } from '../../data/balance';
import type { GameState, MonsterState, ProjectileState } from '../state/GameState';
import { chooseTarget } from './targeting';
import { emitEvent } from './events';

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
    state.projectiles.push({
      id: nextId(),
      x: bow.x,
      y: bow.y,
      targetId: target.id,
      damage,
      speed: BALANCE.archer.projectileSpeed,
      kind: 'arrow',
      ...(stats.pierce > 0 ? { pierceLeft: stats.pierce, hitIds: [] } : {}),
      vx: Math.cos(angle) * BALANCE.archer.projectileSpeed,
      vy: Math.sin(angle) * BALANCE.archer.projectileSpeed,
    });
  }
  return true;
}

export function updateGuardian(state: GameState, deltaMs: number): void {
  if (state.phase === 'paused') return;
  regenerateGuardian(state, deltaMs);
  if (state.guardianHealth <= 0) return;
  state.guardianAttackTimerMs -= deltaMs;
  if (state.guardianAttackTimerMs > 0) return;
  const target = state.monsters.find(
    (monster) =>
      monster.kind === 'ground' &&
      monster.health > 0 &&
      Math.abs(monster.x - BALANCE.guardian.blockX) <= guardianRange(BALANCE.fieldWidth),
  );
  if (!target) return;
  const damage = guardianAttackDamage(state);
  damageMonster(state, target, damage);
  if (target.health > 0) target.x += BALANCE.guardian.knockback;
  state.guardianAttackTimerMs = BALANCE.guardian.attackIntervalMs;
  emitEvent(state, 'guard', target.x, target.y, damage);
}

export function moveProjectiles(state: GameState, deltaMs: number): void {
  const survivors: ProjectileState[] = [];
  for (const projectile of state.projectiles) {
    if (projectile.kind !== 'fireball') {
      const target = state.monsters.find((monster) => monster.id === projectile.targetId);
      if (projectile.vx === undefined || projectile.vy === undefined) {
        if (!target) continue;
        const length = Math.hypot(target.x - projectile.x, target.y - projectile.y) || 1;
        projectile.vx = ((target.x - projectile.x) / length) * projectile.speed;
        projectile.vy = ((target.y - projectile.y) / length) * projectile.speed;
      }
      const nextX = projectile.x + (projectile.vx * deltaMs) / 1000;
      const nextY = projectile.y + (projectile.vy * deltaMs) / 1000;
      if (resolveArrowHits(state, projectile, nextX, nextY)) continue;
      projectile.x = nextX;
      projectile.y = nextY;
      if (nextX >= 0 && nextX <= BALANCE.fieldWidth && nextY >= 0 && nextY <= BALANCE.fieldHeight) {
        survivors.push(projectile);
      }
      continue;
    }
    const target = state.monsters.find((monster) => monster.id === projectile.targetId);
    if (target?.health) {
      projectile.impactX = target.x;
      projectile.impactY = target.y;
    }
    const impactX = projectile.impactX ?? target?.x;
    const impactY = projectile.impactY ?? target?.y;
    if (impactX === undefined || impactY === undefined) continue;
    const dx = impactX - projectile.x;
    const dy = impactY - projectile.y;
    const distance = Math.hypot(dx, dy);
    const step = (projectile.speed * deltaMs) / 1000;
    if (distance <= step + 8) {
      {
        const victims = state.monsters.filter(
          (monster) =>
            monster.health > 0 &&
            Math.hypot(monster.x - impactX, monster.y - impactY) <= BALANCE.mage.radius,
        );
        for (const victim of victims) damageMonster(state, victim, projectile.damage);
        emitEvent(state, 'magic', impactX, impactY, projectile.damage, projectile.element);
      }
      continue;
    }
    projectile.x += (dx / distance) * step;
    projectile.y += (dy / distance) * step;
    survivors.push(projectile);
  }
  state.projectiles = survivors;
}

/** 이동 구간의 충돌을 가까운 순서로 처리한다. 관통이 남아 있으면 계속 날아가고, 멈추면 true. */
function resolveArrowHits(
  state: GameState,
  projectile: ProjectileState,
  nextX: number,
  nextY: number,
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
    damageMonster(state, hit, pierceDamage(projectile.damage, projectile.hitIds?.length ?? 0));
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

export function damageMonster(state: GameState, monster: MonsterState, damage: number): void {
  if (monster.health <= 0) return;
  monster.health = Math.max(0, monster.health - damage);
  monster.hitFlashMs = 110;
  emitEvent(state, 'hit', monster.x, monster.y, damage);
  if (monster.health === 0) {
    state.gold += monster.gold;
    if (state.phase === 'wave') state.waveDefeated += 1;
    emitEvent(state, 'kill', monster.x, monster.y);
    emitEvent(state, 'gold', monster.x, monster.y - 20, monster.gold);
    state.message = `${monster.kind === 'air' ? '공중' : '지상'} 몬스터 처치 +${monster.gold}G`;
  }
}

export function moveMonsters(state: GameState, deltaMs: number): boolean {
  for (const monster of state.monsters) {
    if (monster.health <= 0) continue;
    monster.hitFlashMs = Math.max(0, (monster.hitFlashMs ?? 0) - deltaMs);
    monster.slowMs = Math.max(0, (monster.slowMs ?? 0) - deltaMs);
    const blocked =
      monster.kind === 'ground' &&
      state.guardianHealth > 0 &&
      Math.abs(monster.x - BALANCE.guardian.blockX) <= BALANCE.guardian.blockRange;
    if (blocked) {
      monster.attackTimerMs =
        (monster.attackTimerMs ?? BALANCE.guardian.enemyAttackIntervalMs) - deltaMs;
      if (monster.attackTimerMs <= 0) {
        state.guardianHealth = Math.max(
          0,
          state.guardianHealth - guardianDamageTaken(state, monster.damage),
        );
        monster.attackTimerMs = BALANCE.guardian.enemyAttackIntervalMs;
        emitEvent(state, 'guard', BALANCE.guardian.blockX, BALANCE.groundY, monster.damage);
        if (state.guardianHealth === 0)
          state.message = '수호기사 퇴장 · 웨이브 종료 후 부활합니다.';
      }
      if (state.guardianHealth > 0) continue;
    }
    monster.x -= (monster.speed * (monster.slowMs ? 0.42 : 1) * deltaMs) / 1000;
    if (monster.x <= BALANCE.castleX + 22) {
      monster.health = 0;
      if (state.phase === 'wave') {
        state.castleHealth = Math.max(0, state.castleHealth - monster.damage);
        state.message = `성이 공격받았습니다. -${monster.damage} HP`;
        emitEvent(state, 'castle', BALANCE.castleX, BALANCE.groundY, monster.damage);
        if (state.castleHealth === 0) return true;
      }
    }
  }
  return false;
}

export function removeDefeatedMonsters(state: GameState): void {
  state.monsters = state.monsters.filter((monster) => monster.health > 0);
}
