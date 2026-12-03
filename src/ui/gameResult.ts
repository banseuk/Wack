import type { GameWorld } from '../game/core/GameWorld';
import { isFinished } from '../game/systems/castle';
import { PROGRESS_KEY, BACKUP_KEY } from '../game/state/progressSave';
import { GUARDIAN_SAVE_KEY } from '../game/state/guardianSave';
import { PROFILE_KEY, readName } from '../ranking/profile';
import { setText } from './domWrite';
import './game-result.css';

/** 문서 재시작으로 Phaser·이벤트·오디오·모든 런타임 타이머를 함께 폐기한다. */
export function connectGameResult(
  root: HTMLElement,
  world: GameWorld,
  stopSaving: () => void,
): void {
  const dialog = document.createElement('dialog');
  dialog.className = 'game-result';
  dialog.setAttribute('aria-labelledby', 'game-result-title');
  dialog.innerHTML =
    '<div class="result-crest" aria-hidden="true">⚔</div><p class="result-caption">왕국의 수호자</p><h2 id="game-result-title"></h2><p data-result-name></p><p data-result-wave></p><button type="button" data-restart>재시작</button><p data-restart-error role="status"></p>';
  root.append(dialog);
  dialog.addEventListener('cancel', (event) => event.preventDefault());
  dialog.querySelector('[data-restart]')!.addEventListener('click', () => {
    stopSaving();
    try {
      for (const key of [PROGRESS_KEY, BACKUP_KEY, GUARDIAN_SAVE_KEY, PROFILE_KEY])
        localStorage.removeItem(key);
      window.location.reload();
    } catch {
      setText(
        dialog.querySelector('[data-restart-error]')!,
        '저장 데이터를 지우지 못했습니다. 브라우저 저장 권한을 확인한 뒤 다시 시도하세요.',
      );
    }
  });
  world.subscribe((state) => {
    if (!isFinished(state)) return;
    setText(
      dialog.querySelector('h2')!,
      state.phase === 'victory' ? '승리하였습니다' : '패배하였습니다',
    );
    setText(dialog.querySelector('[data-result-name]')!, '플레이어 이름 : ' + readName());
    setText(
      dialog.querySelector('[data-result-wave]')!,
      '최종 클리어 웨이브 : ' + state.clearedWave,
    );
    dialog.dataset.outcome = state.phase;
    if (!dialog.open) dialog.showModal();
  }, 100);
}
