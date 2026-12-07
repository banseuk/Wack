import type { GameWorld } from '../core/GameWorld';
import type { GameState } from './GameState';
import { decodeProgress, encodeProgress } from './progressCodec';
import { restoreGuardian } from './guardianSave';

export const PROGRESS_KEY = 'castle-defense.progress.v1';
export const BACKUP_KEY = `${PROGRESS_KEY}.backup`;
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;
export interface RestoreResult {
  writable: boolean;
  message: string;
}

/** 현재 저장 → 직전 정상 백업 → 기존 기사 전용 저장 순서로 복구한다. */
export function restoreProgress(state: GameState, storage: StoragePort): RestoreResult {
  try {
    let damaged = false;
    for (const key of [PROGRESS_KEY, BACKUP_KEY]) {
      const text = storage.getItem(key);
      if (text === null) continue;
      const decoded = decodeProgress(text);
      if (decoded.kind === 'future')
        return {
          writable: false,
          message: '더 최신 버전의 저장입니다. 원본 보호를 위해 자동 저장을 중단했습니다.',
        };
      if (decoded.kind === 'invalid') {
        damaged = true;
        continue;
      }
      Object.assign(state, decoded.state);
      if (decoded.interruptedWave !== null) {
        if (state.guardianSummoned && state.guardianHealth <= 0)
          state.guardianHealth = state.guardianMaxHealth;
      }
      return {
        writable: true,
        message:
          key === BACKUP_KEY
            ? '저장 손상을 감지해 직전 정상 백업으로 복구했습니다.'
            : decoded.interruptedWave !== null
              ? `${decoded.interruptedWave} 웨이브 재도전 대기로 복구했습니다. 보유 자원·성장은 유지됩니다.`
              : '전체 진행을 복구했습니다.',
      };
    }
    if (damaged)
      return {
        writable: false,
        message: '저장과 백업을 복구할 수 없습니다. 원본 보호를 위해 자동 저장을 중단했습니다.',
      };
    const migrated = restoreGuardian(state, storage);
    return {
      writable: true,
      message: migrated
        ? '기존 기사 저장을 전체 진행 저장으로 이전했습니다.'
        : '전체 진행 자동 저장 사용 중',
    };
  } catch {
    return {
      writable: false,
      message: '브라우저 저장을 사용할 수 없습니다. 진행이 유지되지 않습니다.',
    };
  }
}

export function saveProgress(state: GameState, storage: StoragePort): boolean {
  try {
    const next = encodeProgress(state);
    if (decodeProgress(next).kind !== 'valid') return false;
    const previous = storage.getItem(PROGRESS_KEY);
    if (previous) {
      const decoded = decodeProgress(previous);
      if (decoded.kind === 'future') return false;
      if (decoded.kind === 'valid') storage.setItem(BACKUP_KEY, previous);
    }
    storage.setItem(PROGRESS_KEY, next);
    return true;
  } catch {
    return false;
  }
}

/** 구매·강화·웨이브 전환은 즉시, 전투 진행은 실제 시간 1초 간격과 종료 시 저장한다. */
export function connectProgressSave(world: GameWorld): () => void {
  let storage: Storage;
  try {
    storage = window.localStorage;
  } catch {
    world.state.saveStatus = '브라우저 저장 사용 불가 · 진행이 유지되지 않습니다.';
    return () => {};
  }
  const restored = restoreProgress(world.state, storage);
  world.state.saveStatus = restored.message;
  let writable = restored.writable;
  let lastSignature = '';
  let savedAt = -Infinity;
  const save = () => {
    if (!writable) return;
    const success = saveProgress(world.state, storage);
    if (!success) world.state.saveStatus = '자동 저장 실패 · 브라우저 저장 공간을 확인하세요.';
    else if (world.state.saveStatus?.startsWith('자동 저장 실패'))
      world.state.saveStatus = '전체 진행 자동 저장 사용 중';
    savedAt = performance.now();
  };
  world.subscribe((state) => {
    const signature = [
      state.archersRecruited,
      state.archerCount,
      state.archerDamageLevel,
      state.archerSpeedLevel,
      state.magesSummoned,
      state.elementalMages.length,
      state.hybridMages.length,
      state.mages.length,
      state.mageSkillLevel,
      state.castleLevel,
      state.guardianSummoned,
      state.guardianRegenLevel,
      state.guardianDamageLevel,
      state.guardianDefenseLevel,
      state.phase,
      state.activeWave,
      state.clearedWave,
      state.timeScale,
      state.targetMode,
      state.targetZone.start,
      state.targetZone.end,
    ].join(':');
    if (signature !== lastSignature || performance.now() - savedAt >= 1000) save();
    lastSignature = signature;
  });
  window.addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
  });
  window.addEventListener('storage', (event) => {
    if (event.key !== PROGRESS_KEY || event.storageArea !== storage) return;
    writable = false;
    world.state.saveStatus =
      '다른 탭에서 진행이 변경되었습니다. 덮어쓰기를 중단했습니다. 이 탭을 새로고침하세요.';
    if (world.state.phase !== 'paused') world.togglePause();
  });
  return () => {
    writable = false;
  };
}
