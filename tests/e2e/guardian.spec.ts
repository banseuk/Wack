import { expect, test } from '@playwright/test';
import type { GameWorld } from '../../src/game/core/GameWorld';

declare global {
  interface Window {
    __world: GameWorld;
  }
}

test('기사 1회 뽑기·강화·웨이브 퇴장과 저장 복구', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('성 지키기');
  await expect(page.locator('[data-recruit]')).toBeDisabled();
  await page.evaluate(() => {
    window.__world.state.clearedWave = 15;
    window.__world.state.gold = 10000;
    window.__world.update(0);
  });
  await page.getByRole('button', { name: '기사 메뉴' }).click();
  await page.locator('[data-recruit]').click();
  await expect(page.locator('[data-recruit]')).toBeDisabled();
  await page.locator('[data-guardian-regen]').click();
  await page.locator('[data-guardian-damage]').click();
  await page.locator('[data-guardian-defense]').click();
  await page.locator('[data-start]').click();
  await page.evaluate(() => {
    window.__world.state.guardianHealth = 0;
    window.__world.update(100);
  });
  await expect(page.locator('[data-recruit] [data-action-text]')).toHaveText(
    '기사 퇴장 · 종료 후 부활',
  );
  await expect(page.locator('[data-guardian]')).toHaveText('0/1260');
  await page.evaluate(() => {
    window.__world.state.monsters = [];
    window.__world.state.waveRemainingToSpawn = 0;
    window.__world.update(0);
  });
  await expect(page.locator('[data-guardian]')).toHaveText('1260/1260');
  await page.reload();
  await expect(page.locator('[data-recruit]')).toBeDisabled();
  for (const kind of ['regen', 'damage', 'defense'])
    await expect(page.locator(`[data-guardian-${kind}]`)).toContainText('Lv2/');
});

test('웨이브 6·16 해금과 강화 마법사 시각 점검', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await expect(page).toHaveTitle('성 지키기');
  for (const wave of [5, 6, 15, 16]) {
    await page.evaluate((wave) => {
      window.__world.state.clearedWave = wave - 1;
      window.__world.state.gold = 100000;
      window.__world.update(0);
    }, wave);
    await expect(page.locator('[data-mage-buy]')).toBeEnabled({ enabled: wave >= 6 });
    await expect(page.locator('[data-recruit]')).toBeEnabled({ enabled: wave >= 16 });
  }
  await page.evaluate(() => {
    const state = window.__world.state;
    state.elementalMages = [{ attackTimerMs: 0 }];
    window.__world.update(0);
  });
  await expect(page.locator('.mage-panel')).toHaveClass(/is-elite/);
  await page.screenshot({ path: '/tmp/wack-gatehouse-review.png', fullPage: true });
});
