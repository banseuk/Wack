import { describe, expect, it } from 'vitest';
import { GameWorld } from '../../src/game/core/GameWorld';
import { moveProjectiles } from '../../src/game/systems/combat';

describe('mage projectiles', () => {
  it('keeps a fireball flying to its impact point after its target dies', () => {
    const world = new GameWorld();
    world.state.monsters = [
      {
        id: 50,
        kind: 'ground',
        x: 400,
        y: 360,
        health: 0,
        maxHealth: 20,
        speed: 0,
        damage: 0,
        gold: 9,
      },
      {
        id: 51,
        kind: 'ground',
        x: 430,
        y: 360,
        health: 30,
        maxHealth: 30,
        speed: 0,
        damage: 0,
        gold: 11,
      },
    ];
    world.state.projectiles = [
      {
        id: 52,
        x: 300,
        y: 360,
        targetId: 50,
        damage: 24,
        speed: 100,
        kind: 'fireball',
        impactX: 400,
        impactY: 360,
      },
    ];

    moveProjectiles(world.state, 500);
    expect(world.state.projectiles[0]?.x).toBe(350);
    moveProjectiles(world.state, 500);

    expect(world.state.projectiles).toHaveLength(0);
    expect(world.state.monsters[1]?.health).toBe(6);
  });
});
