import { expect, test, type Page } from '@playwright/test';

interface TestWorld {
  state: {
    gold: number;
    archerTiers: number[];
    archerAttackTimersMs: number[];
    archerCount: number;
    archersRecruited: number;
    archerSpeedLevel: number;
    monsters: unknown[];
    projectiles: { kind?: string }[];
  };
  update: (delta: number) => void;
  startWave: () => boolean;
}

const setup = (page: Page, run: (world: TestWorld) => void) =>
  page.evaluate(`(${run.toString()})(window.__world)`);

test('공속 MAX 표시 후 3차 합성 조건을 안내하고 합성하면 ★3이 연속 직선 화살을 쏜다', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: '궁수 메뉴' }).click();
  const speed = page.locator('[data-speed-upgrade]');
  const storm = page.locator('[data-archer-storm]');
  await expect(storm).toHaveAccessibleName('궁수 3차 합성');
  await expect(storm).toBeDisabled();
  await expect(page.locator('[data-storm-status]')).toContainText('★2 0/5');
  await expect(page.locator('[data-storm-status]')).toContainText('공속 MAX 필요');

  await setup(page, (world) => {
    world.state.gold = 10_000_000;
    world.update(0);
  });
  for (let i = 0; i < 11; i += 1) await speed.click();
  await expect(page.locator('[data-speed-price]')).toHaveText('MAX');
  await expect(speed).toBeDisabled();
  await expect(page.locator('[data-attack-speed]')).toHaveText('3.33/초 · MAX');

  await setup(page, (world) => {
    const s = world.state;
    s.archerTiers = [0, 0, 0, 1, 1, 1, 1, 1];
    s.archerAttackTimersMs = s.archerTiers.map(() => 0);
    s.archerCount = s.archerTiers.length;
    s.archersRecruited = 53;
    s.gold = 49_999;
    world.update(0);
  });
  await expect(page.locator('[data-storm-badge]')).toHaveText('5/5');
  await expect(page.locator('[data-storm-status]')).toContainText('골드 1G 부족');
  await expect(storm).toBeDisabled();

  await setup(page, (world) => {
    world.state.gold = 50_000;
    world.update(0);
  });
  await expect(page.locator('[data-storm-status]')).toContainText('합성 가능');
  await expect(storm).toBeEnabled();
  await storm.click();
  await expect(page.locator('[data-formation]')).toHaveText('★1 ×3 · ★3 ×1');
  await expect(page.locator('.archer-panel')).toHaveClass(/is-storm/);
  await expect(page.locator('[data-speed-price]')).toHaveText('MAX');
  await expect(storm).toBeDisabled();
  expect(await page.evaluate('window.__world.state.gold')).toBe(0);

  await page.locator('[data-start]').click();
  // 첫 몬스터를 사거리 안으로 옮기고 게임 시간을 직접 진행해 연속 사격을 확인한다.
  const fired = await page.evaluate(`(() => {
    const world = window.__world;
    for (let i = 0; i < 100 && world.state.monsters.length === 0; i += 1) world.update(100);
    const target = world.state.monsters[0];
    target.x = 520;
    target.speed = 0;
    target.health = target.maxHealth = 1e9;
    const ids = new Set();
    for (let i = 0; i < 30; i += 1) {
      world.update(16);
      for (const p of world.state.projectiles) if (p.kind === 'storm') ids.add(p.id);
    }
    return ids.size;
  })()`);
  expect(fired).toBeGreaterThanOrEqual(4);
});
