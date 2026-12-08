import { HYBRIDS, HYBRID_IDS, mageStarPower, type HybridKind } from '../data/mageFusion';
import { BALANCE } from '../data/balance';
import { ELEMENTS, ELEMENT_IDS, type Element } from '../data/units';
import type { GameWorld } from '../game/core/GameWorld';
import type { GameState } from '../game/state/GameState';
import { mageUnlocked } from '../game/systems/unlocks';
import { setDisabled, setText } from './domWrite';

type MageChoice = { type: 'star'; id: Element } | { type: 'hybrid'; id: HybridKind };
const choices: MageChoice[] = [
  ...ELEMENT_IDS.map((id) => ({ type: 'star' as const, id })),
  ...HYBRID_IDS.map((id) => ({ type: 'hybrid' as const, id })),
];
const portrait: Record<string, [number, number]> = {
  water: [0, 0],
  fire: [2, 0],
  steam: [4, 0],
  ice: [1, 1],
  earth: [3, 1],
  lightning: [0, 2],
  frostbolt: [4, 2],
  thunderstorm: [1, 3],
  magma: [3, 3],
};
const label = (choice: MageChoice): string =>
  choice.type === 'star' ? ELEMENTS[choice.id].name : HYBRIDS[choice.id].name;
function image(choice: MageChoice): string {
  const [column, row] = portrait[choice.id]!;
  return `<span class="fusion-portrait" style="background-position:${column * 25}% ${(row * 100) / 3}%" aria-hidden="true"></span>`;
}
function counts(state: GameState, choice: MageChoice): number[] {
  return [1, 2, 3].map((star) =>
    choice.type === 'star'
      ? state.mages.filter((mage) => mage.element === choice.id && (mage.star ?? 1) === star).length
      : state.hybridMages.filter((mage) => mage.kind === choice.id && mage.star === star).length,
  );
}
function attack(state: GameState, choice: MageChoice, star: number): number {
  const base = BALANCE.mage.damage * (1 + state.mageDamageLevel * BALANCE.mage.damageUpgradeGrowth);
  const multiplier = choice.type === 'hybrid' ? HYBRIDS[choice.id].attackMultiplier : 1;
  return Math.round(base * multiplier * mageStarPower(star) * 10) / 10;
}

export function connectMageFusionControls(root: HTMLElement, world: GameWorld): void {
  const toggle = root.querySelector<HTMLButtonElement>('[data-mage-fusion-toggle]')!;
  const backdrop = root.querySelector<HTMLElement>('[data-mage-fusion-backdrop]')!;
  const panel = root.querySelector<HTMLElement>('[data-mage-fusion]')!;
  const cardList = panel.querySelector<HTMLElement>('[data-fusion-cards]')!;
  let signature = '';
  function close(): void {
    backdrop.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  }
  toggle.addEventListener('click', () => {
    if (backdrop.hidden) {
      backdrop.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      render();
    } else close();
  });
  panel.querySelector('[data-fusion-close]')!.addEventListener('click', close);
  backdrop.addEventListener('pointerdown', (event) => {
    if (event.target === backdrop) close();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !backdrop.hidden) close();
  });
  function render(): void {
    if (backdrop.hidden) return;
    const state = world.state;
    cardList.replaceChildren();
    for (const choice of choices) {
      const stars = counts(state, choice);
      const card = document.createElement('article');
      card.className = 'fusion-card';
      card.setAttribute('aria-label', `${label(choice)} 마법사 보유 현황`);
      const spec = choice.type === 'hybrid' ? HYBRIDS[choice.id] : ELEMENTS[choice.id];
      card.innerHTML = `<div class="fusion-card-portrait">${image(choice)}<strong>${label(choice)}</strong><b>★</b></div><div class="fusion-card-info"><div class="fusion-stars"><span>★1 <b>${stars[0]}</b></span><span>★2 <b>${stars[1]}</b></span><span>★3 <b>${stars[2]}</b></span></div><div class="fusion-stat"><span>공격력</span><b>★1 ${attack(state, choice, 1)} · ★2 ${attack(state, choice, 2)} · ★3 ${attack(state, choice, 3)}</b></div><div class="fusion-skill"><span>스킬</span><b>${spec.skill}</b></div></div>`;
      cardList.append(card);
    }
  }
  world.subscribe((state) => {
    const unlocked = mageUnlocked(state);
    setText(toggle.querySelector<HTMLElement>('[data-action-text]')!, '마법사 정보');
    setText(toggle.querySelector<HTMLElement>('[data-price]')!, unlocked ? '보기' : '잠금');
    setDisabled(toggle, !unlocked);
    if (!unlocked && !backdrop.hidden) close();
    const next = `${state.mageDamageLevel}:${state.mages
      .map((mage) => `${mage.element}${mage.star ?? 1}`)
      .sort()
      .join(',')}:${state.hybridMages
      .map((mage) => `${mage.kind}${mage.star}`)
      .sort()
      .join(',')}`;
    if (next !== signature) {
      signature = next;
      render();
    }
  }, 100);
}
