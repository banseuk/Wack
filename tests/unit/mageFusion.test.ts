import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/data/balance';
import {
  HYBRIDS,
  HYBRID_IDS,
  HYBRID_ATTACK,
  MAGMA_POOL,
  hybridBattlePosition,
  mageStarPower,
} from '../../src/data/mageFusion';
import type { Element } from '../../src/data/units';
import { GameWorld } from '../../src/game/core/GameWorld';
import type { MageState } from '../../src/game/state/GameState';
import { decodeProgress, encodeProgress } from '../../src/game/state/progressCodec';
import { hybridStar, mergeableStar } from '../../src/game/systems/mageFusion';
import { elementalAttackDamage } from '../../src/data/elemental';
import { moveProjectiles, updateMagmaPools } from '../../src/game/systems/combat';
import { moveMonsters } from '../../src/game/systems/monsterCombat';
import { updateMagic } from '../../src/game/systems/magic';

const mage = (element: Element, star = 1): MageState => ({
  element,
  attackTimerMs: 0,
  skillTimerMs: 1000,
  ...(star > 1 ? { star } : {}),
});

function worldWith(mages: MageState[]): GameWorld {
  const world = new GameWorld();
  world.state.clearedWave = 10;
  world.state.mages = mages;
  world.state.mageCount = mages.length;
  world.state.magesSummoned = mages.reduce((sum, m) => sum + 3 ** ((m.star ?? 1) - 1), 0);
  return world;
}

describe('같은 속성 ★ 합성', () => {
  it('랜덤 뽑기에서 아홉 속성이 모두 직접 등장한다', () => {
    for (let roll = 0; roll < 9; roll += 1) {
      const world = new GameWorld(() => (roll + 0.1) / 9);
      world.state.clearedWave = 5;
      world.state.gold = 5000;
      expect(world.buyMage()).toBe(true);
      expect(world.state.mages.length + world.state.hybridMages.length).toBe(1);
      expect(decodeProgress(encodeProgress(world.state)).kind).toBe('valid');
    }
  });
  it('같은 속성·같은 ★ 3명을 ★1 높은 1명으로 합친다', () => {
    const world = worldWith([mage('fire'), mage('fire'), mage('water'), mage('fire')]);
    expect(world.fuseMages({ type: 'star', element: 'fire' })).toBe(true);
    expect(world.state.mages).toHaveLength(2);
    expect(world.state.mages.filter((m) => m.element === 'fire')).toEqual([
      expect.objectContaining({ star: 2 }),
    ]);
    expect(world.state.mageCount).toBe(2);
  });

  it('★가 섞여 있으면 3명이 모인 낮은 ★부터 합치고 ★3이 최대다', () => {
    const world = worldWith([mage('ice', 2), mage('ice', 2), mage('ice', 2), mage('ice', 3)]);
    expect(mergeableStar(world.state, 'ice')).toBe(2);
    expect(world.fuseMages({ type: 'star', element: 'ice' })).toBe(true);
    expect(world.state.mages.map((m) => m.star)).toEqual([3, 3]);
    expect(world.fuseMages({ type: 'star', element: 'ice' })).toBe(false);
    const three = worldWith([mage('ice', 3), mage('ice', 3), mage('ice', 3)]);
    expect(mergeableStar(three.state, 'ice')).toBeNull();
  });

  it('★ 단계에 따라 평타 피해가 커진다', () => {
    expect(mageStarPower(1)).toBe(1);
    expect(mageStarPower(2)).toBeGreaterThan(3);
    expect(mageStarPower(3)).toBeGreaterThan(mageStarPower(2) * 3);
  });
});

