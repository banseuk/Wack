import { expect, test } from '@playwright/test';

test('transparency responds to keyboard, persists, and keeps controls visible', async ({
  page,
}) => {
  await page.goto('/');
  const slider = page.getByRole('slider', { name: '화면 투명도' });
  await expect(slider).toHaveValue('0');
  await slider.focus();
  await slider.press('End');
  await expect(slider).toHaveValue('80');
  await expect(page.locator('.shell')).toHaveCSS('opacity', '0.2');
  await expect(page.locator('.opacity-control')).toHaveCSS('opacity', '1');
  await page.reload();
  await expect(slider).toHaveValue('80');
  await slider.focus();
  await slider.press('Home');
  await expect(page.locator('.shell')).toHaveCSS('opacity', '1');
  for (const [width, height] of [
    [390, 844],
    [844, 390],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(page.locator('.opacity-control')).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test('invalid saved transparency falls back to a clear screen', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('castle-defense-transparency', 'invalid'));
  await page.goto('/');
  await expect(page.getByRole('slider', { name: '화면 투명도' })).toHaveValue('0');
  await expect(page.locator('.shell')).toHaveCSS('opacity', '1');
});

test('mobile webview does not render the transparency control', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: 'Mozilla/5.0 (Linux; Android 14) KAKAOTALK',
    });
  });
  await page.goto('/');
  await expect(page.locator('.opacity-control')).toHaveCount(0);
});
