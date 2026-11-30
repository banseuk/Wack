import { expect, test } from '@playwright/test';

test('shows the initial state and starts a wave', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: /X1 배속/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /일시정지/ })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /궁수 부대 ARCHER/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /화염 마법사 MAGE/ })).toBeVisible();
  await expect(page.locator('.pixel-portrait')).toHaveCount(3);
  await expect(page.locator('#game-canvas canvas')).toBeVisible();
  await expect(page.getByText('자동 사냥 · 성 무적')).toBeVisible();
  await expect(page.getByText('120 G')).toBeVisible();
  await page.getByRole('button', { name: /1 웨이브 시작/ }).click();
  await expect(page.getByText('1 웨이브 진행 중')).toBeVisible();
  await expect(page.getByRole('button', { name: '전투 중' })).toBeDisabled();
});

test('can buy an archer and toggle double speed', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '1명 증원 · 65 G' }).click();
  await expect(page.getByText('55 G')).toBeVisible();
  await expect(page.getByText('1부대 · 1분대 / 4명')).toBeVisible();
  await page.getByRole('button', { name: /1 웨이브 시작/ }).click();
  await expect(page.getByText('1 웨이브 진행 중')).toBeVisible();
  const speed = page.getByRole('button', { name: /X1 배속/ });
  await expect(speed).toHaveAttribute('aria-pressed', 'false');
  await speed.click();
  await expect(speed).toHaveAttribute('aria-pressed', 'true');
  await expect(speed).toHaveText(/X2/);
  await speed.click();
  await expect(speed).toHaveAttribute('aria-pressed', 'false');
  await expect(speed).toHaveText(/X1/);
  await expect(page.getByText('1 웨이브 진행 중')).toBeVisible();
});

test('can recruit a mage and toggle sound', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '마법사 소환 · 115 G' }).click();
  await expect(page.getByText('5 G', { exact: true })).toBeVisible();
  await expect(page.getByText('영웅 칸 2/3')).toBeVisible();
  await page.getByRole('button', { name: '소리 끄기' }).click();
  await expect(page.getByRole('button', { name: '소리 켜기' })).toBeVisible();
});

test('can grow the castle and see its new health', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '성 강화 · 100 G' }).click();
  await expect(page.getByText('성 체력 200/200')).toBeVisible();
  await expect(page.getByText('20 G', { exact: true })).toBeVisible();
  await expect(page.getByText('CASTLE · LV 2')).toBeVisible();
});
