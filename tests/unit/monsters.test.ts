import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/data/balance';
import { SPECIES, pickSpecies, unlockedSpecies } from '../../src/data/monsters';
import { GameWorld } from '../../src/game/core/GameWorld';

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
    const reward = (wave: number) =>
      BALANCE.wave.completionGold + wave * BALANCE.wave.completionGrowth;
    expect(reward(10)).toBeGreaterThan(reward(9));
  });
});
