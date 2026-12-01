import { describe, expect, it } from 'vitest';
import { GameWorld } from '../../src/game/core/GameWorld';
import { BALANCE, waveMonsterCount } from '../../src/data/balance';
import { guardianRange, PROGRESSION } from '../../src/data/progression';
import { updateGuardian, moveMonsters } from '../../src/game/systems/combat';
import { updateMagic } from '../../src/game/systems/magic';
import { fuseMages } from '../../src/game/systems/fusion';
import { regenerateGuardian } from '../../src/game/systems/guardianGrowth';
import { restoreGuardian, saveGuardian } from '../../src/game/state/guardianSave';

const enemy = (x: number) => ({
  id: 42,
  kind: 'ground' as const,
  x,
  y: BALANCE.groundY,
  health: 10000,
  maxHealth: 10000,
  speed: 0,
  damage: 20,
  gold: 1,
});

describe('웨이브 해금과 영구 1회 소환', () => {
  it.each([1, 5, 6])('마법사 해금 경계 %i', (wave) => {
    const world = new GameWorld();
    expect(world.state.mages).toHaveLength(0);
    expect(world.state.guardianHealth).toBe(0);
    world.state.clearedWave = wave - 1;
    const gold = world.state.gold;
    expect(world.buyMage()).toBe(wave >= 6);
    expect(world.state.gold).toBe(gold - (wave >= 6 ? BALANCE.mage.purchaseCost : 0));
  });
  it('잠긴 일괄 소환과 강등 후 공격·강화는 상태를 소비하지 않는다', () => {
    const world = new GameWorld();
    world.state.gold = 10000;
    world.buyMages();
    world.upgradeMages();
    expect(world.state.gold).toBe(10000);
    expect(world.state.mageSkillLevel).toBe(0);
    world.state.mages = [{ element: 'fire', tier: 1, attackTimerMs: 0, skillTimerMs: 0 }];
    world.state.mageCount = 1;
    world.state.monsters = [enemy(400)];
    updateMagic(world.state, 100, () => 1);
    expect(world.state.monsters[0]!.health).toBe(10000);
  });
  it('9에서는 잠기고 10에서 단 한 번, 사망·복구 후에도 재소환되지 않는다', () => {
    const world = new GameWorld();
    world.state.gold = 10000;
    world.state.clearedWave = 8;
    expect(world.recruitGuardian()).toBe(false);
    world.state.clearedWave = 9;
    expect(world.recruitGuardian()).toBe(true);
    world.state.guardianHealth = 0;
    expect(world.recruitGuardian()).toBe(false);
    let value = '';
    const storage = {
      getItem: () => value,
      setItem: (_key: string, next: string) => {
        value = next;
      },
    };
    expect(saveGuardian(world.state, storage)).toBe(true);
    const restored = new GameWorld();
    expect(restoreGuardian(restored.state, storage)).toBe(true);
    restored.state.clearedWave = 9;
    expect(restored.recruitGuardian()).toBe(false);
    regenerateGuardian(restored.state, 1000);
    expect(restored.state.guardianHealth).toBe(1);
    value = '{broken';
    expect(restoreGuardian(new GameWorld().state, storage)).toBe(false);
    expect(
      saveGuardian(world.state, {
        ...storage,
        setItem: () => {
          throw new Error();
        },
      }),
    ).toBe(false);
  });
});

