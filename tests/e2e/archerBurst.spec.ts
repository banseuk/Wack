import { expect, test } from '@playwright/test';
import type { GameWorld } from '../../src/game/core/GameWorld';

test('★2 화살 세 발이 순서대로 전장에 나타난다', async ({ page }, testInfo) => {
  await page.goto('/');
  await expect(page.locator('#game-canvas canvas')).toBeVisible();
  const arrows = await page.evaluate(() => {
    const world = (window as unknown as { __world: GameWorld }).__world;
    const state = world.state;
    state.archerTiers = [1];
    state.archerAttackTimersMs = [0];
    state.archerCount = 1;
    state.phase = 'wave';
    state.activeWave = 1;
    state.waveRemainingToSpawn = 0;
    state.monsters = [
      {
        id: 1,
        kind: 'ground',
        x: 550,
        y: 364,
        health: 1_000_000,
        maxHealth: 1_000_000,
        speed: 0,
        damage: 0,
        gold: 0,
      },
    ];
    world.update(100);
    const firstStep = state.projectiles.map((arrow) => ({
      x: arrow.x,
      delay: arrow.launchDelayMs ?? 0,
    }));
    world.update(100);
    const secondStep = state.projectiles.map((arrow) => ({
      x: arrow.x,
      delay: arrow.launchDelayMs ?? 0,
    }));
    world.update = () => {};
    return { firstStep, secondStep };
  });
  expect(arrows.firstStep).toHaveLength(3);
  expect(arrows.firstStep.filter((arrow) => arrow.delay === 0)).toHaveLength(2);
  expect(arrows.secondStep).toHaveLength(3);
  expect(arrows.secondStep.every((arrow) => arrow.delay === 0)).toBe(true);
  expect(new Set(arrows.secondStep.map((arrow) => arrow.x)).size).toBe(3);
  await page
    .locator('#game-canvas canvas')
    .screenshot({ path: testInfo.outputPath('archer-burst.png') });
});
