import { expect, test } from '@playwright/test';
test.setTimeout(120_000);

test('전체 성장·설정 저장과 재도전 대기 복구', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    const world = window.__world;
    world.state.gold = 10000;
    world.state.clearedWave = 9;
    world.buyArcher();
    world.buyMage();
    world.upgradeCastle();
    world.recruitGuardian();
    world.toggleTimeScale();
    world.setTargetMode('zone');
    world.startWave();
  });
  await page.locator('[data-sound]').click();
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-archers]')).toHaveText('4');
  await expect(page.locator('[data-mages]')).toHaveText('1');
  await expect(page.locator('[data-castle-level]')).toHaveText('2');
  await expect(page.locator('[data-speed-value]')).toHaveText('X2');
  await expect(page.locator('[data-mode]')).toHaveValue('zone');
  await expect(page.locator('[data-sound]')).toHaveAccessibleName('소리 켜기');
  await expect(page.locator('[data-start]')).toHaveAttribute('title', '10 웨이브 도전');
  await expect(page.locator('[data-save-status]')).toContainText('재도전 대기');
  await expect(page.locator('[data-auto]')).toHaveAttribute('aria-pressed', 'false');
});

test('사이트를 닫았다가 다시 열어도 진행을 이어간다', async ({ page, context }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '궁수 메뉴' }).click();
  await page.locator('[data-buy]').click();
  await expect(page.locator('[data-archers]')).toHaveText('4');
  await page.close();

  const reopened = await context.newPage();
  await reopened.goto('/');
  await expect(reopened.locator('[data-archers]')).toHaveText('4');
  await expect(reopened.locator('[data-gold]')).toContainText('G');
  await expect(reopened.locator('[data-save-status]')).toContainText('복구');
});

test('모바일에서도 미리보기·전투 결과와 부족한 속성을 확인한다', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() =>
    localStorage.setItem('castle-defense.orientation-notice-dismissed', 'true'),
  );
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.getByText('강화 효과 미리보기', { exact: true }).click();
  await expect(page.locator('[data-preview="archer"]')).toContainText('14 → 18');
  await expect(page.locator('[data-preview="elemental"]')).toContainText('부족한 속성');
  await page.evaluate(() => {
    const world = window.__world;
    world.startWave();
    world.state.waveRemainingToSpawn = 0;
    world.state.monsters = [];
    world.update(0);
  });
  await expect(page.locator('[data-battle-result]')).toContainText('1 웨이브 승리');
  await expect(page.locator('[data-battle-result]')).toContainText('37G');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('다른 탭 변경을 감지하면 자동 저장과 전투를 멈춘다', async ({ page, context }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const second = await context.newPage();
  await second.goto('/', { waitUntil: 'domcontentloaded' });
  await second.evaluate(() => window.__world.buyArcher());
  await expect(page.locator('[data-save-status]')).toContainText('다른 탭');
  await expect(page.locator('[data-phase]')).toHaveText('일시정지');
});

test('보스 강공격 예고가 화면에 표시된다', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(() => {
    const world = window.__world;
    world.state.clearedWave = 9;
    world.startWave();
    world.update(0);
    const boss = world.state.monsters.find((monster) => monster.isBoss)!;
    boss.x = 500;
    boss.bossSkillTimerMs = 1000;
    world.update(0);
  });
  await expect(page.locator('[data-boss-name]')).toContainText('강공격 예고');
});
