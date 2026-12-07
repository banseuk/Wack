import { BALANCE } from '../data/balance';
import { PROGRESSION } from '../data/progression';
import { actionIcon } from './actionIcons';

const fieldHud = `
  <div class="field-hud" aria-label="성 상태">
    <div class="hud-chip hud-castle"><span>♥</span><button class="ranking-button" data-ranking-open type="button" aria-haspopup="dialog" aria-expanded="false">🏆</button><b>성 Lv<span data-castle-level></span></b><span data-hp></span><span data-castle-defense></span><div class="health-track"><i data-hp-bar></i></div><div class="crossbow-track" title="자동 석궁 충전"><i data-crossbow-bar></i></div></div>
    <div class="hud-chip hud-gold"><span>◆</span><b data-gold></b></div>
    <div class="hud-chip hud-wave"><span>⚑</span><b>최고 Wave <span data-wave></span></b><small data-current-wave>현재 Wave 1</small></div>
    <div class="hud-chip hud-phase" data-phase></div>
  </div>
  <div class="field-tools"><button class="hud-button" data-sound aria-label="소리 끄기">♪ <span>소리 켜짐</span></button><button class="hud-button" data-speed aria-pressed="false"><b data-speed-value>X1</b> <span>배속</span></button></div>
  <div class="boss-hud" data-boss-hud hidden><div class="boss-hud-line"><b data-boss-name>보스</b><span data-boss-hp></span></div><div class="health-track"><i data-boss-bar></i></div><div class="boss-skill-label" data-boss-skill>다음 성 공격 준비 중</div><div class="boss-skill-track"><i data-boss-skill-bar></i></div></div>`;

const actionBar = `
  <nav class="action-bar" aria-label="뽑기와 강화">
    <div class="action-group archer-actions" role="group" aria-label="궁수"><small>➶ 궁수</small>
      <button class="icon-action archer-recruit" data-buy aria-label="궁수 뽑기">${actionIcon('bow')}<span class="action-label">증원</span><b class="plus-badge">+</b><span class="icon-price" data-buy-price></span></button>
      <button class="icon-action" data-upgrade aria-label="궁수 파워 강화">${actionIcon('fist')}<span class="action-label">파워</span><b class="icon-level" data-damage-level></b><span class="icon-price" data-upgrade-price></span></button>
      <button class="icon-action" data-speed-upgrade aria-label="궁수 속도 강화">${actionIcon('arrows')}<span class="action-label">공속</span><b class="icon-level" data-speed-level></b><span class="icon-price" data-speed-price></span></button>
      <button class="icon-action" data-knockback-upgrade aria-label="궁수 넉백 강화">${actionIcon('shield')}<span class="action-label">넉백</span><b class="icon-level" data-knockback-level></b><span class="icon-price" data-knockback-price></span></button>
      <button class="icon-action" data-archer-promote aria-label="궁수 레벨 강화">${actionIcon('promote')}<span class="action-label">승급</span><b class="icon-level" data-promote-badge></b><span class="icon-price">승급</span></button>
      <button class="icon-action storm-fusion" data-archer-storm aria-label="궁수 3차 합성">${actionIcon('storm')}<span class="action-label">3차</span><b class="icon-level" data-storm-badge></b><span class="icon-price" data-storm-price></span></button>
    </div>
    <div class="action-group mage-actions"><small>✦ 마법사</small><button class="icon-action" data-mage-buy>${actionIcon('staff')}<span class="action-label" data-action-text data-compact-label="뽑기"></span><span class="icon-price" data-price></span></button><button class="icon-action" data-mage-buy-batch>${actionIcon('staff')}<span class="action-label" data-action-text data-compact-label="10뽑"></span><span class="icon-price" data-price></span></button><button class="icon-action" data-mage-upgrade>${actionIcon('fist')}<span class="action-label" data-action-text data-compact-label="강화"></span><span class="icon-price" data-price></span></button><button class="icon-action" data-elemental-transform>${actionIcon('staff')}<span class="action-label" data-action-text data-compact-label="변신"></span><span class="icon-price" data-price></span></button><button class="icon-action" data-mage-fusion-toggle aria-expanded="false">${actionIcon('promote')}<span class="action-label" data-action-text data-compact-label="합성"></span><span class="icon-price" data-price></span></button><div class="mage-fusion-panel" data-mage-fusion hidden></div></div>
    <div class="action-group defense-actions"><small>♜ 방어</small><button class="icon-action" data-recruit>${actionIcon('shield')}<span class="action-label" data-action-text data-compact-label="기사"></span><span class="icon-price" data-price></span></button><button class="icon-action" data-guardian-regen>${actionIcon('arrows')}<span class="action-label" data-action-text data-compact-label="회복"></span><span class="icon-price" data-price></span></button><button class="icon-action" data-guardian-damage>${actionIcon('fist')}<span class="action-label" data-action-text data-compact-label="공격"></span><span class="icon-price" data-price></span></button><button class="icon-action" data-guardian-defense>${actionIcon('shield')}<span class="action-label" data-action-text data-compact-label="방어"></span><span class="icon-price" data-price></span></button><button class="icon-action" data-castle-upgrade>${actionIcon('shield')}<span class="action-label" data-action-text data-compact-label="성"></span><span class="icon-price" data-price></span></button></div>
  </nav>`;

