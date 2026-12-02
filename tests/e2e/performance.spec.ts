import { expect, test } from '@playwright/test';
import type { GameWorld } from '../../src/game/core/GameWorld';

test('대규모 편성의 브라우저 프레임·DOM 변경 측정', async ({ page }, testInfo) => {
  test.skip(process.env.WACK_PERFORMANCE !== '1', 'WACK_PERFORMANCE=1로 명시적으로 실행');
  await page.goto('/');
  // 프레임 간격은 화면 주사율에 묶이므로 메인 스레드 스크립트·작업 시간을 함께 기록한다.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Performance.enable');
  const metrics = async () =>
    Object.fromEntries(
      (await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]),
    );
  const before = await metrics();
  const result = await page.evaluate(async () => {
    const world = (window as unknown as { __world: GameWorld }).__world;
    const state = world.state;
    state.clearedWave = 49;
    state.castleHealth = state.castleMaxHealth = 1e9;
    state.archerTiers = Array(100).fill(0);
    state.archerAttackTimersMs = Array(100).fill(0);
    state.archerCount = 100;
    state.archersRecruited = 100;
    const elements = ['fire', 'water', 'lightning', 'earth', 'ice'] as const;
    state.mages = Array.from({ length: 100 }, (_, index) => ({
      element: elements[index % 5]!,
      attackTimerMs: 0,
      skillTimerMs: 9000,
    }));
    state.mageCount = state.magesSummoned = 100;
    world.toggleAutoWave();
    const durations: number[] = [];
    let mutations = 0;
    const observer = new MutationObserver((records) => {
      mutations += records.length;
    });
    observer.observe(document.querySelector('.shell')!, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
    });
    const started = performance.now();
    let previous = started;
    await new Promise<void>((resolve) => {
      const frame = (now: number) => {
        durations.push(now - previous);
        previous = now;
        if (now - started < 8000) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    });
    observer.disconnect();
    durations.sort((a, b) => a - b);
    return {
      sampleSeconds: (previous - started) / 1000,
      frames: durations.length,
      p95FrameMs: durations[Math.floor(durations.length * 0.95)],
      domMutations: mutations,
      monsters: state.monsters.length,
      projectiles: state.projectiles.length,
      rosterCharacters: document.querySelector('[data-mage-roster]')!.textContent!.length,
    };
  });
  const after = await metrics();
  Object.assign(result, {
    scriptMsPerSecond: +(
      ((after.ScriptDuration! - before.ScriptDuration!) * 1000) /
      result.sampleSeconds
    ).toFixed(1),
    taskMsPerSecond: +(
      ((after.TaskDuration! - before.TaskDuration!) * 1000) /
      result.sampleSeconds
    ).toFixed(1),
    styleLayoutMsPerSecond: +(
      ((after.RecalcStyleDuration! -
        before.RecalcStyleDuration! +
        after.LayoutDuration! -
        before.LayoutDuration!) *
        1000) /
      result.sampleSeconds
    ).toFixed(1),
    styleRecalcsPerSecond: +(
      (after.RecalcStyleCount! - before.RecalcStyleCount!) /
      result.sampleSeconds
    ).toFixed(1),
  });
  await testInfo.attach('performance', {
    body: JSON.stringify(result, null, 2),
    contentType: 'application/json',
  });
  console.log(JSON.stringify(result));
  expect(result.frames).toBeGreaterThan(0);
});
