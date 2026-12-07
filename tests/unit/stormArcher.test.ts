import { describe, expect, it } from 'vitest';
import {
  ARCHER_MAX_ATTACKS_PER_SECOND,
  BALANCE,
  archerAttacksPerSecond,
  archerBowPosition,
  archerSpeedMaxed,
  archerTierAttackInterval,
  archerTierDamage,
} from '../../src/data/balance';
import { ARCHER_MAX_TIER, STORM_ARCHER } from '../../src/data/units';
import { GameWorld } from '../../src/game/core/GameWorld';
import { moveProjectiles } from '../../src/game/systems/combat';
import { fuseStormArcher, stormFusionStatus } from '../../src/game/systems/fusion';
import { archerDps } from '../../src/game/systems/previews';
import {
  advanceStormArcher,
  fireStormArrow,
  stormAimPoint,
} from '../../src/game/systems/stormArcher';
import { decodeProgress, encodeProgress } from '../../src/game/state/progressCodec';
import type { GameState, MonsterState, ProjectileState } from '../../src/game/state/GameState';

const maxSpeedLevel = (): number => {
  let level = 0;
  while (!archerSpeedMaxed(level)) level += 1;
  return level;
};

const enemy = (id: number, x: number, extra: Partial<MonsterState> = {}): MonsterState => ({
  id,
  kind: 'ground',
  x,
  y: BALANCE.groundY,
  health: 100_000,
  maxHealth: 100_000,
  speed: 0,
  damage: 1,
  gold: 1,
  ...extra,
});

/** ★2 궁수 count명과 기본 궁수 3명, 그에 맞는 누적 증원 수를 가진 상태. */
function withStrongArchers(count: number): GameWorld {
  const world = new GameWorld();
  world.state.archerTiers = [0, 0, 0, ...Array(count).fill(1)];
  world.state.archerAttackTimersMs = world.state.archerTiers.map(() => 0);
  world.state.archerCount = world.state.archerTiers.length;
  world.state.archersRecruited = 3 + count * 10;
  world.state.archerSpeedLevel = maxSpeedLevel();
  world.state.gold = STORM_ARCHER.fusionCost;
  return world;
}

/** 활 높이에서 오른쪽으로 수평 비행하는 ★3 화살 1발. */
function horizontalStormArrow(state: GameState, damage: number): ProjectileState {
  const arrow: ProjectileState = {
    id: 1,
    x: 300,
    y: BALANCE.groundY,
    targetId: 0,
    damage,
    speed: STORM_ARCHER.projectileSpeed,
    kind: 'storm',
    pierceLeft: STORM_ARCHER.maxTargets - 1,
    hitIds: [],
    vx: STORM_ARCHER.projectileSpeed,
    vy: 0,
  };
  state.projectiles = [arrow];
  return arrow;
}

describe('궁수 공격속도 MAX', () => {
  it('초당 3.33회에서 멈추고 MAX 이후에는 비용을 받지 않는다', () => {
    const level = maxSpeedLevel();
    expect(archerAttacksPerSecond(level)).toBe(3.33);
    expect(archerAttacksPerSecond(level - 1)).toBeLessThan(3.33);
    expect(archerAttacksPerSecond(level + 40)).toBe(3.33);
    for (const tier of [0, 1]) {
      expect(1000 / archerTierAttackInterval(tier, level + 40)).toBeLessThanOrEqual(
        ARCHER_MAX_ATTACKS_PER_SECOND,
      );
    }
    const world = new GameWorld();
    world.state.archerSpeedLevel = level;
    world.state.gold = 1_000_000;
    expect(world.upgradeArcherSpeed()).toBe(false);
    world.upgradeArchersSpeed(10);
    expect(world.state.archerSpeedLevel).toBe(level);
    expect(world.state.gold).toBe(1_000_000);
  });
});

