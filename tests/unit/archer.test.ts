import { describe, expect, it } from 'vitest';
import {
  ARCHER_WALL_SLOTS,
  BALANCE,
  archerAttackInterval,
  archerBowPosition,
  archerPosition,
  archerSpeedMaxed,
  archerTierAttackInterval,
  archerTierDamage,
  archerKnockbackChance,
} from '../../src/data/balance';
import {
  ARCHER_PIERCE,
  ELEMENT_IDS,
  STRONG_ARCHER,
  archerTierStats,
  magePositions,
} from '../../src/data/units';
import { archerKnockbackUpgradeCost, speedUpgradeCost } from '../../src/game/systems/economy';
import { GameWorld } from '../../src/game/core/GameWorld';
import { fireArcher, moveProjectiles, pierceDamage } from '../../src/game/systems/combat';
import { promoteArchers } from '../../src/game/systems/fusion';
import { archerDps } from '../../src/game/systems/previews';

describe('individual archers and arrow collisions', () => {
  it('forms five archers per squad, five squads per company, and adds one archer at a time', () => {
    const world = new GameWorld();
    world.state.gold = 1000;
    expect(world.buyArcher()).toBe(true);
    expect(world.state.archerCount).toBe(4);
    expect(world.state.archerAttackTimersMs).toHaveLength(4);
    expect(archerPosition(0)).not.toEqual(archerPosition(5));
    expect(archerPosition(5)).not.toEqual(archerPosition(25));
    expect(BALANCE.archer.squadSize * BALANCE.archer.squadsPerCompany).toBe(25);
  });

  it('fires one arrow per archer from individual positions and range checks', () => {
    const world = new GameWorld();
    world.state.monsters = [
      {
        id: 99,
        kind: 'ground',
        x: archerPosition(0).x + BALANCE.archer.range + 10,
        y: BALANCE.groundY,
        health: 100,
        maxHealth: 100,
        speed: 0,
        damage: 0,
        gold: 0,
      },
    ];
    let id = 100;
    expect(fireArcher(world.state, 0, () => id++)).toBe(false);
    expect(fireArcher(world.state, 1, () => id++)).toBe(true);
    expect(world.state.projectiles).toHaveLength(1);
    expect(world.state.projectiles[0]?.x).toBe(archerBowPosition(1).x);
    expect(world.state.projectiles[0]?.y).toBe(archerBowPosition(1).y);
    expect(world.state.events.at(-1)).toMatchObject({
      type: 'arrow',
      ...archerBowPosition(1),
    });
    expect(world.state.projectiles[0]?.vx).toBeGreaterThan(0);
  });

  it('uses independent attack timers for each archer', () => {
    const world = new GameWorld();
    world.state.mageCount = 0;
    world.state.monsters = [
      {
        id: 90,
        kind: 'ground',
        x: 620,
        y: 320,
        health: 1000,
        maxHealth: 1000,
        speed: 0,
        damage: 0,
        gold: 0,
      },
    ];
    world.update(16);
    expect(world.state.events.filter((event) => event.type === 'arrow')).toHaveLength(1);
    world.update(100);
    world.update(100);
    world.update(100);
    expect(world.state.events.filter((event) => event.type === 'arrow')).toHaveLength(2);
  });

  it('lets an arrow continue past a dead target and hit the living monster behind it', () => {
    const world = new GameWorld();
    world.state.monsters = [
      {
        id: 10,
        kind: 'ground',
        x: 300,
        y: 300,
        health: 0,
        maxHealth: 10,
        speed: 0,
        damage: 0,
        gold: 9,
      },
      {
        id: 11,
        kind: 'ground',
        x: 350,
        y: 300,
        health: 10,
        maxHealth: 10,
        speed: 0,
        damage: 0,
        gold: 9,
      },
    ];
    world.state.projectiles = [
      {
        id: 12,
        kind: 'arrow',
        x: 280,
        y: 300,
        targetId: 10,
        damage: 10,
        speed: 400,
        vx: 400,
        vy: 0,
      },
    ];
    moveProjectiles(world.state, 100);
    expect(world.state.projectiles).toHaveLength(1);
    moveProjectiles(world.state, 100);
    expect(world.state.projectiles).toHaveLength(0);
    expect(world.state.monsters[1]?.health).toBe(0);
    expect(world.state.gold).toBe(BALANCE.initialGold + 9);
  });
});

