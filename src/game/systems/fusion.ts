import { FUSION, STORM_ARCHER } from '../../data/units';
import { archerPosition, archerSpeedMaxed } from '../../data/balance';
import type { GameState } from '../state/GameState';
import { emitEvent } from './events';

const STRONG_TIER = STORM_ARCHER.tier - 1;

/** 기본 궁수(★1) 10명이 모이면 0을 돌려준다. ★2 이상은 3차 합성(fuseStormArcher)으로만 오른다. */
export function archerPromotionTier(state: GameState): number | null {
  let basic = 0;
  for (const tier of state.archerTiers) if (tier === 0) basic += 1;
  return basic >= FUSION.archerCount ? 0 : null;
}

/** 같은 등급 count명 중 가장 최근에 들어온 인원을 빼고, 그중 가장 앞 슬롯에 상위 궁수 1명을 세운다. */
function mergeArchers(state: GameState, tier: number, count: number): number {
  const indices = state.archerTiers
    .flatMap((value, index) => (value === tier ? [index] : []))
    .slice(-count);
  const timer = Math.max(...indices.map((index) => state.archerAttackTimersMs[index] ?? 0));
  for (const index of [...indices].reverse()) {
    state.archerTiers.splice(index, 1);
    state.archerAttackTimersMs.splice(index, 1);
  }
  const slot = indices[0]!;
  state.archerTiers.splice(slot, 0, tier + 1);
  state.archerAttackTimersMs.splice(slot, 0, timer);
  state.archerCount = state.archerTiers.length;
  return slot;
}

/**
 * '궁수 레벨 강화' 1회: 기본 궁수 중 가장 최근에 들어온 10명을 소모해 ★2 궁수 1명을 세운다.
 * 연쇄 승급은 하지 않는다.
 */
export function promoteArchers(state: GameState): boolean {
  if (archerPromotionTier(state) === null) {
    state.message = `기본 궁수 ${FUSION.archerCount}명이 모여야 승급할 수 있습니다.`;
    return false;
  }
  mergeArchers(state, 0, FUSION.archerCount);
  state.message = `궁수 ${FUSION.archerCount}명이 ★2 강한 궁수로 승급했습니다!`;
  return true;
}

export interface StormFusionStatus {
  strongCount: number;
  speedMaxed: boolean;
  cost: number;
  /** 부족한 조건 안내. 비어 있으면 합성할 수 있다. */
  missing: string[];
}

export function stormFusionStatus(state: GameState): StormFusionStatus {
  let strongCount = 0;
  for (const tier of state.archerTiers) if (tier === STRONG_TIER) strongCount += 1;
  const speedMaxed = archerSpeedMaxed(state.archerSpeedLevel);
  const cost = STORM_ARCHER.fusionCost;
  const missing: string[] = [];
  if (strongCount < STORM_ARCHER.fusionCount)
    missing.push(`★2 궁수 ${STORM_ARCHER.fusionCount - strongCount}명 부족`);
  if (!speedMaxed) missing.push('공속 MAX 필요');
  if (state.gold < cost) missing.push(`골드 ${(cost - state.gold).toLocaleString('ko-KR')}G 부족`);
  return { strongCount, speedMaxed, cost, missing };
}

/** 3차 합성: ★2 궁수 5명 + 합성 비용을 소모해 ★3 폭풍 궁수 1명을 세운다. 공속 레벨은 유지된다. */
export function fuseStormArcher(state: GameState): boolean {
  const status = stormFusionStatus(state);
  if (status.missing.length > 0) {
    state.message = `3차 합성 불가 · ${status.missing.join(' · ')}`;
    return false;
  }
  state.gold -= status.cost;
  const slot = mergeArchers(state, STRONG_TIER, STORM_ARCHER.fusionCount);
  // 합성 직후 바로 연속 사격을 시작한다.
  state.archerAttackTimersMs[slot] = 0;
  const { x, y } = archerPosition(slot);
  emitEvent(state, 'fusion', x, y - 20, STORM_ARCHER.tier + 1);
  state.message = `★2 궁수 ${STORM_ARCHER.fusionCount}명이 ★3 폭풍 궁수로 합성되었습니다!`;
  return true;
}