export const INTERFACE_MARKUP = `
  <div class="orientation-overlay" data-orientation-overlay hidden role="status" aria-live="polite">
    <div class="orientation-card">
      <span class="orientation-icon" aria-hidden="true">↔</span>
      <strong>가로모드로 플레이해 주세요</strong>
      <small>기기를 가로로 돌리면 전장과 소환 버튼을 한눈에 볼 수 있습니다.</small>
    </div>
  </div>
  <main class="shell">
    <header class="topbar">
      <div class="brand"><span class="brand-crest">${actionIcon('shield')}</span><div><small>THE LAST KEEP</small><strong>성 키우기 rpg <em>·</em> 황혼의 전선</strong></div></div><div class="chapter-note"><span>왕국의 마지막 보루</span><small>DEFEND · GROW · CONQUER</small></div>
    </header>
    <section class="game-card" aria-label="전투 화면">
      <div class="outer-hud">${fieldHud}</div>
      <div class="canvas-wrap"><div id="game-canvas"></div><div class="field-vignette"></div><button class="battle-roster-toggle" data-roster-open type="button" aria-haspopup="dialog" aria-expanded="false">딜량</button><div class="battle-roster" data-battle-roster role="dialog" aria-modal="false" aria-label="현재 전장 캐릭터와 웨이브별 피해량"><div class="battle-roster-title"><span>전장 전투력</span><b data-roster-wave>웨이브 피해</b></div><div class="battle-roster-list"><article class="roster-card" data-roster-role="archer"><div class="roster-copy"><b>궁수 <span data-roster-count>3명</span></b><strong data-roster-damage>0 피해</strong></div></article><article class="roster-card" data-roster-role="mage" hidden><div class="roster-copy"><b>마법사 <span data-roster-count>0명</span></b><strong data-roster-damage>0 피해</strong></div></article><article class="roster-card" data-roster-role="elemental" hidden><div class="roster-copy"><b>엘리멘털 <span data-roster-count>0명</span></b><strong data-roster-damage>0 피해</strong></div></article><article class="roster-card" data-roster-role="guardian" hidden><div class="roster-copy"><b>기사 <span data-roster-count>0명</span></b><strong data-roster-damage>0 피해</strong></div></article></div></div></div>
      <div class="battle-footer"><div class="battle-status"><p role="status" data-message></p><div class="wave-progress"><span data-progress-label>다음 공격을 준비하세요</span><div class="progress-track"><i data-progress></i></div></div></div><button class="icon-button" data-retry data-short="재도전">이전 웨이브 재도전</button><button class="icon-button" data-auto data-auto-mode="advance" data-short="전진" aria-pressed="false">자동 전진 OFF</button><button class="icon-button" data-auto-repeat data-auto-mode="repeat" data-short="반복" aria-pressed="false">자동 반복 OFF</button><button class="primary" data-start>다음 웨이브 도전 <span>➜</span></button></div>
      ${actionBar}
    </section>
    <section class="section-title"><div><small>DEFENSE PARTY</small><h2>수비대 편성</h2></div><span>전장의 영웅들을 성장시키세요</span></section>
    <section class="controls" aria-label="수비대 정보">
      <article class="panel archer-panel"><div class="emblem-frame">${actionIcon('bow', 'unit-emblem')}</div><div class="unit-detail"><div class="panel-top"><span class="unit-mark">➶</span><span class="unit-type">RANGED · PHYSICAL</span></div><h3>궁수 부대 <span>ARCHER</span></h3><p>성벽을 지키는 정예 사수</p><details class="unit-help"><summary>승급 안내</summary><p>기본 궁수 10명을 모아 ★2로 승급합니다. ★2 5명·공속 MAX·골드로 ★3 폭풍 궁수를 3차 합성합니다. 인원 제한은 없습니다.</p></details><div class="unit-stat"><span>배치 <b data-archers></b>명</span><span>파워 <b data-damage></b></span><span>공속 <b data-attack-speed></b></span></div><div class="formation" data-formation></div><div class="storm-status" data-storm-status aria-live="polite"></div><div class="unit-gauge"><span data-promote-label>승급 준비</span><div class="health-track"><i data-formation-bar></i></div></div></div></article>
      <article class="panel mage-panel"><div class="emblem-frame">${actionIcon('staff', 'unit-emblem')}</div><div class="unit-detail"><div class="panel-top"><span class="unit-mark">✦</span><span class="unit-type">ELEMENTAL · AUTO</span></div><h3>속성 마법사 <span>MAGE</span></h3><p>다섯 원소를 다스리는 마법사</p><div class="unit-stat"><span>배치 <b data-mages></b>명</span><span>엘리멘털 <b data-elementals></b>명</span><span>총 기본 피해 <b data-mage-damage></b></span></div><div class="mage-roster" data-mage-roster></div><details class="unit-help"><summary>소환과 변신 안내</summary><p>웨이브 6 해금 · 5속성 각각 20%. 소환은 1000G부터 회당 +500G, 강화는 2500G부터입니다. 속성별 1명씩 모으면 엘리멘털로 변신할 수 있습니다.</p></details></div></article>
      <article class="panel guard-panel"><div class="emblem-frame">${actionIcon('shield', 'unit-emblem')}</div><div class="unit-detail"><div class="panel-top"><span class="unit-mark">♜</span><span class="unit-type">FRONTLINE · DEFENSE</span></div><h3>수호기사 <span>GUARDIAN</span></h3><p>최전선을 지키는 왕국의 방패</p><details class="unit-help"><summary>수호기사 안내</summary><p>${PROGRESSION.guardianWave}웨이브 클리어 후 ${BALANCE.guardian.recruitCost}G에 영구 1회 소환. 사거리는 전장의 20%이며 쓰러지면 웨이브 종료 후 부활합니다.</p></details><div class="unit-stat"><span>전선 체력 <b data-guardian></b></span><span>넉백 <b>24</b></span></div><div class="unit-gauge"><span>수호 의지</span><div class="health-track"><i data-guardian-bar></i></div></div></div></article>
    </section>
    <section class="tactics"><div><small>TACTICAL COMMAND</small><strong>궁수 공격 지시</strong></div><label>공격 모드<select data-mode><option value="nearest">가까운 적 우선</option><option value="zone">지정 범위 우선</option></select></label><label>우선 공격 구역<select data-zone><option value="front">성 앞쪽</option><option value="middle" selected>전장 중앙</option><option value="rear">몬스터 등장 쪽</option></select></label></section>
    <footer class="site-footer">기본 상태에서는 성이 무적입니다. 웨이브 실패 시 이전 웨이브로 돌아갑니다. <span>© THE LAST KEEP</span></footer>
  </main>`;
