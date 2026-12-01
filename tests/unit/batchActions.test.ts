import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/data/balance';
import { fieldX } from '../../src/data/field';
import { archerBatchCost, damageBatchCost, mageBatchCost } from '../../src/game/systems/economy';
import { GameWorld } from '../../src/game/core/GameWorld';

describe('공간 그리드와 일괄 행동', () => {
  it('maps the battlefield anchors from grid 1 to 10', () => {
    expect(fieldX(1, BALANCE.fieldWidth)).toBe(0);
    expect(fieldX(10, BALANCE.fieldWidth)).toBe(BALANCE.fieldWidth);
    expect(BALANCE.castleX).toBeCloseTo(fieldX(3, BALANCE.fieldWidth));
    expect(BALANCE.guardian.blockX).toBeCloseTo(fieldX(4, BALANCE.fieldWidth));
  });

  it('executes ten archer purchases atomically and reports the result', () => {
    const world = new GameWorld();
    world.state.gold = archerBatchCost(world.state, 10);
    world.buyArchers();
    expect(world.state.archersRecruited).toBe(13);
    expect(world.state.lastBatchResult).toMatchObject({
      requestedCount: 10,
      completedCount: 10,
      spentGold:
        world.state.gold === 0 ? archerBatchCost({ ...world.state, archersRecruited: 3 }, 10) : 0,
    });
  });

  it('does not partially execute a batch when the total cost is unavailable', () => {
    const world = new GameWorld();
    world.state.clearedWave = 5;
    world.state.gold = mageBatchCost(world.state, 10) - 1;
    const before = structuredClone(world.state);
    world.buyMages();
    expect(world.state.gold).toBe(before.gold);
    expect(world.state.mages).toEqual(before.mages);
    expect(world.state.message).toContain('필요한 골드');
  });

  it('applies ten sequential upgrade costs rather than multiplying one price', () => {
    const world = new GameWorld();
    world.state.gold = damageBatchCost(world.state.archerDamageLevel, 10);
    world.upgradeArchersDamage();
    expect(world.state.archerDamageLevel).toBe(10);
    expect(world.state.gold).toBe(0);
  });
});
