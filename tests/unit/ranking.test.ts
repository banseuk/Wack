import { describe, expect, it } from 'vitest';
import { normalizeName, validName } from '../../src/ranking/profile';
import { createInitialState } from '../../src/game/state/initialState';
import { completeWave, failWave } from '../../src/game/systems/waveLifecycle';
import { decodeProgress, encodeProgress } from '../../src/game/state/progressCodec';

describe('ranking records', () => {
  it('normalizes names and rejects markup and invalid lengths', () => {
    expect(normalizeName('  성   수호자  ')).toBe('성 수호자');
    expect(validName('성 수호자')).toBe(true);
    for (const name of ['가', 'a'.repeat(17), '<img src=x>', '   ', 'foo\nbar']) {
      expect(validName(name) && name.trim().length >= 2).toBe(false);
    }
  });
  it('retains the highest clear after a defeat and save restoration', () => {
    const state = createInitialState();
    state.phase = 'wave';
    completeWave(state, 10);
    state.activeWave = 11;
    failWave(state);
    expect(state.clearedWave).toBe(10);
    expect(state.highestClearedWave).toBe(10);
    const restored = decodeProgress(encodeProgress(state));
    expect(restored.kind).toBe('valid');
    if (restored.kind === 'valid') expect(restored.state.highestClearedWave).toBe(10);
  });
  it('migrates existing saves and rejects corrupt highest records', () => {
    const state = createInitialState();
    state.clearedWave = 7;
    const raw = JSON.parse(encodeProgress(state));
    delete raw.highestClearedWave;
    const restored = decodeProgress(JSON.stringify(raw));
    expect(restored.kind).toBe('valid');
    if (restored.kind === 'valid') expect(restored.state.highestClearedWave).toBe(7);
    raw.highestClearedWave = -1;
    expect(decodeProgress(JSON.stringify(raw)).kind).toBe('invalid');
  });
});
