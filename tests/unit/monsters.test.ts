import { describe, expect, it } from 'vitest';
import { BALANCE, waveCompletionReward, waveMonsterCount } from '../../src/data/balance';
import {
  SPECIES,
  monsterArmorAt,
  monsterTier,
  monsterTierHealthMultiplier,
  pickSpecies,
  unlockedSpecies,
} from '../../src/data/monsters';
import { spawnMonster } from '../../src/game/systems/spawning';
import { damageMonster } from '../../src/game/systems/combat';
import { GameWorld } from '../../src/game/core/GameWorld';
import { MONSTER_RENDER_CONFIG } from '../../src/data/monsterAssets';

describe('monster species progression', () => {
  it('reduces count growth while raising health and armor without sharp tier jumps', () => {
    expect(waveMonsterCount(1)).toBe(36);
    expect(waveMonsterCount(50)).toBe(232);
    expect(waveMonsterCount(100)).toBe(432);
    expect(waveMonsterCount(150)).toBe(632);
    for (const wave of [1, 10, 50, 100, 150]) {
      expect(waveMonsterCount(wave)).toBeLessThan((8 + wave * 2) * 4);
      expect(monsterArmorAt(wave)).toBeGreaterThan(wave * 0.25 + Math.floor(wave / 10) * 5);
    }
    expect(BALANCE.wave.healthGrowth).toBeGreaterThan(0.05);
    expect(BALANCE.wave.healthExponentialGrowth).toBeGreaterThan(0.012);
    const world = new GameWorld(() => 0);
    let id = 0;
    const healthAt = (wave: number) => {
      spawnMonster(
        world.state,
        'ground',
        wave,
        () => 0,
        () => ++id,
      );
      return world.state.monsters.at(-1)!.maxHealth;
    };
    for (const wave of [10, 20, 50, 60, 100, 150]) {
      const current = healthAt(wave);
      expect(current).toBeGreaterThan(healthAt(wave - 1));
      expect(current / healthAt(wave - 1)).toBeLessThan(1.17);
      expect(monsterArmorAt(wave) - monsterArmorAt(wave - 1)).toBeLessThan(3);
    }
  });

  it('unlocks stronger species as waves advance', () => {
    expect(unlockedSpecies('ground', 1)).toEqual(['goblin']);
    expect(unlockedSpecies('ground', 15)).toEqual(['goblin', 'orc', 'wolf', 'troll']);
    expect(unlockedSpecies('air', 40)).toContain('wyvern');
    expect(SPECIES.troll.health).toBeGreaterThan(SPECIES.orc.health);
    expect(SPECIES.demon.health).toBeGreaterThan(SPECIES.troll.health);
  });

  it('picks species by weight from the unlocked pool', () => {
    expect(pickSpecies('ground', 1, 0.99)).toBe('goblin');
    expect(pickSpecies('ground', 50, 0.999)).toBe('demon');
  });

  it('spawns tougher, richer monsters in later waves', () => {
    const early = new GameWorld(() => 0.999);
    early.state.clearedWave = 0;
    early.startWave();
    early.update(16);
    const late = new GameWorld(() => 0.999);
    late.state.clearedWave = 49;
    late.startWave();
    late.update(16);
    const first = early.state.monsters[0]!;
    const strong = late.state.monsters[0]!;
    expect(strong.species).not.toBe('goblin');
    expect(strong.maxHealth).toBeGreaterThan(first.maxHealth * 5);
    expect(strong.gold).toBeGreaterThan(first.gold * 3);
  });

  it('pays more gold for each later wave clear', () => {
    expect(waveCompletionReward(10)).toBeGreaterThan(waveCompletionReward(9));
  });

  it('grows armor each wave with modest tier bonuses every 10 waves', () => {
    expect(monsterTier(9)).toBe(0);
    expect(monsterTier(10)).toBe(1);
    expect(monsterArmorAt(0)).toBe(0);
    expect(monsterArmorAt(5)).toBeGreaterThan(monsterArmorAt(4));
    const regularStep = monsterArmorAt(9) - monsterArmorAt(8);
    expect(monsterArmorAt(10) - monsterArmorAt(9)).toBeGreaterThan(regularStep);
    expect(monsterTierHealthMultiplier(9)).toBe(1);
    expect(monsterTierHealthMultiplier(10)).toBeCloseTo(1.08);
    expect(monsterArmorAt(100)).toBeLessThan(100);
  });

  it('stores tier and armor on spawned monsters and reduces damage by armor', () => {
    const world = new GameWorld(() => 0);
    let id = 0;
    spawnMonster(
      world.state,
      'ground',
      9,
      () => 0,
      () => ++id,
    );
    spawnMonster(
      world.state,
      'ground',
      10,
      () => 0,
      () => ++id,
    );
    spawnMonster(
      world.state,
      'ground',
      0,
      () => 0,
      () => ++id,
    );
    const [before, after, idle] = world.state.monsters;
    expect(before!.tier).toBeUndefined();
    expect(after!.tier).toBe(1);
    expect(idle!.armor).toBeUndefined();
    expect(after!.maxHealth / before!.maxHealth).toBeGreaterThan(1.08);
    const health = after!.health;
    damageMonster(world.state, after!, 20);
    expect(health - after!.health).toBeCloseTo((20 * 100) / (100 + after!.armor!));
  });

  it('raises ordinary boss health and armor over the matching regular monster', () => {
    const world = new GameWorld(() => 0);
    let id = 0;
    spawnMonster(
      world.state,
      'ground',
      100,
      () => 0,
      () => ++id,
    );
    spawnMonster(
      world.state,
      'ground',
      100,
      () => 0,
      () => ++id,
      true,
    );
    const [regular, boss] = world.state.monsters;
    expect(boss!.maxHealth).toBe(regular!.maxHealth * BALANCE.boss.healthMultiplier);
    expect(boss!.armor).toBe(regular!.armor! * BALANCE.boss.armorMultiplier);
  });

  it('keeps per-species render anchors separate from combat stats', () => {
    for (const config of Object.values(MONSTER_RENDER_CONFIG)) {
      expect(config.displaySize).toBeGreaterThan(0);
      expect(config.anchor.x).toBeGreaterThanOrEqual(0);
      expect(config.anchor.x).toBeLessThanOrEqual(1);
      expect(config.anchor.y).toBeGreaterThanOrEqual(0);
      expect(config.anchor.y).toBeLessThanOrEqual(1);
      expect(config.healthBarOffset).toBeGreaterThan(config.displaySize * 0.5);
    }
  });
});
