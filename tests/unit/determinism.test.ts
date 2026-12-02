import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { ELEMENTS, ELEMENT_IDS } from '../../src/data/units';
import { GameWorld } from '../../src/game/core/GameWorld';

// 성능 리팩터링 회귀 방지: 같은 시드·입력이면 상태 전체가 비트 단위로 같아야 한다.
// 규칙·수치를 의도적으로 바꿨다면 `npx vitest -u tests/unit/determinism.test.ts`로 갱신한다.
const seeded = (seed: number) => {
  let value = seed;
  return () => (value = (Math.imul(value, 1664525) + 1013904223) >>> 0) / 4294967296;
};
const digest = (world: GameWorld) =>
  createHash('sha256').update(JSON.stringify(world.state)).digest('hex').slice(0, 16);

describe('deterministic simulation', () => {
  it('keeps the mixed growth policy identical', () => {
    const world = new GameWorld(seeded(7));
    const state = world.state;
    const checkpoints: string[] = [];
    for (let tick = 1; tick <= 6000; tick += 1) {
      if (tick % 10 === 0) {
        if (state.phase === 'idle') world.startWave();
        if (state.clearedWave >= 9 && !state.guardianSummoned) world.recruitGuardian();
        if (state.clearedWave >= 5) {
          world.buyMage();
          world.transformElemental();
          world.upgradeMage();
        }
        world.buyArcher();
        world.upgradeArcherDamage();
        world.upgradeArcherSpeed();
        world.promoteArchers();
        if (state.castleLevel < 10) world.upgradeCastle();
        if (state.guardianSummoned) world.upgradeGuardian('damage');
      }
      world.update(100);
      if (tick % 1000 === 0) checkpoints.push(digest(world));
    }
    expect({ clearedWave: state.clearedWave, gold: state.gold, checkpoints }).toMatchSnapshot();
  });

  it('keeps a crowded late wave identical at 3x speed', () => {
    const world = new GameWorld(seeded(42));
    const state = world.state;
    state.clearedWave = 49;
    state.castleHealth = state.castleMaxHealth = 1e9;
    state.archerTiers = Array.from({ length: 100 }, (_, index) => (index < 20 ? 1 : 0));
    state.archerAttackTimersMs = Array(100).fill(0);
    state.archerCount = state.archersRecruited = 100;
    state.mages = Array.from({ length: 100 }, (_, index) => {
      const element = ELEMENT_IDS[index % 5]!;
      return { element, attackTimerMs: 0, skillTimerMs: ELEMENTS[element].intervalMs };
    });
    state.mageCount = state.magesSummoned = 100;
    state.gold = 1e9;
    world.transformElemental();
    world.transformElemental();
    world.toggleTimeScale();
    world.toggleTimeScale();
    world.toggleAutoWave();
    const checkpoints: string[] = [];
    const deltas = [16.7, 33.3, 8.2, 120];
    for (let tick = 1; tick <= 1600; tick += 1) {
      world.update(deltas[tick % deltas.length]!);
      if (tick % 200 === 0) checkpoints.push(digest(world));
    }
    expect({
      clearedWave: state.clearedWave,
      monsters: state.monsters.length,
      projectiles: state.projectiles.length,
      elementals: state.elementalMages.length,
      checkpoints,
    }).toMatchSnapshot();
  });
});
