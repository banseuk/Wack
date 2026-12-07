import { expect, test } from '@playwright/test';
test.setTimeout(120_000);

test('도전 실패 후 성장 상태를 유지하고 한 단계 낮은 웨이브를 자동 반복한다', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    const w = window.__world;
    w.state.clearedWave = 35;
    w.state.highestClearedWave = 35;
    w.state.gold = 20000;
    w.state.mageCount = 1;
    w.state.castleLevel = 3;
    w.state.castleMaxHealth = 1240;
    w.startWave();
    w.state.castleHealth = 0;
    w.update(100);
  });
  await expect(page.locator('[data-message]')).toContainText('도전 실패!');
  expect(await page.evaluate(() => window.__world.state.phase)).toBe('idle');
  expect(await page.evaluate(() => window.__world.state.retryWave)).toBe(35);
  expect(await page.evaluate(() => window.__world.state.castleHealth)).toBe(1240);
  expect(await page.evaluate(() => window.__world.state.gold)).toBe(20000);
  await expect(page.locator('[data-retry]')).toContainText('Wave 35 재도전');
  await page.locator('[data-auto-repeat]').click();
  await expect(page.locator('[data-auto-repeat]')).toContainText('반복도전 ON');
  await expect(page.locator('[data-auto]')).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => window.__world.state.activeWave)).toBe(35);
  await page.locator('[data-auto-repeat]').click();
  await page.evaluate(() => {
    const w = window.__world;
    w.state.waveRemainingToSpawn = 0;
    w.state.monsters = [];
    w.update(16);
  });
  await expect(page.locator('[data-gold]')).not.toHaveText('20000 G');
  await expect(page.locator('[data-start]')).toHaveAttribute('title', '36 웨이브 도전');
});

test('최종 보스 연출 이후 남은 적까지 처치해야 승리한다', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(async () => {
    const w = window.__world;
    w.state.clearedWave = 149;
    w.startWave();
    w.update(0);
    const boss = w.state.monsters[0]!;
    boss.health = 1;
    boss.x = 450;
    w.state.waveRemainingToSpawn = 0;
    w.state.archerCount = 0;
    w.state.monsters.push({
      id: 9999,
      kind: 'air',
      x: 900,
      y: 100,
      health: 100,
      maxHealth: 100,
      speed: 0,
      damage: 0,
      gold: 0,
    });
    w.state.projectiles = [
      {
        id: 9998,
        x: boss.x,
        y: boss.y,
        targetId: boss.id,
        damage: 10000,
        speed: 1000,
        kind: 'fireball',
      },
    ];
    w.update(100);
  });
  await expect(page.locator('[data-message]')).toContainText('최종 보스 격파');
  await page.evaluate(() => {
    for (let i = 0; i < 40; i++) window.__world.update(100);
  });
  await expect(page.locator('.game-result')).not.toBeVisible();
  await page.evaluate(() => {
    const w = window.__world;
    w.state.monsters = [];
    w.state.bossDefeatMs = 0;
    w.update(0);
  });
  expect(await page.evaluate(() => window.__world.state.phase)).toBe('victory');
  await expect(page.locator('[data-start]')).toBeDisabled();
  expect(await page.evaluate(() => window.__world.startWave())).toBe(false);
  await expect(page.locator('#game-result-title')).toHaveCount(0);
});
