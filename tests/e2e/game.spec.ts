import { expect, test } from '@playwright/test';

test('shows the initial state and starts a wave', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: /X1 배속/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /일시정지/ })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /궁수 부대 ARCHER/ })).toBeVisible();
  await expect(page.getByRole('heading', { name: /속성 마법사 MAGE/ })).toBeVisible();
  await expect(page.locator('.pixel-portrait')).toHaveCount(0);
  await expect(page.locator('.unit-emblem')).toHaveCount(3);
  await expect(page.locator('#game-canvas canvas')).toBeVisible();
  await expect(page.getByText('자동 사냥 · 성 무적')).toBeVisible();
  await expect(page.getByText('120 G')).toBeVisible();
  await page.locator('[data-start]').click();
  await expect(page.getByText('1 웨이브 진행 중')).toBeVisible();
  await expect(page.getByRole('button', { name: '전투 중' })).toBeDisabled();
});

test('shows active battlefield portraits and wave damage in the roster', async ({ page }) => {
  await page.goto('/');
  const roster = page.locator('[data-battle-roster]');
  await expect(roster).toBeVisible();
  await expect(roster.locator('[data-roster-role="archer"]')).toContainText('궁수');
  await expect(roster.locator('[data-roster-role="archer"]')).toContainText('3명');
  await expect(roster.locator('[data-roster-role="archer"]')).toContainText('0 피해');
  await expect(roster.locator('[data-roster-role="mage"]')).toBeHidden();
  await expect(roster.locator('[data-roster-role="guardian"]')).toBeHidden();

  await page.evaluate(() => {
    const world = (
      window as unknown as {
        __world: {
          state: {
            mages: { element: string; attackTimerMs: number; skillTimerMs: number }[];
            elementalMages: { attackTimerMs: number }[];
            guardianSummoned: boolean;
            battleReport: { wave: number; damage: Record<string, number> };
          };
          update: (delta: number) => void;
        };
      }
    ).__world;
    world.state.mages = [{ element: 'fire', attackTimerMs: 0, skillTimerMs: 0 }];
    world.state.elementalMages = [{ attackTimerMs: 0 }];
    world.state.guardianSummoned = true;
    world.state.battleReport = {
      wave: 4,
      damage: { archer: 125, mage: 87, elemental: 43, guardian: 19 },
    };
    world.update(0);
  });

  await expect(roster.locator('[data-roster-wave]')).toHaveText('4 웨이브 피해');
  await expect(roster.locator('[data-roster-role="mage"]')).toContainText('87 피해');
  await expect(roster.locator('[data-roster-role="elemental"]')).toContainText('43 피해');
  await expect(roster.locator('[data-roster-role="guardian"]')).toContainText('19 피해');
});

test('opens damage details on demand in landscape and keeps battle controls compact', async ({
  page,
}) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await page.goto('/');
  const damageToggle = page.locator('[data-roster-open]');
  await expect(damageToggle).toBeVisible();
  await expect(page.locator('[data-battle-roster]')).toBeHidden();
  const buttons = ['[data-auto]', '[data-auto-repeat]', '[data-start]'];
  const boxes = await Promise.all(buttons.map((selector) => page.locator(selector).boundingBox()));
  const recruit = (await page.getByRole('button', { name: '궁수 메뉴' }).boundingBox())!;
  const field = (await page.locator('.canvas-wrap').boundingBox())!;
  const dock = (await page.locator('.action-bar').boundingBox())!;
  expect(field.height).toBeGreaterThan(197);
  expect(dock.height).toBeLessThanOrEqual(38);
  for (const box of boxes) {
    expect(box).not.toBeNull();
    expect(box!.width).toBe(recruit.width);
    expect(box!.height).toBe(recruit.height);
    expect(box!.y).toBe(recruit.y);
  }
  expect(boxes[0]!.x).toBeGreaterThan(recruit.x);
  expect(boxes[0]!.x + boxes[0]!.width).toBeLessThanOrEqual(boxes[1]!.x);
  expect(boxes[1]!.x + boxes[1]!.width).toBeLessThanOrEqual(boxes[2]!.x);
  await expect(page.locator('[data-start]')).toHaveCount(1);
  await damageToggle.click();
  await expect(page.locator('[data-battle-roster]')).toBeVisible();
  await expect(damageToggle).toHaveAttribute('aria-expanded', 'true');
});

