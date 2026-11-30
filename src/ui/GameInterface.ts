import { ELEMENTS, FUSION } from '../data/units';
import { BALANCE } from '../data/balance';
import type { SoundEngine } from '../audio/SoundEngine';
import type { GameWorld } from '../game/core/GameWorld';
import { archerCost, castleUpgradeCost, damageUpgradeCost } from '../game/systems/economy';
import { pixelPortrait } from './pixelArt';

function required<T extends Element>(root: Element, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing UI element: ${selector}`);
  return element;
}

export function createInterface(root: HTMLElement, world: GameWorld, sound: SoundEngine): void {
  root.innerHTML = `
    <main class="shell">
      <header class="topbar">
        <div class="brand"><span class="brand-crest">♜</span><div><small>THE LAST KEEP</small><strong>성 방어 <em>·</em> 황혼의 전선</strong></div></div>
        <div class="top-actions"><button class="icon-button" data-sound aria-label="소리 끄기">♪ <span>소리 켜짐</span></button><button class="icon-button" data-speed aria-pressed="false"><b data-speed-value>X1</b> <span>배속</span></button></div>
      </header>
      <section class="dashboard" aria-label="성 상태 및 전투 조작">
        <div class="resource castle-resource"><span class="resource-icon">♥</span><div><small>CASTLE · LV <span data-castle-level></span></small><strong>성 체력 <span data-hp></span></strong><div class="health-track"><i data-hp-bar></i></div></div></div>
        <div class="resource"><span class="resource-icon gold-icon">◆</span><div><small>TREASURY</small><strong data-gold></strong><span class="resource-caption">보유 골드</span></div></div>
        <div class="resource"><span class="resource-icon wave-icon">⚑</span><div><small>CAMPAIGN</small><strong><span data-wave></span> 웨이브</strong><span class="resource-caption">다음 도전</span></div></div>
        <div class="resource"><span class="resource-icon">♜</span><button data-castle-upgrade></button></div>
      </section>
      <section class="game-card" aria-label="전투 화면">
        <div class="game-heading"><span class="chapter">⚔ &nbsp; 왕국의 마지막 보루</span><span class="phase" data-phase></span><span class="hint">지상 경로 · 공중 몬스터 20웨이브부터</span></div>
        <div class="canvas-wrap"><div id="game-canvas"></div><div class="field-vignette"></div><div class="field-label">THE DUSK FRONTIER <span>◆</span> WESTERN KEEP</div></div>
        <div class="battle-footer"><div class="battle-status"><p role="status" data-message></p><div class="wave-progress"><span data-progress-label>다음 공격을 준비하세요</span><div class="progress-track"><i data-progress></i></div></div></div><button class="icon-button" data-auto aria-pressed="false">자동 도전 OFF</button><button class="primary" data-start>웨이브 시작 <span>➜</span></button></div>
      </section>
      <section class="section-title"><div><small>DEFENSE PARTY</small><h2>수비대 편성</h2></div><span>전장의 영웅들을 성장시키세요</span></section>
      <section class="controls" aria-label="전투 설정 및 강화">
        <article class="panel archer-panel"><div class="portrait-frame">${pixelPortrait('archer')}</div><div class="unit-detail"><div class="panel-top"><span class="unit-mark">➶</span><span class="unit-type">RANGED · PHYSICAL</span></div><h3>궁수 부대 <span>ARCHER</span></h3><p>같은 등급 5명 → 더 강력한 상위 궁수 1명</p><div class="unit-stat"><span>배치 <b data-archers></b>명</span><span>공격력 <b data-damage></b></span></div><div class="formation" data-formation></div><div class="unit-gauge"><span>합체 진행</span><div class="health-track"><i data-formation-bar></i></div></div><div class="panel-actions"><button data-buy></button><button data-upgrade></button></div></div></article>
        <article class="panel mage-panel"><div class="portrait-frame">${pixelPortrait('mage', 'ready', true)}</div><div class="unit-detail"><div class="panel-top"><span class="unit-mark">✦</span><span class="unit-type">ELEMENTAL · AUTO</span></div><h3>속성 마법사 <span>MAGE</span></h3><p>물 · 불 · 전기 · 땅 · 얼음 뽑기 · 각각 20%</p><div class="unit-stat"><span>배치 <b data-mages></b>명</span><span>총 기본 피해 <b data-mage-damage></b></span></div><div class="mage-roster" data-mage-roster></div><p>같은 속성·등급 5명 자동 합체 · 스킬 자동 시전</p><div class="panel-actions"><button data-mage-buy></button></div></div></article>
        <article class="panel guard-panel"><div class="portrait-frame" data-guardian-portrait>${pixelPortrait('guardian')}</div><div class="unit-detail"><div class="panel-top"><span class="unit-mark">♜</span><span class="unit-type">FRONTLINE · DEFENSE</span></div><h3>수호기사 <span>GUARDIAN</span></h3><p>성문 앞에서 적을 막고 밀어냅니다.</p><div class="unit-stat"><span>전선 체력 <b data-guardian></b></span><span>넉백 <b>24</b></span></div><div class="unit-gauge"><span>수호 의지</span><div class="health-track"><i data-guardian-bar></i></div></div><div class="panel-actions"><button data-recruit></button></div></div></article>
      </section>
      <section class="tactics"><div><small>TACTICAL COMMAND</small><strong>궁수 공격 지시</strong></div><label>공격 모드<select data-mode><option value="nearest">가까운 적 우선</option><option value="zone">지정 범위 우선</option></select></label><label>우선 공격 구역<select data-zone><option value="front">성 앞쪽</option><option value="middle" selected>전장 중앙</option><option value="rear">몬스터 등장 쪽</option></select></label></section>
      <footer class="site-footer">기본 상태에서는 성이 무적입니다. 웨이브 실패 시 이전 웨이브로 돌아갑니다. <span>© THE LAST KEEP</span></footer>
    </main>`;

  const start = required<HTMLButtonElement>(root, '[data-start]');
  const speed = required<HTMLButtonElement>(root, '[data-speed]');
  const soundButton = required<HTMLButtonElement>(root, '[data-sound]');
  const buy = required<HTMLButtonElement>(root, '[data-buy]');
  const upgrade = required<HTMLButtonElement>(root, '[data-upgrade]');
  const mageBuy = required<HTMLButtonElement>(root, '[data-mage-buy]');
  const castleUpgrade = required<HTMLButtonElement>(root, '[data-castle-upgrade]');
  const recruit = required<HTMLButtonElement>(root, '[data-recruit]');
  const auto = required<HTMLButtonElement>(root, '[data-auto]');
  auto.addEventListener('click', () => {
    sound.unlock();
    world.toggleAutoWave();
  });
  const mode = required<HTMLSelectElement>(root, '[data-mode]');
  const zone = required<HTMLSelectElement>(root, '[data-zone]');
  const action = (callback: () => void) => () => {
    sound.unlock();
    callback();
  };
  start.addEventListener(
    'click',
    action(() => {
      world.startWave();
    }),
  );
  speed.addEventListener(
    'click',
    action(() => world.toggleTimeScale()),
  );
  buy.addEventListener(
    'click',
    action(() => {
      world.buyArcher();
    }),
  );
  upgrade.addEventListener(
    'click',
    action(() => {
      world.upgradeArcherDamage();
    }),
  );
  mageBuy.addEventListener(
    'click',
    action(() => {
      world.buyMage();
    }),
  );
  castleUpgrade.addEventListener(
    'click',
    action(() => {
      world.upgradeCastle();
    }),
  );
  recruit.addEventListener(
    'click',
    action(() => {
      world.recruitGuardian();
    }),
  );
  soundButton.addEventListener('click', () => {
    const muted = sound.toggle();
    soundButton.innerHTML = muted ? '♩ <span>소리 꺼짐</span>' : '♪ <span>소리 켜짐</span>';
    soundButton.setAttribute('aria-label', muted ? '소리 켜기' : '소리 끄기');
  });
  mode.addEventListener('change', () =>
    world.setTargetMode(mode.value === 'zone' ? 'zone' : 'nearest'),
  );
  zone.addEventListener('change', () => {
    const zones = { front: [200, 430], middle: [390, 680], rear: [640, BALANCE.spawnX] } as const;
    const selected = zones[zone.value as keyof typeof zones] ?? zones.middle;
    world.setTargetZone(selected[0], selected[1]);
  });

  const content = (selector: string, value: string) => {
    required<HTMLElement>(root, selector).textContent = value;
  };
  world.subscribe((state) => {
    content('[data-hp]', `${state.castleHealth}/${state.castleMaxHealth}`);
    content('[data-castle-level]', `${state.castleLevel}`);
    required<HTMLElement>(root, '[data-hp-bar]').style.width =
      `${(100 * state.castleHealth) / state.castleMaxHealth}%`;
    content('[data-gold]', `${state.gold} G`);
    content('[data-wave]', `${state.clearedWave + 1}`);
    content('[data-archers]', `${state.archerCount}`);
    const highest = Math.max(0, ...state.archerTiers);
    content('[data-formation]', state.archerTiers.map((tier) => '★' + (tier + 1)).join(' · '));
    required<HTMLElement>(root, '.archer-panel').classList.toggle('is-elite', highest > 0);
    required<HTMLElement>(root, '[data-formation-bar]').style.width =
      (state.archerTiers.filter((tier) => tier === 0).length / FUSION.count) * 100 + '%';
    content(
      '[data-damage]',
      `${(BALANCE.archer.baseDamage + state.archerDamageLevel * BALANCE.archer.damagePerUpgrade) * FUSION.power ** highest} (최고)`,
    );
    content('[data-mages]', `${state.mageCount}`);
    required<HTMLElement>(root, '.mage-panel').classList.toggle(
      'is-elite',
      state.mages.some((mage) => mage.tier > 0),
    );
    const roster = state.mages
      .map((mage) => {
        const element = ELEMENTS[mage.element];
        return (
          element.name +
          ' ★' +
          (mage.tier + 1) +
          ' · ' +
          element.skill +
          ' ' +
          (mage.skillTimerMs > 0 ? Math.ceil(mage.skillTimerMs / 1000) + '초' : '대상 대기')
        );
      })
      .join(' / ');
    content('[data-mage-roster]', roster);
    content(
      '[data-mage-damage]',
      String(
        state.mages.reduce((sum, mage) => sum + BALANCE.mage.damage * FUSION.power ** mage.tier, 0),
      ),
    );
    content('[data-guardian]', `${state.guardianHealth}/${state.guardianMaxHealth}`);
    required<HTMLElement>(root, '[data-guardian-bar]').style.width =
      `${(state.guardianHealth / state.guardianMaxHealth) * 100}%`;
    const guardianPortrait = required<HTMLElement>(root, '[data-guardian-portrait]');
    const guardianExpression =
      state.guardianHealth <= 0 ? 'fallen' : state.guardianHealth < 35 ? 'hurt' : 'ready';
    if (guardianPortrait.dataset.expression !== guardianExpression) {
      guardianPortrait.innerHTML = pixelPortrait('guardian', guardianExpression);
      guardianPortrait.dataset.expression = guardianExpression;
    }
    content(
      '[data-phase]',
      state.phase === 'paused'
        ? '일시정지'
        : state.phase === 'wave'
          ? `${state.activeWave} 웨이브 진행 중`
          : '자동 사냥 · 성 무적',
    );
    content('[data-message]', state.message);
    const progressed = state.waveTotal
      ? state.waveDefeated + state.waveTotal - state.waveRemainingToSpawn
      : 0;
    content(
      '[data-progress-label]',
      state.phase === 'wave'
        ? `처치 ${state.waveDefeated}/${state.waveTotal} · 등장 ${state.waveTotal - state.waveRemainingToSpawn}/${state.waveTotal}`
        : '다음 공격을 준비하세요',
    );
    required<HTMLElement>(root, '[data-progress]').style.width =
      `${state.waveTotal && state.phase === 'wave' ? Math.min(100, (100 * progressed) / (state.waveTotal * 2)) : 0}%`;
    auto.disabled = state.phase === 'paused';
    auto.setAttribute('aria-pressed', String(state.autoWave));
    auto.textContent = state.autoWave ? '자동 도전 ON · 중지' : '자동 도전 OFF';
    start.disabled = state.phase !== 'idle';
    start.innerHTML =
      state.phase === 'wave' ? '전투 중' : `${state.clearedWave + 1} 웨이브 시작 <span>➜</span>`;
    speed.setAttribute('aria-pressed', String(state.timeScale === 2));
    content('[data-speed-value]', `X${state.timeScale}`);
    const buyPrice = archerCost(state.archersRecruited);
    const upgradePrice = damageUpgradeCost(state.archerDamageLevel);
    buy.textContent = `1명 증원 · ${buyPrice} G`;
    upgrade.textContent = `강화 · ${upgradePrice} G`;
    mageBuy.textContent = `마법사 뽑기 · ${BALANCE.mage.purchaseCost} G`;
    const castleCost = castleUpgradeCost(state.castleLevel);
    castleUpgrade.textContent = `성 강화 · ${castleCost} G`;
    castleUpgrade.disabled = state.gold < castleCost || state.phase === 'paused';
    recruit.textContent =
      state.guardianHealth > 0 ? '전선 방어 중' : `기사 재고용 · ${BALANCE.guardian.recruitCost} G`;
    buy.disabled = state.gold < buyPrice || state.phase === 'paused';
    upgrade.disabled = state.gold < upgradePrice || state.phase === 'paused';
    mageBuy.disabled = state.gold < BALANCE.mage.purchaseCost || state.phase === 'paused';
    recruit.disabled =
      state.guardianHealth > 0 ||
      state.gold < BALANCE.guardian.recruitCost ||
      state.phase === 'paused';
    mode.disabled = state.phase === 'paused';
    zone.disabled = state.phase === 'paused' || state.targetMode !== 'zone';
  });
}
