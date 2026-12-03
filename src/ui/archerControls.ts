import { setAttr, setDisabled } from './domWrite';
import {
  ARCHER_WALL_SLOTS,
  BALANCE,
  archerKnockbackChance,
  archerSpeedMaxed,
  archerTierDamage,
} from '../data/balance';
import { FUSION, STORM_ARCHER } from '../data/units';
import type { GameWorld } from '../game/core/GameWorld';
import type { GameState } from '../game/state/GameState';
import {
  archerCost,
  archerKnockbackUpgradeCost,
  damageUpgradeCost,
  speedUpgradeCost,
} from '../game/systems/economy';
import { archerPromotionTier, stormFusionStatus } from '../game/systems/fusion';

/** 등급별 인원을 '★1 ×298 · ★2 ×1'처럼 묶는다. 궁수 수에 상한이 없어 개별 나열은 하지 않는다. */
export function formationSummary(tiers: readonly number[]): string {
  const counts = new Map<number, number>();
  for (const tier of tiers) counts.set(tier, (counts.get(tier) ?? 0) + 1);
  return [...counts]
    .sort(([a], [b]) => a - b)
    .map(([tier, count]) => `★${tier + 1} ×${count}`)
    .join(' · ');
}

/** 승급 버튼 뱃지: 승급 가능하면 다음 등급, 아니면 기본 궁수 진행 수. 툴팁은 battleInfo의 미리보기가 맡는다. */
export function promoteBadge(state: GameState): string {
  const tier = archerPromotionTier(state);
  if (tier !== null) return `★${tier + 2}`;
  const basic = state.archerTiers.filter((value) => value === 0).length;
  return `${basic}/${FUSION.archerCount}`;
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
  const knockback = select<HTMLButtonElement>('[data-knockback-upgrade]');
  const promote = select<HTMLButtonElement>('[data-archer-promote]');
  buy.addEventListener('click', () => world.buyArcher());
  power.addEventListener('click', () => world.upgradeArcherDamage());
  speed.addEventListener('click', () => world.upgradeArcherSpeed());
  knockback.addEventListener('click', () => world.upgradeArcherKnockback());
  promote.addEventListener('click', () => world.promoteArchers());
  const storm = select<HTMLButtonElement>('[data-archer-storm]');
  storm.addEventListener('click', () => world.fuseStormArcher());

  world.subscribe((state) => {
    const paused = state.phase === 'paused';
    const buyPrice = archerCost(state.archersRecruited);
    const powerPrice = damageUpgradeCost(state.archerDamageLevel);
    const speedPrice = speedUpgradeCost(state.archerSpeedLevel);
    const knockbackPrice = archerKnockbackUpgradeCost();
    text('[data-buy-price]', `${buyPrice}G`);
    text('[data-upgrade-price]', `${powerPrice}G`);
    const speedMaxed = archerSpeedMaxed(state.archerSpeedLevel);
    text('[data-speed-price]', speedMaxed ? 'MAX' : `${speedPrice}G`);
    speed.classList.toggle('is-max', speedMaxed);
    text('[data-knockback-price]', `${knockbackPrice.toLocaleString('ko-KR')}G`);
    text('[data-damage-level]', `Lv${state.archerDamageLevel}`);
    text('[data-speed-level]', `Lv${state.archerSpeedLevel}`);
    text(
      '[data-knockback-level]',
      `Lv${state.archerKnockbackLevel} · ${Math.round(archerKnockbackChance(state.archerKnockbackLevel) * 100)}%`,
    );
    // 파워·공속·승급 버튼의 툴팁은 battleInfo가 강화 미리보기로 쓴다. 뽑기만 여기서 쓴다.
    setAttr(buy, 'title', `궁수 뽑기 · 1명 증원 · ${buyPrice}G`);
    setDisabled(buy, state.gold < buyPrice || paused);
    setDisabled(power, state.gold < powerPrice || paused);
    setDisabled(speed, speedMaxed || state.gold < speedPrice || paused);
    setAttr(
      knockback,
      'title',
      state.clearedWave < BALANCE.archer.knockbackUnlockWave
        ? `${BALANCE.archer.knockbackUnlockWave}웨이브 클리어 후 해금`
        : `적중 시 넉백 확률 ${Math.round(archerKnockbackChance(state.archerKnockbackLevel) * 100)}% → ${Math.round(archerKnockbackChance(state.archerKnockbackLevel + 1) * 100)}%`,
    );
    setDisabled(
      knockback,
      state.clearedWave < BALANCE.archer.knockbackUnlockWave ||
        state.archerKnockbackLevel >= BALANCE.archer.knockbackMaxLevel ||
        state.gold < knockbackPrice ||
        paused,
    );

    // 3차 합성: 버튼 뱃지는 ★2 보유/필요 수, 카드에는 공속 MAX·비용·부족 조건을 표시한다.
    const fusion = stormFusionStatus(state);
    text('[data-storm-badge]', `${Math.min(fusion.strongCount, 99)}/${STORM_ARCHER.fusionCount}`);
    text('[data-storm-price]', `${(fusion.cost / 1000).toLocaleString('ko-KR')}K`);
    setDisabled(storm, fusion.missing.length > 0 || paused);
    text(
      '[data-storm-status]',
      `3차 합성 · ★2 ${fusion.strongCount}/${STORM_ARCHER.fusionCount} · 공속 ${fusion.speedMaxed ? 'MAX ✓' : '미달'} · ${fusion.cost.toLocaleString('ko-KR')}G` +
        (fusion.missing.length ? ` — ${fusion.missing.join(', ')}` : ' — 합성 가능'),
    );
    select('[data-storm-status]').classList.toggle('is-ready', fusion.missing.length === 0);
    text('[data-promote-badge]', promoteBadge(state));
    setDisabled(promote, archerPromotionTier(state) === null || paused);

    text(
      '[data-archers]',
      state.archerCount > ARCHER_WALL_SLOTS
        ? `${state.archerCount} (표시 ${ARCHER_WALL_SLOTS})`
        : `${state.archerCount}`,
    );
    text('[data-formation]', formationSummary(state.archerTiers));
    const highest = state.archerTiers.reduce((max, tier) => Math.max(max, tier), 0);
    select('.archer-panel').classList.toggle('is-elite', highest > 0);
    select('.archer-panel').classList.toggle('is-storm', highest >= STORM_ARCHER.tier);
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
