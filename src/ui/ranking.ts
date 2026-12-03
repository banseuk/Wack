import type { GameWorld } from '../game/core/GameWorld';
import { normalizeName, PROFILE_KEY, readName, validName } from '../ranking/profile';
import { createRankingService } from '../ranking/service';
import './ranking.css';

export function connectRanking(root: HTMLElement, world: GameWorld): void {
  const panel = document.createElement('div');
  panel.className = 'ranking-panel';
  panel.hidden = true;
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'false');
  panel.setAttribute('aria-label', '웨이브 랭킹');
  panel.innerHTML = `<div class="ranking-header"><strong>🏆 웨이브 랭킹</strong><button type="button" data-ranking-close aria-label="랭킹 닫기">×</button></div>
    <p class="ranking-player"><span data-player></span> · <span data-place>순위 대기</span> · 최고 <span data-best>0</span>웨이브</p>
    <p data-ranking-status role="status">전체 랭킹 서버 미연결</p><ol aria-label="웨이브 랭킹"></ol>`;
  root.querySelector('.game-card')!.append(panel);
  const open = root.querySelector<HTMLButtonElement>('[data-ranking-open]')!;
  const close = panel.querySelector<HTMLButtonElement>('[data-ranking-close]')!;
  const setOpen = (visible: boolean) => {
    panel.hidden = !visible;
    open.setAttribute('aria-expanded', String(visible));
  };
  open.addEventListener('click', () => setOpen(true));
  close.addEventListener('click', () => setOpen(false));
  panel.addEventListener('click', (event) => {
    if (event.target === panel) setOpen(false);
  });
  const status = panel.querySelector<HTMLElement>('[data-ranking-status]')!;
  const list = panel.querySelector('ol')!;
  let name = readName();
  let best = Math.max(world.state.highestClearedWave, world.state.clearedWave);
  let sent = -1;
  let ready = false;
  let sending = false;
  let loading = false;
  let refreshAgain = false;
  let connected = false;
  let retryAt = 0;
  let service: ReturnType<typeof createRankingService> = null;
  try {
    service = createRankingService();
  } catch {
    status.textContent = '랭킹 서버 설정을 확인해 주세요.';
  }
  const renderPlayer = () => {
    panel.querySelector('[data-player]')!.textContent = name || '이름 등록 필요';
    panel.querySelector('[data-best]')!.textContent = String(best);
  };
  const refresh = async () => {
    if (!service || !ready) return;
    if (loading) {
      refreshAgain = true;
      return;
    }
    loading = true;
    try {
      const rows = await service.list();
      const mine = rows.find((row) => row.player_id === service!.playerId);
      panel.querySelector('[data-place]')!.textContent = mine ? `${mine.place}위` : '순위 대기';
      list.replaceChildren();
      for (const row of rows) {
        const item = document.createElement('li');
        item.textContent = `${row.place}위 · ${row.display_name} · ${row.highest_wave}웨이브`;
        if (row.player_id === service.playerId) item.setAttribute('aria-current', 'true');
        list.append(item);
      }
      status.textContent = rows.length
        ? connected
          ? '실시간 순위 · 동점 공동 순위 · 상위 20명과 내 기록'
          : '순위 연결 복구 중 · 15초마다 갱신'
        : '아직 등록된 기록이 없습니다.';
    } catch {
      status.textContent = '순위를 불러오지 못했습니다. 자동으로 다시 연결합니다.';
    } finally {
      loading = false;
      if (refreshAgain) {
        refreshAgain = false;
        void refresh();
      }
    }
  };
  const sync = async () => {
    if (!service || !ready || !name || sending || best <= sent || Date.now() < retryAt) return;
    sending = true;
    const wave = best;
    try {
      await service.submit(name, wave);
      sent = wave;
      await refresh();
    } catch {
      retryAt = Date.now() + 15_000;
      status.textContent = '기록 전송 대기 중 · 연결 복구 후 재시도합니다.';
    } finally {
      sending = false;
    }
  };
  let connecting = false;
  const connect = async () => {
    if (!service || !name || ready || connecting) return;
    connecting = true;
    try {
      await service.connect();
      ready = true;
      service.subscribe(
        () => void refresh(),
        (value) => {
          connected = value;
        },
      );
      await sync();
    } catch {
      status.textContent = '랭킹 연결 실패 · 잠시 후 자동 재시도합니다.';
    } finally {
      connecting = false;
    }
  };
  if (!name) {
    if (world.state.phase === 'idle') world.togglePause();
    const dialog = document.createElement('dialog');
    dialog.className = 'registration';
    dialog.innerHTML = `<form><h2>수호자의 이름을 등록하세요</h2>
      <p>랭킹에 공개할 닉네임을 입력하세요. 실명은 필요하지 않습니다.</p>
      <label for="player-name">플레이어 이름</label><input id="player-name" autocomplete="nickname" required minlength="2" maxlength="16">
      <p data-name-error role="status">2~16자 · 글자, 숫자, 공백, 밑줄, 하이픈</p><button type="submit">등록하고 시작</button></form>`;
    root.append(dialog);
    const input = dialog.querySelector('input')!;
    dialog.addEventListener('cancel', (event) => event.preventDefault());
    dialog.querySelector('form')!.addEventListener('submit', (event) => {
      event.preventDefault();
      const proposed = normalizeName(input.value);
      if (!validName(proposed)) {
        dialog.querySelector('[data-name-error]')!.textContent = '이름 형식을 확인해 주세요.';
        return;
      }
      name = proposed;
      try {
        localStorage.setItem(PROFILE_KEY, name);
      } catch {
        status.textContent = '이름 저장 불가 · 다음 접속 때 다시 등록해야 합니다.';
      }
      renderPlayer();
      dialog.close();
      dialog.remove();
      if (world.state.phase === 'paused') world.togglePause();
      void connect();
    });
    dialog.showModal();
  }
  world.subscribe((state) => {
    best = Math.max(best, state.highestClearedWave);
    renderPlayer();
    void sync();
  }, 1000);
  // 연결 실패 시 기록 전송을 매 프레임 재시도하지 않는다.
  setInterval(() => {
    void connect();
    void sync();
    void refresh();
  }, 15_000);
  void connect();
}
