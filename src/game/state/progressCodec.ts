import { CAMPAIGN } from '../../data/campaign';
import { BALANCE, archerTierAttackInterval, archerTierDamage } from '../../data/balance';
import {
  ARCHER_MAX_TIER,
  ELEMENT_IDS,
  ELEMENTS,
  archerTierRecruits,
  type Element,
} from '../../data/units';
import { PROGRESSION, guardianMaxHealthAt } from '../../data/progression';
import { ELEMENTAL_SET } from '../../data/elemental';
import {
  HYBRID_ATTACK,
  HYBRIDS,
  HYBRID_IDS,
  MAGE_STAR,
  mageStarPower,
  mageStarRecruits,
  type HybridKind,
} from '../../data/mageFusion';
import { createInitialState } from './initialState';
import type { GameState } from './GameState';

export const PROGRESS_VERSION = 1;
const counters = [
  'clearedWave',
  'archersRecruited',
  'archerDamageLevel',
  'archerSpeedLevel',
  'archerKnockbackLevel',
  'magesSummoned',
  'mageDamageLevel',
  'mageSkillLevel',
  'guardianRegenLevel',
  'guardianDamageLevel',
  'guardianDefenseLevel',
] as const;
const amounts = ['gold', 'castleHealth', 'guardianHealth', 'elapsedMs'] as const;
const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;
const integer = (value: unknown): value is number => finite(value) && Number.isSafeInteger(value);
const validStar = (value: unknown): value is number =>
  integer(value) && value >= 1 && value <= MAGE_STAR.maxStar;
const object = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

/** 전투 임시 객체를 제외하고 복원에 필요한 성장 상태만 저장한다. */
export function encodeProgress(state: GameState): string {
  return JSON.stringify({
    version: PROGRESS_VERSION,
    outcome: state.phase === 'victory' ? state.phase : null,
    ...Object.fromEntries([...counters, ...amounts].map((key) => [key, state[key]])),
    castleLevel: state.castleLevel,
    highestClearedWave: state.highestClearedWave,
    retryWave: state.retryWave,
    archerTiers: state.archerTiers,
    archerAttackTimersMs: state.archerAttackTimersMs,
    mages: state.mages,
    elementalMages: state.elementalMages,
    hybridMages: state.hybridMages,
    guardianSummoned: state.guardianSummoned,
    guardianAttackTimerMs: Math.max(0, state.guardianAttackTimerMs),
    timeScale: state.timeScale,
    targetMode: state.targetMode,
    targetZone: state.targetZone,
    interruptedWave: state.activeWave,
  });
}

export type DecodedProgress =
  | { kind: 'valid'; state: GameState; interruptedWave: number | null }
  | { kind: 'invalid' }
  | { kind: 'future' };

