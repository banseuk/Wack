import { CAMPAIGN } from '../../data/campaign';
import { isFinished, regenerateCastle } from '../systems/castle';
import { completeWave, failWave, nextAutoWave } from '../systems/waveLifecycle';
import { beginBattleReport } from '../systems/battleReport';
import { WaveSpawner } from '../systems/waveSpawner';
import { upgradeGuardian } from '../systems/guardianGrowth';
import type { GuardianUpgrade } from '../../data/progression';
import { newSpeciesAt } from '../../data/monsters';
import { updateMagic } from '../systems/magic';
import { fuseStormArcher, promoteArchers } from '../systems/fusion';
import { advanceStormArcher } from '../systems/stormArcher';
import { STORM_ARCHER } from '../../data/units';
import { transformElemental } from '../systems/elementalFusion';
import { fuseMages, type MageFusionRequest } from '../systems/mageFusion';
import { updateElementalMages } from '../systems/elementalMagic';
import { archerTierAttackInterval, waveMonsterCount, type TargetMode } from '../../data/balance';
import type { AutoWaveMode, BatchActionResult, GameState } from '../state/GameState';
import {
  batchAction,
  buyArcher,
  buyMage,
  recruitGuardian,
  upgradeArcherDamage,
  upgradeArcherSpeed,
  upgradeArcherKnockback,
  upgradeCastle,
  upgradeMage,
} from '../systems/economy';
import {
  fireArcher,
  moveMonsters,
  moveProjectiles,
  removeDefeatedMonsters,
  updateGuardian,
  updateMagmaPools,
} from '../systems/combat';
import { emitEvent } from '../systems/events';
import { updateCrossbow } from '../systems/crossbow';

import { createInitialState } from '../state/initialState';

type Listener = (state: GameState) => void;

