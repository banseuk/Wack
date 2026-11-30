import { BALANCE, archerBowPosition, archerPosition } from '../../data/balance';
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

  const damage =
    BALANCE.archer.baseDamage + state.archerDamageLevel * BALANCE.archer.damagePerUpgrade;
  const projectile: ProjectileState = {
    id: nextId(),
    x: bow.x,
    y: bow.y,
    targetId: target.id,
    damage,
    speed: BALANCE.archer.projectileSpeed,
    kind: 'arrow',
  };
  const dx = target.x - projectile.x;
  const dy = target.y - projectile.y;
  const distance = Math.hypot(dx, dy) || 1;
  projectile.vx = (dx / distance) * projectile.speed;
  projectile.vy = (dy / distance) * projectile.speed;
  state.projectiles.push(projectile);
  return true;
}

export function fireMage(state: GameState, nextId: () => number): void {
  if (state.mageCount <= 0) return;
  const target = chooseTarget(state.monsters, 94, BALANCE.mage.range, 'nearest', state.targetZone);
  if (!target) return;
  state.projectiles.push({
    id: nextId(),
    x: 109,
    y: 234,
    targetId: target.id,
    damage: BALANCE.mage.damage * state.mageCount,
    speed: BALANCE.mage.projectileSpeed,
    kind: 'fireball',
    impactX: target.x,
    impactY: target.y,
  });
  emitEvent(state, 'magic', 109, 234);
}

export function activateFrost(state: GameState): boolean {
  if (state.phase === 'paused' || state.frostCooldownMs > 0 || state.mageCount <= 0) return false;
  const target = chooseTarget(state.monsters, 170, BALANCE.mage.range, 'nearest', state.targetZone);
  if (!target) {
    state.message = '스킬 범위에 적이 없습니다.';
    return false;
  }
  state.frostCooldownMs = BALANCE.frost.cooldownMs;
  for (const monster of state.monsters) {
    if (monster.health <= 0 || Math.abs(monster.x - target.x) > BALANCE.frost.radius) continue;
    monster.slowMs = BALANCE.frost.slowMs;
    damageMonster(state, monster, BALANCE.frost.damage);
  }
  emitEvent(state, 'frost', target.x, target.y);
  state.message = '빙결 폭풍 발동!';
  return true;
}

export function updateGuardian(state: GameState, deltaMs: number): void {
  if (state.guardianHealth <= 0) return;
  state.guardianAttackTimerMs -= deltaMs;
  if (state.guardianAttackTimerMs > 0) return;
  const target = state.monsters.find(
    (monster) =>
      monster.kind === 'ground' &&
      monster.health > 0 &&
      Math.abs(monster.x - BALANCE.guardian.blockX) <= BALANCE.guardian.blockRange,
  );
  if (!target) return;
  damageMonster(state, target, BALANCE.guardian.damage);
  if (target.health > 0) target.x += BALANCE.guardian.knockback;
  state.guardianAttackTimerMs = BALANCE.guardian.attackIntervalMs;
  emitEvent(state, 'guard', target.x, target.y, BALANCE.guardian.damage);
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
      const hit = firstArrowHit(state.monsters, projectile.x, projectile.y, nextX, nextY);
      if (hit) {
        hit.stuckArrows = Math.min(3, (hit.stuckArrows ?? 0) + 1);
        damageMonster(state, hit, projectile.damage);
        continue;
      }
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
        emitEvent(state, 'magic', impactX, impactY, projectile.damage);
      }
      continue;
    }
    projectile.x += (dx / distance) * step;
    projectile.y += (dy / distance) * step;
    survivors.push(projectile);
  }
  state.projectiles = survivors;
}

function firstArrowHit(
  monsters: MonsterState[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): MonsterState | undefined {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lengthSquared = dx * dx + dy * dy;
  let first: MonsterState | undefined;
  let firstTime = Infinity;
  for (const monster of monsters) {
    if (monster.health <= 0) continue;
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

function damageMonster(state: GameState, monster: MonsterState, damage: number): void {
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
      monster.x <= BALANCE.guardian.blockX + BALANCE.guardian.blockRange;
    if (blocked) {
      monster.attackTimerMs =
        (monster.attackTimerMs ?? BALANCE.guardian.enemyAttackIntervalMs) - deltaMs;
      if (monster.attackTimerMs <= 0) {
        state.guardianHealth = Math.max(0, state.guardianHealth - monster.damage);
        monster.attackTimerMs = BALANCE.guardian.enemyAttackIntervalMs;
        emitEvent(state, 'guard', BALANCE.guardian.blockX, BALANCE.groundY, monster.damage);
        if (state.guardianHealth === 0) state.message = '수호기사가 쓰러졌습니다. 다시 고용하세요.';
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