describe('archer upgrades and castle placement', () => {
  it('has separate power and attack-speed upgrades', () => {
    const world = new GameWorld();
    world.state.gold = 10_000;
    expect(world.upgradeArcherSpeed()).toBe(true);
    expect(world.state.archerSpeedLevel).toBe(1);
    expect(world.state.archerDamageLevel).toBe(0);
    expect(speedUpgradeCost(1)).toBeGreaterThan(speedUpgradeCost(0));
    expect(archerAttackInterval(1)).toBeLessThan(archerAttackInterval(0));
    expect(archerAttackInterval(100)).toBe(BALANCE.archer.minAttackIntervalMs);
  });

  it('stops attack-speed upgrades once every tier reaches the minimum interval', () => {
    const world = new GameWorld();
    let level = 0;
    while (!archerSpeedMaxed(level)) level += 1;
    expect(archerAttackInterval(level - 1)).toBeGreaterThan(BALANCE.archer.minAttackIntervalMs);
    expect(archerTierAttackInterval(0, level)).toBe(BALANCE.archer.minAttackIntervalMs);
    expect(archerTierAttackInterval(1, level)).toBe(BALANCE.archer.minAttackIntervalMs);
    world.state.archerSpeedLevel = level;
    world.state.gold = 1_000_000;
    expect(world.upgradeArcherSpeed()).toBe(false);
    expect(world.state.archerSpeedLevel).toBe(level);
    expect(world.state.gold).toBe(1_000_000);
  });

  it('reloads each archer with the upgraded attack interval', () => {
    const world = new GameWorld();
    world.state.archerSpeedLevel = 3;
    world.state.monsters = [
      {
        id: 1,
        kind: 'ground',
        x: 400,
        y: 360,
        health: 1e6,
        maxHealth: 1e6,
        speed: 0,
        damage: 0,
        gold: 0,
      },
    ];
    world.state.archerAttackTimersMs = [0, 9999, 9999];
    world.update(16);
    expect(world.state.archerAttackTimersMs[0]).toBe(archerAttackInterval(3));
  });

  it('keeps archers inside the castle and mages outside it', () => {
    for (let index = 0; index < 25; index += 1) {
      expect(archerBowPosition(index).x).toBeLessThan(BALANCE.castleX);
    }
    const feet = magePositions(ELEMENT_IDS.map((element) => ({ element })));
    for (const { x } of feet) expect(x).toBeLessThan(BALANCE.castleX);
  });

  it('groups mages of the same element together', () => {
    const feet = magePositions([{ element: 'fire' }, { element: 'water' }, { element: 'fire' }]);
    expect(Math.abs(feet[0]!.x - feet[2]!.x)).toBeLessThan(Math.abs(feet[0]!.x - feet[1]!.x));
  });

  it('unlocks knockback after wave 30 and advances 2% per 15000G level up to 10%', () => {
    const world = new GameWorld(() => 0);
    world.state.clearedWave = 29;
    world.state.gold = archerKnockbackUpgradeCost();
    expect(world.upgradeArcherKnockback()).toBe(false);
    expect(world.state.archerKnockbackLevel).toBe(0);
    world.state.clearedWave = 30;
    expect(world.upgradeArcherKnockback()).toBe(true);
    expect(archerKnockbackChance(world.state.archerKnockbackLevel)).toBe(0.02);
    world.state.gold = archerKnockbackUpgradeCost() * 5;
    for (const chance of [0.04, 0.06, 0.08, 0.1]) {
      expect(world.upgradeArcherKnockback()).toBe(true);
      expect(archerKnockbackChance(world.state.archerKnockbackLevel)).toBe(chance);
    }
    expect(world.upgradeArcherKnockback()).toBe(false);
  });

  it('applies the archer knockback roll once when an arrow hits', () => {
    const world = new GameWorld(() => 0);
    world.state.archerKnockbackLevel = 1;
    world.state.monsters = [
      {
        id: 1,
        kind: 'ground',
        x: 400,
        y: BALANCE.groundY,
        health: 1000,
        maxHealth: 1000,
        speed: 0,
        damage: 0,
        gold: 0,
      },
    ];
    world.state.projectiles = [
      {
        id: 1,
        kind: 'arrow',
        x: 380,
        y: BALANCE.groundY,
        targetId: 1,
        damage: 10,
        speed: 420,
        vx: 420,
        vy: 0,
        knockbackChance: 0.1,
      },
    ];
    moveProjectiles(world.state, 100, () => 0);
    expect(world.state.monsters[0]!.x).toBe(400 + BALANCE.archer.knockback);
    expect(world.state.monsters[0]!.knockbackMs).toBe(BALANCE.archer.knockbackMs);
  });
});

