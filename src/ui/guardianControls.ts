import { setDisabled, setText } from './domWrite';
import { BALANCE } from '../data/balance';
import { PROGRESSION, type GuardianUpgrade } from '../data/progression';
import type { GameWorld } from '../game/core/GameWorld';
import {
  guardianLevel,
  guardianLevelMaxed,
  guardianUpgradeCost,
} from '../game/systems/guardianGrowth';
import { guardianUnlocked } from '../game/systems/unlocks';

export function connectGuardianControls(root: HTMLElement, world: GameWorld): void {
  const recruit = root.querySelector<HTMLButtonElement>('[data-recruit]')!;
  const labels = { regen: '자동회복', damage: '공격력', defense: '방어력' };
  const kinds: GuardianUpgrade[] = ['regen', 'damage', 'defense'];
  for (const kind of kinds) {
    root
      .querySelector<HTMLButtonElement>(`[data-guardian-${kind}]`)!
      .addEventListener('click', () => world.upgradeGuardian(kind));
  }
  world.subscribe((state) => {
    setText(
      recruit.querySelector<HTMLElement>('[data-action-text]')!,
      state.guardianSummoned
        ? state.guardianHealth <= 0 && state.activeWave !== null
          ? '기사 퇴장 · 종료 후 부활'
          : '기사 뽑기 소진 · 1/1'
        : guardianUnlocked(state)
          ? `기사 1회 뽑기 · ${BALANCE.guardian.recruitCost} G`
          : `기사 잠금 · ${PROGRESSION.guardianWave}웨이브 클리어`,
    );
    setText(
      recruit.querySelector<HTMLElement>('[data-price]')!,
      state.guardianSummoned ? '1/1' : `${BALANCE.guardian.recruitCost}G`,
    );
    setDisabled(
      recruit,
      state.guardianSummoned ||
        !guardianUnlocked(state) ||
        state.gold < BALANCE.guardian.recruitCost ||
        state.phase === 'paused',
    );
    for (const kind of kinds) {
      const button = root.querySelector<HTMLButtonElement>(`[data-guardian-${kind}]`)!;
      // 내부 레벨 0이 사양의 Lv.1이다.
      const level = guardianLevel(state, kind) + 1;
      const maxed = guardianLevelMaxed(state, kind);
      const cost = guardianUpgradeCost(state, kind);
      setText(
        button.querySelector<HTMLElement>('[data-action-text]')!,
        `${labels[kind]} Lv${level}/${PROGRESSION.guardianMaxLevels[kind] + 1} · ${maxed ? '최대' : cost + ' G'}`,
      );
      setText(button.querySelector<HTMLElement>('[data-price]')!, maxed ? 'MAX' : `${cost}G`);
      setDisabled(
        button,
        !state.guardianSummoned || state.phase === 'paused' || maxed || state.gold < cost,
      );
    }
  }, 100);
}
