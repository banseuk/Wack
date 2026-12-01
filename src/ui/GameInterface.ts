import { mageUnlocked } from '../game/systems/unlocks';
import { connectGuardianControls } from './guardianControls';
import { ELEMENTS, FUSION, archerTierStats } from '../data/units';
import type { SoundEngine } from '../audio/SoundEngine';
import type { GameWorld } from '../game/core/GameWorld';
import { BALANCE, archerAttackInterval } from '../data/balance';
import { fieldX } from '../data/field';
import {
  archerCost,
  archerBatchCost,
  castleUpgradeCost,
  damageBatchCost,
  damageUpgradeCost,
  mageBatchCost,
  mageUpgradeBatchCost,
  speedUpgradeCost,
} from '../game/systems/economy';
import { INTERFACE_MARKUP } from './interfaceMarkup';

function required<T extends Element>(root: Element, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) throw new Error(`Missing UI element: ${selector}`);
  return element;
}

export function createInterface(root: HTMLElement, world: GameWorld, sound: SoundEngine): void {
  root.innerHTML = INTERFACE_MARKUP;

  const start = required<HTMLButtonElement>(root, '[data-start]');
  const speed = required<HTMLButtonElement>(root, '[data-speed]');
  const soundButton = required<HTMLButtonElement>(root, '[data-sound]');
  const buy = required<HTMLButtonElement>(root, '[data-buy]');
  const upgrade = required<HTMLButtonElement>(root, '[data-upgrade]');
  const speedUpgrade = required<HTMLButtonElement>(root, '[data-speed-upgrade]');
  const buyBatch = required<HTMLButtonElement>(root, '[data-buy-batch]');
  const upgradeBatch = required<HTMLButtonElement>(root, '[data-upgrade-batch]');
  const mageBuy = required<HTMLButtonElement>(root, '[data-mage-buy]');
  const mageBuyBatch = required<HTMLButtonElement>(root, '[data-mage-buy-batch]');
  const mageUpgradeBatch = required<HTMLButtonElement>(root, '[data-mage-upgrade-batch]');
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
  speedUpgrade.addEventListener(
    'click',
    action(() => {
      world.upgradeArcherSpeed();
    }),
  );
  buyBatch.addEventListener(
    'click',
    action(() => world.buyArchers()),
  );
  upgradeBatch.addEventListener(
    'click',
    action(() => world.upgradeArchersDamage()),
  );
  mageBuy.addEventListener(
    'click',
    action(() => {
      world.buyMage();
    }),
  );
  mageBuyBatch.addEventListener(
    'click',
    action(() => world.buyMages()),
  );
  mageUpgradeBatch.addEventListener(
    'click',
    action(() => world.upgradeMages()),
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
      (state.archerTiers.filter((tier) => tier === 0).length / FUSION.archerCount) * 100 + '%';
    content(
      '[data-damage]',
      `${Math.round((BALANCE.archer.baseDamage + state.archerDamageLevel * BALANCE.archer.damagePerUpgrade) * archerTierStats(highest).damageMultiplier)} (최고)`,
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
    content(
      '[data-mage-roster]',
      mageUnlocked(state) ? roster || '마법사를 뽑아 배치하세요.' : '웨이브 6부터 배치·소환 가능',
    );
    content(
      '[data-mage-damage]',
      String(
        Math.round(
          state.mages.reduce(
            (sum, mage) =>
              sum +
              (mage.tier > 0
                ? ELEMENTS[mage.element].damage *
                  BALANCE.mage.skillPower *
                  (1 + state.mageSkillLevel * BALANCE.mage.skillUpgradeGrowth)
                : BALANCE.mage.damage *
                  (1 + state.mageDamageLevel * BALANCE.mage.damageUpgradeGrowth)) *
                FUSION.magePower ** mage.tier,
            0,
          ) * 10,
        ) / 10,
      ),
    );
    content('[data-guardian]', `${Math.ceil(state.guardianHealth)}/${state.guardianMaxHealth}`);
    required<HTMLElement>(root, '[data-guardian-bar]').style.width =
      `${(state.guardianHealth / state.guardianMaxHealth) * 100}%`;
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
    buyBatch.textContent = `궁수 10명 · ${archerBatchCost(state, 10)} G`;
    upgrade.textContent = `파워 강화 · ${upgradePrice} G`;
    upgradeBatch.textContent = `파워 10강화 · ${damageBatchCost(state.archerDamageLevel, 10)} G`;
    const speedPrice = speedUpgradeCost(state.archerSpeedLevel);
    speedUpgrade.textContent = `공속 강화 · ${speedPrice} G`;
    speedUpgrade.disabled = state.gold < speedPrice || state.phase === 'paused';
    content(
      '[data-attack-speed]',
      `${(1000 / archerAttackInterval(state.archerSpeedLevel)).toFixed(2)}/초 · Lv${state.archerSpeedLevel}`,
    );
    mageBuy.textContent = mageUnlocked(state)
      ? `랜덤 마법사 뽑기 · ${BALANCE.mage.purchaseCost} G`
      : '마법사 잠금 · 웨이브 6';
    mageBuyBatch.textContent = `마법사 10뽑기 · ${mageBatchCost(state, 10)} G`;
    mageUpgradeBatch.textContent = `마법사 10강화 · ${mageUpgradeBatchCost(state, 10)} G`;
    const castleCost = castleUpgradeCost(state.castleLevel);
    castleUpgrade.textContent = `성 강화 · ${castleCost} G`;
    castleUpgrade.disabled = state.gold < castleCost || state.phase === 'paused';
    buy.disabled = state.gold < buyPrice || state.phase === 'paused';
    upgrade.disabled = state.gold < upgradePrice || state.phase === 'paused';
    mageBuy.disabled =
      !mageUnlocked(state) || state.gold < BALANCE.mage.purchaseCost || state.phase === 'paused';
    buyBatch.disabled = state.gold < archerBatchCost(state, 10) || state.phase === 'paused';
    upgradeBatch.disabled =
      state.gold < damageBatchCost(state.archerDamageLevel, 10) || state.phase === 'paused';
    mageBuyBatch.disabled =
      !mageUnlocked(state) || state.gold < mageBatchCost(state, 10) || state.phase === 'paused';
    mageUpgradeBatch.disabled =
      !mageUnlocked(state) ||
      state.gold < mageUpgradeBatchCost(state, 10) ||
      state.phase === 'paused';
    mode.disabled = state.phase === 'paused';
    zone.disabled = state.phase === 'paused' || state.targetMode !== 'zone';
  });
  connectGuardianControls(root, world);
}
