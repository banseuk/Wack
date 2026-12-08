import { expect, test } from '@playwright/test';

test('합성 가능한 초상화만 밝게 표시하고 선택 강화와 전체 합성을 실행한다', async ({ page }) => {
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
            hybridMages: {
              kind: string;
              star: number;
              recruits: number;
              attackTimerMs: number;
              skillTimerMs: number;
            }[];
            magesSummoned: number;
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
    world.state.hybridMages = Array.from({ length: 6 }, () => ({
      kind: 'steam',
      star: 1,
      recruits: 1,
      attackTimerMs: 0,
      skillTimerMs: 0,
    }));
    world.state.mageCount = 3;
    world.state.magesSummoned = 9;
    world.update(0);
  });
  const field = page.locator('.canvas-wrap');
  const before = await field.boundingBox();
  await page.getByRole('button', { name: '마법사 메뉴' }).click();
  await page.locator('[data-mage-fusion-toggle]').click();
  const dialog = page.getByRole('dialog', { name: '마법사 합성창' });
  await expect(dialog).toBeVisible();
  const fire = dialog.getByRole('button', { name: /불 ★1 보유 3명/ });
  const water = dialog.getByRole('button', { name: /물 ★1 보유 0명/ });
  await expect(fire).toHaveClass(/is-ready/);
  await expect(water).toHaveClass(/is-unavailable/);
  await expect(water).toBeDisabled();
  await fire.click();
  await expect(dialog.locator('.fusion-slot.is-selected')).toHaveCount(1);
  await dialog.locator('.fusion-slot.is-selected').click();
  await expect(dialog.locator('.fusion-slot.is-selected')).toHaveCount(0);
  await fire.click();
  await dialog.locator('[data-fusion-submit]').click();
  await expect(dialog.locator('[data-fusion-result]')).toContainText('불 ★2 합성 완료');
  await dialog.locator('[data-fusion-all]').click();
  await expect(dialog.locator('[data-fusion-result]')).toContainText('2회 일괄 합성 완료');
  await expect(dialog.getByRole('button', { name: /바람 ★2 보유 2명/ })).toBeVisible();
  await dialog.locator('[data-fusion-close]').click();
  await expect(dialog).toBeHidden();
  expect((await field.boundingBox())?.height).toBe(before?.height);
});
