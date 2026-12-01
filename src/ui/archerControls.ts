import { ARCHER_WALL_SLOTS, archerTierDamage } from '../data/balance';
import { FUSION } from '../data/units';
import type { GameWorld } from '../game/core/GameWorld';
import type { GameState } from '../game/state/GameState';
import { archerPromotionTier } from '../game/systems/fusion';

/** 등급별 인원을 '★1 ×298 · ★2 ×1'처럼 묶는다. 궁수 수에 상한이 없어 개별 나열은 하지 않는다. */
export function formationSummary(tiers: readonly number[]): string {
  const counts = new Map<number, number>();
  for (const tier of tiers) counts.set(tier, (counts.get(tier) ?? 0) + 1);
  return [...counts]
    .sort(([a], [b]) => a - b)
    .map(([tier, count]) => `★${tier + 1} ×${count}`)
    .join(' · ');
}

function promoteLabel(state: GameState): { text: string; title: string } {
  const tier = archerPromotionTier(state);
  if (tier !== null) {
    return {
      text: `궁수 레벨 강화 · 10명 → ★${tier + 2}`,
      title: `★${tier + 1} 궁수 ${FUSION.archerCount}명을 소모해 ★${tier + 2} 강화궁수 1명으로 승급합니다.`,
    };
  }
  const basic = state.archerTiers.filter((value) => value === 0).length;
  return {
    text: `궁수 레벨 강화 · ${basic}/${FUSION.archerCount}`,
    title: `같은 등급 궁수 ${FUSION.archerCount}명이 모이면 눌러서 상위 궁수 1명으로 승급합니다.`,
  };
}

export function connectArcherControls(root: HTMLElement, world: GameWorld): void {
  const select = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const promote = select<HTMLButtonElement>('[data-archer-promote]');
  promote.addEventListener('click', () => world.promoteArchers());

  world.subscribe((state) => {
    const { text, title } = promoteLabel(state);
    promote.textContent = text;
    promote.title = title;
    promote.disabled = archerPromotionTier(state) === null || state.phase === 'paused';

    select('[data-archers]').textContent =
      state.archerCount > ARCHER_WALL_SLOTS
        ? `${state.archerCount} (표시 ${ARCHER_WALL_SLOTS})`
        : `${state.archerCount}`;
    select('[data-formation]').textContent = formationSummary(state.archerTiers);
    const highest = Math.max(0, ...state.archerTiers);
    select('.archer-panel').classList.toggle('is-elite', highest > 0);
    const basic = state.archerTiers.filter((tier) => tier === 0).length;
    select('[data-formation-bar]').style.width =
      Math.min(100, (basic / FUSION.archerCount) * 100) + '%';
    select('[data-promote-label]').textContent =
      archerPromotionTier(state) === null ? '승급 준비' : '승급 대기';
    select('[data-damage]').textContent =
      `${Math.round(archerTierDamage(highest, state.archerDamageLevel))} (최고)`;
  });
}
