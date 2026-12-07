import {
  HYBRIDS,
  HYBRID_ATTACK,
  MAGE_STAR,
  mageStarPower,
  type HybridKind,
} from '../../data/mageFusion';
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

/** 두 재료 속성이 모두 있는 가장 높은 ★. 조합할 수 없으면 null. */
export function hybridStar(state: GameState, kind: HybridKind): number | null {
  const [a, b] = HYBRIDS[kind].recipe;
  for (let star = MAGE_STAR.maxStar; star >= 1; star -= 1) {
    const has = (element: Element) =>
      state.mages.some((m) => m.element === element && starOf(m) === star);
    if (has(a) && has(b)) return star;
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

/** 무료 합성 1회. ★ 합성은 같은 속성·같은 ★ 3명 → ★+1, 조합은 같은 ★ 두 속성 1명씩 → 조합 마법사. */
export function fuseMages(state: GameState, request: MageFusionRequest): boolean {
  if (!canFuseMages(state, request)) {
    state.message = mageUnlocked(state)
      ? request.type === 'star'
        ? `${ELEMENTS[request.element].name} 마법사 같은 ★ 3명이 필요합니다.`
        : `${HYBRIDS[request.kind].recipe.map((e) => ELEMENTS[e].name).join('+')} 마법사가 같은 ★로 1명씩 필요합니다.`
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
  const spec = HYBRIDS[request.kind];
  const star = hybridStar(state, request.kind)!;
  const used = spec.recipe.flatMap((element) => take(state, element, star, 1));
  state.hybridMages.push({
    kind: request.kind,
    star,
    attackTimerMs: Math.max(...used.map((m) => m.attackTimerMs)),
    skillTimerMs: spec.intervalMs,
    ...(request.kind === 'thunderstorm'
      ? { health: HYBRID_ATTACK.crystal.maxHealth * mageStarPower(star) }
      : {}),
  });
  state.message = `${spec.name} 마법사 ★${star} 탄생!`;
  return true;
}

/** 합성 버튼 목록: 5속성 ★ 합성 + 조합 마법사. */
export const FUSION_OPTIONS: readonly MageFusionRequest[] = [
  ...ELEMENT_IDS.map((element) => ({ type: 'star', element }) as const),
  ...(Object.keys(HYBRIDS) as HybridKind[]).map((kind) => ({ type: 'hybrid', kind }) as const),
];
