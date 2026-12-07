import { CAMPAIGN } from '../data/campaign';
import { isFinished } from '../game/systems/castle';
import { setAttr, setDisabled, setHtml, setText } from './domWrite';
import { connectGuardianControls } from './guardianControls';
import { connectArcherControls } from './archerControls';
import { connectMageControls } from './mageControls';
import { connectMageFusionControls } from './mageFusionControls';
import { connectActionMenus } from './actionMenus';
import type { SoundEngine } from '../audio/SoundEngine';
import type { GameWorld } from '../game/core/GameWorld';
import { BALANCE, archerAttacksPerSecond, archerSpeedMaxed } from '../data/balance';
import { fieldX } from '../data/field';
import { castleUpgradeCost } from '../game/systems/economy';
import { INTERFACE_MARKUP } from './interfaceMarkup';
import { connectBattleInfo } from './battleInfo';
import { connectOpacityControl } from './opacityControl';
import { connectRanking } from './ranking';

const ORIENTATION_NOTICE_DISMISSED_KEY = 'castle-defense.orientation-notice-dismissed';

function required<T extends Element>(root: Element, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing UI element: ${selector}`);
  return element;
}

export function createInterface(root: HTMLElement, world: GameWorld, sound: SoundEngine): void {
  root.innerHTML = INTERFACE_MARKUP;
  connectActionMenus(root);
  const orientationOverlay = required<HTMLElement>(root, '[data-orientation-overlay]');
  const mobileViewport = window.matchMedia('(max-width: 900px)');
  let orientationNoticeDismissed = false;
  try {
    orientationNoticeDismissed = localStorage.getItem(ORIENTATION_NOTICE_DISMISSED_KEY) === 'true';
  } catch {
    // 저장 차단 환경에서는 현재 세션 동안만 안내를 닫는다.
  }
  const updateOrientationNotice = (): void => {
    const mobilePortrait =
      mobileViewport.matches && window.matchMedia('(orientation: portrait)').matches;
    orientationOverlay.hidden = orientationNoticeDismissed || !mobilePortrait;
  };
  const dismissOrientationNotice = (): void => {
    orientationNoticeDismissed = true;
    orientationOverlay.hidden = true;
    try {
      localStorage.setItem(ORIENTATION_NOTICE_DISMISSED_KEY, 'true');
    } catch {
      // 저장 차단 환경에서도 현재 세션에서는 다시 표시하지 않는다.
    }
  };
  orientationOverlay.addEventListener('pointerdown', dismissOrientationNotice, { once: true });
  orientationOverlay.addEventListener('click', dismissOrientationNotice, { once: true });
  updateOrientationNotice();
  window.addEventListener('resize', updateOrientationNotice);
  window.addEventListener('orientationchange', updateOrientationNotice);
  connectOpacityControl(root);
  const updateMobileViewport = (): void => {
    const viewport = window.visualViewport;
    const width = viewport?.width ?? window.innerWidth;
    const height = viewport?.height ?? window.innerHeight;
    const landscapeMobile = width <= 900 && width > height;
    const opacityHeight = root.querySelector<HTMLElement>('.opacity-control')?.offsetHeight ?? 0;
    root.dataset.mobileLandscape = String(landscapeMobile);
    root.style.setProperty('--viewport-width', `${width}px`);
    root.style.setProperty('--viewport-height', `${height}px`);
    root.style.setProperty('--opacity-height', `${opacityHeight}px`);
  };
  updateMobileViewport();
  window.addEventListener('resize', updateMobileViewport, { passive: true });
  window.addEventListener('orientationchange', updateMobileViewport, { passive: true });
  window.visualViewport?.addEventListener('resize', updateMobileViewport, { passive: true });
  window.visualViewport?.addEventListener('scroll', updateMobileViewport, { passive: true });
  // 모든 버튼 클릭에서 오디오 컨텍스트를 깨운다(브라우저 자동재생 정책).
  root.addEventListener('click', () => sound.unlock(), { capture: true });

  const start = required<HTMLButtonElement>(root, '[data-start]');
  const speed = required<HTMLButtonElement>(root, '[data-speed]');
  const soundButton = required<HTMLButtonElement>(root, '[data-sound]');
  soundButton.innerHTML = sound.muted ? '♩ <span>소리 꺼짐</span>' : '♪ <span>소리 켜짐</span>';
  soundButton.setAttribute('aria-label', sound.muted ? '소리 켜기' : '소리 끄기');
  const castleUpgrade = required<HTMLButtonElement>(root, '[data-castle-upgrade]');
  const recruit = required<HTMLButtonElement>(root, '[data-recruit]');
  const auto = required<HTMLButtonElement>(root, '[data-auto]');
  const autoRepeat = required<HTMLButtonElement>(root, '[data-auto-repeat]');
  const retry = required<HTMLButtonElement>(root, '[data-retry]');
  auto.addEventListener('click', () => {
    sound.unlock();
    world.toggleAutoWave('advance');
  });
  autoRepeat.addEventListener('click', () => {
    sound.unlock();
    world.toggleAutoWave('repeat');
  });
  retry.addEventListener('click', () => {
    sound.unlock();
    world.retryLastWave();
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
      world.startNextWave();
    }),
  );
  speed.addEventListener(
    'click',
    action(() => world.toggleTimeScale()),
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
    const zones = {
      front: [fieldX(3, BALANCE.fieldWidth), fieldX(5, BALANCE.fieldWidth)],
      middle: [fieldX(5, BALANCE.fieldWidth), fieldX(7, BALANCE.fieldWidth)],
      rear: [fieldX(7, BALANCE.fieldWidth), BALANCE.spawnX],
    } as const;
    const selected = zones[zone.value as keyof typeof zones] ?? zones.middle;
    world.setTargetZone(selected[0], selected[1]);
  });

  const content = (selector: string, value: string) => {
    const node = required<HTMLElement>(root, selector);
    if (node.textContent !== value) node.textContent = value;
  };
  const roster = root.querySelector<HTMLElement>('[data-battle-roster]')!;
  const rosterToggle = required<HTMLButtonElement>(root, '[data-roster-open]');
  const rosterWave = roster.querySelector<HTMLElement>('[data-roster-wave]')!;
  const rosterCards = Array.from(roster.querySelectorAll<HTMLElement>('[data-roster-role]'));
  rosterToggle.addEventListener('click', () => {
    const open = !roster.classList.contains('is-open');
    roster.classList.toggle('is-open', open);
    rosterToggle.setAttribute('aria-expanded', String(open));
  });
  const updateRoster = (state: GameWorld['state']): void => {
    const report = state.battleReport ?? state.lastBattleReport;
    const damage = report?.damage;
    rosterWave.textContent = report ? `${report.wave} 웨이브 피해` : '웨이브 피해';
    const rosterData = {
      archer: { count: state.archerCount, damage: damage?.archer ?? 0 },
      mage: { count: state.mages.length, damage: damage?.mage ?? 0 },
      elemental: { count: state.elementalMages.length, damage: damage?.elemental ?? 0 },
      guardian: { count: state.guardianSummoned ? 1 : 0, damage: damage?.guardian ?? 0 },
    } as const;
    for (const card of rosterCards) {
      const role = card.dataset.rosterRole as keyof typeof rosterData;
      const entry = rosterData[role];
      card.hidden = entry.count === 0;
      card.querySelector<HTMLElement>('[data-roster-count]')!.textContent = `${entry.count}명`;
      card.querySelector<HTMLElement>('[data-roster-damage]')!.textContent =
        `${Math.round(entry.damage)} 피해`;
    }
  };
  world.subscribe((state) => {
    content('[data-hp]', `${Math.ceil(state.castleHealth)}/${state.castleMaxHealth}`);
    content('[data-castle-level]', `${state.castleLevel}`);
    content('[data-castle-defense]', `DEF ${state.castleDefense}`);
    required<HTMLElement>(root, '[data-hp-bar]').style.width =
      `${(100 * state.castleHealth) / state.castleMaxHealth}%`;
    content('[data-gold]', `${state.gold} G`);
    content('[data-wave]', `${Math.min(CAMPAIGN.maxWave, state.highestClearedWave)}`);
    content(
      '[data-current-wave]',
      `현재 Wave ${state.activeWave ?? (state.challengeFailedMs > 0 ? state.retryWave : state.highestClearedWave + 1)}${state.autoWave ? (state.autoWaveMode === 'advance' ? ' · 자동 전진' : ' · 자동 반복') : ''}`,
    );
    content(
      '[data-guardian]',
      `${Math.ceil(state.guardianHealth)}/${Math.round(state.guardianMaxHealth)}`,
    );
    required<HTMLElement>(root, '[data-guardian-bar]').style.width =
      `${(state.guardianHealth / state.guardianMaxHealth) * 100}%`;
    content(
      '[data-phase]',
      isFinished(state)
        ? '최종 승리'
        : state.phase === 'paused'
          ? '일시정지'
          : state.phase === 'wave'
            ? `${state.activeWave} 웨이브 진행 중`
            : '자동 사냥 · 성 무적',
    );
    content('[data-message]', state.message);
    updateRoster(state);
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
    const advanceOn = state.autoWave && state.autoWaveMode === 'advance';
    const repeatOn = state.autoWave && state.autoWaveMode === 'repeat';
    for (const button of [auto, autoRepeat])
      setDisabled(button, state.phase === 'paused' || isFinished(state));
    setAttr(auto, 'aria-pressed', String(advanceOn));
    setText(auto, advanceOn ? '자동 전진 ON · 중지' : '자동 전진 OFF');
    setAttr(autoRepeat, 'aria-pressed', String(repeatOn));
    setText(autoRepeat, repeatOn ? '자동 반복 ON · 중지' : '자동 반복 OFF');
    const canRetry = state.highestClearedWave > 0 || state.retryWave > 0;
    setDisabled(retry, state.phase !== 'idle' || !canRetry || isFinished(state));
    setText(retry, `Wave ${state.retryWave || state.highestClearedWave || 1} 재도전`);
    setDisabled(start, state.phase !== 'idle' || isFinished(state));
    setHtml(
      start,
      isFinished(state)
        ? '최종 완료'
        : state.phase === 'wave'
          ? '전투 중'
          : `${Math.min(CAMPAIGN.maxWave, state.highestClearedWave + 1)} 웨이브 도전 <span>➜</span>`,
    );
    setAttr(speed, 'aria-pressed', String(state.timeScale > 1));
    content('[data-speed-value]', `X${state.timeScale}`);
    required<HTMLElement>(root, '[data-crossbow-bar]').style.width =
      `${state.castleLevel >= BALANCE.castle.modernLevel ? Math.min(100, state.crossbowChargeMs / 80) : 0}%`;
    const boss = state.monsters.find((monster) => monster.isBoss && monster.health > 0);
    const bossHud = required<HTMLElement>(root, '[data-boss-hud]');
    bossHud.hidden = !boss;
    if (boss) {
      content(
        '[data-boss-name]',
        boss.warningMs
          ? `⚠ 강공격 예고 ${(boss.warningMs / 1000).toFixed(1)}초`
          : '⚠ 보스 · 대군주',
      );
      content('[data-boss-hp]', `${Math.ceil(boss.health)}/${boss.maxHealth}`);
      required<HTMLElement>(root, '[data-boss-bar]').style.width =
        `${(boss.health / boss.maxHealth) * 100}%`;
      const skillTimer = boss.bossSkillTimerMs ?? BALANCE.boss.skillIntervalMs;
      const warning = Boolean(boss.warningMs);
      content(
        '[data-boss-skill]',
        warning
          ? `⚠ 성 공격 시전 ${(boss.warningMs! / 1000).toFixed(1)}초`
          : `다음 성 공격 ${(skillTimer / 1000).toFixed(1)}초`,
      );
      required<HTMLElement>(root, '[data-boss-skill-bar]').style.width =
        `${Math.min(100, Math.max(0, (100 * (BALANCE.boss.skillIntervalMs - skillTimer)) / BALANCE.boss.skillIntervalMs))}%`;
    }
    content(
      '[data-attack-speed]',
      `${archerAttacksPerSecond(state.archerSpeedLevel).toFixed(2)}/초 · ${archerSpeedMaxed(state.archerSpeedLevel) ? 'MAX' : `Lv${state.archerSpeedLevel}`}`,
    );
    const castleCost = castleUpgradeCost(state.castleLevel);
    setText(
      required<HTMLElement>(castleUpgrade, '[data-action-text]'),
      `성 강화 · ${castleCost} G`,
    );
    setText(required<HTMLElement>(castleUpgrade, '[data-price]'), `${castleCost}G`);
    setDisabled(castleUpgrade, state.gold < castleCost || state.phase === 'paused');
    setDisabled(mode, state.phase === 'paused');
    mode.value = state.targetMode;
    zone.value =
      state.targetZone.start >= fieldX(7, BALANCE.fieldWidth)
        ? 'rear'
        : state.targetZone.start <= fieldX(3, BALANCE.fieldWidth)
          ? 'front'
          : 'middle';
    setDisabled(zone, state.phase === 'paused' || state.targetMode !== 'zone');
  }, 100);
  connectGuardianControls(root, world);
  connectArcherControls(root, world);
  connectMageControls(root, world);
  connectMageFusionControls(root, world);
  connectBattleInfo(root, world);
  connectRanking(root, world);
}
