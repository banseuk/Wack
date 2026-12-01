import { BALANCE } from '../data/balance';
import { elementalAttackDamage } from '../data/elemental';
import { ELEMENTS, ELEMENT_IDS } from '../data/units';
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
    return [
      `${ELEMENTS[id].name} ×${units.length} · 다음 스킬 ${timer > 0 ? Math.ceil(timer / 1000) + '초' : '대상 대기'}`,
    ];
  }).join(' / ');
  return roster || '마법사를 뽑아 배치하세요.';
}

/** 일반 마법사 평타 합 + 엘리멘털 평타 합(표시용 요약). */
function totalBasicDamage(state: GameState): number {
  const mage = BALANCE.mage.damage * (1 + state.mageDamageLevel * BALANCE.mage.damageUpgradeGrowth);
  const total =
    state.mages.length * mage +
    state.elementalMages.length * elementalAttackDamage(state.mageSkillLevel);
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
    buy.textContent = unlocked ? `랜덤 마법사 뽑기 · ${price} G` : '마법사 잠금 · 웨이브 6';
    buyBatch.textContent = `마법사 10뽑기 · ${batchPrice} G`;
    buy.disabled = !unlocked || state.gold < price || paused;
    buyBatch.disabled = !unlocked || state.gold < batchPrice || paused;

    const level = state.mageDamageLevel + state.mageSkillLevel;
    const upgradePrice = mageUpgradeCost(level);
    upgrade.textContent = `마법사 강화 Lv${level} · ${upgradePrice} G`;
    upgrade.title =
      '마법사 스킬 레벨 +1: 속성 스킬 피해·범위·얼음 둔화와 엘리멘털 평타·블랙홀 피해가 오릅니다.';
    upgrade.disabled = !unlocked || state.gold < upgradePrice || paused;

    const { owned, total } = elementalSetProgress(state);
    transform.textContent = `엘리멘털 변신 · ${owned}/${total}`;
    transform.title =
      '물·불·얼음·전기·땅 마법사를 1명씩 소모해 하늘의 엘리멘털 마법사 1명으로 변신합니다.';
    transform.disabled = !canTransformElemental(state) || paused;

    text('[data-mages]', `${state.mageCount}`);
    text('[data-elementals]', `${state.elementalMages.length}`);
    text('[data-mage-roster]', rosterText(state));
    text('[data-mage-damage]', String(totalBasicDamage(state)));
    select('.mage-panel').classList.toggle('is-elite', state.elementalMages.length > 0);
  }, 100);
}
