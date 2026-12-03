import { setAttr, setHtml, setText } from './domWrite';
import type { GameWorld } from '../game/core/GameWorld';
import { growthPreview, wavePreviewMarkup } from '../game/systems/previews';

export function connectBattleInfo(root: HTMLElement, world: GameWorld): void {
  const section = document.createElement('section');
  section.className = 'battle-info';
  section.setAttribute('aria-label', '전투 준비와 결과');
  section.innerHTML = `<details open><summary>웨이브 정보</summary><div data-wave-preview></div></details>
    <details><summary>강화 효과 미리보기</summary><div data-growth-preview></div><p>수치는 다음 1회 강화 기준입니다. 실제 피해는 적의 위치·명중·공격 대상 수에 따라 달라집니다.</p></details>
    <details open><summary>최근 전투 결과</summary><p data-battle-result>웨이브를 완료하면 결과가 표시됩니다.</p></details>
    <p data-save-status role="status"></p>`;
  // 가로 모바일에서는 전장 카드 내부의 하단 도크로 배치해 전장과
  // 최근 결과/실제 피해 정보를 같은 화면 안에서 함께 보여 준다.
  root.querySelector('.game-card')!.append(section);
  const write = (selector: string, value: string) => {
    const node = section.querySelector<HTMLElement>(selector)!;
    setText(node, value);
  };
  const preview = section.querySelector('[data-growth-preview]')!;
  const fields = [
    'archer',
    'promotion',
    'storm',
    'mage',
    'elemental',
    'castle',
    'regen',
    'damage',
    'defense',
  ];
  for (const field of fields) {
    const p = document.createElement('p');
    p.dataset.preview = field;
    preview.append(p);
  }
  world.subscribe((state) => {
    write('[data-save-status]', state.saveStatus ?? '');
    setHtml(
      section.querySelector<HTMLElement>('[data-wave-preview]')!,
      wavePreviewMarkup(state.activeWave ?? state.clearedWave + 1),
    );
    const growth = growthPreview(state);
    for (const field of fields) write(`[data-preview="${field}"]`, growth[field]!);
    for (const [selector, field] of [
      ['[data-upgrade]', 'archer'],
      ['[data-speed-upgrade]', 'archer'],
      ['[data-knockback-upgrade]', 'knockback'],
      ['[data-archer-promote]', 'promotion'],
      ['[data-archer-storm]', 'storm'],
      ['[data-castle-upgrade]', 'castle'],
      ['[data-mage-upgrade]', 'mage'],
      ['[data-elemental-transform]', 'elemental'],
      ['[data-guardian-regen]', 'regen'],
      ['[data-guardian-damage]', 'damage'],
      ['[data-guardian-defense]', 'defense'],
    ] as const) {
      setAttr(root.querySelector<HTMLElement>(selector)!, 'title', growth[field]!);
    }
    const report = state.lastBattleReport;
    if (!report) return;
    const damage = report.damage;
    write(
      '[data-battle-result]',
      `${report.wave} 웨이브 ${report.outcome === 'victory' ? '승리' : '패배'} · 게임 시간 ${(report.durationMs / 1000).toFixed(1)}초 · 처치 ${report.kills} · 성 도달 ${report.leaked} · 획득 ${report.earnedGold}G (구매 지출 제외) · 성 잔여 체력 ${Math.ceil(report.castleHealth)} · 기사 ${report.guardianFell ? '쓰러짐' : '퇴장 없음'}\n실제 피해: 궁수 ${Math.round(damage.archer)} / 마법사 ${Math.round(damage.mage)} / 엘리멘털 ${Math.round(damage.elemental)} / 기사 ${Math.round(damage.guardian)} / 석궁 ${Math.round(damage.castle)}${report.outcome === 'defeat' ? '\n성 도달이 많으면 공격·전선 유지, 보스 피해가 크면 성 방어 강화를 검토하세요.' : ''}`,
    );
  }, 100);
}
