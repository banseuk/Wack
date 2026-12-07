import { HYBRIDS, HYBRID_IDS, MAGE_STAR } from '../data/mageFusion';
import { ELEMENTS, ELEMENT_IDS, type Element } from '../data/units';
import type { GameWorld } from '../game/core/GameWorld';
import type { GameState } from '../game/state/GameState';
import {
  canFuseMages,
  hybridStar,
  mergeableStar,
  type MageFusionRequest,
} from '../game/systems/mageFusion';
import { mageUnlocked } from '../game/systems/unlocks';
import { setDisabled, setText } from './domWrite';

type Choice = { element: Element; star: number };
const key = (choice: Choice): string => `${choice.element}-${choice.star}`;
const name = (choice: Choice): string => `${ELEMENTS[choice.element].name} ★${choice.star}`;
const image = (choice: Choice): string =>
  `<img src="/assets/heroes/generated/mage-${choice.element}-strip.png" alt="" />`;
const count = (state: GameState, choice: Choice): number =>
  state.mages.filter((mage) => mage.element === choice.element && (mage.star ?? 1) === choice.star)
    .length;

/** 두 슬롯에 재료를 고른다. ★ 합성의 세 번째 재료는 같은 보유 묶음에서 자동 사용한다. */
function recipe(slots: readonly Choice[]): MageFusionRequest | null {
  const [a, b] = slots;
  if (!a || !b || a.star !== b.star) return null;
  if (a.element === b.element)
    return a.star < MAGE_STAR.maxStar ? { type: 'star', element: a.element } : null;
  const kind = HYBRID_IDS.find((id) =>
    HYBRIDS[id].recipe.every((element) => element === a.element || element === b.element),
  );
  return kind ? { type: 'hybrid', kind } : null;
}

