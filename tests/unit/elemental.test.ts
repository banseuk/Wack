import { describe, expect, it } from 'vitest';
import { GameWorld } from '../../src/game/core/GameWorld';
import {
  ELEMENTAL_MAGE,
  elementalAttackDamage,
  elementalSkyPosition,
} from '../../src/data/elemental';
import { BALANCE } from '../../src/data/balance';
import { ELEMENT_IDS, type Element } from '../../src/data/units';
import { HYBRID_IDS } from '../../src/data/mageFusion';
import { mageBatchCost } from '../../src/game/systems/economy';
import { canTransformElemental } from '../../src/game/systems/elementalFusion';
import { updateElementalMages } from '../../src/game/systems/elementalMagic';
import { damageMonster } from '../../src/game/systems/combat';
import type { MonsterState } from '../../src/game/state/GameState';

const monster = (id: number, x: number, health = 100000): MonsterState => ({
  id,
  kind: 'ground',
  x,
  y: 360,
  health,
  maxHealth: health,
  speed: 0,
  damage: 0,
  gold: 17,
});

const mage = (element: Element, attackTimerMs = 0) => ({
  element,
  attackTimerMs,
  skillTimerMs: 99999,
});

function worldWith(elements: Element[]): GameWorld {
  const world = new GameWorld();
  world.state.clearedWave = 5;
  world.state.mages = elements.map((element) => mage(element));
  world.state.mageCount = elements.length;
  return world;
}

describe('마법사 뽑기 비용', () => {
  it('10회 일괄 비용은 누적 뽑기 횟수와 무관하게 50000G다', () => {
    const world = new GameWorld();
    world.state.magesSummoned = 3;
    expect(mageBatchCost(world.state, 10)).toBe(50000);
  });
});

describe('엘리멘털 변신', () => {
  it('일반 또는 조합 종류가 하나라도 없으면 변신할 수 없다', () => {
    const world = worldWith(['fire', 'water', 'ice', 'lightning', 'lightning']);
    expect(canTransformElemental(world.state)).toBe(false);
    expect(world.transformElemental()).toBe(false);
    expect(world.state.mages).toHaveLength(5);
    expect(world.state.message).toContain('땅');
    const baseOnly = worldWith([...ELEMENT_IDS]);
    expect(canTransformElemental(baseOnly.state)).toBe(false);
    expect(baseOnly.transformElemental()).toBe(false);
    expect(baseOnly.state.message).toContain('바람');
  });

  it('웨이브 6 미만에서는 세트가 있어도 잠겨 있다', () => {
    const world = worldWith([...ELEMENT_IDS]);
    world.state.clearedWave = 4;
    expect(world.transformElemental()).toBe(false);
  });

  it('일반 5종과 조합 4종을 1명씩 소모해 엘리멘털 1명이 되고 나머지는 남는다', () => {
    const world = worldWith([...ELEMENT_IDS, 'fire', 'ice']);
    world.state.hybridMages = HYBRID_IDS.map((kind) => ({
      kind,
      star: 1,
      attackTimerMs: 0,
      skillTimerMs: 0,
    }));
    world.state.mages[0]!.attackTimerMs = 700;
    expect(world.transformElemental()).toBe(true);
    expect(world.state.elementalMages).toEqual([{ attackTimerMs: 700, power: 1, recruits: 13 }]);
    expect(world.state.mages.map((unit) => unit.element)).toEqual(['fire', 'ice']);
    expect(world.state.hybridMages).toHaveLength(0);
    expect(world.state.mageCount).toBe(2);
    expect(world.transformElemental()).toBe(false);
  });

  it('자동으로 변신하지 않는다(수동 버튼만)', () => {
    const world = new GameWorld(() => 0);
    world.state.clearedWave = 5;
    world.state.gold = 1e7;
    for (const element of ELEMENT_IDS) {
      world.state.mages.push(mage(element));
    }
    world.buyMage();
    expect(world.state.elementalMages).toHaveLength(0);
  });

  it('수호기사 머리 위에서 서로 겹치지 않는 위치를 사용한다', () => {
    for (let i = 0; i < ELEMENTAL_MAGE.skySlots; i += 1) {
      const { x, y } = elementalSkyPosition(i);
      expect(y).toBeLessThan(BALANCE.groundY - 70);
      expect(x).toBeGreaterThan(BALANCE.guardian.blockX - 70);
      expect(x).toBeLessThan(BALANCE.guardian.blockX + 70);
    }
  });
});

