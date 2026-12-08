import { expect, test } from '@playwright/test';

test('속성별 대표 초상화와 등급별 보유 수를 표시한다', async ({ page }) => {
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
  await expect(dialog.locator('.fusion-card')).toHaveCount(9);
  await expect(dialog.getByRole('article', { name: '불 마법사 보유 현황' })).toContainText('★1');
  await expect(dialog.getByRole('article', { name: '불 마법사 보유 현황' })).toContainText('★2 0');
  await expect(dialog.getByRole('article', { name: '불 마법사 보유 현황' })).toContainText(
    '공격력',
  );
  await expect(dialog.getByRole('article', { name: '불 마법사 보유 현황' })).toContainText(
    '화염 폭발',
  );
  await dialog.locator('[data-fusion-close]').click();
  await expect(dialog).toBeHidden();
  expect((await field.boundingBox())?.height).toBe(before?.height);
});