describe('확장 속성 마법사', () => {
  it('서로 다른 속성은 합성되지 않고 같은 확장 속성·같은 ★ 3명만 강화된다', () => {
    const world = worldWith([mage('fire', 2), mage('water'), mage('water', 2), mage('earth')]);
    expect(hybridStar(world.state, 'steam')).toBeNull();
    expect(world.fuseMages({ type: 'hybrid', kind: 'steam' })).toBe(false);
    world.state.hybridMages = Array.from({ length: 3 }, () => ({
      kind: 'steam',
      star: 1,
      recruits: 1,
      attackTimerMs: 0,
      skillTimerMs: 0,
    }));
    world.state.magesSummoned += 3;
    expect(hybridStar(world.state, 'steam')).toBe(1);
    expect(world.fuseMages({ type: 'hybrid', kind: 'steam' })).toBe(true);
    expect(world.state.hybridMages).toEqual([
      expect.objectContaining({ kind: 'steam', star: 2, recruits: 3 }),
    ]);
    expect(world.state.mages).toHaveLength(4);
    expect(world.fuseMages({ type: 'hybrid', kind: 'magma' })).toBe(false);
  });

  it('조합 마법사 스킬은 재료 두 속성 스킬의 초당 피해 합보다 강하다', async () => {
    const { ELEMENTS } = await import('../../src/data/units');
    for (const spec of Object.values(HYBRIDS)) {
      const base = spec.recipe.reduce(
        (sum, e) => sum + ELEMENTS[e].damage / ELEMENTS[e].intervalMs,
        0,
      );
      expect(spec.damage / spec.intervalMs).toBeGreaterThan(base);
      expect(spec.attackMultiplier).toBeGreaterThan(0);
    }
  });

  it('조합 마법사도 평타 투사체를 쏜다', () => {
    const world = worldWith([]);
    world.state.hybridMages = [{ kind: 'magma', star: 1, attackTimerMs: 0, skillTimerMs: 5000 }];
    world.state.monsters = [
      {
        id: 1,
        kind: 'ground',
        x: 300,
        y: 364,
        health: 1e6,
        maxHealth: 1e6,
        speed: 0,
        damage: 1,
        gold: 1,
      },
    ];
    world.update(16);
    const shot = world.state.projectiles.find((p) => p.kind === 'fireball');
    expect(shot?.damage).toBeCloseTo(BALANCE.mage.damage * HYBRIDS.magma.attackMultiplier);
    expect(shot?.magmaPool).toBe(true);
  });

  it('용암 평타가 적중하면 지대 안의 적에게 지속 피해를 주고 종료된다', () => {
    const world = worldWith([]);
    const target = {
      id: 1,
      kind: 'ground' as const,
      x: 300,
      y: 364,
      health: 1000,
      maxHealth: 1000,
      speed: 0,
      damage: 1,
      gold: 1,
    };
    const nearby = { ...target, id: 2, x: 300 + MAGMA_POOL.radius - 1 };
    const outside = { ...target, id: 3, x: 300 + MAGMA_POOL.radius + 1 };
    world.state.monsters = [target, nearby, outside];
    world.state.projectiles = [
      {
        id: 4,
        x: 300,
        y: 364,
        targetId: 1,
        damage: 20,
        speed: 100,
        kind: 'fireball',
        element: 'fire',
        magmaPool: true,
      },
    ];
    moveProjectiles(world.state, 16);
    expect(world.state.magmaPools).toHaveLength(1);
    const afterImpact = [target.health, nearby.health, outside.health];
    updateMagmaPools(world.state, MAGMA_POOL.tickMs - 1);
    expect([target.health, nearby.health, outside.health]).toEqual(afterImpact);
    updateMagmaPools(world.state, 1);
    expect(target.health).toBeCloseTo(afterImpact[0]! - 20 * MAGMA_POOL.tickDamageMultiplier);
    expect(nearby.health).toBeCloseTo(afterImpact[1]! - 20 * MAGMA_POOL.tickDamageMultiplier);
    expect(outside.health).toBe(afterImpact[2]);
    updateMagmaPools(world.state, MAGMA_POOL.durationMs);
    expect(world.state.magmaPools).toHaveLength(0);
  });

  it('적을 맞히지 못한 용암 평타는 지대를 만들지 않는다', () => {
    const world = worldWith([]);
    world.state.projectiles = [
      {
        id: 4,
        x: 300,
        y: 364,
        targetId: 1,
        damage: 20,
        speed: 100,
        kind: 'fireball',
        element: 'fire',
        magmaPool: true,
        impactX: 300,
        impactY: 364,
      },
    ];
    moveProjectiles(world.state, 16);
    expect(world.state.magmaPools).toHaveLength(0);
  });

  it('결빙 평타는 착탄 지점의 적을 최대 5명, 1초간 멈춘다', () => {
    const world = worldWith([]);
    world.state.monsters = Array.from({ length: 6 }, (_, index) => ({
      id: index + 1,
      kind: 'ground' as const,
      x: 300 + index * 5,
      y: 364,
      health: 100,
      maxHealth: 100,
      speed: 20,
      damage: 1,
      gold: 1,
    }));
    world.state.projectiles = [
      {
        id: 10,
        x: 300,
        y: 364,
        targetId: 1,
        damage: 4,
        speed: 100,
        kind: 'fireball',
        frostPillar: true,
      },
    ];
    moveProjectiles(world.state, 16);
    expect(world.state.monsters.filter((m) => m.freezeMs === 1000)).toHaveLength(5);
    moveMonsters(world.state, 500);
    expect(world.state.monsters[0]!.x).toBe(300);
    moveMonsters(world.state, 500);
    expect(world.state.monsters[0]!.freezeMs).toBe(0);
  });

  it('바람 평타 회오리는 지나간 모든 적을 한 번씩 공격한다', () => {
    const world = worldWith([]);
    world.state.monsters = [300, 350, 390].map((x, index) => ({
      id: index + 1,
      kind: 'ground' as const,
      x,
      y: 364,
      health: 100,
      maxHealth: 100,
      speed: 0,
      damage: 1,
      gold: 1,
    }));
    world.state.projectiles = [
      {
        id: 10,
        x: 200,
        y: 364,
        targetId: 1,
        damage: BALANCE.mage.damage * HYBRID_ATTACK.wind.damageMultiplier,
        speed: HYBRID_ATTACK.wind.speed,
        kind: 'tornado',
      },
    ];
    moveProjectiles(world.state, 500);
    moveProjectiles(world.state, 500);
    expect(world.state.monsters.map((m) => m.health)).toEqual(
      [1, 2, 3].map(() => 100 - BALANCE.mage.damage * HYBRID_ATTACK.wind.damageMultiplier),
    );
  });

  it('수정 마법사는 수호기사 옆에서 단일 근접 공격하고 적의 공격을 방어한다', () => {
    const world = worldWith([]);
    const x = hybridBattlePosition('thunderstorm', 0).x;
    world.state.hybridMages = [
      {
        kind: 'thunderstorm',
        star: 1,
        attackTimerMs: 0,
        skillTimerMs: 0,
        health: HYBRID_ATTACK.crystal.maxHealth,
      },
    ];
    world.state.monsters = [x, x + 8].map((at, index) => ({
      id: index + 1,
      kind: 'ground' as const,
      x: at,
      y: 364,
      health: 100,
      maxHealth: 100,
      speed: 20,
      damage: 100,
      gold: 1,
    }));
    updateMagic(world.state, 16, () => 10);
    expect(world.state.monsters.filter((m) => m.health < 100)).toHaveLength(1);
    const health = world.state.hybridMages[0]!.health!;
    moveMonsters(world.state, BALANCE.guardian.enemyAttackIntervalMs);
    const mitigated = Math.round(10000 / (100 + HYBRID_ATTACK.crystal.armor));
    expect(world.state.hybridMages[0]!.health).toBe(health - 2 * mitigated);
    expect(world.state.monsters[0]!.x).toBe(x);
  });
});

