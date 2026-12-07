import { expect, test } from '@playwright/test';
import type { GameWorld } from '../../src/game/core/GameWorld';

// 렌더링 리팩터링 회귀 방지: 고정 시드로 만든 정지 상태의 전장을 픽셀 단위로 비교한다.
// 화면을 의도적으로 바꿨다면 `npm run test:e2e -- tests/e2e/visual.spec.ts --update-snapshots`.
interface Scenario {
  name: string;
  clearedWave: number;
  castleLevel: number;
  archers: number;
  promoted: number;
  mages: number;
  elementals: number;
  hybrids?: boolean;
  ticks: number;
  wave: boolean;
  zone?: boolean;
  paused?: boolean;
}

const SCENARIOS: Scenario[] = [
  {
    name: 'primordial-idle',
    clearedWave: 0,
    castleLevel: 1,
    archers: 3,
    promoted: 0,
    mages: 0,
    elementals: 0,
    ticks: 200,
    wave: false,
    zone: true,
  },
  {
    name: 'inferno-wave',
    clearedWave: 14,
    castleLevel: 5,
    archers: 40,
    promoted: 10,
    mages: 12,
    elementals: 0,
    ticks: 250,
    wave: true,
  },
  {
    name: 'sea-crowded',
    clearedWave: 24,
    castleLevel: 10,
    archers: 100,
    promoted: 20,
    mages: 60,
    elementals: 2,
    ticks: 300,
    wave: true,
  },
  {
    name: 'clouds-paused',
    clearedWave: 34,
    castleLevel: 7,
    archers: 120,
    promoted: 0,
    mages: 30,
    elementals: 1,
    ticks: 200,
    wave: true,
    paused: true,
  },
  {
    name: 'space-zone',
    clearedWave: 44,
    castleLevel: 10,
    archers: 100,
    promoted: 30,
    mages: 100,
    elementals: 3,
    ticks: 400,
    wave: true,
    zone: true,
  },
  {
    name: 'hybrid-front',
    clearedWave: 24,
    castleLevel: 8,
    archers: 30,
    promoted: 0,
    mages: 20,
    elementals: 0,
    hybrids: true,
    ticks: 120,
    wave: true,
  },
];

for (const scenario of SCENARIOS) {
  test(`전장 화면 고정 비교: ${scenario.name}`, async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#game-canvas canvas')).toBeVisible();
    await page
      .evaluate(async (s) => {
        const path = '/src/game/core/GameWorld.ts';
        const { GameWorld: World } = (await import(/* @vite-ignore */ path)) as {
          GameWorld: typeof GameWorld;
        };
        let seed = 11;
        const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        const world = (window as unknown as { __world: GameWorld }).__world;
        // 장면이 참조하는 world 객체를 시드 고정 월드로 교체하고 실제 시간 진행을 멈춘다.
        const fresh = new World(random);
        Object.assign(world, fresh);
        world.update = () => {};
        const state = fresh.state;
        state.clearedWave = s.clearedWave;
        state.castleLevel = s.castleLevel;
        state.castleHealth = state.castleMaxHealth = 1e9;
        state.archerTiers = Array.from({ length: s.archers }, (_, i) => (i < s.promoted ? 1 : 0));
        state.archerAttackTimersMs = Array(s.archers).fill(0);
        state.archerCount = state.archersRecruited = s.archers;
        const elements = ['fire', 'water', 'lightning', 'earth', 'ice'] as const;
        state.mages = Array.from({ length: s.mages + s.elementals * 5 }, (_, i) => ({
          element: elements[i % 5]!,
          attackTimerMs: 0,
          skillTimerMs: 0,
        }));
        state.mageCount = state.magesSummoned = state.mages.length;
        const hybridKinds = ['steam', 'magma', 'thunderstorm', 'frostbolt'] as const;
        state.hybridMages = Array.from({ length: s.elementals + (s.hybrids ? 1 : 0) }).flatMap(() =>
          hybridKinds.map((kind) => ({
            kind,
            star: 1,
            attackTimerMs: 0,
            skillTimerMs: 0,
            ...(kind === 'thunderstorm' ? { health: 2400 } : {}),
          })),
        );
        state.magesSummoned += state.hybridMages.length * 2;
        state.gold = 1e9;
        for (let i = 0; i < s.elementals; i += 1) fresh.transformElemental();
        if (s.zone) {
          fresh.setTargetMode('zone');
          fresh.setTargetZone(420, 640);
        }
        if (s.wave) fresh.startWave();
        for (let i = 0; i < s.ticks; i += 1) fresh.update(100);
        if (s.paused) fresh.togglePause();
        state.events = [];
        return state.elementalMages.length;
      }, scenario)
      .then((count) => expect(count).toBe(scenario.elementals));
    // 교체 전 실제 시간으로 생긴 파티클·떠오르는 숫자가 사라질 때까지 기다린다.
    await page.waitForTimeout(2500);
    await expect(page.locator('#game-canvas canvas')).toHaveScreenshot(`${scenario.name}.png`, {
      maxDiffPixels: 0,
      threshold: 0,
    });
  });
}