/** 전체를 검증한 후 새 상태를 반환한다. 부분 복구로 서로 다른 시점의 자원이 섞이지 않는다. */
export function decodeProgress(text: string): DecodedProgress {
  try {
    const raw: unknown = JSON.parse(text);
    if (!object(raw)) return { kind: 'invalid' };
    if (integer(raw.version) && raw.version > PROGRESS_VERSION) return { kind: 'future' };
    if (raw.version !== PROGRESS_VERSION) return { kind: 'invalid' };
    const state = createInitialState();
    if (raw.highestClearedWave !== undefined && !integer(raw.highestClearedWave))
      return { kind: 'invalid' };
    for (const key of counters) {
      if (!integer(raw[key])) return { kind: 'invalid' };
      state[key] = raw[key];
    }
    for (const key of amounts) {
      if (!finite(raw[key])) return { kind: 'invalid' };
      state[key] = raw[key];
    }
    state.highestClearedWave = Math.max(
      state.clearedWave,
      (raw.highestClearedWave as number | undefined) ?? 0,
    );
    if (
      !integer(raw.castleLevel) ||
      raw.castleLevel < 1 ||
      !Array.isArray(raw.archerTiers) ||
      !raw.archerTiers.every(integer)
    )
      return { kind: 'invalid' };
    state.castleLevel = raw.castleLevel;
    state.castleMaxHealth =
      BALANCE.castleHealth + (state.castleLevel - 1) * BALANCE.castle.healthPerLevel;
    state.castleDefense = (state.castleLevel - 1) * BALANCE.castle.defensePerLevel;
    if (state.castleHealth > state.castleMaxHealth) return { kind: 'invalid' };
    // 구버전의 ★4 이상(10명 단위 무한 승급)은 최고 등급 ★3으로 맞춘다. 구버전 ★3은 기본 궁수 100명을
    // 소비했으므로 현재 규칙(50명)보다 많이 소비했을 수 있어, 소비 인원은 누적 증원 이하인지만 확인한다.
    state.archerTiers = raw.archerTiers.map((tier: number) => Math.min(ARCHER_MAX_TIER, tier));
    state.archerCount = state.archerTiers.length;
    const represented = state.archerTiers.reduce((sum, tier) => sum + archerTierRecruits(tier), 0);
    if (represented > state.archersRecruited || !state.archerCount) return { kind: 'invalid' };
    if (
      !Array.isArray(raw.archerAttackTimersMs) ||
      raw.archerAttackTimersMs.length !== state.archerCount ||
      !raw.archerAttackTimersMs.every(finite)
    )
      return { kind: 'invalid' };
    state.archerAttackTimersMs = raw.archerAttackTimersMs;
    if (
      !state.archerTiers.every(
        (tier) =>
          Number.isFinite(archerTierDamage(tier, state.archerDamageLevel)) &&
          Number.isFinite(archerTierAttackInterval(tier, state.archerSpeedLevel)),
      )
    )
      return { kind: 'invalid' };
    if (!Array.isArray(raw.mages) || !Array.isArray(raw.elementalMages)) return { kind: 'invalid' };
    for (const mage of raw.mages) {
      if (
        !object(mage) ||
        !ELEMENT_IDS.includes(mage.element as Element) ||
        !finite(mage.attackTimerMs) ||
        !finite(mage.skillTimerMs)
      )
        return { kind: 'invalid' };
      const element = mage.element as Element;
      const star = mage.star === undefined ? 1 : mage.star;
      if (!validStar(star)) return { kind: 'invalid' };
      state.mages.push({
        element,
        attackTimerMs: Math.min(mage.attackTimerMs, BALANCE.mage.attackIntervalMs),
        skillTimerMs: Math.min(mage.skillTimerMs, ELEMENTS[element].intervalMs),
        ...(star > 1 ? { star } : {}),
      });
    }
    for (const mage of raw.elementalMages) {
      if (!object(mage) || !finite(mage.attackTimerMs)) return { kind: 'invalid' };
      const power = mage.power === undefined ? 1 : mage.power;
      const recruits = mage.recruits === undefined ? 5 : mage.recruits;
      if (
        !finite(power) ||
        power < 1 ||
        power > mageStarPower(MAGE_STAR.maxStar) ||
        !integer(recruits) ||
        recruits < 5 ||
        recruits >
          (ELEMENTAL_SET.length + HYBRID_IDS.length * 2) * mageStarRecruits(MAGE_STAR.maxStar)
      )
        return { kind: 'invalid' };
      state.elementalMages.push({
        attackTimerMs: mage.attackTimerMs,
        ...(mage.power !== undefined ? { power } : {}),
        ...(mage.recruits !== undefined ? { recruits } : {}),
      });
    }
    const hybrids = raw.hybridMages ?? [];
    if (!Array.isArray(hybrids)) return { kind: 'invalid' };
    for (const mage of hybrids) {
      if (
        !object(mage) ||
        !HYBRID_IDS.includes(mage.kind as HybridKind) ||
        !validStar(mage.star) ||
        !finite(mage.attackTimerMs) ||
        !finite(mage.skillTimerMs)
      )
        return { kind: 'invalid' };
      const kind = mage.kind as HybridKind;
      if (
        mage.health !== undefined &&
        (!finite(mage.health) ||
          mage.health > HYBRID_ATTACK.crystal.maxHealth * mageStarPower(mage.star))
      )
        return { kind: 'invalid' };
      if (
        mage.recruits !== undefined &&
        (!integer(mage.recruits) ||
          mage.recruits < 1 ||
          mage.recruits > 2 * mageStarRecruits(mage.star))
      )
        return { kind: 'invalid' };
      state.hybridMages.push({
        kind,
        star: mage.star,
        attackTimerMs: Math.min(mage.attackTimerMs, BALANCE.mage.attackIntervalMs),
        skillTimerMs: Math.min(mage.skillTimerMs, HYBRIDS[kind].intervalMs),
        ...(mage.recruits !== undefined ? { recruits: mage.recruits } : {}),
        ...(kind === 'thunderstorm'
          ? {
              health: mage.health ?? HYBRID_ATTACK.crystal.maxHealth * mageStarPower(mage.star),
            }
          : {}),
      });
    }
    state.mageCount = state.mages.length;
    // 구버전 조합 마법사는 재료 2명분을, 신규 직접 뽑기 마법사는 실제 뽑기 수를 보존한다.
    const mageRecruits =
      state.mages.reduce((sum, mage) => sum + mageStarRecruits(mage.star), 0) +
      state.hybridMages.reduce(
        (sum, mage) => sum + (mage.recruits ?? 2 * mageStarRecruits(mage.star)),
        0,
      ) +
      state.elementalMages.reduce((sum, mage) => sum + (mage.recruits ?? 5), 0);
    if (mageRecruits !== state.magesSummoned) return { kind: 'invalid' };
    if (typeof raw.guardianSummoned !== 'boolean' || !finite(raw.guardianAttackTimerMs))
      return { kind: 'invalid' };
    state.guardianSummoned = raw.guardianSummoned;
    state.guardianAttackTimerMs = raw.guardianAttackTimerMs;
    if (
      state.guardianRegenLevel > PROGRESSION.guardianMaxLevels.regen ||
      state.guardianDamageLevel > PROGRESSION.guardianMaxLevels.damage ||
      state.guardianDefenseLevel > PROGRESSION.guardianMaxLevels.defense
    )
      return { kind: 'invalid' };
    state.guardianMaxHealth = guardianMaxHealthAt(
      BALANCE.guardian.initialHealth,
      state.guardianRegenLevel,
    );
    if (
      state.guardianHealth > state.guardianMaxHealth ||
      (!state.guardianSummoned &&
        (state.guardianHealth > 0 ||
          state.guardianRegenLevel + state.guardianDamageLevel + state.guardianDefenseLevel > 0))
    )
      return { kind: 'invalid' };
    if (raw.timeScale !== 1 && raw.timeScale !== 2 && raw.timeScale !== 3)
      return { kind: 'invalid' };
    state.timeScale = raw.timeScale;
    if (raw.targetMode !== 'nearest' && raw.targetMode !== 'zone') return { kind: 'invalid' };
    state.targetMode = raw.targetMode;
    const zone = raw.targetZone;
    if (
      !object(zone) ||
      !finite(zone.start) ||
      !finite(zone.end) ||
      zone.start > zone.end ||
      zone.end > BALANCE.fieldWidth
    )
      return { kind: 'invalid' };
    state.targetZone = { start: zone.start, end: zone.end };
    if (raw.retryWave !== undefined && !integer(raw.retryWave)) return { kind: 'invalid' };
    state.retryWave = Math.min(
      CAMPAIGN.maxWave,
      (raw.retryWave as number | undefined) ?? state.highestClearedWave,
    );
    if (
      raw.interruptedWave !== null &&
      raw.interruptedWave !== state.clearedWave + 1 &&
      raw.interruptedWave !== state.retryWave
    )
      return { kind: 'invalid' };
    state.clearedWave = Math.min(CAMPAIGN.maxWave, state.clearedWave);
    if (
      raw.outcome !== undefined &&
      raw.outcome !== null &&
      raw.outcome !== 'defeat' &&
      raw.outcome !== 'victory'
    )
      return { kind: 'invalid' };
    if (state.castleHealth === 0 || raw.outcome === 'defeat') {
      state.castleHealth = state.castleMaxHealth;
      if (state.retryWave === 0) state.retryWave = Math.max(1, state.highestClearedWave);
    }
    if (state.clearedWave === CAMPAIGN.maxWave) state.phase = 'victory';
    return { kind: 'valid', state, interruptedWave: raw.interruptedWave as number | null };
  } catch {
    return { kind: 'invalid' };
  }
}
