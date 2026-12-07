import { HYBRIDS, MAGE_STAR } from '../data/mageFusion';
import { ELEMENTS } from '../data/units';
import type { GameWorld } from '../game/core/GameWorld';
import type { GameState } from '../game/state/GameState';
import {
  FUSION_OPTIONS,
  canFuseMages,
  hybridStar,
  mergeableStar,
  type MageFusionRequest,
} from '../game/systems/mageFusion';
import { mageUnlocked } from '../game/systems/unlocks';
import { setDisabled, setText } from './domWrite';

function label(request: MageFusionRequest): string {
  if (request.type === 'star') return `${ELEMENTS[request.element].name} ★ 합성`;
  const spec = HYBRIDS[request.kind];
  return `${spec.name} (${spec.recipe.map((e) => ELEMENTS[e].name).join('+')})`;
}

function detail(state: GameState, request: MageFusionRequest): string {
  if (request.type === 'star') {
    const star = mergeableStar(state, request.element);
    return star
      ? `★${star}×${MAGE_STAR.mergeCount} → ★${star + 1}`
      : `같은 ★ ${MAGE_STAR.mergeCount}명 필요`;
  }
  const star = hybridStar(state, request.kind);
  return star ? `★${star} 1명씩 → ★${star}` : '같은 ★ 1명씩 필요';
}

/** 합성 버튼으로 여닫는 목록. 같은 속성 ★ 합성 5종과 조합 마법사 4종을 1회씩 실행한다. */
export function connectMageFusionControls(root: HTMLElement, world: GameWorld): void {
  const toggle = root.querySelector<HTMLButtonElement>('[data-mage-fusion-toggle]')!;
  const panel = root.querySelector<HTMLElement>('[data-mage-fusion]')!;
  const buttons = FUSION_OPTIONS.map((request) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = request.type === 'hybrid' ? 'fusion-option is-hybrid' : 'fusion-option';
    button.dataset.fusion = request.type === 'star' ? request.element : request.kind;
    button.innerHTML = `<b>${label(request)}</b><span data-fusion-detail></span>`;
    button.addEventListener('click', () => world.fuseMages(request));
    panel.append(button);
    return { button, request, detail: button.querySelector<HTMLElement>('[data-fusion-detail]')! };
  });
  toggle.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    toggle.setAttribute('aria-expanded', String(!panel.hidden));
  });

  world.subscribe((state) => {
    const unlocked = mageUnlocked(state);
    const paused = state.phase === 'paused';
    const ready = buttons.filter(({ request }) => canFuseMages(state, request)).length;
    setText(
      toggle.querySelector<HTMLElement>('[data-action-text]')!,
      `마법사 합성 · 가능 ${ready}`,
    );
    setText(toggle.querySelector<HTMLElement>('[data-price]')!, unlocked ? `${ready}` : '잠금');
    setDisabled(toggle, !unlocked);
    if (panel.hidden) return;
    for (const { button, request, detail: node } of buttons) {
      setText(node, detail(state, request));
      setDisabled(button, paused || !canFuseMages(state, request));
    }
  }, 100);
}