test('opening another action menu closes the previous menu', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '궁수 메뉴' }).click();
  await expect(page.locator('.archer-actions .action-options')).toBeVisible();
  await page.getByRole('button', { name: '마법사 메뉴' }).click();
  await expect(page.locator('.archer-actions .action-options')).toBeHidden();
  await expect(page.locator('.mage-actions .action-options')).toBeVisible();
});

test('dismisses the initial portrait orientation notice after a user gesture', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const notice = page.locator('[data-orientation-overlay]');
  await expect(notice).toBeVisible();
  await notice.click({ position: { x: 10, y: 10 } });
  await expect(notice).toBeHidden();
  await page.reload();
  await expect(notice).toBeHidden();
});

test('can buy an archer and cycle game speed', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '궁수 메뉴' }).click();
  const buy = page.getByRole('button', { name: '궁수 뽑기' });
  await expect(buy).toHaveAttribute('title', /65G/);
  await buy.click();
  await expect(page.getByText('55 G')).toBeVisible();
  await expect(page.locator('[data-archers]')).toHaveText('4');
  await page.locator('[data-start]').click();
  await expect(page.getByText('1 웨이브 진행 중')).toBeVisible();
  const speed = page.locator('[data-speed]');
  await expect(speed).toHaveAttribute('aria-pressed', 'false');
  await speed.click();
  await expect(speed).toHaveAttribute('aria-pressed', 'true');
  await expect(speed).toHaveText(/X2/);
  await speed.click();
  await expect(speed).toHaveText(/X3/);
  await speed.click();
  await expect(speed).toHaveAttribute('aria-pressed', 'false');
  await expect(speed).toHaveText(/X1/);
  await expect(page.getByText('1 웨이브 진행 중')).toBeVisible();
});

test('can recruit a mage and toggle sound', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-mage-buy]')).toBeDisabled();
  await page.evaluate(() => {
    const world = (
      window as unknown as {
        __world: {
          state: { clearedWave: number; gold: number };
          update: (delta: number) => void;
        };
      }
    ).__world;
    world.state.clearedWave = 5;
    world.state.gold = 1005;
    world.update(0);
  });
  await page.getByRole('button', { name: '마법사 메뉴' }).click();
  await page.getByRole('button', { name: '랜덤 마법사 뽑기 · 1000 G' }).click();
  await expect(page.getByText('5 G', { exact: true })).toBeVisible();
  await expect(page.locator('[data-mage-buy]')).toContainText('1500 G');
  await expect(page.getByText('배치 1명')).toBeVisible();
  await page.getByRole('button', { name: '소리 끄기' }).click();
  await expect(page.getByRole('button', { name: '소리 켜기' })).toBeVisible();
});

test('offers separate archer power and attack-speed upgrades', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '궁수 메뉴' }).click();
  const power = page.getByRole('button', { name: '궁수 파워 강화' });
  await expect(power.locator('[data-upgrade-price]')).toHaveText('90G');
  const speed = page.getByRole('button', { name: '궁수 속도 강화' });
  await expect(speed.locator('[data-speed-price]')).toHaveText('80G');
  await speed.click();
  await expect(speed.locator('[data-speed-level]')).toHaveText('Lv1');
  await expect(page.getByText('40 G', { exact: true })).toBeVisible();
  await expect(page.locator('[data-attack-speed]')).toContainText('Lv1');
});

test('can grow the castle and see its new health', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '성 메뉴' }).click();
  await page.getByRole('button', { name: '성 강화 · 100 G' }).click();
  await expect(page.locator('[data-hp]')).toHaveText('1120/1120');
  await expect(page.getByText('20 G', { exact: true })).toBeVisible();
  await expect(page.locator('[data-castle-level]')).toHaveText('2');
});

test('auto challenge permits upgrades and has no manual frost control', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(() => {
    window.__world.state.gold = 100_000;
    window.__world.update(0);
  });
  const auto = page.locator('[data-auto]');
  await auto.click();
  await expect(auto).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-phase]')).toHaveText(/웨이브 진행 중/);
  await page.getByRole('button', { name: '성 메뉴' }).click();
  await page.locator('[data-castle-upgrade]').click();
  await expect(page.locator('[data-hp]')).toContainText('/1120');
  await expect(auto).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-frost]')).toHaveCount(0);
  await page.getByRole('button', { name: '성 메뉴' }).click();
  await auto.click();
  await expect(auto).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-phase]')).toHaveText(/웨이브 진행 중/);
});

