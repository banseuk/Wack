import { ELEMENTAL_SET } from '../../data/elemental';
import { ELEMENTS } from '../../data/units';
import type { GameState } from '../state/GameState';
import { mageUnlocked } from './unlocks';

/** 각 속성 마법사 수. UI 진행 표시와 변신 판정이 함께 쓴다. */
export function elementalSetProgress(state: GameState): { owned: number; total: number } {
  const owned = ELEMENTAL_SET.filter((element) =>
    state.mages.some((mage) => mage.element === element),
  ).length;
  return { owned, total: ELEMENTAL_SET.length };
}

/** 물·불·얼음·전기·땅 마법사를 각각 1명 이상 보유하고 마법사가 해금된 상태. */
export function canTransformElemental(state: GameState): boolean {
  if (!mageUnlocked(state)) return false;
  const { owned, total } = elementalSetProgress(state);
  return owned === total;
}

/**
 * 수동 변신 1회: 속성마다 가장 먼저 합류한 마법사 1명씩(총 5명)을 명단에서 빼고
 * 엘리멘털 마법사 1명을 상공 라인에 추가한다. 무료이며 연쇄 변신은 하지 않는다.
 */
export function transformElemental(state: GameState): boolean {
  if (!canTransformElemental(state)) {
    const missing = ELEMENTAL_SET.filter(
      (element) => !state.mages.some((mage) => mage.element === element),
    ).map((element) => ELEMENTS[element].name);
    state.message = mageUnlocked(state)
      ? `엘리멘털 변신에는 5속성 마법사가 1명씩 필요합니다. 부족: ${missing.join('·')}`
      : '마법사는 웨이브 6부터 해금됩니다.';
    return false;
  }
  const consumed = ELEMENTAL_SET.map((element) =>
    state.mages.find((mage) => mage.element === element),
  ).filter((mage) => mage !== undefined);
  state.mages = state.mages.filter((mage) => !consumed.includes(mage));
  state.mageCount = state.mages.length;
  state.elementalMages.push({
    attackTimerMs: Math.max(...consumed.map((mage) => mage.attackTimerMs)),
  });
  state.message = `5속성 마법사가 엘리멘털 마법사로 변신했습니다! (보유 ${state.elementalMages.length})`;
  return true;
}
