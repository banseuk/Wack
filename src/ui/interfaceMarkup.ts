import { actionIcon } from './actionIcons';
import { pixelEmblem } from './pixelArt';

const fieldHud = `
  <div class="field-hud" aria-label="성 상태">
    <div class="hud-chip hud-castle"><span>♥</span><b>성 Lv<span data-castle-level></span></b><span data-hp></span><span data-castle-defense></span><div class="health-track"><i data-hp-bar></i></div><div class="crossbow-track" title="자동 석궁 충전"><i data-crossbow-bar></i></div></div>
    <div class="hud-chip hud-gold"><span>◆</span><b data-gold></b></div>
    <div class="hud-chip hud-wave"><span>⚑</span><b><span data-wave></span> 웨이브</b></div>
    <div class="hud-chip hud-phase" data-phase></div>
  </div>
  <div class="field-tools"><button class="hud-button" data-sound aria-label="소리 끄기">♪ <span>소리 켜짐</span></button><button class="hud-button" data-speed aria-pressed="false"><b data-speed-value>X1</b> <span>배속</span></button></div>
  <div class="boss-hud" data-boss-hud hidden><b data-boss-name>보스</b><span data-boss-hp></span><div class="health-track"><i data-boss-bar></i></div></div>`;

const actionBar = `
  <nav class="action-bar" aria-label="뽑기와 강화">
    <div class="action-group archer-actions" role="group" aria-label="궁수"><small>➶ 궁수</small>
      <button class="icon-action archer-recruit" data-buy aria-label="궁수 뽑기">${actionIcon('bow')}<b class="plus-badge">+</b><span class="icon-price" data-buy-price></span></button>
      <button class="icon-action" data-upgrade aria-label="궁수 파워 강화">${actionIcon('fist')}<b class="icon-level" data-damage-level></b><span class="icon-price" data-upgrade-price></span></button>
      <button class="icon-action" data-speed-upgrade aria-label="궁수 속도 강화">${actionIcon('arrows')}<b class="icon-level" data-speed-level></b><span class="icon-price" data-speed-price></span></button>
      <button class="icon-action" data-archer-promote aria-label="궁수 레벨 강화">${actionIcon('promote')}<b class="icon-level" data-promote-badge></b><span class="icon-price">승급</span></button>
    </div>
    <div class="action-group mage-actions"><small>✦ 마법사</small><button data-mage-buy></button><button data-mage-buy-batch></button><button data-mage-upgrade></button><button data-elemental-transform></button></div>
    <div class="action-group defense-actions"><small>♜ 방어</small><button data-recruit></button><button data-guardian-regen></button><button data-guardian-damage></button><button data-guardian-defense></button><button data-castle-upgrade></button></div>
  </nav>`;

export const INTERFACE_MARKUP = `
  <main class="shell">
    <header class="topbar">
      <div class="brand"><span class="brand-crest">♜</span><div><small>THE LAST KEEP</small><strong>성 방어 <em>·</em> 황혼의 전선</strong></div></div>
    </header>
    <section class="game-card" aria-label="전투 화면">
      <div class="outer-hud">${fieldHud}</div>
      <div class="canvas-wrap"><div id="game-canvas"></div><div class="field-vignette"></div></div>
      <div class="battle-footer"><div class="battle-status"><p role="status" data-message></p><div class="wave-progress"><span data-progress-label>다음 공격을 준비하세요</span><div class="progress-track"><i data-progress></i></div></div></div><button class="icon-button" data-auto aria-pressed="false">자동 도전 OFF</button><button class="primary" data-start>웨이브 시작 <span>➜</span></button></div>
      ${actionBar}
    </section>
    <section class="section-title"><div><small>DEFENSE PARTY</small><h2>수비대 편성</h2></div><span>전장의 영웅들을 성장시키세요</span></section>
    <section class="controls" aria-label="수비대 정보">
      <article class="panel archer-panel"><div class="emblem-frame">${pixelEmblem('bow')}</div><div class="unit-detail"><div class="panel-top"><span class="unit-mark">➶</span><span class="unit-type">RANGED · PHYSICAL</span></div><h3>궁수 부대 <span>ARCHER</span></h3><p>성벽 위에서 사격 · 인원 제한 없음 · 같은 등급 10명 모이면 '궁수 레벨 강화'로 상위 궁수 1명</p><div class="unit-stat"><span>배치 <b data-archers></b>명</span><span>파워 <b data-damage></b></span><span>공속 <b data-attack-speed></b></span></div><div class="formation" data-formation></div><div class="unit-gauge"><span data-promote-label>승급 준비</span><div class="health-track"><i data-formation-bar></i></div></div></div></article>
      <article class="panel mage-panel"><div class="emblem-frame">${pixelEmblem('staff')}</div><div class="unit-detail"><div class="panel-top"><span class="unit-mark">✦</span><span class="unit-type">ELEMENTAL · AUTO</span></div><h3>속성 마법사 <span>MAGE</span></h3><p>랜덤 뽑기 · 물 · 불 · 전기 · 땅 · 얼음 중 1명 · 각각 20%</p><div class="unit-stat"><span>배치 <b data-mages></b>명</span><span>엘리멘털 <b data-elementals></b>명</span><span>총 기본 피해 <b data-mage-damage></b></span></div><div class="mage-roster" data-mage-roster></div><p>같은 속성끼리 모여 배치 · 웨이브 6 해금 · 뽑기 1000G부터 회당 +500G · 마법사 강화 2500G부터 · 물·불·얼음·전기·땅 1명씩 → '엘리멘털 변신'으로 하늘의 암흑 마법사 1명</p></div></article>
      <article class="panel guard-panel"><div class="unit-detail"><div class="panel-top"><span class="unit-mark">♜</span><span class="unit-type">FRONTLINE · DEFENSE</span></div><h3>수호기사 <span>GUARDIAN</span></h3><p>웨이브 10 · 영구 1회 뽑기 · 사거리 전장 20% · 쓰러지면 웨이브 종료 후 부활</p><div class="unit-stat"><span>전선 체력 <b data-guardian></b></span><span>넉백 <b>24</b></span></div><div class="unit-gauge"><span>수호 의지</span><div class="health-track"><i data-guardian-bar></i></div></div></div></article>
    </section>
    <section class="tactics"><div><small>TACTICAL COMMAND</small><strong>궁수 공격 지시</strong></div><label>공격 모드<select data-mode><option value="nearest">가까운 적 우선</option><option value="zone">지정 범위 우선</option></select></label><label>우선 공격 구역<select data-zone><option value="front">성 앞쪽</option><option value="middle" selected>전장 중앙</option><option value="rear">몬스터 등장 쪽</option></select></label></section>
    <footer class="site-footer">기본 상태에서는 성이 무적입니다. 웨이브 실패 시 이전 웨이브로 돌아갑니다. <span>© THE LAST KEEP</span></footer>
  </main>`;
