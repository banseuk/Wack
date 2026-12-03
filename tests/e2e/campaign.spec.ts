import { expect, test } from '@playwright/test';
test.setTimeout(120_000);

test('패배 기록·종료 고정·세 번 재시작과 설정 보존', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.locator('[data-sound]').click();
  await page.evaluate(() => localStorage.setItem('castle-defense-transparency', '25'));
  for (let run = 0; run < 3; run++) {
    if (run > 0) {
      await expect(page.getByRole('dialog', { name: '웨이브 랭킹' })).toBeHidden();
      await expect(page.locator('#player-name')).toHaveValue('');
      await expect(page.locator('[data-sound]')).toHaveAccessibleName('소리 켜기');
      expect(await page.evaluate(() => localStorage.getItem('castle-defense-transparency'))).toBe(
        '25',
      );
      const initial = await page.evaluate(() => {
        const s = window.__world.state;
        return {
          hp: s.castleHealth,
          max: s.castleMaxHealth,
          gold: s.gold,
          archers: s.archerCount,
          mages: s.mageCount,
          wave: s.clearedWave,
          level: s.castleLevel,
          speed: s.timeScale,
          monsters: s.monsters.length,
        };
      });
      expect(initial).toEqual({
        hp: 1000,
        max: 1000,
        gold: 120,
        archers: 3,
        mages: 0,
        wave: 0,
        level: 1,
        speed: 1,
        monsters: 0,
      });
      await page.locator('#player-name').fill('재도전 수호자');
      await page.getByRole('button', { name: '등록하고 시작' }).click();
    }
    await page.evaluate(() => {
      const w = window.__world;
      w.state.clearedWave = 24;
      w.state.gold = 20000;
      w.buyMage();
      w.upgradeCastle();
      w.toggleTimeScale();
      w.startWave();
      w.state.castleHealth = 0;
      w.update(100);
    });
    await expect(page.locator('#game-result-title')).toHaveText('패배하였습니다');
    await expect(page.locator('[data-result-name]')).toHaveText(
      '플레이어 이름 : ' + (run ? '재도전 수호자' : '테스트 수호자'),
    );
    await expect(page.locator('[data-result-wave]')).toHaveText('최종 클리어 웨이브 : 24');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#game-result-title')).toHaveText('패배하였습니다');
    const frozen = await page.evaluate(() => JSON.stringify(window.__world.state));
    await page.waitForTimeout(1100);
    expect(await page.evaluate(() => JSON.stringify(window.__world.state))).toBe(frozen);
    await page.getByRole('button', { name: '재시작', exact: true }).click();
    await expect(page.locator('#player-name')).toBeVisible();
  }
});

test('최종 보스 연출 이후 남은 적까지 처치해야 승리한다', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.evaluate(async () => {
    const w = window.__world;
    w.state.clearedWave = 149;
    w.startWave();
    w.update(0);
    const boss = w.state.monsters[0]!;
    boss.health = 1;
    boss.x = 450;
    w.state.waveRemainingToSpawn = 0;
    w.state.archerCount = 0;
    w.state.monsters.push({
      id: 9999,
      kind: 'air',
      x: 900,
      y: 100,
      health: 100,
      maxHealth: 100,
      speed: 0,
      damage: 0,
      gold: 0,
    });
    w.state.projectiles = [
      {
        id: 9998,
        x: boss.x,
        y: boss.y,
        targetId: boss.id,
        damage: 10000,
        speed: 1000,
        kind: 'fireball',
      },
    ];
    w.update(100);
  });
  await expect(page.locator('[data-message]')).toContainText('최종 보스 격파');
  await page.evaluate(() => {
    for (let i = 0; i < 40; i++) window.__world.update(100);
  });
  await expect(page.locator('.game-result')).not.toBeVisible();
  await page.evaluate(() => {
    const w = window.__world;
    w.state.monsters = [];
    w.state.bossDefeatMs = 0;
    w.update(0);
  });
  await expect(page.locator('#game-result-title')).toHaveText('승리하였습니다');
  await expect(page.locator('[data-result-wave]')).toHaveText('최종 클리어 웨이브 : 150');
  expect(await page.evaluate(() => window.__world.startWave())).toBe(false);
  await page.getByRole('button', { name: '재시작', exact: true }).click();
  await expect(page.locator('#player-name')).toBeVisible();
});