describe('엘리멘털 즉발 연쇄 평타', () => {
  it('투사체 없이 가까운 적 최대 20명에게 체인마다 1%씩 줄어든 피해를 준다', () => {
    const world = worldWith([]);
    world.state.elementalMages = [{ attackTimerMs: 0 }];
    world.state.monsters = Array.from({ length: 21 }, (_, index) =>
      monster(index + 1, 400 + index * 9),
    );
    let id = 100;
    updateElementalMages(world.state, 16, () => id++);
    const damage = elementalAttackDamage(0);
    world.state.monsters.slice(0, 20).forEach((entry, hop) => {
      expect(100000 - entry.health).toBeCloseTo(damage * 0.99 ** hop, 3);
    });
    expect(world.state.monsters[20]!.health).toBe(100000);
    expect(world.state.projectiles).toHaveLength(0);
    expect(world.state.events.some((event) => event.type === 'chain')).toBe(true);
    expect(world.state.elementalMages[0]!.attackMotionMs).toBe(280);
  });

  it('처치 골드는 +G 이벤트로만 알리고 하단 상태 문구는 바꾸지 않는다', () => {
    const world = new GameWorld();
    world.state.message = '대기';
    const target = monster(5, 300, 5);
    world.state.monsters = [target];
    damageMonster(world.state, target, 10);
    expect(world.state.message).toBe('대기');
    expect(world.state.events.some((e) => e.type === 'gold' && e.value === 17)).toBe(true);
  });
});

describe('마법사 1회 강화와 조감도 대형', () => {
  it('첫 강화는 2500G이고 이후 레벨마다 점진적으로 비싸진다', async () => {
    const { mageUpgradeCost } = await import('../../src/game/systems/economy');
    expect(mageUpgradeCost(0)).toBe(2500);
    for (let level = 0; level < 10; level += 1)
      expect(mageUpgradeCost(level + 1)).toBeGreaterThan(mageUpgradeCost(level));
    const world = new GameWorld();
    world.state.clearedWave = 5;
    world.state.gold = 2500;
    expect(world.upgradeMage()).toBe(true);
    expect(world.state.gold).toBe(0);
    expect(world.state.mageSkillLevel).toBe(1);
    expect(world.upgradeMage()).toBe(false);
  });

  it('같은 속성이 8명을 넘어도 한 줄로 쌓지 않고 앞뒤 줄·좌우 열로 퍼진다', async () => {
    const { MAGE_FORMATION, MAGE_SLOTS_PER_ELEMENT, magePositions } =
      await import('../../src/data/units');
    const { BALANCE } = await import('../../src/data/balance');
    const feet = magePositions(Array.from({ length: 20 }, () => ({ element: 'fire' as const })));
    const visible = feet.filter((foot) => !foot.overflow);
    expect(visible).toHaveLength(MAGE_SLOTS_PER_ELEMENT);
    expect(new Set(visible.map((foot) => `${foot.x},${foot.y}`)).size).toBe(visible.length);
    expect(new Set(visible.map((foot) => foot.x)).size).toBeGreaterThan(MAGE_FORMATION.columns);
    const height = Math.max(...visible.map((f) => f.y)) - Math.min(...visible.map((f) => f.y));
    expect(height).toBeLessThan(8 * 15);
    expect(feet[2]!.y).toBe(feet[0]!.y + 0); // 앞줄 첫·셋째 열은 같은 깊이
    expect(feet[3]!.y).toBeLessThan(feet[0]!.y); // 넷째부터 뒷줄(화면 안쪽)
    expect(feet.slice(MAGE_SLOTS_PER_ELEMENT).every((foot) => foot.overflow)).toBe(true);
    for (const element of ELEMENT_IDS) {
      const block = magePositions(Array.from({ length: 15 }, () => ({ element })));
      for (const foot of block) expect(foot.x).toBeLessThan(BALANCE.castleX);
    }
  });
});
