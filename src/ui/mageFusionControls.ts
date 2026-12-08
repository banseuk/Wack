import { HYBRIDS, HYBRID_IDS, type HybridKind } from '../data/mageFusion';
import { ELEMENTS, ELEMENT_IDS, type Element } from '../data/units';
import type { GameWorld } from '../game/core/GameWorld';
import type { GameState } from '../game/state/GameState';
import { hybridStar, mergeableStar, type MageFusionRequest } from '../game/systems/mageFusion';
import { mageUnlocked } from '../game/systems/unlocks';
import { setDisabled, setText } from './domWrite';

type Choice =
  | { type: 'star'; element: Element; star: number }
  | { type: 'hybrid'; kind: HybridKind; star: number };
const choices: Choice[] = [
  ...ELEMENT_IDS.flatMap((element) =>
    [1, 2].map((star) => ({ type: 'star' as const, element, star })),
  ),
  ...HYBRID_IDS.flatMap((kind) => [1, 2].map((star) => ({ type: 'hybrid' as const, kind, star }))),
];
const label = (choice: Choice): string =>
  choice.type === 'star' ? ELEMENTS[choice.element].name : HYBRIDS[choice.kind].name;
const request = (choice: Choice): MageFusionRequest =>
  choice.type === 'star'
    ? { type: 'star', element: choice.element }
    : { type: 'hybrid', kind: choice.kind };
const count = (state: GameState, choice: Choice): number =>
  choice.type === 'star'
    ? state.mages.filter(
        (mage) => mage.element === choice.element && (mage.star ?? 1) === choice.star,
      ).length
    : state.hybridMages.filter((mage) => mage.kind === choice.kind && mage.star === choice.star)
        .length;
const readyStar = (state: GameState, choice: Choice): number | null =>
  choice.type === 'star' ? mergeableStar(state, choice.element) : hybridStar(state, choice.kind);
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
function image(choice: Choice): string {
  const [column, row] = portrait[choice.type === 'star' ? choice.element : choice.kind]!;
  return `<span class="fusion-portrait" style="background-position:${column * 25}% ${(row * 100) / 3}%" aria-hidden="true"></span>`;
}

export function connectMageFusionControls(root: HTMLElement, world: GameWorld): void {
  const toggle = root.querySelector<HTMLButtonElement>('[data-mage-fusion-toggle]')!;
  const backdrop = root.querySelector<HTMLElement>('[data-mage-fusion-backdrop]')!;
  const panel = root.querySelector<HTMLElement>('[data-mage-fusion]')!;
  const slotList = panel.querySelector<HTMLElement>('[data-fusion-slots]')!;
  const cardList = panel.querySelector<HTMLElement>('[data-fusion-cards]')!;
  const preview = panel.querySelector<HTMLElement>('[data-fusion-preview]')!;
  const submit = panel.querySelector<HTMLButtonElement>('[data-fusion-submit]')!;
  const submitAll = panel.querySelector<HTMLButtonElement>('[data-fusion-all]')!;
  const result = panel.querySelector<HTMLElement>('[data-fusion-result]')!;
  let selected: Choice | null = null;
  let signature = '';

  function close(): void {
    backdrop.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    selected = null;
    result.textContent = '';
    signature = '';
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
    const paused = state.phase === 'paused';
    const ready = choices.filter((choice) => readyStar(state, choice) === choice.star);
    if (selected && !ready.includes(selected)) selected = null;
    slotList.replaceChildren();
    const slot = document.createElement('button');
    slot.type = 'button';
    slot.className = `fusion-slot${selected ? ' is-selected' : ''}`;
    slot.innerHTML = selected
      ? `${image(selected)}<strong>${label(selected)} ★${selected.star}</strong><span>선택 해제 ✕</span>`
      : '<strong>마법사 선택</strong><span>밝은 초상화를 누르세요</span>';
    slot.disabled = !selected;
    slot.addEventListener('click', () => {
      selected = null;
      render();
    });
    slotList.append(slot);
    cardList.replaceChildren();
    for (const choice of choices) {
      const owned = count(state, choice);
      const available = readyStar(state, choice) === choice.star;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `fusion-card${available ? ' is-ready' : ' is-unavailable'}${selected === choice ? ' is-selected' : ''}`;
      card.type = 'button';
      card.disabled = !available || paused;
      card.setAttribute(
        'aria-label',
        `${label(choice)} ★${choice.star} 보유 ${owned}명${available ? ' · 합성 가능' : ' · 합성 불가'}`,
      );
      card.innerHTML = `${image(choice)}<strong>${label(choice)}</strong><span>★${choice.star} · ${owned}명</span>`;
      card.addEventListener('click', () => {
        selected = selected === choice ? null : choice;
        result.textContent = '';
        render();
      });
      cardList.append(card);
    }
    preview.textContent = selected
      ? `${label(selected)} ★${selected.star} 3명 → ★${selected.star + 1} 1명 · 비용 없음`
      : `합성 가능 ${ready.length}종 · 같은 속성·같은 ★ 3명 필요`;
    setDisabled(submit, !selected || paused);
    setDisabled(submitAll, ready.length === 0 || paused);
  }

  submit.addEventListener('click', () => {
    if (!selected || readyStar(world.state, selected) !== selected.star) return;
    const message = `${label(selected)} ★${selected.star + 1} 합성 완료!`;
    if (!world.fuseMages(request(selected))) return;
    selected = null;
    result.textContent = message;
    render();
  });
  submitAll.addEventListener('click', () => {
    let fused = 0;
    while (true) {
      const choice = choices.find((item) => readyStar(world.state, item) === item.star);
      if (!choice || !world.fuseMages(request(choice))) break;
      fused += 1;
    }
    selected = null;
    result.textContent = `${fused}회 일괄 합성 완료!`;
    render();
  });

  world.subscribe((state) => {
    const unlocked = mageUnlocked(state);
    const ready = choices.filter((choice) => readyStar(state, choice) === choice.star).length;
    setText(
      toggle.querySelector<HTMLElement>('[data-action-text]')!,
      `마법사 합성 · 가능 ${ready}`,
    );
    setText(toggle.querySelector<HTMLElement>('[data-price]')!, unlocked ? `${ready}` : '잠금');
    setDisabled(toggle, !unlocked);
    if (!unlocked && !backdrop.hidden) close();
    const next = `${state.phase}:${state.mages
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
