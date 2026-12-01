import { describe, expect, it } from 'vitest';
import { BALANCE, waveCompletionReward } from '../../src/data/balance';
import { monsterGoldMultiplier } from '../../src/data/monsters';
import { GameWorld } from '../../src/game/core/GameWorld';
import { archerCost, mageCost } from '../../src/game/systems/economy';
import { spawnMonster } from '../../src/game/systems/spawning';

describe('경제 하향과 마법사 뽑기 비용', () => {
  it('처치 골드는 55% 배율을 쓰고 웨이브당 증가율이 체력 증가율보다 낮다', () => {
    const state = new GameWorld().state;
    spawnMonster(
      state,
      'ground',
      1,
      () => 0,
      () => 1,
    );
    const monster = state.monsters[0]!;
    expect(monster.gold).toBe(
      Math.max(1, Math.round(BALANCE.monster.ground.gold * monsterGoldMultiplier(1) * 0.55)),
    );
    expect(monsterGoldMultiplier(50) / monsterGoldMultiplier(1)).toBeLessThan(
      (1 + 50 * BALANCE.wave.healthGrowth) / (1 + BALANCE.wave.healthGrowth),
    );
  });

  it('웨이브 완료 보상은 기존 공식의 55%로 줄어든다', () => {
    for (const wave of [1, 6, 30]) {
      const legacy = BALANCE.wave.completionGold + wave * BALANCE.wave.completionGrowth;
      expect(waveCompletionReward(wave)).toBe(Math.round(legacy * 0.55));
    }
  });

  it('마법사 뽑기는 1000G에서 시작해 누적 뽑기마다 500G씩 오르고 10명이 모여도 합체하지 않는다', () => {
    expect(mageCost(0)).toBe(1000);
    expect(mageCost(1)).toBe(1500);
    expect(mageCost(7)).toBe(1000 + 500 * 7);
    expect(mageCost(0)).toBeGreaterThanOrEqual(archerCost(0) * 3);
    const world = new GameWorld(() => 0);
    world.state.clearedWave = 5;
    world.state.gold = 100000;
    for (let i = 0; i < 10; i++) world.buyMage();
    expect(world.state.mages).toHaveLength(10);
    expect(world.state.gold).toBe(100000 - (10 * 1000 + 500 * 45));
    expect(world.state.magesSummoned).toBe(10);
    const gold = world.state.gold;
    expect(world.buyMage()).toBe(true);
    expect(gold - world.state.gold).toBe(mageCost(10));
  });
});