describe('강화궁수 3발 관통과 성장 효율', () => {
  const lineOfEnemies = (count: number) =>
    Array.from({ length: count }, (_, index) => ({
      id: 200 + index,
      kind: 'ground' as const,
      x: 500 + index * 30,
      y: BALANCE.groundY,
      health: 10000,
      maxHealth: 10000,
      speed: 0,
      damage: 1,
      gold: 1,
    }));

  it('적이 한 마리면 ★2의 세 발이 같은 표적에 모두 적중한다', () => {
    const world = new GameWorld();
    world.state.archerTiers = [1];
    world.state.archerCount = 1;
    world.state.monsters = lineOfEnemies(1);
    expect(fireArcher(world.state, 0, () => 1)).toBe(true);
    const arrows = world.state.projectiles;
    expect(arrows).toHaveLength(3);
    expect(arrows.map((arrow) => arrow.y)).toEqual([
      archerBowPosition(0).y - 10,
      archerBowPosition(0).y,
      archerBowPosition(0).y + 10,
    ]);
    expect(new Set(arrows.map((arrow) => arrow.vy)).size).toBe(3);
    expect(arrows.map((arrow) => arrow.launchDelayMs)).toEqual([
      0,
      STRONG_ARCHER.burstIntervalMs,
      STRONG_ARCHER.burstIntervalMs * 2,
    ]);
    const launchX = arrows[0]!.x;
    moveProjectiles(world.state, STRONG_ARCHER.burstIntervalMs);
    expect(arrows[0]!.x).toBeGreaterThan(launchX);
    expect(arrows[1]!.x).toBe(launchX);
    expect(arrows[2]!.x).toBe(launchX);
    moveProjectiles(world.state, STRONG_ARCHER.burstIntervalMs);
    expect(arrows[1]!.x).toBeGreaterThan(launchX);
    expect(arrows[2]!.x).toBe(launchX);
    expect(world.state.events.filter((event) => event.type === 'arrow')).toHaveLength(3);
    for (let i = 0; i < 30; i += 1) moveProjectiles(world.state, 50);
    expect(world.state.monsters[0]!.maxHealth - world.state.monsters[0]!.health).toBe(
      3 * archerTierDamage(1, 0),
    );
  });

  it('강화궁수는 3발을 쏘고 화살마다 경로상의 최대 4명을 타격한다', () => {
    const world = new GameWorld();
    world.state.archerTiers = [1];
    world.state.archerCount = 1;
    world.state.monsters = lineOfEnemies(6);
    const bow = archerBowPosition(0);
    expect(fireArcher(world.state, 0, () => 1)).toBe(true);
    expect(world.state.projectiles).toHaveLength(3);
    // 몬스터 줄과 평행하게 날아가도록 가운데 화살 하나만 남긴다.
    const arrow = world.state.projectiles[1]!;
    Object.assign(arrow, { x: bow.x, y: BALANCE.groundY, vx: 420, vy: 0 });
    world.state.projectiles = [arrow];
    for (let i = 0; i < 40; i++) moveProjectiles(world.state, 50);
    const hit = world.state.monsters.filter((monster) => monster.health < 10000);
    expect(hit).toHaveLength(4);
    // 관통할 때마다 50%씩 감소: 100% → 50% → 25% → 12.5%
    expect(hit.map((monster) => 10000 - monster.health)).toEqual(
      [1, 0.5, 0.25, 0.125].map((rate) => arrow.damage * rate),
    );
    expect(world.state.projectiles).toHaveLength(0);
  });

  it('관통 피해는 순번마다 절반이 되고 하한 1을 지킨다', () => {
    expect(pierceDamage(40, 0)).toBe(40);
    expect(pierceDamage(40, 1)).toBe(20);
    expect(pierceDamage(40, 3)).toBe(5);
    expect(pierceDamage(3, 3)).toBe(ARCHER_PIERCE.minDamage);
  });

  it('같은 화살은 같은 몬스터를 두 번 맞히지 않는다', () => {
    const world = new GameWorld();
    world.state.monsters = lineOfEnemies(1);
    world.state.projectiles = [
      {
        id: 1,
        x: 400,
        y: BALANCE.groundY,
        targetId: 200,
        damage: 10,
        speed: 420,
        kind: 'arrow',
        vx: 420,
        vy: 0,
        pierceLeft: 3,
        hitIds: [],
      },
    ];
    for (let i = 0; i < 40; i++) moveProjectiles(world.state, 50);
    expect(world.state.monsters[0]!.health).toBe(10000 - 10);
  });

  it('일반 궁수 화살은 관통하지 않는다', () => {
    const world = new GameWorld();
    world.state.monsters = lineOfEnemies(3);
    world.state.projectiles = [
      {
        id: 1,
        x: 400,
        y: BALANCE.groundY,
        targetId: 200,
        damage: 5,
        speed: 420,
        kind: 'arrow',
        vx: 420,
        vy: 0,
      },
    ];
    for (let i = 0; i < 40; i++) moveProjectiles(world.state, 50);
    expect(world.state.monsters.filter((monster) => monster.health < 10000)).toHaveLength(1);
  });

  it('파워 강화 레벨당 상승폭은 1.5배, 공속 강화 효율은 1.4배다', () => {
    const basicGain = archerTierDamage(0, 1) - archerTierDamage(0, 0);
    const upgradedGain =
      (archerTierDamage(1, 1) - archerTierDamage(1, 0)) / archerTierStats(1).damageMultiplier;
    expect(upgradedGain / basicGain).toBeCloseTo(1.5);
    const basicCut = 1 - archerTierAttackInterval(0, 1) / archerTierAttackInterval(0, 0);
    const upgradedCut = 1 - archerTierAttackInterval(1, 1) / archerTierAttackInterval(1, 0);
    expect(upgradedCut / basicCut).toBeGreaterThanOrEqual(1.3);
    expect(upgradedCut / basicCut).toBeLessThanOrEqual(1.5);
    expect(archerTierAttackInterval(1, 100)).toBe(BALANCE.archer.minAttackIntervalMs);
  });

  it('★2의 첫 대상 이론 화력은 소모하는 일반 궁수 10명 이상이다', () => {
    for (const [damageLevel, speedLevel] of [
      [0, 0],
      [15, 11],
    ] as const) {
      expect(archerDps(1, damageLevel, speedLevel)).toBeGreaterThanOrEqual(
        10 * archerDps(0, damageLevel, speedLevel),
      );
    }
  });
});

