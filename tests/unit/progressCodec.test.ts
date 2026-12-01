import { describe, expect, it } from 'vitest';
import { createInitialState } from '../../src/game/state/initialState';
import { decodeProgress, encodeProgress } from '../../src/game/state/progressCodec';
import { GameWorld } from '../../src/game/core/GameWorld';

describe('진행 저장 데이터', () => {
  it('성장·설정을 직렬화하며 임시 전투 객체는 저장하지 않는다', () => {
    const world = new GameWorld(() => 0);
    world.state.gold = 10000;
    world.buyArcher();
    world.upgradeCastle();
    world.state.clearedWave = 5;
    world.buyMage();
    world.startWave();
    world.update(100);
    const decoded = decodeProgress(encodeProgress(world.state));
    expect(decoded.kind).toBe('valid');
    if (decoded.kind !== 'valid') return;
    expect(decoded.state.gold).toBe(world.state.gold);
    expect(decoded.state.mages).toEqual(world.state.mages);
    expect(decoded.state.archerTiers).toEqual(world.state.archerTiers);
    expect(decoded.state.castleMaxHealth).toBe(1120);
    expect(decoded.state.monsters).toEqual([]);
    expect(decoded.interruptedWave).toBe(6);
  });

  it('손상·미래 버전·불일치 명단을 구별한다', () => {
    expect(decodeProgress('{')).toEqual({ kind: 'invalid' });
    expect(decodeProgress('{"version":999}')).toEqual({ kind: 'future' });
    const saved = JSON.parse(encodeProgress(createInitialState()));
    for (const bad of [
      { gold: -1 },
      { archerTiers: [999] },
      { magesSummoned: 9 },
      { castleHealth: 1001 },
      { guardianDamageLevel: 500 },
      { targetZone: { start: 1000, end: 20 } },
      { mages: [{ element: 'unknown', attackTimerMs: 0, skillTimerMs: 0 }] },
    ]) {
      expect(decodeProgress(JSON.stringify({ ...saved, ...bad }))).toEqual({ kind: 'invalid' });
    }
  });

  it('UI는 제한 주기로 갱신하고 클릭 결과는 즉시 알린다', () => {
    const world = new GameWorld();
    let calls = 0;
    world.subscribe(() => calls++, 100);
    for (let i = 0; i < 5; i++) world.update(10);
    expect(calls).toBe(1);
    world.buyArcher();
    expect(calls).toBe(2);
    world.update(100);
    expect(calls).toBe(3);
  });
});
