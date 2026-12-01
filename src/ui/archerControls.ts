import { ARCHER_WALL_SLOTS, archerTierDamage } from '../data/balance';
import { FUSION } from '../data/units';
import type { GameWorld } from '../game/core/GameWorld';
import type { GameState } from '../game/state/GameState';
import { archerCost, damageUpgradeCost, speedUpgradeCost } from '../game/systems/economy';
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

/** 승급 버튼 뱃지(진행 수 또는 다음 등급)와 툴팁. */
export function promoteLabel(state: GameState): { badge: string; title: string } {
  const tier = archerPromotionTier(state);
  if (tier !== null) {
    return {
      badge: `★${tier + 2}`,
      title: `궁수 레벨 강화 · ★${tier + 1} 궁수 ${FUSION.archerCount}명을 소모해 ★${tier + 2} 강화궁수 1명으로 승급합니다.`,
    };
  }
  const basic = state.archerTiers.filter((value) => value === 0).length;
  return {
    badge: `${basic}/${FUSION.archerCount}`,
    title: `궁수 레벨 강화 · 같은 등급 궁수 ${FUSION.archerCount}명이 모이면 눌러서 상위 궁수 1명으로 승급합니다.`,
  };
}

/** 궁수 카테고리 아이콘 버튼 4개(뽑기·파워·속도·레벨 강화)와 궁수 카드 정보를 갱신한다. */
export function connectArcherControls(root: HTMLElement, world: GameWorld): void {
  const select = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const text = (selector: string, value: string) => {
    const node = select(selector);
    if (node.textContent !== value) node.textContent = value;
  };
  const buy = select<HTMLButtonElement>('[data-buy]');
  const power = select<HTMLButtonElement>('[data-upgrade]');
  const speed = select<HTMLButtonElement>('[data-speed-upgrade]');
  const promote = select<HTMLButtonElement>('[data-archer-promote]');
  buy.addEventListener('click', () => world.buyArcher());
  power.addEventListener('click', () => world.upgradeArcherDamage());
  speed.addEventListener('click', () => world.upgradeArcherSpeed());
  promote.addEventListener('click', () => world.promoteArchers());

  world.subscribe((state) => {
    const paused = state.phase === 'paused';
    const buyPrice = archerCost(state.archersRecruited);
    const powerPrice = damageUpgradeCost(state.archerDamageLevel);
    const speedPrice = speedUpgradeCost(state.archerSpeedLevel);
    text('[data-buy-price]', `${buyPrice}G`);
    text('[data-upgrade-price]', `${powerPrice}G`);
    text('[data-speed-price]', `${speedPrice}G`);
    text('[data-damage-level]', `Lv${state.archerDamageLevel}`);
    text('[data-speed-level]', `Lv${state.archerSpeedLevel}`);
    buy.title = `궁수 뽑기 · 1명 증원 · ${buyPrice}G`;
    power.title = `궁수 파워 강화 · Lv${state.archerDamageLevel} → ${state.archerDamageLevel + 1} · ${powerPrice}G`;
    speed.title = `궁수 속도 강화 · Lv${state.archerSpeedLevel} → ${state.archerSpeedLevel + 1} · ${speedPrice}G`;
    buy.disabled = state.gold < buyPrice || paused;
    power.disabled = state.gold < powerPrice || paused;
    speed.disabled = state.gold < speedPrice || paused;

    const { badge, title } = promoteLabel(state);
    text('[data-promote-badge]', badge);
    promote.title = title;
    promote.disabled = archerPromotionTier(state) === null || paused;

    text(
      '[data-archers]',
      state.archerCount > ARCHER_WALL_SLOTS
        ? `${state.archerCount} (표시 ${ARCHER_WALL_SLOTS})`
        : `${state.archerCount}`,
    );
    text('[data-formation]', formationSummary(state.archerTiers));
    const highest = state.archerTiers.reduce((max, tier) => Math.max(max, tier), 0);
    select('.archer-panel').classList.toggle('is-elite', highest > 0);
    const basic = state.archerTiers.filter((tier) => tier === 0).length;
    select('[data-formation-bar]').style.width =
      Math.min(100, (basic / FUSION.archerCount) * 100) + '%';
    text('[data-promote-label]', archerPromotionTier(state) === null ? '승급 준비' : '승급 대기');
    text(
      '[data-damage]',
      `${Math.round(archerTierDamage(highest, state.archerDamageLevel))} (최고)`,
    );
  }, 100);
}