export function connectMageFusionControls(root: HTMLElement, world: GameWorld): void {
  const toggle = root.querySelector<HTMLButtonElement>('[data-mage-fusion-toggle]')!;
  const backdrop = root.querySelector<HTMLElement>('[data-mage-fusion-backdrop]')!;
  const panel = root.querySelector<HTMLElement>('[data-mage-fusion]')!;
  const slotList = panel.querySelector<HTMLElement>('[data-fusion-slots]')!;
  const cardList = panel.querySelector<HTMLElement>('[data-fusion-cards]')!;
  const preview = panel.querySelector<HTMLElement>('[data-fusion-preview]')!;
  const submit = panel.querySelector<HTMLButtonElement>('[data-fusion-submit]')!;
  const result = panel.querySelector<HTMLElement>('[data-fusion-result]')!;
  const slots: Choice[] = [];
  let signature = '';

  function close(): void {
    backdrop.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    slots.length = 0;
    result.textContent = '';
    result.classList.remove('is-success');
    signature = '';
  }
  toggle.addEventListener('click', () => {
    if (!backdrop.hidden) close();
    else {
      backdrop.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      render();
    }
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
    for (let i = slots.length - 1; i >= 0; i -= 1)
      if (
        slots.slice(0, i + 1).filter((slot) => key(slot) === key(slots[i]!)).length >
        count(state, slots[i]!)
      )
        slots.splice(i, 1);
    slotList.replaceChildren();
    for (let i = 0; i < 2; i += 1) {
      const choice = slots[i];
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = `fusion-slot${choice ? ' is-selected' : ''}`;
      slot.innerHTML = choice
        ? `${image(choice)}<strong>${name(choice)}</strong><span>선택 해제 ✕</span>`
        : `<strong>재료 ${i + 1}</strong><span>보관함에서 선택</span>`;
      if (choice)
        slot.addEventListener('click', () => {
          slots.splice(i, 1);
          result.textContent = '';
          render();
        });
      slotList.append(slot);
    }
    cardList.replaceChildren();
    for (const element of ELEMENT_IDS)
      for (let star = 1; star <= MAGE_STAR.maxStar; star += 1) {
        const choice = { element, star };
        const owned = count(state, choice);
        const used = slots.filter((slot) => key(slot) === key(choice)).length;
        const reason =
          used && (used >= owned || slots.length >= 2)
            ? ''
            : !owned
              ? '보유 마법사가 없습니다'
              : used >= owned
                ? '남은 수량이 없습니다'
                : slots.length >= 2
                  ? '합성 슬롯이 가득 찼습니다'
                  : '';
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `fusion-card${used ? ' is-selected' : ''}`;
        card.title = reason || `${name(choice)} 선택`;
        card.setAttribute(
          'aria-label',
          `${name(choice)} 보유 ${owned}명${reason ? ` · ${reason}` : ''}`,
        );
        card.innerHTML = `${image(choice)}<strong>${ELEMENTS[element].name}</strong><span>★${star} · ${owned}명${used ? ` · 선택 ${used}` : ''}</span>${reason ? `<small>${reason}</small>` : ''}`;
        card.disabled = Boolean(reason);
        card.addEventListener('click', () => {
          if (slots.length >= 2 || used >= owned) {
            slots.splice(
              slots.findIndex((slot) => key(slot) === key(choice)),
              1,
            );
          } else slots.push(choice);
          result.textContent = '';
          render();
        });
        cardList.append(card);
      }
    for (const hybrid of state.hybridMages) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'fusion-card';
      card.disabled = true;
      card.innerHTML = `<strong>${HYBRIDS[hybrid.kind].name}</strong><span>★${hybrid.star}</span><small>조합 마법사는 재료로 사용할 수 없습니다</small>`;
      cardList.append(card);
    }
    const request = recipe(slots);
    const [a, b] = slots;
    let message = a
      ? b
        ? '합성할 수 없는 조합입니다. 같은 등급의 재료를 선택하세요.'
        : '두 번째 재료를 선택하세요.'
      : '보관함에서 재료를 선택하세요.';
    if (request && a) {
      message =
        request.type === 'star'
          ? `${name(a)} 3명 → ${ELEMENTS[a.element].name} ★${a.star + 1} 1명 · 추가 재료 ${count(state, a)}/3 · 비용 없음`
          : `${name(a)} + ${name(b!)} → ${HYBRIDS[request.kind].name} ★${a.star} 1명 · 비용 없음`;
    }
    const selectedStage =
      request?.type === 'star'
        ? mergeableStar(state, request.element) === a?.star
        : request?.type === 'hybrid'
          ? hybridStar(state, request.kind) === a?.star
          : false;
    if (request && !selectedStage && a && b)
      message += ' · 해당 등급의 재료가 부족하거나 다른 등급이 먼저 합성됩니다.';
    preview.textContent = message;
    setDisabled(
      submit,
      !request ||
        !selectedStage ||
        !canFuseMages(state, request) ||
        state.phase === 'paused' ||
        (request.type === 'star' && count(state, a!) < MAGE_STAR.mergeCount),
    );
  }

  submit.addEventListener('click', () => {
    const request = recipe(slots);
    if (!request || !canFuseMages(world.state, request)) return;
    const first = slots[0]!;
    if (request.type === 'star' && mergeableStar(world.state, request.element) !== first.star)
      return;
    if (request.type === 'hybrid' && hybridStar(world.state, request.kind) !== first.star) return;
    const message =
      request.type === 'star'
        ? `${ELEMENTS[first.element].name} ★${first.star + 1} 합성 완료!`
        : `${HYBRIDS[request.kind].name} ★${first.star} 합성 완료!`;
    if (!world.fuseMages(request)) return;
    slots.length = 0;
    result.textContent = message;
    result.classList.add('is-success');
    window.setTimeout(() => result.classList.remove('is-success'), 2200);
    render();
  });

  world.subscribe((state) => {
    const unlocked = mageUnlocked(state);
    const ready =
      ELEMENT_IDS.filter((element) =>
        [1, 2].some((star) => count(state, { element, star }) >= MAGE_STAR.mergeCount),
      ).length + HYBRID_IDS.filter((kind) => canFuseMages(state, { type: 'hybrid', kind })).length;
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
      .join(',')}:${state.hybridMages.map((mage) => `${mage.kind}${mage.star}`).join(',')}`;
    if (next !== signature) {
      signature = next;
      render();
    }
  }, 100);
}
