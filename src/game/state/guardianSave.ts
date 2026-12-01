import { BALANCE } from '../../data/balance';
import { PROGRESSION, guardianMaxHealthAt } from '../../data/progression';
import type { GameWorld } from '../core/GameWorld';
import type { GameState } from './GameState';

/** 키는 기존 저장을 읽기 위해 유지하고, 내부 version으로 스키마를 구분한다. */
export const GUARDIAN_SAVE_KEY = 'castle-defense.guardian.v1';
export const GUARDIAN_SAVE_VERSION = 2;
/** 버전 1 스키마의 최대 레벨과 고정 최대 체력. */
const V1 = { maxLevel: 10, maxHealth: 110 } as const;
type StoragePort = Pick<Storage, 'getItem' | 'setItem'>;

const validLevel = (value: unknown, max: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max;

export function restoreGuardian(state: GameState, storage: StoragePort): boolean {
  try {
    const raw: unknown = JSON.parse(storage.getItem(GUARDIAN_SAVE_KEY) ?? 'null');
    if (!raw || typeof raw !== 'object') return false;
    const save = raw as Record<string, unknown>;
    if ((save.version !== 1 && save.version !== 2) || save.summoned !== true) return false;
    const legacy = save.version === 1;
    const max = PROGRESSION.guardianMaxLevels;
    if (
      !validLevel(save.regen, legacy ? V1.maxLevel : max.regen) ||
      !validLevel(save.damage, legacy ? V1.maxLevel : max.damage) ||
      !validLevel(save.defense, legacy ? V1.maxLevel : max.defense)
    )
      return false;
    const maxHealth = guardianMaxHealthAt(BALANCE.guardian.initialHealth, save.regen);
    const savedMax = legacy ? V1.maxHealth : maxHealth;
    if (
      typeof save.health !== 'number' ||
      !Number.isFinite(save.health) ||
      save.health < 0 ||
      save.health > savedMax
    )
      return false;
    state.guardianSummoned = true;
    state.guardianRegenLevel = save.regen;
    state.guardianDamageLevel = save.damage;
    state.guardianDefenseLevel = save.defense;
    state.guardianMaxHealth = maxHealth;
    // 버전 1은 체력 비율을 새 최대 체력에 옮긴다.
    state.guardianHealth = legacy ? (save.health / V1.maxHealth) * maxHealth : save.health;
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
        version: GUARDIAN_SAVE_VERSION,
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
