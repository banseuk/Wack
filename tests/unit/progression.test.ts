import { describe, expect, it } from 'vitest';
import { GameWorld } from '../../src/game/core/GameWorld';
import { BALANCE, waveCompletionReward } from '../../src/data/balance';
import { ELEMENT_IDS, ELEMENTS, FUSION } from '../../src/data/units';
import { archerCost, mageBatchCost } from '../../src/game/systems/economy';
import { fireArcher } from '../../src/game/systems/combat';
import { fuseMages, promoteArchers } from '../../src/game/systems/fusion';
import { updateMagic } from '../../src/game/systems/magic';

const enemy = () => ({
  id: 999,
  kind: 'ground' as const,
  x: 450,
  y: 364,
  health: 10000,
  maxHealth: 10000,
  speed: 0,
  damage: 1,
  gold: 9,
});

describe('자동 웨이브와 전투 중 성장', () => {
  it('성공 보상을 한 번 지급하고 다음 웨이브를 시작한다', () => {
    const world = new GameWorld();
    world.state.clearedWave = 5;
    world.state.mageCount = 1;
    world.state.clearedWave = 0;
    world.toggleAutoWave();
    expect(world.state.activeWave).toBe(1);
    world.state.waveRemainingToSpawn = 0;
    world.state.monsters = [];
    world.update(10);
    expect(world.state.activeWave).toBe(2);
    const rewarded = BALANCE.initialGold + waveCompletionReward(1);
    expect(world.state.gold).toBe(rewarded);
    world.update(10);
    expect(world.state.gold).toBe(rewarded);
    world.toggleAutoWave();
    world.state.waveRemainingToSpawn = 0;
    world.state.monsters = [];
    world.update(10);
    expect(world.state.phase).toBe('idle');
  });

  it.each([0, 4])('실패하면 자동 도전이 해제되고 자동 사냥을 유지한다 (%i)', (cleared) => {
    const world = new GameWorld();
    world.state.clearedWave = 5;
    world.state.mageCount = 1;
    world.state.clearedWave = cleared;
    world.toggleAutoWave();
    world.state.guardianHealth = 0;
    world.state.castleHealth = 1;
    world.state.monsters = [{ ...enemy(), x: BALANCE.castleX }];
    world.update(10);
    expect(world.state.autoWave).toBe(false);
    expect(world.state.phase).toBe('idle');
    expect(world.state.clearedWave).toBe(Math.max(0, cleared - 1));
    expect(world.state.castleHealth).toBe(world.state.castleMaxHealth);
    for (let i = 0; i < 100; i++) world.update(100);
    expect(world.state.phase).toBe('idle');
    expect(world.state.monsters.length).toBeGreaterThan(0);
  });

  it('자동 도전 중 강화·소환이 가능하고 일시정지 중에는 비용을 쓰지 않는다', () => {
    const world = new GameWorld();
    world.state.clearedWave = 5;
    world.state.mageCount = 1;
    world.state.gold = 10000;
    world.toggleAutoWave();
    expect(world.upgradeCastle()).toBe(true);
    expect(world.upgradeArcherDamage()).toBe(true);
    expect(world.buyArcher()).toBe(true);
    expect(world.buyMage()).toBe(true);
    expect(world.state.autoWave).toBe(true);
    world.togglePause();
    const before = structuredClone(world.state);
    expect(world.buyArcher()).toBe(false);
    expect(world.upgradeArcherDamage()).toBe(false);
    expect(world.buyMage()).toBe(false);
    expect(world.upgradeCastle()).toBe(false);
    world.update(100);
    expect(world.state).toEqual(before);
  });
});

