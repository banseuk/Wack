import { describe, expect, it } from 'vitest';
import { GameWorld } from '../../src/game/core/GameWorld';
import {
  ELEMENTAL_MAGE,
  elementalAttackDamage,
  elementalSkyPosition,
  voidTickDamage,
} from '../../src/data/elemental';
import { RAMPART, archerPosition } from '../../src/data/balance';
import { ELEMENT_IDS, type Element } from '../../src/data/units';
import { mageBatchCost } from '../../src/game/systems/economy';
import { canTransformElemental } from '../../src/game/systems/elementalFusion';
import { updateElementalMages, updateVoidZones } from '../../src/game/systems/elementalMagic';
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
  it('10회 일괄 비용은 1000 + 500 × N의 10회 합이다', () => {
    const world = new GameWorld();
    world.state.magesSummoned = 3;
    const expected = Array.from({ length: 10 }, (_, i) => 1000 + 500 * (3 + i)).reduce(
      (a, b) => a + b,
    );
    expect(mageBatchCost(world.state, 10)).toBe(expected);
  });
});

describe('엘리멘털 변신', () => {
  it('5속성 중 하나라도 없으면 변신할 수 없다', () => {
    const world = worldWith(['fire', 'water', 'ice', 'lightning', 'lightning']);
    expect(canTransformElemental(world.state)).toBe(false);
    expect(world.transformElemental()).toBe(false);
    expect(world.state.mages).toHaveLength(5);
    expect(world.state.message).toContain('땅');
  });

  it('웨이브 6 미만에서는 세트가 있어도 잠겨 있다', () => {
    const world = worldWith([...ELEMENT_IDS]);
    world.state.clearedWave = 4;
    expect(world.transformElemental()).toBe(false);
  });

  it('각 속성 1명씩 5명을 소모해 엘리멘털 1명이 되고 나머지는 남는다', () => {
    const world = worldWith([...ELEMENT_IDS, 'fire', 'ice']);
    world.state.mages[0]!.attackTimerMs = 700;
    expect(world.transformElemental()).toBe(true);
    expect(world.state.elementalMages).toEqual([{ attackTimerMs: 700 }]);
    expect(world.state.mages.map((unit) => unit.element)).toEqual(['fire', 'ice']);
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

  it('하늘 라인은 궁수 성벽 맨 윗줄보다 위, 성(그리드 3) 왼쪽에 있다', () => {
    const topArcherY = Math.min(
      ...Array.from({ length: RAMPART.rows * 20 }, (_, i) => archerPosition(i).y),
    );
    for (let i = 0; i < ELEMENTAL_MAGE.skySlots; i += 1) {
      const { x, y } = elementalSkyPosition(i);
      expect(y).toBeLessThan(topArcherY - 30);
      expect(x).toBeLessThanOrEqual(240);
    }
  });
});

describe('엘리멘털 평타와 블랙홀', () => {
  it('어둠 구체가 닿으면 평타 피해 후 블랙홀이 남는다', () => {
    const world = worldWith([]);
    world.state.elementalMages = [{ attackTimerMs: 0 }];
    world.state.monsters = [monster(1, 400)];
    let id = 100;
    updateElementalMages(world.state, 16, () => id++);
    expect(world.state.shadowOrbs).toHaveLength(1);
    world.state.elementalMages[0]!.attackTimerMs = 1e9; // 두 번째 발사를 막아 1발만 검증
    for (let i = 0; i < 200 && world.state.shadowOrbs.length; i += 1)
      updateElementalMages(world.state, 16, () => id++);
    const damage = elementalAttackDamage(0);
    expect(world.state.monsters[0]!.health).toBeLessThanOrEqual(100000 - damage);
    expect(world.state.voidZones).toHaveLength(1);
    expect(world.state.voidZones[0]!.tickDamage).toBe(voidTickDamage(damage));
  });

  it('블랙홀 도트는 초당 평타 공격력의 50%를 반경 안 모든 몬스터에게 준다', () => {
    const world = worldWith([]);
    const attack = elementalAttackDamage(0);
    world.state.monsters = [monster(1, 500), monster(2, 540), monster(3, 700)];
    world.state.voidZones = [
      {
        id: 9,
        x: 500,
        y: 360,
        radius: ELEMENTAL_MAGE.voidRadius,
        remainingMs: ELEMENTAL_MAGE.voidDurationMs,
        tickTimerMs: ELEMENTAL_MAGE.voidTickMs,
        tickDamage: voidTickDamage(attack),
      },
    ];
    for (let t = 0; t < 1000; t += 100) updateVoidZones(world.state, 100);
    expect(100000 - world.state.monsters[0]!.health).toBeCloseTo(attack * 0.5);
    expect(100000 - world.state.monsters[1]!.health).toBeCloseTo(attack * 0.5);
    expect(world.state.monsters[2]!.health).toBe(100000);
    for (let t = 0; t < 2000; t += 100) updateVoidZones(world.state, 100);
    expect(100000 - world.state.monsters[0]!.health).toBeCloseTo(attack * 0.5 * 3);
    expect(world.state.voidZones).toHaveLength(0);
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
