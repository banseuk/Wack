import { updateMagic } from '../../src/game/systems/magic';
import { describe, expect, it } from 'vitest';
import {
  BALANCE,
  airRatioForWave,
  waveAirCount,
  waveCompletionReward,
} from '../../src/data/balance';
import { GameWorld } from '../../src/game/core/GameWorld';
import { moveProjectiles } from '../../src/game/systems/combat';
import { archerCost, damageUpgradeCost, mageBatchCost } from '../../src/game/systems/economy';
import { chooseTarget } from '../../src/game/systems/targeting';

describe('wave composition', () => {
  it('starts air monsters at wave 20 and reaches 30% at wave 100', () => {
    expect(airRatioForWave(19)).toBe(0);
    expect(airRatioForWave(20)).toBeCloseTo(0.02);
    expect(airRatioForWave(60)).toBeCloseTo(0.16);
    expect(airRatioForWave(100)).toBeCloseTo(0.3);
    expect(airRatioForWave(200)).toBeGreaterThan(0.3);
    expect(airRatioForWave(200)).toBeLessThan(0.5);
    expect(waveAirCount(19)).toBe(0);
    expect(waveAirCount(20)).toBe(2);
    expect(waveAirCount(100)).toBe(130);
  });

  it('spawns the guaranteed air monster in wave 20', () => {
    const world = new GameWorld(() => 0.99);
    world.state.clearedWave = 19;
    world.state.archerCount = 0;
    world.state.castleHealth = 1_000_000;
    world.state.castleMaxHealth = 1_000_000;
    world.startWave();
    const seen = new Map<number, string>();
    for (let tick = 0; tick < 1000 && world.state.waveRemainingToSpawn > 0; tick += 1) {
      world.update(100);
      for (const monster of world.state.monsters) seen.set(monster.id, monster.kind);
      world.state.monsters = [];
    }
    expect(world.state.waveRemainingToSpawn).toBe(0);
    expect([...seen.values()].filter((kind) => kind === 'air')).toHaveLength(2);
  });
});

describe('new defenders and spell', () => {
  it('upgrades the castle and recruits beyond three mages', () => {
    const world = new GameWorld(() => 0);
    expect(world.upgradeCastle()).toBe(true);
    expect(world.state.castleLevel).toBe(2);
    expect(world.state.castleMaxHealth).toBe(BALANCE.castleHealth + BALANCE.castle.healthPerLevel);
    world.state.clearedWave = 5;
    world.state.gold = 15000;
    const price = mageBatchCost(world.state, 3);
    expect(world.buyMage()).toBe(true);
    expect(world.buyMage()).toBe(true);
    expect(world.buyMage()).toBe(true);
    expect(world.state.mageCount).toBe(3);
    expect(world.state.gold).toBe(15000 - price);
  });

  it('blocks a ground enemy and knocks it back before it reaches the castle', () => {
    const world = new GameWorld();
    world.state.guardianSummoned = true;
    world.state.archerCount = 0;
    world.state.mageCount = 0;
    world.state.monsters = [
      {
        id: 20,
        kind: 'ground',
        x: BALANCE.guardian.blockX + 5,
        y: BALANCE.groundY,
        health: 100,
        maxHealth: 100,
        speed: 80,
        damage: 12,
        gold: 9,
      },
    ];
    world.state.guardianHealth = BALANCE.guardian.initialHealth;
    const castleHealth = world.state.castleHealth;
    world.update(100);
    expect(world.state.monsters[0]?.x).toBeGreaterThan(BALANCE.guardian.blockX + 5);
    expect(world.state.monsters[0]?.health).toBe(100 - BALANCE.guardian.damage);
    expect(world.state.castleHealth).toBe(castleHealth);
  });

  it('casts frost once, slows enemies and enforces cooldown', () => {
    const world = new GameWorld();
    world.state.monsters = [
      {
        id: 21,
        kind: 'ground',
        x: 420,
        y: BALANCE.groundY,
        health: 100,
        maxHealth: 100,
        speed: 40,
        damage: 5,
        gold: 9,
      },
    ];
    world.state.clearedWave = 5;
    world.state.mageCount = 1;
    world.state.mages = [{ element: 'ice', attackTimerMs: 2000, skillTimerMs: 100 }];
    updateMagic(world.state, 100, () => 100);
    expect(world.state.monsters[0]?.health).toBe(
      100 - BALANCE.frost.damage * BALANCE.mage.skillPower,
    );
    expect(world.state.monsters[0]?.slowMs).toBe(BALANCE.frost.slowMs);
    updateMagic(world.state, 100, () => 100);
    expect(world.state.monsters[0]?.health).toBe(
      100 - BALANCE.frost.damage * BALANCE.mage.skillPower,
    );
  });

  it('charges gold only for valid mage and guardian purchases', () => {
    const world = new GameWorld(() => 0);
    world.state.clearedWave = 5;
    world.state.gold = BALANCE.mage.purchaseCost - 1;
    expect(world.buyMage()).toBe(false);
    world.state.gold = BALANCE.mage.purchaseCost;
    expect(world.buyMage()).toBe(true);
    expect(world.state.mageCount).toBe(1);
    expect(world.state.gold).toBe(0);
    expect(world.recruitGuardian()).toBe(false);
    expect(world.state.gold).toBe(0);
    world.state.guardianHealth = 0;
    expect(world.recruitGuardian()).toBe(false);
    world.state.clearedWave = 15;
    world.state.gold = BALANCE.guardian.recruitCost;
    expect(world.recruitGuardian()).toBe(true);
    expect(world.state.guardianHealth).toBe(world.state.guardianMaxHealth);
    expect(world.state.gold).toBe(0);
  });

  it('awards a fireball splash kill only once per enemy', () => {
    const world = new GameWorld();
    world.state.monsters = [
      {
        id: 30,
        kind: 'ground',
        x: 400,
        y: 360,
        health: 20,
        maxHealth: 20,
        speed: 0,
        damage: 0,
        gold: 9,
      },
      {
        id: 31,
        kind: 'ground',
        x: 430,
        y: 360,
        health: 20,
        maxHealth: 20,
        speed: 0,
        damage: 0,
        gold: 11,
      },
    ];
    world.state.projectiles = [
      { id: 40, x: 400, y: 360, targetId: 30, damage: 24, speed: 300, kind: 'fireball' },
      { id: 41, x: 400, y: 360, targetId: 30, damage: 24, speed: 300, kind: 'fireball' },
    ];
    moveProjectiles(world.state, 16);
    expect(world.state.gold).toBe(BALANCE.initialGold + 20);
    expect(world.state.monsters.every((monster) => monster.health === 0)).toBe(true);
  });
});