test('castle status sits inside the battlefield and actions sit below it', async ({
  page,
}, testInfo) => {
  for (const [width, height] of [
    [1280, 900],
    [390, 844],
    [844, 390],
  ] as const) {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    const field = (await page.locator('.canvas-wrap').boundingBox())!;
    const hud = (await page.locator('.outer-hud').boundingBox())!;
    const actions = (await page.locator('.action-bar').boundingBox())!;
    expect(hud.y + hud.height).toBeLessThanOrEqual(field.y + 1);
    expect(actions.y).toBeGreaterThanOrEqual(field.y + field.height - 1);
    await expect(page.locator('.dashboard')).toHaveCount(0);
    await expect(page.getByRole('button', { name: '성 메뉴' })).toBeVisible();
    if (width > height) {
      await page.getByRole('button', { name: '성 메뉴' }).click();
      await expect(page.locator('[data-castle-upgrade]')).toBeVisible();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width,
    );
    await page.screenshot({ path: testInfo.outputPath(`ui-${width}.png`), fullPage: true });
    if (height < width && height < 500) {
      // 가로 휴대폰: 버튼 바가 첫 화면 하단에 보인다.
      expect(actions.y + actions.height).toBeLessThanOrEqual(height + 1);
      await page.getByRole('button', { name: '마법사 메뉴' }).click();
      await expect(page.locator('[data-mage-buy]')).toBeInViewport();
    }
  }
});

test('promotes ten archers only when the archer level button is pressed', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '궁수 메뉴' }).click();
  const promote = page.locator('[data-archer-promote]');
  await expect(promote).toHaveAccessibleName('궁수 레벨 강화');
  await expect(page.locator('[data-promote-badge]')).toHaveText('3/10');
  await expect(promote).toBeDisabled();
  await page.evaluate(() => {
    const world = (
      window as unknown as {
        __world: { state: { gold: number }; update: (delta: number) => void };
      }
    ).__world;
    world.state.gold = 100_000;
    world.update(0);
  });
  for (let i = 0; i < 10; i += 1) await page.locator('[data-buy]').click();
  await expect(page.locator('[data-archers]')).toHaveText('13');
  await expect(page.locator('[data-formation]')).toHaveText('★1 ×13');
  await expect(page.locator('[data-promote-badge]')).toHaveText('★2');
  await promote.click();
  await expect(page.locator('[data-archers]')).toHaveText('4');
  await expect(page.locator('[data-formation]')).toHaveText('★1 ×3 · ★2 ×1');
  await expect(page.locator('.archer-panel')).toHaveClass(/is-elite/);
  await expect(promote).toBeDisabled();
});

test('unit guidance expands without hiding live statistics', async ({ page }) => {
  await page.goto('/');
  const help = page.locator('.archer-panel details');
  await expect(help).not.toHaveAttribute('open');
  await help.locator('summary').click();
  await expect(help).toHaveAttribute('open', '');
  await expect(help.locator('p')).toBeVisible();
  await expect(page.locator('[data-archers]')).toHaveText('3');
  await help.locator('summary').click();
  await expect(help).not.toHaveAttribute('open');
});

test('강화 버튼은 평소 자기 정보를 보이고 마우스를 올리면 강화 미리보기를 툴팁으로 보인다', async ({
  page,
}) => {
  await page.goto('/');
  const preview = (field: string) => page.locator(`[data-preview="${field}"]`).textContent();
  for (const [selector, field, label] of [
    ['[data-upgrade]', 'archer', /파워/],
    ['[data-speed-upgrade]', 'archer', /공속/],
    ['[data-archer-promote]', 'promotion', /승급/],
    ['[data-mage-upgrade]', 'mage', /마법사 강화 Lv\d+ · \d+ G/],
    ['[data-elemental-transform]', 'elemental', /엘리멘털 변신 · \d\/\d/],
  ] as const) {
    const button = page.locator(selector);
    await expect(button).toContainText(label);
    const expected = (await preview(field))!;
    expect(expected.length).toBeGreaterThan(0);
    await expect(button).toHaveAttribute('title', expected);
  }
});