describe('기사 전용 성장과 거리', () => {
  it.each(['success', 'failure', 'auto'] as const)(
    '사망한 기사는 웨이브 종료 후 부활한다: %s',
    (outcome) => {
      const world = new GameWorld();
      world.state.clearedWave = 9;
      world.recruitGuardian();
      world.startWave();
      world.state.guardianHealth = 0;
      world.state.guardianRegenLevel = 10;
      const target = enemy(BALANCE.guardian.blockX);
      world.state.monsters = [target];
      updateGuardian(world.state, 10000);
      expect(world.state.guardianHealth).toBe(0);
      expect(target.health).toBe(10000);
      if (outcome === 'failure') {
        world.state.castleHealth = 1;
        target.x = BALANCE.castleX;
      } else {
        world.state.monsters = [];
        world.state.waveRemainingToSpawn = 0;
        world.state.autoWave = outcome === 'auto';
      }
      world.update(1);
      expect(world.state.guardianHealth).toBe(world.state.guardianMaxHealth);
      expect(world.state.guardianSummoned).toBe(true);
      expect(world.recruitGuardian()).toBe(false);
      if (outcome === 'auto') expect(world.state.activeWave).toBe(11);
    },
  );
  it('사거리 2/10은 월드 너비에 비례하며 범위 밖·공중은 공격하지 않는다', () => {
    expect(guardianRange(960)).toBe(192);
    expect(guardianRange(1920)).toBe(384);
    const world = new GameWorld();
    world.state.guardianHealth = 110;
    const target = enemy(BALANCE.guardian.blockX + 193);
    world.state.monsters = [target];
    updateGuardian(world.state, 100);
    expect(target.health).toBe(10000);
    target.x -= 1;
    updateGuardian(world.state, 100);
    expect(target.health).toBe(10000 - BALANCE.guardian.damage);
    world.state.guardianAttackTimerMs = 0;
    world.state.monsters = [{ ...target, kind: 'air', health: 10000 }];
    updateGuardian(world.state, 100);
    expect(world.state.monsters[0]!.health).toBe(10000);
  });
  it('회복·공격·방어 강화는 독립적이고 최대 레벨과 일시정지를 지킨다', () => {
    const world = new GameWorld();
    world.state.clearedWave = 9;
    world.state.gold = 100000;
    world.recruitGuardian();
    for (const kind of ['regen', 'damage', 'defense'] as const)
      expect(world.upgradeGuardian(kind)).toBe(true);
    world.state.guardianHealth = 50;
    regenerateGuardian(world.state, 999);
    expect(world.state.guardianHealth).toBe(50);
    regenerateGuardian(world.state, 1);
    expect(world.state.guardianHealth).toBe(52);
    const target = { ...enemy(BALANCE.guardian.blockX), attackTimerMs: 0 };
    world.state.monsters = [target];
    moveMonsters(world.state, 1);
    expect(world.state.guardianHealth).toBeCloseTo(52 - 20 * 0.96);
    updateGuardian(world.state, 1);
    expect(target.health).toBe(10000 - BALANCE.guardian.damage - 4);
    world.state.guardianRegenLevel = PROGRESSION.guardianMaxLevel;
    expect(world.upgradeGuardian('regen')).toBe(false);
    world.togglePause();
    const before = structuredClone(world.state);
    expect(world.upgradeGuardian('damage')).toBe(false);
    regenerateGuardian(world.state, 1000);
    expect(world.state).toEqual(before);
  });
  it('회복은 프레임 분할과 무관하고 최대 체력을 넘지 않는다', () => {
    const a = new GameWorld().state;
    a.guardianSummoned = true;
    const b = structuredClone(a);
    regenerateGuardian(a, 10000);
    for (let i = 0; i < 100; i++) regenerateGuardian(b, 100);
    expect(a.guardianHealth).toBe(b.guardianHealth);
    regenerateGuardian(a, 1000000);
    expect(a.guardianHealth).toBe(a.guardianMaxHealth);
  });
});

describe('마법사 승급과 4배 스폰', () => {
  it('9명은 유지하고 10명을 소비하며 타이머를 보존한다', () => {
    const state = new GameWorld().state;
    const mage = { element: 'ice' as const, tier: 0, attackTimerMs: 300, skillTimerMs: 1000 };
    state.mages = Array.from({ length: 9 }, () => ({ ...mage }));
    fuseMages(state);
    expect(state.mages).toHaveLength(9);
    state.mages.push({ ...mage, skillTimerMs: 2000 });
    fuseMages(state);
    expect(state.mages).toEqual([{ ...mage, tier: 1, skillTimerMs: 2000 }]);
  });
  it('강화 평타는 얼음 스킬 범위·둔화를 적용하고 스킬 강화로 커진다', () => {
    const state = new GameWorld().state;
    state.clearedWave = 5;
    state.mageCount = 1;
    state.mages = [{ element: 'ice', tier: 1, attackTimerMs: 0, skillTimerMs: 12000 }];
    state.monsters = [enemy(400), { ...enemy(510), id: 43 }];
    updateMagic(state, 0, () => 1);
    expect(state.projectiles).toHaveLength(0);
    expect(state.monsters[0]!.slowMs).toBe(3500);
    expect(state.monsters[1]!.health).toBe(10000);
    state.mageSkillLevel = 10;
    state.mages[0]!.attackTimerMs = 0;
    updateMagic(state, 0, () => 1);
    expect(state.monsters[1]!.health).toBeLessThan(10000);
    expect(state.monsters[1]!.slowMs).toBe(5000);
  });
  it('전체 수량은 4배이고 동시 제한에 걸려도 남은 스폰을 잃지 않는다', () => {
    expect(waveMonsterCount(1)).toBe(40);
    expect(waveMonsterCount(10)).toBe(112);
    const world = new GameWorld();
    world.startWave();
    world.state.monsters = Array.from({ length: BALANCE.wave.maxActiveMonsters }, (_, i) => ({
      ...enemy(900),
      id: i,
    }));
    world.state.archerCount = 0;
    world.update(100);
    expect(world.state.waveRemainingToSpawn).toBe(40);
    world.state.monsters = [];
    world.update(100);
    expect(world.state.waveRemainingToSpawn).toBe(39);
  });
});