describe('economy and targeting', () => {
  it('does not spend gold when a purchase is unaffordable', () => {
    const world = new GameWorld();
    world.state.gold = 0;
    expect(world.buyArcher()).toBe(false);
    expect(world.upgradeArcherDamage()).toBe(false);
    expect(world.state.gold).toBe(0);
    expect(world.state.archerCount).toBe(BALANCE.archer.initialCount);
  });

  it('charges increasing prices for new archers and damage upgrades', () => {
    expect(archerCost(3)).toBe(65);
    expect(archerCost(4)).toBe(72);
    expect(damageUpgradeCost(0)).toBe(90);
    expect(damageUpgradeCost(1)).toBe(135);
  });

  it('prefers the selected zone and falls back to the closest enemy', () => {
    const world = new GameWorld();
    const monsters = [
      {
        id: 1,
        kind: 'ground' as const,
        x: 300,
        y: 360,
        health: 10,
        maxHealth: 10,
        speed: 1,
        damage: 1,
        gold: 1,
      },
      {
        id: 2,
        kind: 'air' as const,
        x: 500,
        y: 216,
        health: 10,
        maxHealth: 10,
        speed: 1,
        damage: 1,
        gold: 1,
      },
    ];
    expect(chooseTarget(monsters, 100, 500, 'nearest', world.state.targetZone)?.id).toBe(1);
    expect(chooseTarget(monsters, 100, 500, 'zone', { start: 450, end: 550 })?.id).toBe(2);
    expect(chooseTarget(monsters, 100, 500, 'zone', { start: 600, end: 700 })?.id).toBe(1);
  });
});

describe('battle lifecycle', () => {
  it('keeps the castle invincible in idle mode', () => {
    const world = new GameWorld();
    world.update(16);
    const monster = world.state.monsters[0];
    expect(monster).toBeDefined();
    if (!monster) return;
    monster.x = BALANCE.castleX + 23;
    world.update(100);
    expect(world.state.castleHealth).toBe(BALANCE.castleHealth);
    expect(world.state.phase).toBe('idle');
  });

  it('pauses and resumes all game movement', () => {
    const world = new GameWorld();
    world.update(16);
    const position = world.state.monsters[0]?.x;
    world.togglePause();
    world.update(1000);
    expect(world.state.monsters[0]?.x).toBe(position);
    world.togglePause();
    world.update(100);
    expect(world.state.monsters[0]?.x).toBeLessThan(position ?? Infinity);
  });

  it('awards a kill only once even if multiple arrows hit in the same update', () => {
    const world = new GameWorld();
    world.state.monsters = [
      {
        id: 7,
        kind: 'ground',
        x: 300,
        y: 360,
        health: 5,
        maxHealth: 5,
        speed: 0,
        damage: 0,
        gold: 11,
      },
    ];
    world.state.projectiles = [
      { id: 8, x: 300, y: 360, targetId: 7, damage: 5, speed: 100 },
      { id: 9, x: 300, y: 360, targetId: 7, damage: 5, speed: 100 },
    ];
    moveProjectiles(world.state, 16);
    expect(world.state.gold).toBe(BALANCE.initialGold + 11);
  });

  it('ends only the failed challenge, restores castle health and lowers the retry wave by one', () => {
    const world = new GameWorld();
    world.state.guardianHealth = 0;
    world.state.clearedWave = 4;
    expect(world.startWave()).toBe(true);
    expect(world.state.activeWave).toBe(5);
    world.update(16);
    const monster = world.state.monsters[0];
    expect(monster).toBeDefined();
    if (!monster) return;
    world.state.castleHealth = 1;
    world.state.archerCount = 0;
    monster.health = 10000;
    monster.x = BALANCE.castleX + 23;
    world.update(BALANCE.monsterCastleAttack.intervalMs + 200);
    expect(world.state.phase).toBe('idle');
    expect(world.state.clearedWave).toBe(4);
    expect(world.state.retryWave).toBe(4);
    expect(world.state.castleHealth).toBe(world.state.castleMaxHealth);
    expect(world.startWave()).toBe(true);
    expect(world.state.activeWave).toBe(5);
  });

  it('returns to idle and pays a completion reward after all wave monsters die', () => {
    const world = new GameWorld();
    world.state.archerCount = 0;
    world.state.mageCount = 0;
    world.state.guardianHealth = 0;
    world.state.castleHealth = 1_000_000;
    world.state.castleMaxHealth = 1_000_000;
    world.startWave();
    for (let tick = 0; tick < 400 && world.state.phase === 'wave'; tick += 1) {
      world.update(100);
      for (const monster of world.state.monsters) monster.health = 0;
    }
    expect(world.state.phase).toBe('idle');
    expect(world.state.clearedWave).toBe(1);
    expect(world.state.gold).toBe(BALANCE.initialGold + waveCompletionReward(1));
  });
});
