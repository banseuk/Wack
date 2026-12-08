import { describe, expect, it } from 'vitest';
import { BALANCE } from '../../src/data/balance';
import { monsterCastleStrike, monsterWalkFrame } from '../../src/game/scenes/monsterWalk';

const sheet = { path: '', frameSize: 64, frames: 6, strideLength: 36 };
const flap = { path: '', frameSize: 64, frames: 6, cycleMs: 600 };

describe('monsterWalkFrame', () => {
  it('advances one frame per stride/frames of travel toward the castle', () => {
    const start = monsterWalkFrame(sheet, 600, 0, 0);
    expect(monsterWalkFrame(sheet, 600 - 6, 0, 0)).toBe((start + 1) % 6);
    expect(monsterWalkFrame(sheet, 600 - 36, 0, 0)).toBe(start);
  });

  it('holds the same frame while the monster is not moving', () => {
    expect(monsterWalkFrame(sheet, 412.3, 3, 0)).toBe(monsterWalkFrame(sheet, 412.3, 3, 0));
  });

  it('stays within frame range for any position and offsets by id', () => {
    for (const x of [-50, 0, 0.5, 123.4, 960]) {
      const frame = monsterWalkFrame(sheet, x, 7, 0);
      expect(frame).toBeGreaterThanOrEqual(0);
      expect(frame).toBeLessThan(6);
      expect(Number.isInteger(frame)).toBe(true);
    }
    expect(monsterWalkFrame(sheet, 600, 1, 0)).not.toBe(monsterWalkFrame(sheet, 600, 0, 0));
  });

  it('flaps over time even while an air monster hovers in place', () => {
    expect(monsterWalkFrame(flap, 300, 0, 0)).toBe(0);
    expect(monsterWalkFrame(flap, 300, 0, 100)).toBe(1);
    expect(monsterWalkFrame(flap, 300, 0, 600)).toBe(0);
  });
});

describe('monsterCastleStrike', () => {
  it('lunges and returns after each castle hit without animating approaching monsters', () => {
    const { intervalMs, motionMs } = BALANCE.monsterCastleAttack;
    expect(monsterCastleStrike(false, intervalMs - motionMs / 2)).toBe(0);
    expect(monsterCastleStrike(true, intervalMs)).toBeCloseTo(0);
    expect(monsterCastleStrike(true, intervalMs - motionMs / 2)).toBeCloseTo(1);
    expect(monsterCastleStrike(true, intervalMs - motionMs)).toBeCloseTo(0);
    expect(monsterCastleStrike(true, intervalMs - motionMs - 100)).toBeCloseTo(0);
  });
});
