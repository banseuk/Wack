import { expect, test } from '@playwright/test';

test('registers a public name once and preserves it after reload', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('castle-defense.player-name'));
  await page.reload();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByLabel('플레이어 이름').fill('성 수호자');
  await page.getByRole('button', { name: '등록하고 시작' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('[data-player]')).toHaveText('성 수호자');
  await page.reload();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.locator('[data-player]')).toHaveText('성 수호자');
  await page.locator('[data-ranking-open]').click();
  await expect(page.locator('.ranking-panel')).toBeVisible();
  await expect(page.locator('[data-ranking-status]')).toHaveText('전체 랭킹 서버 미연결');
  await page.locator('[data-ranking-close]').click();
  await expect(page.locator('.ranking-panel')).toBeHidden();
});
