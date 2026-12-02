import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/data/balance';
import { GameWorld } from '../../src/game/core/GameWorld';
import { updateCrossbow } from '../../src/game/systems/crossbow';
import { damageMonster, updateGuardian } from '../../src/game/systems/combat';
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

  it('guardian hits up to ten nearest ground enemies and pushes them away from the castle', () => {
    const state = createInitialState();
    state.phase = 'wave';
    state.guardianSummoned = true;
    state.guardianHealth = state.guardianMaxHealth;
    state.monsters = Array.from({ length: 12 }, (_, index) => ({
      id: index + 1,
      kind: 'ground' as const,
      x: BALANCE.guardian.blockX + index * 10,
      y: BALANCE.groundY,
      health: 1000,
      maxHealth: 1000,
      speed: 0,
      damage: 1,
      gold: 1,
    }));

    updateGuardian(state, 1);

    expect(state.monsters.slice(0, 10).every((monster) => monster.health < 1000)).toBe(true);
    expect(
      state.monsters.slice(0, 10).every((monster) => monster.x > BALANCE.guardian.blockX),
    ).toBe(true);
    expect(state.monsters.slice(10).every((monster) => monster.health === 1000)).toBe(true);
  });

  it('starts a one-shot boss defeat presentation on the final hit', () => {
    const state = createInitialState();
    state.phase = 'wave';
    const boss = {
      id: 1,
      kind: 'ground' as const,
      isBoss: true,
      x: 500,
      y: BALANCE.groundY,
      health: 1,
      maxHealth: 100,
      speed: 0,
      damage: 1,
      gold: 1,
    };
    state.monsters = [boss];

    damageMonster(state, boss, 100, 'guardian');

    expect(state.slowMotionMs).toBe(900);
    expect(state.hitStopMs).toBe(90);
    expect(state.bossDefeatMs).toBe(1100);
    expect(state.events.filter((event) => event.type === 'boss')).toHaveLength(1);
    damageMonster(state, boss, 100, 'guardian');
    expect(state.events.filter((event) => event.type === 'boss')).toHaveLength(1);
  });
});
