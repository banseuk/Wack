import { BALANCE } from '../../data/balance';
import { PROGRESSION } from '../../data/progression';
import type { GameWorld } from '../core/GameWorld';
import type { GameState } from './GameState';

export const GUARDIAN_SAVE_KEY = 'castle-defense.guardian.v1';
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;

export function restoreGuardian(state: GameState, storage: StoragePort): boolean {
  try {
    const raw: unknown = JSON.parse(storage.getItem(GUARDIAN_SAVE_KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return false;
    const save = raw as Record<string, unknown>;
    if (save.version !== 1 || save.summoned !== true) return false;
    const levels = [save.regen, save.damage, save.defense];
    if (
      !levels.every(
        (value) =>
          typeof value === 'number' &&
          Number.isInteger(value) &&
          value >= 0 &&
          value <= PROGRESSION.guardianMaxLevel,
      )
    )
      return false;
    if (
      typeof save.health !== 'number' ||
      !Number.isFinite(save.health) ||
      save.health < 0 ||
      save.health > BALANCE.guardian.initialHealth
    )
      return false;
    state.guardianSummoned = true;
    state.guardianHealth = save.health;
    state.guardianRegenLevel = save.regen as number;
    state.guardianDamageLevel = save.damage as number;
    state.guardianDefenseLevel = save.defense as number;
    return true;
  } catch {
    return false;
  }
}

export function saveGuardian(state: GameState, storage: StoragePort): boolean {
  try {
    storage.setItem(
      GUARDIAN_SAVE_KEY,
      JSON.stringify({
        version: 1,
        summoned: state.guardianSummoned,
        health: state.guardianHealth,
        regen: state.guardianRegenLevel,
        damage: state.guardianDamageLevel,
        defense: state.guardianDefenseLevel,
      }),
    );
    return true;
  } catch {
    return false;
  }
}

/** 영구 뽑기와 강화는 즉시, 전투 체력은 초당 한 번 저장한다. */
export function connectGuardianSave(world: GameWorld): void {
  let storage: Storage;
  try {
    storage = window.localStorage;
  } catch {
    world.state.message = '브라우저 저장을 사용할 수 없습니다. 기사 상태가 유지되지 않습니다.';
    return;
  }
  restoreGuardian(world.state, storage);
  let signature = '';
  let savedAt = -1000;
  world.subscribe((state) => {
    const next = [
      state.guardianSummoned,
      state.guardianRegenLevel,
      state.guardianDamageLevel,
      state.guardianDefenseLevel,
    ].join(':');
    if (next === signature && state.elapsedMs - savedAt < 1000) return;
    if (!saveGuardian(state, storage))
      state.message = '기사 상태 저장 실패 · 브라우저 저장 공간을 확인하세요.';
    signature = next;
    savedAt = state.elapsedMs;
  });
  window.addEventListener('pagehide', () => saveGuardian(world.state, storage));
}
