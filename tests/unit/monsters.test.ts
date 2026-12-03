import { describe, expect, it } from 'vitest';
import { waveCompletionReward } from '../../src/data/balance';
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

  it('grows armor each wave and jumps health and armor every 10 waves', () => {
    expect(monsterTier(9)).toBe(0);
    expect(monsterTier(10)).toBe(1);
    expect(monsterArmorAt(0)).toBe(0);
    expect(monsterArmorAt(5)).toBeGreaterThan(monsterArmorAt(4));
    const regularStep = monsterArmorAt(9) - monsterArmorAt(8);
    expect(monsterArmorAt(10) - monsterArmorAt(9)).toBeGreaterThan(regularStep * 10);
    expect(monsterTierHealthMultiplier(9)).toBe(1);
    expect(monsterTierHealthMultiplier(10)).toBeCloseTo(1.15);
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
    expect(after!.maxHealth / before!.maxHealth).toBeGreaterThan(1.15);
    const health = after!.health;
    damageMonster(world.state, after!, 20);
    expect(health - after!.health).toBeCloseTo((20 * 100) / (100 + after!.armor!));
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