describe('자동 합체와 속성 뽑기', () => {
  it('10명이 모여도 자동 승급하지 않고, 궁수 레벨 강화로 1강화 궁수가 되어 3발을 발사한다', () => {
    const world = new GameWorld();
    world.state.clearedWave = 5;
    world.state.mageCount = 1;
    world.state.gold = 1000;
    for (let i = 0; i < 7; i += 1) world.buyArcher();
    expect(world.state.archerCount).toBe(10);
    expect(world.state.archerTiers).toEqual(Array(10).fill(0));
    const gold = world.state.gold;
    expect(world.promoteArchers()).toBe(true);
    expect(world.state.gold).toBe(gold);
    expect(world.state.archerCount).toBe(1);
    expect(world.state.archerTiers).toEqual([1]);
    expect(world.state.archerAttackTimersMs).toHaveLength(1);
    expect(archerCost(world.state.archersRecruited)).toBeGreaterThan(archerCost(4));
    world.state.monsters = [enemy()];
    fireArcher(world.state, 0, () => 100);
    expect(world.state.projectiles).toHaveLength(3);
    expect(world.state.projectiles[0]!.damage).toBeGreaterThan(BALANCE.archer.baseDamage);
  });

  it('100명의 기본 궁수는 버튼 1회당 1번만 승급하고 11회 누르면 2강화 1명이 된다', () => {
    const world = new GameWorld();
    world.state.clearedWave = 5;
    world.state.mageCount = 1;
    world.state.archerTiers = Array(100).fill(0);
    world.state.archerAttackTimersMs = Array(100).fill(500);
    expect(promoteArchers(world.state)).toBe(true);
    expect(world.state.archerCount).toBe(91);
    for (let i = 0; i < 10; i += 1) expect(promoteArchers(world.state)).toBe(true);
    expect(world.state.archerTiers).toEqual([2]);
    expect(world.state.archerAttackTimersMs).toEqual([500]);
    expect(promoteArchers(world.state)).toBe(false);
    world.state.mages = Array.from({ length: 100 }, () => ({
      element: 'ice',
      tier: 0,
      attackTimerMs: 100,
      skillTimerMs: 500,
    }));
    fuseMages(world.state);
    expect(world.state.mages).toEqual([
      { element: 'ice', tier: 2, attackTimerMs: 100, skillTimerMs: 500 },
    ]);
    expect(FUSION.magePower).toBeGreaterThanOrEqual(1.8);
    expect(FUSION.magePower).toBeLessThanOrEqual(2.2);
  });

  it.each(ELEMENT_IDS)('%s 속성 뽑기와 같은 속성 합체', (element) => {
    const world = new GameWorld(() => (ELEMENT_IDS.indexOf(element) + 0.5) / ELEMENT_IDS.length);
    world.state.mages = [];
    world.state.clearedWave = 5;
    world.state.gold = 20000;
    const price = mageBatchCost(world.state, 10);
    for (let i = 0; i < 10; i++) expect(world.buyMage()).toBe(true);
    expect(world.state.mages).toHaveLength(1);
    expect(world.state.mages[0]).toMatchObject({ element, tier: 1 });
    expect(world.state.gold).toBe(20000 - price);
  });

  it('다른 속성은 섞어서 합체하지 않고 골드 부족 시 뽑기를 하지 않는다', () => {
    const world = new GameWorld();
    world.state.clearedWave = 5;
    world.state.mageCount = 1;
    world.state.mages = ELEMENT_IDS.map((element) => ({
      element,
      tier: 0,
      attackTimerMs: 0,
      skillTimerMs: 100,
    }));
    fuseMages(world.state);
    expect(world.state.mageCount).toBe(5);
    world.state.gold = 0;
    const before = structuredClone(world.state.mages);
    expect(world.buyMage()).toBe(false);
    expect(world.state.mages).toEqual(before);
  });
});

describe('독립 자동 스킬과 깊이 배치', () => {
  it.each(ELEMENT_IDS)('%s 마법사가 지정 주기마다 스킬을 사용한다', (element) => {
    const world = new GameWorld();
    world.state.clearedWave = 5;
    world.state.mageCount = 1;
    world.state.mages = [{ element, tier: 0, attackTimerMs: 100000, skillTimerMs: 200 }];
    world.state.monsters = [enemy()];
    updateMagic(world.state, 199, () => 100);
    expect(world.state.monsters[0]!.health).toBe(10000);
    updateMagic(world.state, 1, () => 100);
    expect(world.state.monsters[0]!.health).toBe(
      10000 - ELEMENTS[element].damage * BALANCE.mage.skillPower,
    );
    expect(world.state.monsters[0]!.slowMs).toBe(
      element === 'ice' ? BALANCE.frost.slowMs : undefined,
    );
    updateMagic(world.state, ELEMENTS[element].intervalMs - 1, () => 100);
    expect(world.state.monsters[0]!.health).toBe(
      10000 - ELEMENTS[element].damage * BALANCE.mage.skillPower,
    );
    updateMagic(world.state, 1, () => 100);
    expect(world.state.monsters[0]!.health).toBeCloseTo(
      10000 - 2 * ELEMENTS[element].damage * BALANCE.mage.skillPower,
    );
  });

  it('범위 밖이면 대기하고 들어오면 시전하며 마법사별 타이머가 독립적이다', () => {
    const world = new GameWorld();
    world.state.clearedWave = 5;
    world.state.mageCount = 1;
    world.state.mages = [
      { element: 'ice', tier: 0, attackTimerMs: 1000, skillTimerMs: 0 },
      { element: 'fire', tier: 0, attackTimerMs: 1000, skillTimerMs: 500 },
    ];
    world.state.mageCount = 2;
    world.state.monsters = [{ ...enemy(), x: 1100 }];
    updateMagic(world.state, 100, () => 100);
    expect(world.state.monsters[0]!.health).toBe(10000);
    world.state.monsters[0]!.x = 450;
    updateMagic(world.state, 100, () => 100);
    expect(world.state.monsters[0]!.health).toBe(
      10000 - BALANCE.frost.damage * BALANCE.mage.skillPower,
    );
    expect(world.state.mages[1]!.skillTimerMs).toBe(300);
  });

  it('몬스터가 여러 깊이에서 등장하며 원래 지상·공중 분류를 유지한다', () => {
    let n = 0;
    const world = new GameWorld(() => (n++ % 5) / 5);
    world.startWave();
    for (let i = 0; i < 30; i++) world.update(100);
    expect(new Set(world.state.monsters.map((monster) => monster.y)).size).toBeGreaterThan(1);
    expect(world.state.monsters.every((monster) => monster.kind === 'ground')).toBe(true);
  });
});
