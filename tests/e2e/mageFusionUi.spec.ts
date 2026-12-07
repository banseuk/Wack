import { expect, test } from '@playwright/test';

test('합성창은 전장 위에서 열리고 선택·해제·조건·결과가 갱신된다', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/');
  await page.evaluate(() => {
    const world = (
      window as unknown as {
        __world: {
          state: {
            clearedWave: number;
            mages: { element: string; attackTimerMs: number; skillTimerMs: number }[];
            mageCount: number;
          };
          update: (delta: number) => void;
        };
      }
    ).__world;
    world.state.clearedWave = 10;
    world.state.mages = Array.from({ length: 3 }, () => ({
      element: 'fire',
      attackTimerMs: 0,
      skillTimerMs: 0,
    }));
    world.state.mageCount = 3;
    world.update(0);
  });
  const field = page.locator('.canvas-wrap');
  const before = await field.boundingBox();
  await page.getByRole('button', { name: '마법사 메뉴' }).click();
  await page.locator('[data-mage-fusion-toggle]').click();
  const dialog = page.getByRole('dialog', { name: '마법사 합성창' });
  await expect(dialog).toBeVisible();
  expect((await field.boundingBox())?.height).toBe(before?.height);
  const fire = dialog.getByRole('button', { name: /불 ★1 보유 3명/ });
  await fire.click();
  await expect(dialog.locator('.fusion-slot.is-selected')).toHaveCount(1);
  await dialog.locator('.fusion-slot.is-selected').click();
  await expect(dialog.locator('.fusion-slot.is-selected')).toHaveCount(0);
  await fire.click();
  await page.locator('[data-mage-fusion-backdrop]').click({ position: { x: 2, y: 2 } });
  await expect(dialog).toBeHidden();
  await expect(page.locator('[data-mages]')).toHaveText('3');
  await page.getByRole('button', { name: '마법사 메뉴' }).click();
  await page.locator('[data-mage-fusion-toggle]').click();
  await expect(dialog.locator('.fusion-slot.is-selected')).toHaveCount(0);
  await fire.click();
  await fire.click();
  await expect(dialog.locator('[data-fusion-preview]')).toContainText('3명');
  await expect(dialog.locator('[data-fusion-submit]')).toBeEnabled();
  await dialog.locator('[data-fusion-submit]').click();
  await expect(dialog.locator('[data-fusion-result]')).toContainText('합성 완료');
  await expect(dialog.locator('.fusion-card').filter({ hasText: '★2 · 1명' })).toBeVisible();
  await dialog.locator('[data-fusion-close]').click();
  await expect(dialog).toBeHidden();
  expect((await field.boundingBox())?.height).toBe(before?.height);
});
