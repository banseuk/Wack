import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/data/balance';
import { HYBRIDS, mageStarPower } from '../../src/data/mageFusion';
import type { Element } from '../../src/data/units';
import { GameWorld } from '../../src/game/core/GameWorld';
import type { MageState } from '../../src/game/state/GameState';
import { decodeProgress, encodeProgress } from '../../src/game/state/progressCodec';
import { hybridStar, mergeableStar } from '../../src/game/systems/mageFusion';
import { elementalAttackDamage } from '../../src/data/elemental';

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

describe('두 속성 조합 마법사', () => {
  it('같은 ★의 두 재료 속성 1명씩을 조합 마법사 1명으로 바꾼다', () => {
    const world = worldWith([mage('fire', 2), mage('water'), mage('water', 2), mage('earth')]);
    expect(hybridStar(world.state, 'steam')).toBe(2);
    expect(world.fuseMages({ type: 'hybrid', kind: 'steam' })).toBe(true);
    expect(world.state.hybridMages).toEqual([expect.objectContaining({ kind: 'steam', star: 2 })]);
    expect(world.state.mages.map((m) => [m.element, m.star ?? 1])).toEqual([
      ['water', 1],
      ['earth', 1],
    ]);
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
      expect(spec.attackMultiplier).toBeGreaterThan(2);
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
    expect(world.transformElemental()).toBe(true);
    expect(world.state.mages).toEqual([expect.objectContaining({ element: 'fire' })]);
    expect(world.state.mages[0]!.star).toBeUndefined();
    const unit = world.state.elementalMages[0]!;
    expect(unit.power).toBeCloseTo((12 + 3.5 + 1 + 1 + 1) / 5);
    expect(unit.recruits).toBe(9 + 3 + 3);
    expect(elementalAttackDamage(0) * unit.power!).toBeGreaterThan(elementalAttackDamage(0));
  });
});

describe('합성 저장', () => {
  it('★·조합·엘리멘털 강도를 저장하고 복원한다', () => {
    const world = worldWith([mage('fire', 2), mage('fire'), mage('water'), mage('ice')]);
    world.fuseMages({ type: 'hybrid', kind: 'steam' });
    const decoded = decodeProgress(encodeProgress(world.state));
    expect(decoded.kind).toBe('valid');
    if (decoded.kind !== 'valid') return;
    expect(decoded.state.hybridMages).toEqual([
      expect.objectContaining({ kind: 'steam', star: 1 }),
    ]);
    expect(decoded.state.mages.map((m) => m.star ?? 1)).toEqual([2, 1]);
    const tampered = JSON.parse(encodeProgress(world.state));
    tampered.mages[0].star = 4;
    expect(decodeProgress(JSON.stringify(tampered))).toEqual({ kind: 'invalid' });
  });
});
