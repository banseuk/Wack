import { completeWave, failWave } from '../systems/waveLifecycle';
import { beginBattleReport } from '../systems/battleReport';
import { spawnMonster } from '../systems/spawning';
import { upgradeGuardian } from '../systems/guardianGrowth';
import type { GuardianUpgrade } from '../../data/progression';
import { newSpeciesAt } from '../../data/monsters';
import { updateMagic } from '../systems/magic';
import { promoteArchers } from '../systems/fusion';
import { transformElemental } from '../systems/elementalFusion';
import { updateElementalMages } from '../systems/elementalMagic';
import {
  BALANCE,
  archerTierAttackInterval,
  waveAirCount,
  waveMonsterCount,
  waveSpawnInterval,
  type TargetMode,
} from '../../data/balance';
import type { BatchActionResult, GameState } from '../state/GameState';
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
  private spawnTimer = 0;
  private idleGroupTimer = BALANCE.idle.groupIntervalMs;
  private idleGroupRemaining = 2;
  private waveAirRemaining = 0;
  private bossPending = false;
  private readonly random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
    this.state = createInitialState();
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

  toggleAutoWave(): void {
    if (this.state.phase === 'paused') return;
    this.state.autoWave = !this.state.autoWave;
    if (this.state.autoWave && this.state.phase === 'idle') this.startWave();
    this.notify();
  }

  startWave(): boolean {
    if (this.state.phase !== 'idle') return false;
    const wave = this.state.clearedWave + 1;
    this.state.phase = 'wave';
    this.state.activeWave = wave;
    beginBattleReport(this.state, wave);
    this.state.waveRemainingToSpawn = waveMonsterCount(wave);
    this.state.waveTotal = this.state.waveRemainingToSpawn;
    this.state.waveDefeated = 0;
    this.waveAirRemaining = waveAirCount(wave);
    this.bossPending = wave % 10 === 0;
    this.state.monsters = [];
    this.state.projectiles = [];
    this.state.slowMotionMs = 0;
    this.state.hitStopMs = 0;
    this.state.bossDefeatMs = 0;
    this.spawnTimer = 0;
    this.idleGroupRemaining = 0;
    const newcomer = newSpeciesAt(wave);
    this.state.message = newcomer
      ? `${wave} 웨이브 시작! 새로운 적 등장: ${newcomer}`
      : `${wave} 웨이브 시작!`;
    emitEvent(this.state, 'wave', 480, 112, wave, undefined, { isBossWave: this.bossPending });
    this.notify();
    return true;
  }

  togglePause(): void {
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
    this.state.timeScale = this.state.timeScale === 1 ? 2 : this.state.timeScale === 2 ? 3 : 1;
    this.notify();
  }

  setTargetMode(mode: TargetMode): void {
    this.state.targetMode = mode;
    this.notify();
  }

  setTargetZone(start: number, end: number): void {
    this.state.targetZone = {
      start: Math.min(start, end),
      end: Math.max(start, end),
    };
    this.notify();
  }

  /** 일시정지 중이면 무시하고, 실행 후 구독자에게 상태 변경을 알린다. */
  private act<T>(fallback: T, run: () => T): T {
    if (this.state.phase === 'paused') return fallback;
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
  buyMage = (): boolean => this.act(false, () => buyMage(this.state, this.random));
  /** 5속성 마법사 각 1명을 엘리멘털 마법사 1명으로 수동 변신한다. */
  transformElemental = (): boolean => this.act(false, () => transformElemental(this.state));
  /** 마법사 1회 강화: 스킬 레벨 +1(일반 마법사 스킬·엘리멘털 평타가 함께 강해진다). */
  upgradeMage = (): boolean => this.act(false, () => upgradeMage(this.state));
  upgradeCastle = (): boolean => this.act(false, () => upgradeCastle(this.state));
  recruitGuardian = (): boolean => this.act(false, () => recruitGuardian(this.state));

  upgradeGuardian(kind: GuardianUpgrade): boolean {
    const success = upgradeGuardian(this.state, kind);
    this.notify();
    return success;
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
    if (this.state.phase === 'paused') return;
    this.notificationClock += deltaMs;
    this.state.slowMotionMs = Math.max(0, this.state.slowMotionMs - deltaMs);
    this.state.hitStopMs = Math.max(0, this.state.hitStopMs - deltaMs);
    this.state.bossDefeatMs = Math.max(0, this.state.bossDefeatMs - deltaMs);
    const delta = Math.min(deltaMs, 100);
    if (this.state.hitStopMs === 0) {
      for (let step = 0; step < this.state.timeScale; step += 1) {
        const effectScale = this.state.slowMotionMs > 0 ? 0.35 : 1;
        this.advance(delta * effectScale);
      }
    }
    this.notify(deltaMs === 0);
  }

  private advance(delta: number): void {
    this.state.elapsedMs += delta;
    this.updateSpawning(delta);
    for (let index = 0; index < this.state.archerCount; index += 1) {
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
    updateGuardian(this.state, delta);
    const castleDestroyed = moveMonsters(this.state, delta);
    removeDefeatedMonsters(this.state);
    if (castleDestroyed) this.failWave();
    else this.checkWaveComplete();
  }

  private updateSpawning(deltaMs: number): void {
    if (this.state.phase === 'idle') {
      this.idleGroupTimer -= deltaMs;
      if (
        this.idleGroupRemaining === 0 &&
        this.idleGroupTimer <= 0 &&
        this.state.monsters.length < BALANCE.idle.maxActiveMonsters
      ) {
        this.idleGroupRemaining = this.random() < 0.5 ? 4 : 6;
        this.idleGroupTimer = BALANCE.idle.groupIntervalMs;
        this.spawnTimer = 0;
      }
      if (this.idleGroupRemaining > 0) {
        this.spawnTimer -= deltaMs;
        if (this.spawnTimer <= 0) {
          spawnMonster(this.state, 'ground', 0, this.random, this.getId);
          this.idleGroupRemaining -= 1;
          this.spawnTimer = BALANCE.idle.spawnIntervalMs;
        }
      }
      return;
    }

    if (this.state.waveRemainingToSpawn <= 0 || this.state.activeWave === null) return;
    if (this.state.monsters.length >= BALANCE.wave.maxActiveMonsters) return;
    this.spawnTimer -= deltaMs;
    while (
      this.spawnTimer <= 0 &&
      this.state.waveRemainingToSpawn > 0 &&
      this.state.monsters.length < BALANCE.wave.maxActiveMonsters
    ) {
      const airChance = this.waveAirRemaining / this.state.waveRemainingToSpawn;
      const kind = this.bossPending ? 'ground' : this.random() < airChance ? 'air' : 'ground';
      spawnMonster(
        this.state,
        kind,
        this.state.activeWave,
        this.random,
        this.getId,
        this.bossPending,
      );
      this.bossPending = false;
      if (kind === 'air') this.waveAirRemaining -= 1;
      this.state.waveRemainingToSpawn -= 1;
      this.spawnTimer += waveSpawnInterval(this.state.activeWave);
    }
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
    this.idleGroupTimer = BALANCE.idle.groupIntervalMs;
    if (this.state.autoWave) this.startWave();
  }

  private failWave(): void {
    this.state.autoWave = false;
    failWave(this.state);
    this.idleGroupRemaining = 0;
    this.idleGroupTimer = BALANCE.idle.groupIntervalMs;
  }
}