describe('엘리멘털 변신과 ★', () => {
  it('속성마다 가장 높은 ★을 재료로 쓰고 ★ 배율 평균만큼 강해진다', () => {
    const world = worldWith([
      mage('fire'),
      mage('fire', 3),
      mage('water', 2),
      mage('lightning'),
      mage('earth'),
      mage('ice'),
    ]);
    world.state.hybridMages = HYBRID_IDS.map((kind) => ({
      kind,
      star: kind === 'magma' ? 2 : 1,
      attackTimerMs: 0,
      skillTimerMs: 0,
    }));
    world.state.magesSummoned += 3 * 2 + 2 * 3;
    expect(world.transformElemental()).toBe(true);
    expect(world.state.mages).toEqual([expect.objectContaining({ element: 'fire' })]);
    expect(world.state.mages[0]!.star).toBeUndefined();
    const unit = world.state.elementalMages[0]!;
    expect(unit.power).toBeCloseTo((12 + 3.5 + 1 + 1 + 1 + 3.5 + 3) / 9);
    expect(unit.recruits).toBe(9 + 3 + 3 + 3 * 2 + 2 * 3);
    expect(decodeProgress(encodeProgress(world.state)).kind).toBe('valid');
    expect(elementalAttackDamage(0) * unit.power!).toBeGreaterThan(elementalAttackDamage(0));
  });
});

describe('합성 저장', () => {
  it('★·조합·엘리멘털 강도를 저장하고 복원한다', () => {
    const world = worldWith([mage('fire', 2), mage('fire'), mage('water'), mage('ice')]);
    world.state.hybridMages = Array.from({ length: 3 }, () => ({
      kind: 'steam',
      star: 1,
      recruits: 1,
      attackTimerMs: 0,
      skillTimerMs: 0,
    }));
    world.state.magesSummoned += 3;
    world.fuseMages({ type: 'hybrid', kind: 'steam' });
    const decoded = decodeProgress(encodeProgress(world.state));
    expect(decoded.kind).toBe('valid');
    if (decoded.kind !== 'valid') return;
    expect(decoded.state.hybridMages).toEqual([
      expect.objectContaining({ kind: 'steam', star: 2, recruits: 3 }),
    ]);
    expect(decoded.state.mages.map((m) => m.star ?? 1)).toEqual([2, 1, 1, 1]);
    const tampered = JSON.parse(encodeProgress(world.state));
    tampered.mages[0].star = 4;
    expect(decodeProgress(JSON.stringify(tampered))).toEqual({ kind: 'invalid' });
  });
});
