import { describe, expect, it } from 'vitest';
import { GameWorld } from '../../src/game/core/GameWorld';
import { BALANCE, waveMonsterCount } from '../../src/data/balance';
import {
  guardianDamageAt,
  guardianDefenseAt,
  guardianRange,
  guardianRegenRateAt,
  mitigatedDamage,
  PROGRESSION,
} from '../../src/data/progression';
import { updateGuardian, moveMonsters } from '../../src/game/systems/combat';
import { updateMagic } from '../../src/game/systems/magic';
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
  it('15웨이브 전투 중에는 잠기고 클리어 후 정확히 5000G가 필요하다', () => {
    const world = new GameWorld();
    world.state.clearedWave = 14;
    world.state.activeWave = 15;
    world.state.gold = 5000;
    expect(world.recruitGuardian()).toBe(false);
    expect(world.state.gold).toBe(5000);
    world.state.activeWave = null;
    world.state.clearedWave = 15;
    world.state.gold = 4999;
    expect(world.recruitGuardian()).toBe(false);
    expect(world.state.gold).toBe(4999);
    expect(world.state.guardianSummoned).toBe(false);
    world.state.gold = 5000;
    expect(world.recruitGuardian()).toBe(true);
    expect(world.state.gold).toBe(0);
  });
  it.each([1, 5, 6])('마법사 해금 경계 %i', (wave) => {
    const world = new GameWorld();
    expect(world.state.mages).toHaveLength(0);
    expect(world.state.guardianHealth).toBe(0);
    world.state.clearedWave = wave - 1;
    world.state.gold = BALANCE.mage.purchaseCost;
    expect(world.buyMage()).toBe(wave >= 6);
    expect(world.state.gold).toBe(wave >= 6 ? 0 : BALANCE.mage.purchaseCost);
  });
  it('잠긴 일괄 소환과 강등 후 공격·강화는 상태를 소비하지 않는다', () => {
    const world = new GameWorld();
    world.state.gold = 10000;
    world.buyMages();
    world.upgradeMages();
    expect(world.state.gold).toBe(10000);
    expect(world.state.mageSkillLevel).toBe(0);
    world.state.mages = [{ element: 'fire', attackTimerMs: 0, skillTimerMs: 0 }];
    world.state.mageCount = 1;
    world.state.monsters = [enemy(400)];
    updateMagic(world.state, 100, () => 1);
    expect(world.state.monsters[0]!.health).toBe(10000);
  });
  it('15 클리어 전에는 잠기고 클리어 후 단 한 번, 사망·복구 후에도 재소환되지 않는다', () => {
    const world = new GameWorld();
    world.state.gold = 10000;
    world.state.clearedWave = 14;
    expect(world.recruitGuardian()).toBe(false);
    world.state.clearedWave = 15;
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
    restored.state.clearedWave = 15;
    expect(restored.recruitGuardian()).toBe(false);
    expect(restored.state.guardianMaxHealth).toBe(BALANCE.guardian.initialHealth);
    restored.state.guardianHealth = 0;
    regenerateGuardian(restored.state, 1000);
    // 초당 최대 체력의 0.8% = 1,200 × 0.008 = 9.6
    expect(restored.state.guardianHealth).toBeCloseTo(9.6);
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
    '사망한 기사는 성공 때만 부활한다: %s',
    (outcome) => {
      const world = new GameWorld();
      world.state.clearedWave = 15;
      world.state.gold = 5000;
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
      expect(world.state.guardianHealth).toBe(
        outcome === 'failure' ? 0 : world.state.guardianMaxHealth,
      );
      expect(world.state.guardianSummoned).toBe(true);
      expect(world.recruitGuardian()).toBe(false);
      if (outcome === 'auto') {
        expect(world.state.activeWave).toBe(null);
        world.update(3000);
        expect(world.state.activeWave).toBe(17);
      }
    },
  );
  it('사거리 2/10은 월드 너비에 비례하며 범위 밖·공중은 공격하지 않는다', () => {
    expect(guardianRange(960)).toBe(192);
    expect(guardianRange(1920)).toBe(384);
    const world = new GameWorld();
    world.state.guardianSummoned = true;
    world.state.guardianHealth = BALANCE.guardian.initialHealth;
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
  it('획득하지 않은 기사는 체력값이 있어도 공격하지 않고 전선을 막지 않는다', () => {
    const world = new GameWorld();
    world.state.guardianHealth = BALANCE.guardian.initialHealth;
    world.state.monsters = [{ ...enemy(BALANCE.guardian.blockX + 5), speed: 40 }];
    updateGuardian(world.state, 100);
    moveMonsters(world.state, 100);
    expect(world.state.monsters[0]!.health).toBe(10000);
    expect(world.state.monsters[0]!.x).toBeLessThan(BALANCE.guardian.blockX + 5);
  });
  it('회복·공격·방어 강화는 독립적이고 최대 레벨과 일시정지를 지킨다', () => {
    const world = new GameWorld();
    world.state.clearedWave = 15;
    world.state.gold = 100000;
    world.recruitGuardian();
    expect(world.state.guardianMaxHealth).toBe(1200);
    for (const kind of ['regen', 'damage', 'defense'] as const)
      expect(world.upgradeGuardian(kind)).toBe(true);
    // 회복 Lv.2: 최대 체력 +5%, 초당 0.92%를 0.5초 틱으로 나눠 회복
    expect(world.state.guardianMaxHealth).toBe(1260);
    world.state.guardianHealth = 50;
    regenerateGuardian(world.state, 499);
    expect(world.state.guardianHealth).toBe(50);
    regenerateGuardian(world.state, 1);
    expect(world.state.guardianHealth).toBeCloseTo(50 + 1260 * 0.0092 * 0.5);
    const healthBefore = world.state.guardianHealth;
    const target = { ...enemy(BALANCE.guardian.blockX), attackTimerMs: 0 };
    world.state.monsters = [target];
    moveMonsters(world.state, 1);
    // 방어 Lv.2 = 14 → 피해 × 100 / 114
    expect(world.state.guardianHealth).toBeCloseTo(healthBefore - (20 * 100) / 114);
    updateGuardian(world.state, 1);
    // 공격 Lv.2 = (85 + 15) × 1.02
    expect(target.health).toBe(10000 - 102);
    world.state.guardianRegenLevel = PROGRESSION.guardianMaxLevels.regen;
    expect(world.upgradeGuardian('regen')).toBe(false);
    world.state.guardianDefenseLevel = PROGRESSION.guardianMaxLevels.defense;
    expect(world.upgradeGuardian('defense')).toBe(false);
    world.togglePause();
    const before = structuredClone(world.state);
    expect(world.upgradeGuardian('damage')).toBe(false);
    regenerateGuardian(world.state, 1000);
    expect(world.state).toEqual(before);
  });
  it('사양 수치: 회복 Lv.10 1.88%·Lv.30 4.28%, 방어 Lv.25 51.5%·Lv.50 67.3% 경감', () => {
    expect(guardianRegenRateAt(9)).toBeCloseTo(0.0188);
    expect(guardianRegenRateAt(PROGRESSION.guardianMaxLevels.regen)).toBeCloseTo(0.0428);
    expect(guardianDefenseAt(0)).toBe(10);
    expect(guardianDefenseAt(24)).toBe(106);
    expect(1 - mitigatedDamage(1, guardianDefenseAt(24))).toBeCloseTo(0.515, 3);
    expect(1 - mitigatedDamage(1, guardianDefenseAt(49))).toBeCloseTo(0.673, 3);
    expect(mitigatedDamage(100, 10000)).toBeGreaterThan(0);
    expect(guardianDamageAt(BALANCE.guardian.damage, 0)).toBe(85);
    expect(1000 / BALANCE.guardian.attackIntervalMs).toBeCloseTo(0.9, 2);
  });
  it('버전 1 저장은 레벨을 유지하고 체력 비율을 새 최대 체력으로 옮긴다', () => {
    const storage = {
      getItem: () =>
        JSON.stringify({
          version: 1,
          summoned: true,
          health: 55,
          regen: 2,
          damage: 3,
          defense: 10,
        }),
      setItem: () => undefined,
    };
    const state = new GameWorld().state;
    expect(restoreGuardian(state, storage)).toBe(true);
    expect(state.guardianMaxHealth).toBe(1320);
    expect(state.guardianHealth).toBe(660);
    expect(state.guardianDefenseLevel).toBe(10);
    const tooHigh = {
      ...storage,
      getItem: () => storage.getItem().replace('"regen":2', '"regen":11'),
    };
    expect(restoreGuardian(new GameWorld().state, tooHigh)).toBe(false);
  });
  it('회복은 프레임 분할과 무관하고 최대 체력을 넘지 않는다', () => {
    const a = new GameWorld().state;
    a.guardianSummoned = true;
    const b = structuredClone(a);
    regenerateGuardian(a, 10000);
    for (let i = 0; i < 100; i++) regenerateGuardian(b, 100);
    expect(a.guardianHealth).toBeCloseTo(b.guardianHealth);
    regenerateGuardian(a, 1000000);
    expect(a.guardianHealth).toBe(a.guardianMaxHealth);
  });
});

describe('4배 스폰', () => {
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
