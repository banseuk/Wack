import { describe, expect, it } from 'vitest';
import { GameWorld } from '../../src/game/core/GameWorld';
import {
  EFFECT_LIMITS,
  ImpactBudget,
  PooledList,
  mergeNumbers,
} from '../../src/game/scenes/EffectPool';
import { cachedTarget } from '../../src/game/systems/targetCache';
import { moveProjectiles } from '../../src/game/systems/combat';
import {
  acquireProjectile,
  pooledProjectileCount,
  releaseProjectile,
} from '../../src/game/systems/projectilePool';
import { updateMagic } from '../../src/game/systems/magic';
import type { MonsterState } from '../../src/game/state/GameState';

const monster = (id: number, x: number): MonsterState => ({
  id,
  kind: 'ground',
  x,
  y: 360,
  health: 100,
  maxHealth: 100,
  speed: 0,
  damage: 0,
  gold: 1,
});

describe('이펙트 풀', () => {
  it('상한을 넘으면 새 객체를 만들지 않고, 반납한 객체를 다시 쓴다', () => {
    let created = 0;
    const pool = new PooledList(() => ({ life: 0, serial: ++created }), 3);
    for (let i = 0; i < 5; i += 1) {
      const item = pool.acquire();
      if (item) item.life = 1;
    }
    expect(pool.active).toHaveLength(3);
    expect(created).toBe(3);
    pool.active[1]!.life = 0;
    pool.sweep((item) => item.life > 0);
    expect(pool.active).toHaveLength(2);
    expect(pool.freeCount).toBe(1);
    pool.acquire();
    expect(created).toBe(3);
  });

  it('프레임 예산은 가까운 같은 종류를 합치고 프레임당 상한을 지킨다', () => {
    const budget = new ImpactBudget(3, 24);
    expect(budget.allow('magic:fire', 100, 100)).toBe(true);
    expect(budget.allow('magic:fire', 110, 105)).toBe(false);
    expect(budget.allow('magic:ice', 110, 105)).toBe(true);
    expect(budget.allow('magic:fire', 300, 100)).toBe(true);
    expect(budget.allow('magic:fire', 600, 100)).toBe(false);
    budget.reset();
    expect(budget.allow('magic:fire', 100, 100)).toBe(true);
    expect(EFFECT_LIMITS.particles).toBeGreaterThan(0);
  });

  it('같은 프레임의 가까운 피해 숫자는 하나로 합친다', () => {
    const merged = mergeNumbers(
      [
        { x: 100, y: 100, value: 5 },
        { x: 104, y: 102, value: 7 },
        { x: 300, y: 100, value: 1 },
      ],
      14,
    );
    expect(merged).toEqual([
      { x: 100, y: 100, value: 12 },
      { x: 300, y: 100, value: 1 },
    ]);
  });
});

describe('투사체 풀', () => {
  it('재사용 시 이전 관통·속도 값이 남지 않는다', () => {
    const used = acquireProjectile({
      id: 1,
      x: 0,
      y: 0,
      targetId: 1,
      damage: 1,
      speed: 1,
      pierceLeft: 3,
      hitIds: [4],
      vx: 5,
    });
    releaseProjectile(used);
    const before = pooledProjectileCount();
    const reused = acquireProjectile({ id: 2, x: 1, y: 1, targetId: 2, damage: 2, speed: 2 });
    expect(pooledProjectileCount()).toBe(before - 1);
    expect(reused).toBe(used);
    expect(reused.pierceLeft).toBeUndefined();
    expect(reused.hitIds).toBeUndefined();
    expect(reused.vx).toBeUndefined();
    expect(reused.id).toBe(2);
  });

  it('소멸한 투사체는 풀로 반납된다', () => {
    const world = new GameWorld();
    world.state.projectiles = [{ id: 3, x: 0, y: 0, targetId: 999, damage: 1, speed: 100 }];
    const before = pooledProjectileCount();
    moveProjectiles(world.state, 16);
    expect(world.state.projectiles).toHaveLength(0);
    expect(pooledProjectileCount()).toBe(before + 1);
  });
});

describe('대상 캐시', () => {
  it('유효한 대상은 재탐색 간격 동안 유지하고, 간격이 지나면 더 가까운 적으로 바꾼다', () => {
    const cache = { targetId: null as number | null, retargetMs: 0 };
    const far = monster(1, 500);
    const monsters = [far];
    expect(cachedTarget(cache, monsters, 0, 900, 16, 200)?.id).toBe(1);
    monsters.push(monster(2, 300));
    expect(cachedTarget(cache, monsters, 0, 900, 100, 200)?.id).toBe(1);
    expect(cachedTarget(cache, monsters, 0, 900, 100, 200)?.id).toBe(2);
  });

  it('대상이 죽으면 간격과 무관하게 즉시 다시 찾는다', () => {
    const cache = { targetId: null as number | null, retargetMs: 0 };
    const first = monster(1, 300);
    const monsters = [first, monster(2, 400)];
    cachedTarget(cache, monsters, 0, 900, 16, 200);
    first.health = 0;
    expect(cachedTarget(cache, monsters, 0, 900, 16, 200)?.id).toBe(2);
  });

  it('마법사 100명이 같은 프레임에 한 번 탐색한 대상을 공유한다', () => {
    const world = new GameWorld();
    world.state.clearedWave = 5;
    world.state.mages = Array.from({ length: 100 }, () => ({
      element: 'fire' as const,
      attackTimerMs: 0,
      skillTimerMs: 99999,
    }));
    world.state.mageCount = 100;
    world.state.monsters = [monster(7, 450)];
    updateMagic(world.state, 16, () => 1);
    expect(world.state.mageTarget.targetId).toBe(7);
    expect(world.state.projectiles.every((p) => p.targetId === 7)).toBe(true);
    expect(world.state.projectiles).toHaveLength(100);
  });
});
