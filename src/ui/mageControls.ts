import { setDisabled, setText } from './domWrite';
import { BALANCE } from '../data/balance';
import { elementalAttackDamage } from '../data/elemental';
import { ELEMENTS, ELEMENT_IDS } from '../data/units';
import { HYBRIDS, mageStarPower } from '../data/mageFusion';
import type { GameWorld } from '../game/core/GameWorld';
import type { GameState } from '../game/state/GameState';
import { mageBatchCost, mageCost, mageUpgradeCost } from '../game/systems/economy';
import { canTransformElemental, elementalSetProgress } from '../game/systems/elementalFusion';
import { mageUnlocked } from '../game/systems/unlocks';

function rosterText(state: GameState): string {
  if (!mageUnlocked(state)) return '웨이브 6부터 배치·소환 가능';
  const roster = ELEMENT_IDS.flatMap((id) => {
    const units = state.mages.filter((mage) => mage.element === id);
    if (!units.length) return [];
    const timer = units.reduce((min, mage) => Math.min(min, mage.skillTimerMs), Infinity);
    const stars = [2, 3]
      .map((star) => [star, units.filter((mage) => (mage.star ?? 1) === star).length] as const)
      .filter(([, count]) => count > 0)
      .map(([star, count]) => `★${star}×${count}`)
      .join(' ');
    return [
      `${ELEMENTS[id].name} ×${units.length}${stars ? ` (${stars})` : ''} · 다음 스킬 ${timer > 0 ? Math.ceil(timer / 1000) + '초' : '대상 대기'}`,
    ];
  })
    .concat(state.hybridMages.map((mage) => `${HYBRIDS[mage.kind].name} ★${mage.star}`))
    .join(' / ');
  return roster || '마법사를 뽑아 배치하세요.';
}

/** 일반(★ 배율)·조합·엘리멘털 마법사 평타 합(표시용 요약). */
function totalBasicDamage(state: GameState): number {
  const mage = BALANCE.mage.damage * (1 + state.mageDamageLevel * BALANCE.mage.damageUpgradeGrowth);
  const total =
    state.mages.reduce((sum, unit) => sum + mage * mageStarPower(unit.star), 0) +
    state.hybridMages.reduce(
      (sum, unit) => sum + mage * HYBRIDS[unit.kind].attackMultiplier * mageStarPower(unit.star),
      0,
    ) +
    state.elementalMages.reduce(
      (sum, unit) => sum + elementalAttackDamage(state.mageSkillLevel) * (unit.power ?? 1),
      0,
    );
  return Math.round(total * 10) / 10;
}

/** 마법사 뽑기·10뽑기·1회 강화·엘리멘털 변신 버튼과 마법사 카드 정보를 갱신한다. */
export function connectMageControls(root: HTMLElement, world: GameWorld): void {
  const select = <T extends HTMLElement>(selector: string) => root.querySelector<T>(selector)!;
  const text = (selector: string, value: string) => {
    const node = select(selector);
    if (node.textContent !== value) node.textContent = value;
  };
  const buy = select<HTMLButtonElement>('[data-mage-buy]');
  const buyBatch = select<HTMLButtonElement>('[data-mage-buy-batch]');
  const upgrade = select<HTMLButtonElement>('[data-mage-upgrade]');
  const transform = select<HTMLButtonElement>('[data-elemental-transform]');
  buy.addEventListener('click', () => world.buyMage());
  buyBatch.addEventListener('click', () => world.buyMages());
  upgrade.addEventListener('click', () => world.upgradeMage());
  transform.addEventListener('click', () => world.transformElemental());

  world.subscribe((state) => {
    const unlocked = mageUnlocked(state);
    const paused = state.phase === 'paused';
    const price = mageCost(state.magesSummoned);
    const batchPrice = mageBatchCost(state, 10);
    setText(
      buy.querySelector<HTMLElement>('[data-action-text]')!,
      unlocked ? `랜덤 마법사 뽑기 · ${price} G` : '마법사 잠금 · 웨이브 6',
    );
    setText(
      buyBatch.querySelector<HTMLElement>('[data-action-text]')!,
      `마법사 10뽑기 · ${batchPrice} G`,
    );
    setText(buy.querySelector<HTMLElement>('[data-price]')!, unlocked ? `${price}G` : '잠금');
    setText(
      buyBatch.querySelector<HTMLElement>('[data-price]')!,
      unlocked ? `${batchPrice}G` : '잠금',
    );
    setDisabled(buy, !unlocked || state.gold < price || paused);
    setDisabled(buyBatch, !unlocked || state.gold < batchPrice || paused);

    const level = state.mageDamageLevel + state.mageSkillLevel;
    const upgradePrice = mageUpgradeCost(level);
    setText(
      upgrade.querySelector<HTMLElement>('[data-action-text]')!,
      `마법사 강화 Lv${level} · ${upgradePrice} G`,
    );
    setText(upgrade.querySelector<HTMLElement>('[data-price]')!, `${upgradePrice}G`);
    // 강화·변신 버튼의 툴팁은 battleInfo가 강화 미리보기로 쓴다.
    setDisabled(upgrade, !unlocked || state.gold < upgradePrice || paused);

    const { owned, total } = elementalSetProgress(state);
    setText(
      transform.querySelector<HTMLElement>('[data-action-text]')!,
      `엘리멘털 변신 · ${owned}/${total}`,
    );
    setText(transform.querySelector<HTMLElement>('[data-price]')!, `${owned}/${total}`);
    setDisabled(transform, !canTransformElemental(state) || paused);

    text('[data-mages]', `${state.mageCount + state.hybridMages.length}`);
    text('[data-elementals]', `${state.elementalMages.length}`);
    text('[data-mage-roster]', rosterText(state));
    text('[data-mage-damage]', String(totalBasicDamage(state)));
    select('.mage-panel').classList.toggle('is-elite', state.elementalMages.length > 0);
  }, 100);
}
