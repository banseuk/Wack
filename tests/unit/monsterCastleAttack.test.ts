import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/data/balance';
import { createInitialState } from '../../src/game/state/initialState';
import { beginBattleReport } from '../../src/game/systems/battleReport';
import { damageMonster } from '../../src/game/systems/combat';
import { moveMonsters } from '../../src/game/systems/monsterCombat';
import { applyKnockback } from '../../src/game/systems/knockback';

const interval = BALANCE.monsterCastleAttack.intervalMs;

function battle() {
  const state = createInitialState();
  state.phase = 'wave';
  state.activeWave = 1;
  beginBattleReport(state, 1);
  state.monsters = [
    {
      id: 1,
      kind: 'ground',
      x: BALANCE.castleX + 24,
      y: BALANCE.groundY,
      health: 100,
      maxHealth: 100,
      speed: 40,
      damage: 12,
      gold: 9,
    },
  ];
  return state;
}

describe('monster castle attack', () => {
  it('stops at the castle, attacks immediately, then follows the attack interval', () => {
    const state = battle();
    const monster = state.monsters[0]!;
    moveMonsters(state, 100);
    expect(monster.x).toBe(BALANCE.castleX + 22);
    expect(monster.health).toBe(100);
    expect(monster.reachedCastle).toBe(true);
    expect(applyKnockback(monster, 50)).toBe(false);
    expect(state.battleReport!.leaked).toBe(1);
    moveMonsters(state, interval - 1);
    expect(state.castleHealth).toBe(998);
    moveMonsters(state, 1);
    expect(state.castleHealth).toBe(996);
    expect(state.battleReport!.castleDamage).toBe(4);
    moveMonsters(state, interval * 3);
    expect(state.castleHealth).toBe(994);
    expect(state.battleReport!.leaked).toBe(1);
    expect(monster.x).toBe(BALANCE.castleX + 22);
  });

  it('lets multiple monsters threaten the castle and stops dead monsters', () => {
    const state = battle();
    state.monsters.push({ ...state.monsters[0]!, id: 2 });
    moveMonsters(state, 100);
    moveMonsters(state, interval);
    expect(state.castleHealth).toBe(992);
    expect(state.battleReport!.leaked).toBe(2);
    damageMonster(state, state.monsters[0]!, 1000);
    moveMonsters(state, interval);
    expect(state.castleHealth).toBe(990);
    state.phase = 'victory';
    moveMonsters(state, interval);
    expect(state.castleHealth).toBe(990);
  });

  it('does not deal damage while paused or after a wave ends', () => {
    const state = battle();
    moveMonsters(state, 100);
    state.phase = 'paused';
    moveMonsters(state, interval);
    expect(state.castleHealth).toBe(998);
    state.phase = 'idle';
    moveMonsters(state, interval);
    expect(state.castleHealth).toBe(998);
  });

  it('does not damage the castle on contact even with a large update step', () => {
    const state = battle();
    state.monsters[0]!.x = BALANCE.castleX;
    moveMonsters(state, interval * 4);
    expect(state.castleHealth).toBe(998);
    expect(state.monsters[0]!.reachedCastle).toBe(true);
    moveMonsters(state, interval - 1);
    expect(state.castleHealth).toBe(998);
    moveMonsters(state, 1);
    expect(state.castleHealth).toBe(996);
  });
});