describe('3차 합성', () => {
  it('★2 5명·공속 MAX·골드를 모두 갖춰야 하고, 부족한 조건을 알려준다', () => {
    const short = withStrongArchers(4);
    expect(stormFusionStatus(short.state).missing).toEqual(['★2 궁수 1명 부족']);
    expect(short.fuseStormArcher()).toBe(false);

    const slow = withStrongArchers(5);
    slow.state.archerSpeedLevel -= 1;
    expect(stormFusionStatus(slow.state).missing).toEqual(['공속 MAX 필요']);
    expect(slow.fuseStormArcher()).toBe(false);

    const poor = withStrongArchers(5);
    poor.state.gold -= 1;
    expect(stormFusionStatus(poor.state).missing).toEqual(['골드 1G 부족']);
    expect(poor.fuseStormArcher()).toBe(false);
    expect(poor.state.archerTiers.filter((tier) => tier === 1)).toHaveLength(5);
  });

  it('★2 5명과 합성 비용을 소모해 ★3 1명을 만들고 공속 MAX를 유지한다', () => {
    const world = withStrongArchers(6);
    const level = world.state.archerSpeedLevel;
    world.state.gold += 123;
    expect(world.fuseStormArcher()).toBe(true);
    expect(world.state.gold).toBe(123);
    expect(world.state.archerTiers.filter((tier) => tier === 1)).toHaveLength(1);
    expect(world.state.archerTiers.filter((tier) => tier === ARCHER_MAX_TIER)).toHaveLength(1);
    expect(world.state.archerCount).toBe(5);
    expect(world.state.archerAttackTimersMs).toHaveLength(5);
    expect(world.state.archerSpeedLevel).toBe(level);
    expect(world.state.events.some((event) => event.type === 'fusion')).toBe(true);
    // ★3은 최고 등급이라 더 합성되지 않는다.
    expect(fuseStormArcher(world.state)).toBe(false);
  });

  it('★3 1명의 첫 대상 화력은 소모한 ★2 5명보다 높다', () => {
    const level = maxSpeedLevel();
    for (const damageLevel of [0, 10, 40]) {
      expect(archerDps(2, damageLevel, level)).toBeGreaterThan(
        STORM_ARCHER.fusionCount * archerDps(1, damageLevel, level),
      );
    }
  });

  it('★3 관통 피해는 일곱 번째 대상에서 첫 대상의 10% 미만이다', () => {
    expect(STORM_ARCHER.pierceFalloff ** (STORM_ARCHER.maxTargets - 1)).toBeLessThan(0.1);
  });

  it('저장·복원 후에도 ★3이 유지되고, 구버전 ★4 이상은 ★3으로 맞춘다', () => {
    const world = withStrongArchers(5);
    world.fuseStormArcher();
    const decoded = decodeProgress(encodeProgress(world.state));
    expect(decoded.kind).toBe('valid');
    if (decoded.kind !== 'valid') return;
    expect(decoded.state.archerTiers).toEqual(world.state.archerTiers);
    const legacy = JSON.parse(encodeProgress(world.state));
    legacy.archerTiers = [3];
    legacy.archerAttackTimersMs = [0];
    legacy.archersRecruited = 1000;
    const restored = decodeProgress(JSON.stringify(legacy));
    expect(restored.kind === 'valid' && restored.state.archerTiers).toEqual([2]);
  });

  it('재시작한 새 게임에는 ★3·공속 MAX가 남지 않는다', () => {
    const world = new GameWorld();
    expect(world.state.archerTiers.every((tier) => tier === 0)).toBe(true);
    expect(world.state.archerSpeedLevel).toBe(0);
    expect(stormFusionStatus(world.state).strongCount).toBe(0);
  });
});

