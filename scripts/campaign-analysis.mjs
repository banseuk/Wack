import { createServer } from 'vite';
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
try {
  const { GameWorld } = await server.ssrLoadModule('/src/game/core/GameWorld.ts');
  const { ELEMENT_IDS } = await server.ssrLoadModule('/src/data/units.ts');
  const { spawnMonster } = await server.ssrLoadModule('/src/game/systems/spawning.ts');
  for (const wave of [110, 130, 150]) {
    for (const policy of ['mixed', 'weak']) {
      let seed = 42;
      const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      const w = new GameWorld(random);
      const s = w.state;
      s.clearedWave = wave - 1;
      s.gold = 2000000;
      for (let i = 0; i < 16; i++) w.upgradeCastle();
      for (let i = 0; i < 35; i++) w.buyArcher();
      for (let i = 0; i < 15; i++) w.upgradeArcherDamage();
      for (let i = 0; i < 9; i++) w.upgradeArcherSpeed();
      if (policy === 'mixed') {
        for (let i = 0; i < 50; i++) w.buyMage();
        for (let i = 0; i < 5; i++) w.transformElemental();
        for (let i = 0; i < 20; i++) w.upgradeMage();
        w.recruitGuardian();
        for (let i = 0; i < 35; i++) {
          w.upgradeGuardian('damage');
          w.upgradeGuardian('defense');
          w.upgradeGuardian('regen');
        }
      }
      const spent = 2000000 - s.gold;
      w.startWave();
      // 보스 단독 전투: 일반 무리는 별도 전체 웨이브 측정에서 포함한다.
      if (process.argv.includes('--boss')) {
        s.waveRemainingToSpawn = 0;
        spawnMonster(s, 'ground', wave, random, () => 99999, true);
      }
      let tick = 0;
      for (; tick < 24000 && s.phase === 'wave'; tick++) w.update(100);
      console.log(
        JSON.stringify({
          wave,
          policy,
          spent,
          seconds: tick / 10,
          phase: s.phase,
          hp: Math.round(s.castleHealth),
          kills: s.waveDefeated,
          remaining: s.waveRemainingToSpawn,
          live: s.monsters.length,
          boss: s.monsters.find((m) => m.isBoss)?.health,
          mages: s.mageCount,
          elementals: s.elementalMages.length,
          elements: ELEMENT_IDS.map((e) => s.mages.filter((m) => m.element === e).length),
        }),
      );
    }
  }
} finally {
  await server.close();
}
