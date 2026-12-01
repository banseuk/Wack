import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/data/balance';
import { BEHAVIORS } from '../../src/data/behaviors';
import { createInitialState } from '../../src/game/state/initialState';
import type { MonsterState } from '../../src/game/state/GameState';
import { updateMonsterBehavior } from '../../src/game/systems/monsterBehaviors';
import { moveMonsters } from '../../src/game/systems/monsterCombat';

const enemy = (): MonsterState => ({
  id: 1,
  kind: 'ground',
  x: 600,
  y: 364,
  health: 100,
  maxHealth: 200,
  speed: 20,
  damage: 10,
  gold: 10,
});

describe('특수 몬스터 행동', () => {
  it('늑대는 예고 후 돌진하고 서로 다른 시간 분할에서 이동량이 같다', () => {
    const state = createInitialState();
    state.phase = 'wave';
    const distances = [10, 40, 100].map((delta) => {
      const wolf = { ...enemy(), species: 'wolf' as const };
      let distance = 0;
      for (let t = 0; t < 7600; t += delta)
        distance += delta * updateMonsterBehavior(state, wolf, delta);
      return distance;
    });
    expect(distances[0]).toBeCloseTo(distances[1]!);
    expect(distances[1]).toBeCloseTo(distances[2]!);
    expect(distances[0]).toBeCloseTo(6600 + 1000 * BEHAVIORS.wolf.speedMultiplier);
    const wolf = { ...enemy(), species: 'wolf' as const };
    updateMonsterBehavior(state, wolf, 6000);
    expect(wolf.warningMs).toBe(600);
  });

  it('트롤 회복은 최대 체력을 넘지 않으며 사망·일시정지 중 멈춘다', () => {
    const state = createInitialState();
    state.phase = 'wave';
    const troll: MonsterState = { ...enemy(), species: 'troll' };
    updateMonsterBehavior(state, troll, 2500);
    expect(troll.health).toBe(104);
    troll.health = 199;
    updateMonsterBehavior(state, troll, 500);
    expect(troll.health).toBe(200);
    troll.health = 0;
    updateMonsterBehavior(state, troll, 1000);
    expect(troll.health).toBe(0);
    troll.health = 50;
    state.phase = 'paused';
    updateMonsterBehavior(state, troll, 1000);
    expect(troll.health).toBe(50);
  });

  it('보스는 강공격 예고 후 피해를 주며 기사 반격 타이머와 독립적이다', () => {
    const state = createInitialState();
    state.phase = 'wave';
    state.guardianSummoned = true;
    state.guardianHealth = 1200;
    const boss: MonsterState = {
      ...enemy(),
      isBoss: true,
      x: BALANCE.guardian.blockX,
      bossSkillTimerMs: 1300,
      attackTimerMs: 100,
    };
    state.monsters = [boss];
    moveMonsters(state, 100);
    expect(boss.warningMs).toBe(1200);
    expect(state.castleHealth).toBe(1000);
    for (let i = 0; i < 12; i++) moveMonsters(state, 100);
    expect(state.castleHealth).toBe(901);
    expect(boss.bossSkillTimerMs).toBe(6500);
    expect(state.guardianHealth).toBeLessThan(1200);
    state.phase = 'idle';
    moveMonsters(state, 6500);
    expect(state.castleHealth).toBe(901);
  });
});
