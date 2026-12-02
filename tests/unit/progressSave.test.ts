import { describe, expect, it } from 'vitest';
import { GameWorld } from '../../src/game/core/GameWorld';
import { createInitialState } from '../../src/game/state/initialState';
import {
  BACKUP_KEY,
  PROGRESS_KEY,
  restoreProgress,
  saveProgress,
} from '../../src/game/state/progressSave';
import { GUARDIAN_SAVE_KEY, saveGuardian } from '../../src/game/state/guardianSave';

const memory = () => {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
};

describe('전체 저장과 복구', () => {
  it('전투 중 재접속은 자원·강화를 유지하고 같은 웨이브 대기로 돌아간다', () => {
    const storage = memory();
    const world = new GameWorld();
    world.state.clearedWave = 15;
    world.state.gold = 10000;
    world.recruitGuardian();
    world.upgradeGuardian('regen');
    world.buyArcher();
    world.buyMage();
    world.startWave();
    world.state.guardianHealth = 0;
    world.state.castleHealth = 50;
    expect(saveProgress(world.state, storage)).toBe(true);
    const restored = createInitialState();
    expect(restoreProgress(restored, storage).writable).toBe(true);
    expect(restored.gold).toBe(world.state.gold);
    expect(restored.archersRecruited).toBe(4);
    expect(restored.mageCount).toBe(1);
    expect(restored.clearedWave).toBe(15);
    expect(restored.phase).toBe('idle');
    expect(restored.autoWave).toBe(false);
    expect(restored.guardianHealth).toBe(restored.guardianMaxHealth);
    expect(restored.castleHealth).toBe(restored.castleMaxHealth);
  });

  it('손상 시 직전 정상 백업을 복구하고 양쪽 손상·미래 저장을 덮어쓰지 않는다', () => {
    const storage = memory();
    const state = createInitialState();
    saveProgress(state, storage);
    state.gold = 300;
    saveProgress(state, storage);
    storage.setItem(PROGRESS_KEY, '{');
    const restored = createInitialState();
    expect(restoreProgress(restored, storage).message).toContain('백업');
    expect(restored.gold).toBe(120);
    storage.setItem(BACKUP_KEY, '{');
    expect(restoreProgress(restored, storage).writable).toBe(false);
    storage.setItem(PROGRESS_KEY, '{"version":100}');
    expect(restoreProgress(restored, storage).writable).toBe(false);
    expect(saveProgress(state, storage)).toBe(false);
    expect(storage.getItem(PROGRESS_KEY)).toBe('{"version":100}');
  });

  it('기존 기사 저장은 한 번 이전하고 원본을 유지한다', () => {
    const storage = memory();
    const legacy = createInitialState();
    legacy.guardianSummoned = true;
    legacy.guardianHealth = 800;
    legacy.guardianDamageLevel = 2;
    saveGuardian(legacy, storage);
    const raw = storage.getItem(GUARDIAN_SAVE_KEY);
    const state = createInitialState();
    expect(restoreProgress(state, storage).message).toContain('이전');
    expect(state.guardianHealth).toBe(800);
    expect(state.guardianDamageLevel).toBe(2);
    saveProgress(state, storage);
    expect(storage.getItem(GUARDIAN_SAVE_KEY)).toBe(raw);
  });

  it('저장 공간 오류는 예외 없이 실패를 반환한다', () => {
    const storage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('quota');
      },
    };
    expect(saveProgress(createInitialState(), storage)).toBe(false);
  });
});