export class GameWorld {
  readonly state: GameState;
  private listeners = new Map<Listener, { intervalMs: number; nextAt: number }>();
  private notificationClock = 0;
  private nextEntityId = 1;
  private autoRetryDelayMs = 0;
  private spawner: WaveSpawner;
  private readonly random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
    this.state = createInitialState();
    this.spawner = new WaveSpawner(this.state, random, this.getId);
  }

  subscribe(listener: Listener, intervalMs = 0): () => void {
    this.listeners.set(listener, { intervalMs, nextAt: this.notificationClock + intervalMs });
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  private notify(immediate = true): void {
    for (const [listener, timing] of this.listeners) {
      if (!immediate && this.notificationClock < timing.nextAt) continue;
      listener(this.state);
      timing.nextAt = this.notificationClock + timing.intervalMs;
    }
  }

  private getId = (): number => this.nextEntityId++;

  /** 같은 방식을 다시 누르면 끄고, 다른 방식이면 전환한다(진행 중 웨이브는 그대로 마무리). */
  toggleAutoWave(mode: AutoWaveMode = 'advance'): void {
    if (this.state.phase === 'paused' || isFinished(this.state)) return;
    const turnOff = this.state.autoWave && this.state.autoWaveMode === mode;
    this.state.autoWave = !turnOff;
    this.state.autoWaveMode = mode;
    if (this.state.autoWave) {
      this.autoRetryDelayMs = 0;
      if (this.state.phase === 'idle') this.startWaveAt(nextAutoWave(this.state));
    }
    this.notify();
  }

  startWave(): boolean {
    return this.startWaveAt(Math.max(this.state.highestClearedWave, this.state.clearedWave) + 1);
  }

  startNextWave(): boolean {
    return this.startWave();
  }

  retryLastWave(): boolean {
    if (this.state.phase !== 'idle') return false;
    const wave = this.state.retryWave || this.state.highestClearedWave || 1;
    this.state.retryWave = wave;
    return this.startWaveAt(wave);
  }

  private startWaveAt(wave: number): boolean {
    if (this.state.phase !== 'idle' || wave < 1 || wave > CAMPAIGN.maxWave) return false;
    this.state.phase = 'wave';
    this.state.activeWave = wave;
    this.state.challengeFailedMs = 0;
    this.autoRetryDelayMs = 0;
    beginBattleReport(this.state, wave);
    this.state.waveRemainingToSpawn = waveMonsterCount(wave);
    this.state.waveTotal = this.state.waveRemainingToSpawn;
    this.state.waveDefeated = 0;
    this.spawner.begin(wave);
    this.state.monsters = [];
    this.state.projectiles = [];
    this.state.magmaPools = [];
    this.state.bossShots = [];
    this.state.slowMotionMs = 0;
    this.state.hitStopMs = 0;
    this.state.bossDefeatMs = 0;
    const newcomer = newSpeciesAt(wave);
    this.state.message = newcomer
      ? `${wave} 웨이브 시작! 새로운 적 등장: ${newcomer}`
      : `${wave} 웨이브 시작!`;
    emitEvent(this.state, 'wave', 480, 112, wave, undefined, { isBossWave: wave % 10 === 0 });
    this.notify();
    return true;
  }

  togglePause(): void {
    if (this.state.phase === 'victory') return;
    if (this.state.phase === 'paused') {
      this.state.phase = this.state.pausedFrom;
      this.state.message = '게임을 재개했습니다.';
    } else {
      this.state.pausedFrom = this.state.phase;
      this.state.phase = 'paused';
      this.state.message = '일시정지 중';
    }
    this.notify();
  }

  toggleTimeScale(): void {
    if (this.state.phase === 'victory') return;
    this.state.timeScale = this.state.timeScale === 1 ? 2 : this.state.timeScale === 2 ? 3 : 1;
    this.notify();
  }

  setTargetMode(mode: TargetMode): void {
    if (this.state.phase === 'victory') return;
    this.state.targetMode = mode;
    this.notify();
  }

  setTargetZone(start: number, end: number): void {
    if (this.state.phase === 'victory') return;
    this.state.targetZone = {
      start: Math.min(start, end),
      end: Math.max(start, end),
    };
    this.notify();
  }

  /** 일시정지 중이면 무시하고, 실행 후 구독자에게 상태 변경을 알린다. */
  private act<T>(fallback: T, run: () => T): T {
    if (this.state.phase === 'paused' || isFinished(this.state)) return fallback;
    const result = run();
    this.notify();
    return result;
  }

  buyArcher = (): boolean => this.act(false, () => buyArcher(this.state));
  upgradeArcherDamage = (): boolean => this.act(false, () => upgradeArcherDamage(this.state));
  upgradeArcherSpeed = (): boolean => this.act(false, () => upgradeArcherSpeed(this.state));
  upgradeArcherKnockback = (): boolean => this.act(false, () => upgradeArcherKnockback(this.state));
  /** '궁수 레벨 강화': 같은 등급 10명을 상위 궁수 1명으로 승급한다(무료, 1회). */
  promoteArchers = (): boolean => this.act(false, () => promoteArchers(this.state));
  /** 3차 합성: ★2 5명 + 공속 MAX + 합성 비용으로 ★3 폭풍 궁수 1명을 만든다. */
  fuseStormArcher = (): boolean => this.act(false, () => fuseStormArcher(this.state));
  buyMage = (): boolean => this.act(false, () => buyMage(this.state, this.random));
  /** 5속성 마법사 각 1명을 엘리멘털 마법사 1명으로 수동 변신한다. */
  transformElemental = (): boolean => this.act(false, () => transformElemental(this.state));
  /** 무료 합성 1회: 같은 속성 ★ 합성 또는 두 속성 조합 마법사. */
  fuseMages = (request: MageFusionRequest): boolean =>
    this.act(false, () => fuseMages(this.state, request));
  /** 마법사 1회 강화: 스킬 레벨 +1(일반 마법사 스킬·엘리멘털 평타가 함께 강해진다). */
  upgradeMage = (): boolean => this.act(false, () => upgradeMage(this.state));
  upgradeCastle = (): boolean => this.act(false, () => upgradeCastle(this.state));
  recruitGuardian = (): boolean => this.act(false, () => recruitGuardian(this.state));

  upgradeGuardian(kind: GuardianUpgrade): boolean {
    return this.act(false, () => upgradeGuardian(this.state, kind));
  }

  private batch(count: number, action: BatchActionResult['action'], run: () => boolean): void {
    this.act(undefined, () => {
      batchAction(this.state, count, action, run);
    });
  }

  buyArchers = (count = 10): void =>
    this.batch(count, 'archerRecruit', () => buyArcher(this.state));
  buyMages = (count = 10): void =>
    this.batch(count, 'mageSummon', () => buyMage(this.state, this.random));
  upgradeArchersDamage = (count = 10): void =>
    this.batch(count, 'archerDamage', () => upgradeArcherDamage(this.state));
  upgradeArchersSpeed = (count = 10): void =>
    this.batch(count, 'archerSpeed', () => upgradeArcherSpeed(this.state));
  upgradeMages = (count = 10): void =>
    this.batch(count, 'mageUpgrade', () => upgradeMage(this.state));

  update(deltaMs: number): void {
    if (this.state.phase === 'paused' || isFinished(this.state)) return;
    const previousFailureMs = this.state.challengeFailedMs;
    this.notificationClock += deltaMs;
    if (this.state.phase === 'idle' && this.state.autoWave && this.autoRetryDelayMs > 0) {
      this.autoRetryDelayMs = Math.max(0, this.autoRetryDelayMs - deltaMs);
      this.state.elapsedMs += deltaMs;
      regenerateCastle(this.state, deltaMs);
      this.state.challengeFailedMs = Math.max(0, this.state.challengeFailedMs - deltaMs);
      if (this.autoRetryDelayMs === 0) this.startWaveAt(nextAutoWave(this.state));
      this.notify(deltaMs === 0);
      return;
    }
    if (this.state.phase === 'idle' && this.state.challengeFailedMs > 0) {
      this.state.challengeFailedMs = Math.max(0, this.state.challengeFailedMs - deltaMs);
    }
    let remainingMs = deltaMs;
    while (remainingMs > 0) {
      const delta = Math.min(remainingMs, 100);
      this.state.slowMotionMs = Math.max(0, this.state.slowMotionMs - delta);
      this.state.hitStopMs = Math.max(0, this.state.hitStopMs - delta);
      this.state.bossDefeatMs = Math.max(0, this.state.bossDefeatMs - delta);
      if (this.state.hitStopMs === 0) {
        for (let step = 0; step < this.state.timeScale; step += 1) {
          const effectScale = this.state.slowMotionMs > 0 ? 0.35 : 1;
          this.advance(delta * effectScale);
        }
      }
      remainingMs -= delta;
      if (isFinished(this.state)) break;
    }
    if (deltaMs === 0 && this.state.hitStopMs === 0) this.advance(0);
    this.notify(
      deltaMs === 0 ||
        isFinished(this.state) ||
        (previousFailureMs === 0 && this.state.challengeFailedMs > 0),
    );
  }

  private advance(delta: number): void {
    if (this.state.phase === 'victory') return;
    if (this.state.phase === 'wave' && this.state.castleHealth <= 0) {
      this.failWave();
      return;
    }
    this.state.elapsedMs += delta;
    regenerateCastle(this.state, delta);
    this.spawner.update(delta);
    for (let index = 0; index < this.state.archerCount; index += 1) {
      if ((this.state.archerTiers[index] ?? 0) >= STORM_ARCHER.tier) {
        advanceStormArcher(this.state, index, delta, this.getId);
        continue;
      }
      const remaining = (this.state.archerAttackTimersMs[index] ?? 0) - delta;
      this.state.archerAttackTimersMs[index] =
        remaining <= 0 && fireArcher(this.state, index, this.getId)
          ? archerTierAttackInterval(
              this.state.archerTiers[index] ?? 0,
              this.state.archerSpeedLevel,
            )
          : Math.max(0, remaining);
    }
    updateMagic(this.state, delta, this.getId);
    updateElementalMages(this.state, delta, this.getId);
    updateCrossbow(this.state, delta);
    moveProjectiles(this.state, delta, this.random);
    updateMagmaPools(this.state, delta);
    updateGuardian(this.state, delta);
    const castleDestroyed = moveMonsters(this.state, delta);
    removeDefeatedMonsters(this.state);
    if (castleDestroyed) this.failWave();
    else this.checkWaveComplete();
  }

  private checkWaveComplete(): void {
    const wave = this.state.activeWave;
    if (this.state.phase !== 'wave' || wave === null) return;
    if (
      this.state.waveRemainingToSpawn > 0 ||
      this.state.monsters.length > 0 ||
      this.state.bossDefeatMs > 0
    )
      return;
    completeWave(this.state, wave);
    this.spawner.finish();
    if (this.state.autoWave) this.autoRetryDelayMs = 3000;
  }

  private failWave(): void {
    failWave(this.state);
    if (this.state.autoWave) this.autoRetryDelayMs = 3000;
    this.spawner.finish();
  }
}
