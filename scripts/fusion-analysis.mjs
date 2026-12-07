import { createServer } from 'vite';

// 동일 재료 편성의 실제 투사체 적중량을 고정 시드·고정 표적으로 비교한다.
const server = await createServer({
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
});
try {
  const { GameWorld } = await server.ssrLoadModule('/src/game/core/GameWorld.ts');
  for (const [name, tiers] of [
    ['50 basic', Array(50).fill(0)],
    ['5 strong', Array(5).fill(1)],
    ['1 storm', [2]],
  ]) {
    for (const targets of [1, 7]) {
      for (const armor of [0, 460]) {
        let seed = 42;
        const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
        const world = new GameWorld(random);
        const state = world.state;
        state.clearedWave = 49;
        state.archerDamageLevel = 15;
        state.archerSpeedLevel = 11;
        state.archerTiers = [...tiers];
        state.archerAttackTimersMs = tiers.map(() => 0);
        state.archerCount = tiers.length;
        world.startWave();
        state.waveRemainingToSpawn = 0;
        state.monsters = Array.from({ length: targets }, (_, index) => ({
          id: index + 1,
          kind: 'ground',
          x: 510 + index * 28,
          y: 364,
          health: 1_000_000_000,
          maxHealth: 1_000_000_000,
          speed: 0,
          damage: 0,
          gold: 0,
          armor,
        }));
        for (let tick = 0; tick < 600; tick++) world.update(100);
        const damage = state.monsters.reduce(
          (total, monster) => total + monster.maxHealth - monster.health,
          0,
        );
        console.log(
          JSON.stringify({ name, targets, armor, seconds: 60, damage: Math.round(damage) }),
        );
      }
    }
  }
} finally {
  await server.close();
}
