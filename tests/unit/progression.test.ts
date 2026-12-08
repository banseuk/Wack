import { describe, expect, it } from 'vitest';
import { GameWorld } from '../../src/game/core/GameWorld';
import { BALANCE, waveCompletionReward } from '../../src/data/balance';
import { ELEMENT_IDS, ELEMENTS } from '../../src/data/units';
import { archerCost, mageBatchCost } from '../../src/game/systems/economy';
import { fireArcher } from '../../src/game/systems/combat';
import { promoteArchers } from '../../src/game/systems/fusion';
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
  it('자동 도전은 클리어한 웨이브 보상 지급 후 3초 대기하고 다음 웨이브를 시작한다', () => {
    const world = new GameWorld();
    world.state.mageCount = 1;
    world.toggleAutoWave();
    expect(world.state.activeWave).toBe(1);
    world.state.waveRemainingToSpawn = 0;
    world.state.monsters = [];
    world.update(10);
    expect(world.state.phase).toBe('idle');
    expect(world.state.activeWave).toBe(null);
    const rewarded = BALANCE.initialGold + waveCompletionReward(1);
    expect(world.state.gold).toBe(rewarded);
    world.update(2999);
    expect(world.state.phase).toBe('idle');
    world.update(1);
    expect(world.state.activeWave).toBe(2);
    expect(world.state.gold).toBe(rewarded);
    world.toggleAutoWave();
    world.state.waveRemainingToSpawn = 0;
    world.state.monsters = [];
    world.update(10);
    expect(world.state.phase).toBe('idle');
  });

  it('반복 웨이브를 완료해도 최고 기록은 유지하고 보상을 다시 지급한다', () => {
    const world = new GameWorld();
    world.state.clearedWave = 5;
    world.state.highestClearedWave = 5;
    world.state.gold = 5000;
    expect(world.retryLastWave()).toBe(true);
    expect(world.state.activeWave).toBe(5);
    world.state.waveRemainingToSpawn = 0;
    world.state.monsters = [];
    world.update(1);
    expect(world.state.phase).toBe('idle');
    expect(world.state.clearedWave).toBe(5);
    expect(world.state.highestClearedWave).toBe(5);
    expect(world.state.gold).toBe(5000 + waveCompletionReward(5));
  });

  const failAt = (world: GameWorld) => {
    world.state.guardianHealth = 0;
    world.state.castleHealth = 0.5;
    world.state.monsters = [{ ...enemy(), x: BALANCE.castleX, damage: 100 }];
    world.update(BALANCE.monsterCastleAttack.intervalMs + 100);
  };

  it.each([0, 4])('자동 전진 중 실패하면 자동을 끄고 자동 사냥으로 돌아간다 (%i)', (cleared) => {
    const world = new GameWorld();
    world.state.clearedWave = cleared;
    world.state.highestClearedWave = cleared;
    world.toggleAutoWave('advance');
    expect(world.state.activeWave).toBe(cleared + 1);
    failAt(world);
    expect(world.state.autoWave).toBe(false);
    expect(world.state.phase).toBe('idle');
    expect(world.state.clearedWave).toBe(cleared);
    expect(world.state.retryWave).toBe(Math.max(1, cleared));
    expect(world.state.castleHealth).toBe(world.state.castleMaxHealth);
    const gold = world.state.gold;
    world.update(5000);
    expect(world.state.phase).toBe('idle');
    expect(world.state.activeWave).toBe(null);
    expect(world.state.gold).toBeGreaterThanOrEqual(gold);
  });

  it('자동 반복은 마지막 클리어 웨이브를 반복하고 실패하면 한 단계 낮춰 반복한다', () => {
    const world = new GameWorld();
    world.state.clearedWave = 8;
    world.state.highestClearedWave = 8;
    world.state.retryWave = 8;
    world.toggleAutoWave('repeat');
    expect(world.state.activeWave).toBe(8);
    world.state.waveRemainingToSpawn = 0;
    world.state.monsters = [];
    world.update(10);
    expect(world.state.phase).toBe('idle');
    world.update(3000);
    expect(world.state.activeWave).toBe(8);
    failAt(world);
    expect(world.state.autoWave).toBe(true);
    expect(world.state.retryWave).toBe(7);
    expect(world.state.highestClearedWave).toBe(8);
    world.update(2999);
    expect(world.state.phase).toBe('idle');
    world.update(1);
    expect(world.state.activeWave).toBe(7);
  });

  it('1웨이브 실패는 1웨이브를 재도전 대상으로 유지하고 모드 버튼은 전환·해제한다', () => {
    const world = new GameWorld();
    world.toggleAutoWave('repeat');
    expect(world.state.activeWave).toBe(1);
    failAt(world);
    expect(world.state.retryWave).toBe(1);
    world.toggleAutoWave('advance');
    expect(world.state.autoWaveMode).toBe('advance');
    expect(world.state.autoWave).toBe(true);
    world.state.phase = 'wave';
    world.toggleAutoWave('advance');
    expect(world.state.autoWave).toBe(false);
  });

  it('자동 도전 중 강화·소환이 가능하고 일시정지 중에는 비용을 쓰지 않는다', () => {
    const world = new GameWorld();
    world.state.clearedWave = 6;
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

  it('100명의 기본 궁수는 버튼 1회당 1번만 승급하고, ★2 10명은 승급 버튼으로 더 오르지 않는다', () => {
    const world = new GameWorld();
    world.state.clearedWave = 5;
    world.state.mageCount = 1;
    world.state.archerTiers = Array(100).fill(0);
    world.state.archerAttackTimersMs = Array(100).fill(500);
    expect(promoteArchers(world.state)).toBe(true);
    expect(world.state.archerCount).toBe(91);
    for (let i = 0; i < 9; i += 1) expect(promoteArchers(world.state)).toBe(true);
    expect(world.state.archerTiers).toEqual(Array(10).fill(1));
    expect(world.state.archerAttackTimersMs).toEqual(Array(10).fill(500));
    // ★2 → ★3은 3차 합성(★2 5명 + 공속 MAX + 골드)으로만 가능하다.
    expect(promoteArchers(world.state)).toBe(false);
  });

  it.each(ELEMENT_IDS)('%s 속성 뽑기는 합체 없이 명단에 쌓이고 고정 비용을 낸다', (element) => {
    const world = new GameWorld(() => (ELEMENT_IDS.indexOf(element) + 0.5) / 9);
    world.state.mages = [];
    world.state.clearedWave = 5;
    world.state.gold = 100000;
    const price = mageBatchCost(world.state, 10);
    for (let i = 0; i < 10; i++) expect(world.buyMage()).toBe(true);
    expect(world.state.mages).toHaveLength(10);
    expect(world.state.mages.every((mage) => mage.element === element)).toBe(true);
    expect(world.state.gold).toBe(100000 - price);
  });

  it('골드 부족 시 뽑기를 하지 않는다', () => {
    const world = new GameWorld();
    world.state.clearedWave = 5;
    world.state.mages = ELEMENT_IDS.map((element) => ({
      element,
      attackTimerMs: 0,
      skillTimerMs: 100,
    }));
    world.state.mageCount = 5;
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
    world.state.mages = [{ element, attackTimerMs: 100000, skillTimerMs: 200 }];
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
      { element: 'ice', attackTimerMs: 1000, skillTimerMs: 0 },
      { element: 'fire', attackTimerMs: 1000, skillTimerMs: 500 },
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
