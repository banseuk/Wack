import { ELEMENTAL_SET } from '../../data/elemental';
import { ELEMENTS } from '../../data/units';
import type { GameState, MageState } from '../state/GameState';
import { HYBRIDS, HYBRID_IDS, mageStarPower, mageStarRecruits } from '../../data/mageFusion';
import { mageUnlocked } from './unlocks';

/** 각 속성 마법사 수. UI 진행 표시와 변신 판정이 함께 쓴다. */
export function elementalSetProgress(state: GameState): { owned: number; total: number } {
  const owned =
    ELEMENTAL_SET.filter((element) => state.mages.some((mage) => mage.element === element)).length +
    HYBRID_IDS.filter((kind) => state.hybridMages.some((mage) => mage.kind === kind)).length;
  return { owned, total: ELEMENTAL_SET.length + HYBRID_IDS.length };
}

/** 아홉 속성을 각각 1명 이상 보유하고 마법사가 해금된 상태. */
export function canTransformElemental(state: GameState): boolean {
  if (!mageUnlocked(state)) return false;
  const { owned, total } = elementalSetProgress(state);
  return owned === total;
}

/**
 * 수동 변신 1회: 일반 5속성과 조합 4종마다 ★가 가장 높은 마법사 1명씩을
 * 명단에서 빼고 엘리멘털 마법사 1명을 상공 라인에 추가한다. 엘리멘털 피해는 재료 ★ 배율의
 * 평균만큼 커진다(사용자 확정 2026-12-07). 무료이며 연쇄 변신은 하지 않는다.
 */
export function transformElemental(state: GameState): boolean {
  if (!canTransformElemental(state)) {
    const missing: string[] = [
      ...ELEMENTAL_SET.filter(
        (element) => !state.mages.some((mage) => mage.element === element),
      ).map((element) => ELEMENTS[element].name),
      ...HYBRID_IDS.filter((kind) => !state.hybridMages.some((mage) => mage.kind === kind)).map(
        (kind) => HYBRIDS[kind].name,
      ),
    ];
    state.message = mageUnlocked(state)
      ? `엘리멘털 변신에는 아홉 속성이 1명씩 필요합니다. 부족: ${missing.join('·')}`
      : '마법사는 웨이브 6부터 해금됩니다.';
    return false;
  }
  const consumed = ELEMENTAL_SET.map((element) =>
    state.mages.reduce<MageState | undefined>(
      (best, mage) =>
        mage.element === element && (!best || (mage.star ?? 1) > (best.star ?? 1)) ? mage : best,
      undefined,
    ),
  ).filter((mage) => mage !== undefined);
  const consumedHybrids = HYBRID_IDS.map((kind) =>
    state.hybridMages.reduce<(typeof state.hybridMages)[number] | undefined>(
      (best, mage) => (mage.kind === kind && (!best || mage.star > best.star) ? mage : best),
      undefined,
    ),
  ).filter((mage) => mage !== undefined);
  const materials = [...consumed, ...consumedHybrids];
  const power =
    materials.reduce((sum, mage) => sum + mageStarPower(mage.star), 0) / materials.length;
  const recruits =
    consumed.reduce((sum, mage) => sum + mageStarRecruits(mage.star), 0) +
    consumedHybrids.reduce(
      (sum, mage) => sum + (mage.recruits ?? 2 * mageStarRecruits(mage.star)),
      0,
    );
  state.mages = state.mages.filter((mage) => !consumed.includes(mage));
  state.hybridMages = state.hybridMages.filter((mage) => !consumedHybrids.includes(mage));
  state.mageCount = state.mages.length;
  state.elementalMages.push({
    attackTimerMs: Math.max(...materials.map((mage) => mage.attackTimerMs)),
    power,
    recruits,
  });
  state.message = `아홉 속성이 엘리멘털 마법사로 변신했습니다! (보유 ${state.elementalMages.length})`;
  return true;
}
