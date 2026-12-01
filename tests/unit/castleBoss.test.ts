import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/data/balance';
import { GameWorld } from '../../src/game/core/GameWorld';
import { updateCrossbow } from '../../src/game/systems/crossbow';
import { createInitialState } from '../../src/game/state/initialState';

describe('castle and boss systems', () => {
  it('starts with 1000 castle health and cycles through three speeds', () => {
    const world = new GameWorld();
    expect(world.state.castleHealth).toBe(1000);
    world.toggleTimeScale();
    world.toggleTimeScale();
    expect(world.state.timeScale).toBe(3);
    world.toggleTimeScale();
    expect(world.state.timeScale).toBe(1);
  });

  it('charges and fires the level ten crossbow with splash damage', () => {
    const state = createInitialState();
    state.phase = 'wave';
    state.castleLevel = BALANCE.crossbow.unlockLevel;
    state.monsters = [
      {
        id: 1,
        kind: 'ground',
        x: 700,
        y: BALANCE.groundY,
        health: 300,
        maxHealth: 300,
        speed: 1,
        damage: 1,
        gold: 1,
      },
      {
        id: 2,
        kind: 'ground',
        x: 730,
        y: BALANCE.groundY,
        health: 300,
        maxHealth: 300,
        speed: 1,
        damage: 1,
        gold: 1,
      },
    ];
    updateCrossbow(state, BALANCE.crossbow.chargeMs);
    expect(state.monsters[0]!.health).toBe(120);
    expect(state.monsters[1]!.health).toBe(120);
    expect(state.crossbowChargeMs).toBe(0);
  });
});
