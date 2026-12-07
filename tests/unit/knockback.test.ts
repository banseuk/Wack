import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/data/balance';
import { GameWorld } from '../../src/game/core/GameWorld';
import { moveMonsters, moveProjectiles, updateGuardian } from '../../src/game/systems/combat';
import { updateCrossbow } from '../../src/game/systems/crossbow';
import { applyKnockback, knockbackImmune } from '../../src/game/systems/knockback';
import type { GameState, MonsterState } from '../../src/game/state/GameState';

const monster = (x = 400): MonsterState => ({
  id: 1,
  kind: 'ground',
  x,
  y: BALANCE.groundY,
  health: 100_000,
  maxHealth: 100_000,
  speed: 0,
  damage: 0,
  gold: 0,
});

const arrowAt = (state: GameState, x: number) => {
  state.projectiles = [
    {
      id: state.projectiles.length + 1,
      kind: 'arrow',
      x: x - 20,
      y: BALANCE.groundY,
      targetId: 1,
      damage: 1,
      speed: 420,
      vx: 420,
      vy: 0,
      knockbackChance: 1,
    },
  ];
};

describe('넉백 면역 3초', () => {
  it('기사 넉백은 설정 거리만 밀고 지속 시간에는 추가로 밀리지 않는다', () => {
    const world = new GameWorld();
    const target = monster();
    world.state.monsters = [target];
    world.state.phase = 'wave';
    applyKnockback(target, BALANCE.guardian.knockback, BALANCE.guardian.knockbackMs);
    moveMonsters(world.state, BALANCE.guardian.knockbackMs);
    expect(target.x).toBe(400 + BALANCE.guardian.knockback);
    expect(target.knockbackMs).toBe(0);
  });

  it('궁수 넉백도 기사 거리로 추가 이동하지 않는다', () => {
    const world = new GameWorld();
    const target = monster();
    world.state.monsters = [target];
    world.state.phase = 'wave';
    applyKnockback(target, BALANCE.archer.knockback, BALANCE.archer.knockbackMs);
    moveMonsters(world.state, BALANCE.archer.knockbackMs);
    expect(target.x).toBe(400 + BALANCE.archer.knockback);
    expect(target.knockbackMs).toBe(0);
  });

  it('넉백된 몬스터는 3초 동안 다시 밀리지 않고, 3초가 지나면 다시 밀린다', () => {
    const target = monster();
    expect(applyKnockback(target, 20, 100)).toBe(true);
    expect(target.x).toBe(420);
    expect(target.knockbackImmuneMs).toBe(BALANCE.knockbackImmunityMs);
    expect(applyKnockback(target, 20, 100)).toBe(false);
    expect(target.x).toBe(420);

    const world = new GameWorld();
    world.state.monsters = [target];
    target.knockbackMs = 0;
    world.state.phase = 'wave';
    moveMonsters(world.state, BALANCE.knockbackImmunityMs - 1);
    expect(knockbackImmune(target)).toBe(true);
    moveMonsters(world.state, 1);
    expect(knockbackImmune(target)).toBe(false);
    expect(applyKnockback(target, 20)).toBe(true);
  });

  it('궁수 화살은 면역 중인 몬스터에게 피해만 주고 넉백하지 않는다', () => {
    const world = new GameWorld();
    const target = monster();
    world.state.monsters = [target];
    arrowAt(world.state, target.x);
    moveProjectiles(world.state, 100, () => 0);
    const pushed = target.x;
    expect(pushed).toBe(400 + BALANCE.archer.knockback);
    arrowAt(world.state, target.x);
    moveProjectiles(world.state, 100, () => 0);
    expect(target.x).toBe(pushed);
    expect(target.health).toBe(target.maxHealth - 2);
  });

  it('기사 강타와 자동 석궁도 같은 면역을 공유한다', () => {
    const world = new GameWorld();
    const state = world.state;
    state.phase = 'wave';
    state.guardianSummoned = true;
    state.guardianHealth = state.guardianMaxHealth = 1000;
    state.guardianAttackTimerMs = 0;
    const target = monster(BALANCE.guardian.blockX + 5);
    state.monsters = [target];
    updateGuardian(state, 16);
    const afterSlam = target.x;
    expect(afterSlam).toBe(BALANCE.guardian.blockX + 5 + BALANCE.guardian.knockback);

    state.castleLevel = BALANCE.crossbow.unlockLevel;
    state.crossbowChargeMs = BALANCE.crossbow.chargeMs;
    updateCrossbow(state, 0);
    expect(target.health).toBeLessThan(target.maxHealth);
    expect(target.x).toBe(afterSlam);
  });
});
