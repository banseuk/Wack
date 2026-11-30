import { describe, expect, it } from 'vitest';
import { BALANCE, archerBowPosition, archerPosition } from '../../src/data/balance';
import { GameWorld } from '../../src/game/core/GameWorld';
import { fireArcher, moveProjectiles } from '../../src/game/systems/combat';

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
