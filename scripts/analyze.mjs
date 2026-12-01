import { createServer } from 'vite';
import { performance } from 'node:perf_hooks';

// npm run analyze: 동일 시드·동일 구매 정책을 반복해 경제와 규칙 CPU 비용을 비교한다.
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
try {
  const { GameWorld } = await server.ssrLoadModule('/src/game/core/GameWorld.ts');
  const { ELEMENT_IDS, ELEMENTS } = await server.ssrLoadModule('/src/data/units.ts');
  const { archerDps } = await server.ssrLoadModule('/src/game/systems/previews.ts');
  const results = [];
  for (const policy of ['archer', 'mixed', 'mage']) {
    for (const seed of [1, 7, 42]) {
      let value = seed;
      const random = () => (value = (Math.imul(value, 1664525) + 1013904223) >>> 0) / 4294967296;
      const world = new GameWorld(random);
      const state = world.state;
      let firstMage = null;
      let firstElemental = null;
      let bestWave = 0;
      let failures = 0;
      let earned = 0;
      let report;
      const started = performance.now();
      for (let tick = 0; tick < 18000; tick++) {
        if (tick % 10 === 0) {
          if (state.phase === 'idle') world.startWave();
          if (state.clearedWave >= 9 && !state.guardianSummoned) world.recruitGuardian();
          if (policy !== 'archer' && state.clearedWave >= 5) {
            world.buyMage();
            world.transformElemental();
            if (policy === 'mixed') world.upgradeMage();
          }
          if (policy !== 'mage' || state.clearedWave < 5) {
            world.buyArcher();
            world.upgradeArcherDamage();
            world.upgradeArcherSpeed();
          }
          if (state.castleLevel < 10) world.upgradeCastle();
          if (state.guardianSummoned) {
            world.upgradeGuardian('regen');
            world.upgradeGuardian('damage');
            world.upgradeGuardian('defense');
          }
        }
        world.update(100);
        if (state.magesSummoned && firstMage === null) firstMage = state.elapsedMs / 1000;
        if (state.elementalMages.length && firstElemental === null)
          firstElemental = state.elapsedMs / 1000;
        if (state.lastBattleReport && state.lastBattleReport !== report) {
          report = state.lastBattleReport;
          earned += report.earnedGold;
          if (report.outcome === 'defeat') failures++;
        }
        bestWave = Math.max(bestWave, state.clearedWave);
      }
      results.push({
        policy,
        seed,
        gameMinutes: 30,
        bestWave,
        failures,
        firstMageSeconds: firstMage,
        firstElementalSeconds: firstElemental,
        waveGoldPerMinute: Math.round(earned / 30),
        cpuMs: Math.round(performance.now() - started),
      });
    }
  }
  const load = [];
  for (const count of [10, 100, 300]) {
    const world = new GameWorld(() => 0.4);
    const state = world.state;
    state.clearedWave = 49;
    state.archerTiers = Array(count).fill(0);
    state.archerAttackTimersMs = Array(count).fill(0);
    state.archerCount = count;
    state.mages = Array.from({ length: count }, (_, index) => ({
      element: ELEMENT_IDS[index % 5],
      attackTimerMs: 0,
      skillTimerMs: ELEMENTS[ELEMENT_IDS[index % 5]].intervalMs,
    }));
    state.mageCount = count;
    state.castleHealth = state.castleMaxHealth = 1e9;
    const samples = [];
    let maxProjectiles = 0;
    for (let tick = 0; tick < 18000; tick++) {
      if (state.phase === 'idle') world.startWave();
      const started = performance.now();
      world.update(100);
      samples.push(performance.now() - started);
      maxProjectiles = Math.max(maxProjectiles, state.projectiles.length);
    }
    samples.sort((a, b) => a - b);
    load.push({
      archers: count,
      mages: count,
      gameMinutes: 30,
      p95UpdateMs: +samples[Math.floor(samples.length * 0.95)].toFixed(3),
      maxProjectiles,
    });
  }
  console.log(
    JSON.stringify(
      {
        scope:
          '규칙 CPU만 측정. 렌더링·DOM·실제 FPS 제외. 정책별 결과는 최적 플레이나 최종 밸런스가 아님.',
        growth: results,
        load,
        promotionDps: { tenBasic: archerDps(0, 0, 0) * 10, onePromoted: archerDps(1, 0, 0) },
      },
      null,
      2,
    ),
  );
} finally {
  await server.close();
}