describe('★3 연속 난사와 직선 관통 화살', () => {
  it('대상이 있는 동안 FPS와 무관하게 초당 10발을 연속 발사한다', () => {
    for (const step of [16, 50, 100]) {
      const world = new GameWorld();
      world.state.archerTiers = [ARCHER_MAX_TIER];
      world.state.archerAttackTimersMs = [0];
      world.state.monsters = [enemy(1, 600)];
      let id = 0;
      let fired = 0;
      for (let elapsed = 0; elapsed < 1000; elapsed += step) {
        advanceStormArcher(world.state, 0, Math.min(step, 1000 - elapsed), () => ++id);
        fired += world.state.projectiles.length;
        world.state.projectiles = [];
      }
      // 0ms 첫 발 + 100ms마다 1발 → 1초 동안 11발.
      expect(fired).toBe(1000 / STORM_ARCHER.streamIntervalMs + 1);
    }
  });

  it('대상이 사라지면 멈췄다가 새 대상이 나타나면 바로 이어서 쏜다', () => {
    const world = new GameWorld();
    world.state.archerTiers = [ARCHER_MAX_TIER];
    world.state.archerAttackTimersMs = [0];
    let id = 0;
    advanceStormArcher(world.state, 0, 500, () => ++id);
    expect(world.state.projectiles).toHaveLength(0);
    world.state.monsters = [enemy(1, 700)];
    advanceStormArcher(world.state, 0, 16, () => ++id);
    expect(world.state.projectiles).toHaveLength(1);
  });

  it('중력·유도 없이 같은 속도와 방향으로 직선 이동하고 전장 밖에서 사라진다', () => {
    const world = new GameWorld();
    world.state.archerTiers = [ARCHER_MAX_TIER];
    world.state.monsters = [enemy(1, 650, { y: BALANCE.groundY - 60 })];
    expect(fireStormArrow(world.state, 0, () => 7)).toBe(true);
    const arrow = world.state.projectiles[0]!;
    expect(arrow.kind).toBe('storm');
    expect(arrow.damage).toBe(archerTierDamage(2, 0));
    const { vx, vy } = arrow;
    const bow = archerBowPosition(0);
    world.state.monsters[0]!.y += 200; // 대상이 움직여도 방향이 바뀌지 않는다.
    moveProjectiles(world.state, 100);
    expect(arrow.vx).toBe(vx);
    expect(arrow.vy).toBe(vy);
    expect(arrow.x).toBeCloseTo(bow.x + (vx! * 100) / 1000);
    expect(arrow.y).toBeCloseTo(bow.y + (vy! * 100) / 1000);
    for (let i = 0; i < 30; i += 1) moveProjectiles(world.state, 100);
    expect(world.state.projectiles).toHaveLength(0);
  });

  it('최대 7명을 관통하며 설정 비율로 피해를 줄이고, 방어력은 그 뒤에 적용한다', () => {
    const world = new GameWorld();
    world.state.monsters = Array.from({ length: 12 }, (_, index) =>
      enemy(10 + index, 360 + index * 12, index === 1 ? { armor: 100 } : {}),
    );
    horizontalStormArrow(world.state, 1000);
    // 한 틱에 90px씩 이동하므로 몬스터 사이(12px)를 건너뛰어도 판정이 누락되지 않아야 한다.
    for (let i = 0; i < 10; i += 1) moveProjectiles(world.state, 100);
    const taken = world.state.monsters.map((monster) => monster.maxHealth - monster.health);
    const max = STORM_ARCHER.maxTargets;
    expect(max).toBe(7);
    const expected = Array.from(
      { length: max },
      (_, index) => 1000 * STORM_ARCHER.pierceFalloff ** index,
    );
    expected[1] = (expected[1]! * 100) / 200;
    taken.slice(0, max).forEach((value, index) => expect(value).toBeCloseTo(expected[index]!, 6));
    expect(taken.slice(max)).toEqual(Array(12 - max).fill(0));
    expect(world.state.projectiles).toHaveLength(0);
  });

  it('이미 쓰러진 몬스터는 관통 수에 넣지 않고, 같은 몬스터를 두 번 맞히지 않는다', () => {
    const world = new GameWorld();
    world.state.monsters = Array.from({ length: 14 }, (_, index) =>
      enemy(10 + index, 360 + index * 12, index % 4 === 0 ? { health: 0, deathMs: 400 } : {}),
    );
    const arrow = horizontalStormArrow(world.state, 100);
    for (let i = 0; i < 10; i += 1) moveProjectiles(world.state, 16);
    const hit = world.state.monsters.filter((monster) => monster.health < monster.maxHealth);
    const fallen = world.state.monsters.filter((monster) => monster.health === 0);
    expect(fallen).toHaveLength(4);
    expect(hit.length + fallen.length).toBeLessThanOrEqual(14);
    expect(new Set(arrow.hitIds).size).toBe(arrow.hitIds!.length);
    expect(arrow.hitIds!.every((id) => !fallen.some((monster) => monster.id === id))).toBe(true);
    for (let i = 0; i < 20; i += 1) moveProjectiles(world.state, 16);
    expect(
      world.state.monsters.filter((monster) => monster.health > 0 && monster.health < 100_000),
    ).toHaveLength(STORM_ARCHER.maxTargets);
  });

  it('관통 수가 더 많은 직선이 있으면 그 직선을 겨눈다', () => {
    const bow = { x: 100, y: 200 };
    const lone = enemy(1, 400, { y: 330 });
    const row = Array.from({ length: 5 }, (_, index) =>
      enemy(2 + index, 450 + index * 50, { y: 200 + ((450 + index * 50 - 100) * 164) / 750 }),
    );
    const aim = stormAimPoint([lone, ...row], bow, lone);
    expect(aim).not.toBe(lone);
  });
});

describe('★3 화살 넉백', () => {
  it('넉백 강화 확률을 적용하되, 넉백된 몬스터는 3초 면역이라 다음 화살에 다시 밀리지 않는다', () => {
    const world = new GameWorld();
    world.state.archerKnockbackLevel = 1;
    world.state.archerTiers = [ARCHER_MAX_TIER];
    world.state.monsters = [enemy(1, 600)];
    fireStormArrow(world.state, 0, () => 1);
    expect(world.state.projectiles[0]!.knockbackChance).toBe(0.02);

    world.state.monsters = Array.from({ length: 3 }, (_, index) =>
      enemy(10 + index, 400 + index * 40),
    );
    const first = horizontalStormArrow(world.state, 10);
    first.knockbackChance = 1;
    for (let i = 0; i < 6; i += 1) moveProjectiles(world.state, 50, () => 0);
    const pushed = world.state.monsters.map((monster) => monster.x);
    expect(pushed).toEqual([400, 440, 480].map((x) => x + BALANCE.archer.knockback));

    const second = horizontalStormArrow(world.state, 10);
    second.knockbackChance = 1;
    for (let i = 0; i < 6; i += 1) moveProjectiles(world.state, 50, () => 0);
    expect(world.state.monsters.map((monster) => monster.x)).toEqual(pushed);
    expect(
      world.state.monsters.every(
        (monster, index) =>
          monster.maxHealth - monster.health >= 2 * 10 * STORM_ARCHER.pierceFalloff ** index,
      ),
    ).toBe(true);
  });
});
