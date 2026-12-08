import { describe, expect, it } from 'vitest';
import { GameWorld } from '../../src/game/core/GameWorld';
import { completeWave } from '../../src/game/systems/waveLifecycle';
import { castleRegenAt } from '../../src/game/systems/castle';
import { spawnMonster } from '../../src/game/systems/spawning';
import { damageMonster } from '../../src/game/systems/combat';
import { decodeProgress, encodeProgress } from '../../src/game/state/progressCodec';
import { armoredBossStats } from '../../src/data/campaign';

describe('성 회복과 캠페인 종료', () => {
  it('웨이브 전환에서 체력을 유지하고 게임 시간에 따라 회복한다', () => {
    const w = new GameWorld(() => 0);
    w.state.castleHealth = 400;
    for (let i = 0; i < 10; i++) w.update(100);
    expect(w.state.castleHealth).toBeCloseTo(401);
    w.startWave();
    expect(w.state.castleHealth).toBeCloseTo(401);
    for (let i = 0; i < 10; i++) w.update(100);
    expect(w.state.castleHealth).toBeCloseTo(402);
    completeWave(w.state, 1);
    expect(w.state.castleHealth).toBeCloseTo(402);
    w.startWave();
    expect(w.state.castleHealth).toBeCloseTo(402);
    w.state.castleHealth = 999.99;
    w.update(100);
    expect(w.state.castleHealth).toBe(1000);
  });
  it('강화는 체력 증가분만 더하고 회복량도 증가한다', () => {
    const w = new GameWorld();
    w.state.castleHealth = 300;
    expect(w.upgradeCastle()).toBe(true);
    expect(w.state.castleHealth).toBe(420);
    expect(w.state.castleMaxHealth).toBe(1120);
    expect(castleRegenAt(w.state.castleLevel)).toBe(1.15);
  });
  it('1~150 전환을 처리하고 151을 만들지 않는다', () => {
    const w = new GameWorld();
    for (let wave = 1; wave <= 150; wave++) {
      expect(w.startWave()).toBe(true);
      expect(w.state.activeWave).toBe(wave);
      w.state.waveRemainingToSpawn = 0;
      w.state.monsters = [];
      w.update(0);
      expect(w.state.clearedWave).toBe(wave);
    }
    expect(w.state.phase).toBe('victory');
    expect(w.startWave()).toBe(false);
  });
  it.each(['victory'] as const)(
    '%s 이후 시간·구매·공격·회복이 멈추고 저장에도 유지된다',
    (phase) => {
      const w = new GameWorld();
      w.state.clearedWave = 150;
      w.startWave();
      w.state.gold = 100000;
      w.state.phase = 'victory';
      expect(w.state.phase).toBe(phase);
      const before = JSON.stringify(w.state);
      w.update(100);
      w.buyArcher();
      w.upgradeCastle();
      w.upgradeGuardian('damage');
      w.toggleAutoWave();
      w.togglePause();
      w.toggleTimeScale();
      w.buyMages();
      expect(JSON.stringify(w.state)).toBe(before);
      const decoded = decodeProgress(encodeProgress(w.state));
      expect(decoded.kind).toBe('valid');
      if (decoded.kind === 'valid') expect(decoded.state.phase).toBe(phase);
    },
  );
  it('110 이후 모든 보스는 느린 중장갑이며 최종 보스까지 피해가 유효하다', () => {
    const w = new GameWorld(() => 0);
    let previousHealth = 0;
    for (const wave of [100, 110, 120, 130, 140, 150]) {
      spawnMonster(
        w.state,
        'ground',
        wave,
        () => 0,
        () => wave,
        true,
      );
      const boss = w.state.monsters.at(-1)!;
      expect(boss.health).toBeGreaterThan(previousHealth);
      previousHealth = boss.health;
      if (wave >= 110) {
        expect(boss.speed).toBe(7);
        expect(boss.armor).toBeGreaterThanOrEqual(350);
        expect(boss.health).toBeGreaterThan(90000 * 1.025 ** (wave - 110));
        const before = boss.health;
        damageMonster(w.state, boss, 100);
        expect(before - boss.health).toBeGreaterThan(12);
      } else expect(boss.speed).toBeGreaterThan(30);
    }
    expect(armoredBossStats(150).armor).toBe(690);
  });
});

it('3배속의 치명타는 즉시 패배시키고 구독자에게 한 번 전달한다', () => {
  const w = new GameWorld();
  w.state.timeScale = 3;
  w.state.castleHealth = 0.5;
  w.startWave();
  w.state.monsters = [
    {
      id: 99,
      kind: 'ground',
      x: 0,
      y: 364,
      health: 10000,
      maxHealth: 10000,
      speed: 0,
      damage: 50,
      gold: 1,
    },
  ];
  const phases: string[] = [];
  w.subscribe((s) => phases.push(s.phase), 100);
  w.update(16);
  expect(w.state.phase).toBe('idle');
  expect(w.state.castleHealth).toBe(w.state.castleMaxHealth);
  expect(w.state.challengeFailedMs).toBeGreaterThan(0);
  expect(phases).toEqual(['wave', 'idle']);
  const elapsed = w.state.elapsedMs;
  w.update(1000);
  expect(w.state.elapsedMs).toBeGreaterThan(elapsed);
});

it('최종 웨이브에서도 성에 도달한 적을 모두 처치해야 한다', () => {
  const w = new GameWorld();
  w.state.clearedWave = 149;
  w.startWave();
  w.state.waveRemainingToSpawn = 0;
  w.state.monsters = [
    {
      id: 99,
      kind: 'air',
      x: 0,
      y: 364,
      health: 10000,
      maxHealth: 10000,
      speed: 0,
      damage: 1,
      gold: 1,
    },
  ];
  w.update(16);
  expect(w.state.phase).toBe('wave');
  expect(w.state.monsters).toHaveLength(1);
  damageMonster(w.state, w.state.monsters[0]!, 100000);
  w.update(0);
  expect(w.state.phase).toBe('victory');
});
