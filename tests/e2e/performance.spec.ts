import { expect, test } from '@playwright/test';
import type { GameWorld } from '../../src/game/core/GameWorld';

test('대규모 편성의 브라우저 프레임·DOM 변경 측정', async ({ page }, testInfo) => {
  test.skip(process.env.WACK_PERFORMANCE !== '1', 'WACK_PERFORMANCE=1로 명시적으로 실행');
  await page.goto('/');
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
  await testInfo.attach('performance', {
    body: JSON.stringify(result, null, 2),
    contentType: 'application/json',
  });
  console.log(JSON.stringify(result));
  expect(result.frames).toBeGreaterThan(0);
});