describe('수동 승급과 무제한 궁수', () => {
  it('궁수는 승급 없이 상한 없이 늘고 모두 성벽 안에서 사격한다', () => {
    const world = new GameWorld();
    world.state.gold = Number.MAX_SAFE_INTEGER;
    for (let i = 0; i < 250; i += 1) expect(world.buyArcher()).toBe(true);
    expect(world.state.archerCount).toBe(253);
    expect(world.state.archerTiers.every((tier) => tier === 0)).toBe(true);
    for (const index of [0, ARCHER_WALL_SLOTS - 1, ARCHER_WALL_SLOTS, 252, 5000]) {
      expect(archerBowPosition(index).x).toBeLessThan(BALANCE.castleX);
      expect(archerPosition(index)).toEqual(archerPosition(index % ARCHER_WALL_SLOTS));
    }
    world.state.monsters = [
      {
        id: 7,
        kind: 'ground',
        x: 500,
        y: BALANCE.groundY,
        health: 1e9,
        maxHealth: 1e9,
        speed: 0,
        damage: 0,
        gold: 0,
      },
    ];
    let id = 1;
    for (let index = 0; index < world.state.archerCount; index += 1) {
      expect(fireArcher(world.state, index, () => id++)).toBe(true);
    }
    expect(world.state.projectiles).toHaveLength(253);
  });

  it('최근에 들어온 10명을 소모하고 소모한 가장 앞 슬롯에 강화궁수를 세운다', () => {
    const world = new GameWorld();
    world.state.archerTiers = [0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    world.state.archerAttackTimersMs = world.state.archerTiers.map((_, index) => index * 10);
    world.state.archerCount = 13;
    expect(promoteArchers(world.state)).toBe(true);
    // 0등급 인덱스 0,2..12 중 뒤쪽 10명(3..12)을 소모하고 인덱스 3에 2등급을 넣는다.
    expect(world.state.archerTiers).toEqual([0, 1, 0, 1]);
    expect(world.state.archerAttackTimersMs).toEqual([0, 10, 20, 120]);
    expect(world.state.archerCount).toBe(4);
  });

  it('승급 대상이 없거나 일시정지 중이면 아무것도 바꾸지 않는다', () => {
    const world = new GameWorld();
    const before = structuredClone(world.state.archerTiers);
    expect(world.promoteArchers()).toBe(false);
    expect(world.state.archerTiers).toEqual(before);
    world.state.archerTiers = Array(10).fill(0);
    world.state.archerAttackTimersMs = Array(10).fill(0);
    world.state.archerCount = 10;
    world.togglePause();
    expect(world.promoteArchers()).toBe(false);
    expect(world.state.archerTiers).toEqual(Array(10).fill(0));
  });
});
