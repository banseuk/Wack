import { describe, expect, it } from 'vitest';
import { GameWorld } from '../../src/game/core/GameWorld';

describe('game speed', () => {
  it('moves a monster twice as far during the same real time at X2', () => {
    const normal = new GameWorld(() => 0.5);
    const fast = new GameWorld(() => 0.5);
    normal.state.archerCount = 0;
    fast.state.archerCount = 0;
    normal.state.mageCount = 0;
    fast.state.mageCount = 0;
    normal.update(1);
    fast.update(1);
    fast.toggleTimeScale();
    const startX = normal.state.monsters[0]?.x ?? 0;

    normal.update(100);
    fast.update(100);

    expect(startX - (fast.state.monsters[0]?.x ?? 0)).toBeCloseTo(
      2 * (startX - (normal.state.monsters[0]?.x ?? 0)),
    );
  });

  it('runs two simulation steps per update, including wave spawning and cooldowns', () => {
    const normal = new GameWorld(() => 0.5);
    const fast = new GameWorld(() => 0.5);
    for (const world of [normal, fast]) {
      world.state.clearedWave = 5;
      world.state.gold = 10000;
      world.buyMage();
      world.state.guardianSummoned = true;
      world.state.guardianHealth = 10;
    }
    normal.startWave();
    fast.startWave();
    normal.state.mages[0]!.skillTimerMs = 3000;
    fast.state.mages[0]!.skillTimerMs = 3000;
    fast.toggleTimeScale();

    for (let tick = 0; tick < 20; tick += 1) {
      normal.update(100);
      normal.update(100);
      fast.update(100);
    }

    expect(fast.state.timeScale).toBe(2);
    expect(fast.state.elapsedMs).toBe(normal.state.elapsedMs);
    expect(fast.state.mages).toEqual(normal.state.mages);
    expect(fast.state.guardianHealth).toBe(normal.state.guardianHealth);
    expect(fast.state.waveRemainingToSpawn).toBe(normal.state.waveRemainingToSpawn);
    expect(fast.state.monsters).toEqual(normal.state.monsters);
    expect(fast.state.projectiles).toEqual(normal.state.projectiles);
  });

  it('returns to X1 and keeps time frozen while paused', () => {
    const world = new GameWorld();
    world.toggleTimeScale();
    world.update(50);
    expect(world.state.elapsedMs).toBe(100);
    world.togglePause();
    world.update(100);
    expect(world.state.elapsedMs).toBe(100);
    world.togglePause();
    world.toggleTimeScale();
    expect(world.state.timeScale).toBe(3);
    world.toggleTimeScale();
    world.update(50);
    expect(world.state.timeScale).toBe(1);
    expect(world.state.elapsedMs).toBe(150);
  });
});
