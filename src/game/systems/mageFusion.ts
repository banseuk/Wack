import { HYBRIDS, MAGE_STAR, mageStarPower, type HybridKind } from '../../data/mageFusion';
import { ELEMENTS, ELEMENT_IDS, type Element } from '../../data/units';
import type { GameState, MageState } from '../state/GameState';
import { mageUnlocked } from './unlocks';

export type MageFusionRequest =
  { type: 'star'; element: Element } | { type: 'hybrid'; kind: HybridKind };

const starOf = (mage: MageState): number => mage.star ?? 1;

/** 같은 속성에서 3명이 모인 가장 낮은 ★. 합성할 수 없으면 null. */
export function mergeableStar(state: GameState, element: Element): number | null {
  for (let star = 1; star < MAGE_STAR.maxStar; star += 1) {
    const count = state.mages.filter((m) => m.element === element && starOf(m) === star).length;
    if (count >= MAGE_STAR.mergeCount) return star;
  }
  return null;
}

/** 확장 속성에서 3명이 모인 가장 낮은 ★. */
export function hybridStar(state: GameState, kind: HybridKind): number | null {
  for (let star = 1; star < MAGE_STAR.maxStar; star += 1) {
    if (
      state.hybridMages.filter((m) => m.kind === kind && m.star === star).length >=
      MAGE_STAR.mergeCount
    )
      return star;
  }
  return null;
}

export function canFuseMages(state: GameState, request: MageFusionRequest): boolean {
  if (!mageUnlocked(state)) return false;
  return request.type === 'star'
    ? mergeableStar(state, request.element) !== null
    : hybridStar(state, request.kind) !== null;
}

/** 명단에서 조건에 맞는 마법사를 앞에서부터 count명 뺀다. 빠진 마법사를 돌려준다. */
function take(state: GameState, element: Element, star: number, count: number): MageState[] {
  const taken: MageState[] = [];
  state.mages = state.mages.filter((mage) => {
    if (taken.length >= count || mage.element !== element || starOf(mage) !== star) return true;
    taken.push(mage);
    return false;
  });
  state.mageCount = state.mages.length;
  return taken;
}

/** 같은 종류·같은 ★ 3명을 상위 ★ 1명으로 합친다. */
export function fuseMages(state: GameState, request: MageFusionRequest): boolean {
  if (!canFuseMages(state, request)) {
    state.message = mageUnlocked(state)
      ? request.type === 'star'
        ? `${ELEMENTS[request.element].name} 마법사 같은 ★ 3명이 필요합니다.`
        : `${HYBRIDS[request.kind].name} 마법사 같은 ★ 3명이 필요합니다.`
      : '마법사는 웨이브 6부터 해금됩니다.';
    return false;
  }
  if (request.type === 'star') {
    const star = mergeableStar(state, request.element)!;
    const used = take(state, request.element, star, MAGE_STAR.mergeCount);
    state.mages.push({
      element: request.element,
      star: star + 1,
      attackTimerMs: Math.max(...used.map((m) => m.attackTimerMs)),
      skillTimerMs: Math.max(...used.map((m) => m.skillTimerMs)),
    });
    state.mageCount = state.mages.length;
    state.message = `${ELEMENTS[request.element].name} 마법사 ★${star + 1} 합성 완료!`;
    return true;
  }
  const star = hybridStar(state, request.kind)!;
  const used = state.hybridMages
    .filter((mage) => mage.kind === request.kind && mage.star === star)
    .slice(0, MAGE_STAR.mergeCount);
  state.hybridMages = state.hybridMages.filter((mage) => !used.includes(mage));
  state.hybridMages.push({
    kind: request.kind,
    star: star + 1,
    recruits: used.reduce(
      (sum, mage) => sum + (mage.recruits ?? 2 * MAGE_STAR.mergeCount ** (mage.star - 1)),
      0,
    ),
    attackTimerMs: Math.max(...used.map((m) => m.attackTimerMs)),
    skillTimerMs: Math.max(...used.map((m) => m.skillTimerMs)),
    ...(request.kind === 'thunderstorm' ? { health: 2400 * mageStarPower(star + 1) } : {}),
  });
  state.message = `${HYBRIDS[request.kind].name} 마법사 ★${star + 1} 합성 완료!`;
  return true;
}

/** 합성 버튼 목록: 9속성 ★ 합성. */
export const FUSION_OPTIONS: readonly MageFusionRequest[] = [
  ...ELEMENT_IDS.map((element) => ({ type: 'star', element }) as const),
  ...(Object.keys(HYBRIDS) as HybridKind[]).map((kind) => ({ type: 'hybrid', kind }) as const),
];
