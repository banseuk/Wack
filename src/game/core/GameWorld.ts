import { completeWave, failWave } from '../systems/waveLifecycle';
import { spawnMonster } from '../systems/spawning';
import { upgradeGuardian } from '../systems/guardianGrowth';
import type { GuardianUpgrade } from '../../data/progression';
import { newSpeciesAt } from '../../data/monsters';
import { updateMagic } from '../systems/magic';
import { promoteArchers } from '../systems/fusion';
import {
  BALANCE,
  archerTierAttackInterval,
  waveAirCount,
  waveMonsterCount,
  waveSpawnInterval,
  type TargetMode,
} from '../../data/balance';
import type { GameState } from '../state/GameState';
import {
  batchAction,
  buyArcher,
  buyMage,
  recruitGuardian,
  upgradeArcherDamage,
  upgradeArcherSpeed,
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

import { createInitialState } from '../state/initialState';

type Listener = (state: GameState) => void;

export class GameWorld {
  readonly state: GameState;
  private listeners = new Set<Listener>();
  private nextEntityId = 1;
  private spawnTimer = 0;
  private idleGroupTimer = BALANCE.idle.groupIntervalMs;
  private idleGroupRemaining = 2;
  private waveAirRemaining = 0;
  private readonly random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
    this.state = createInitialState();
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => this.listeners.delete(listener);
  }

  private notify(): void {
    for (const listener of this.listeners) listener(this.state);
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
    this.state.waveRemainingToSpawn = waveMonsterCount(wave);
    this.state.waveTotal = this.state.waveRemainingToSpawn;
    this.state.waveDefeated = 0;
    this.waveAirRemaining = waveAirCount(wave);
    this.state.monsters = [];
    this.state.projectiles = [];
    this.spawnTimer = 0;
    this.idleGroupRemaining = 0;
    const newcomer = newSpeciesAt(wave);
    this.state.message = newcomer
      ? `${wave} 웨이브 시작! 새로운 적 등장: ${newcomer}`
      : `${wave} 웨이브 시작!`;
    emitEvent(this.state, 'wave', 500, 180);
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
    this.state.timeScale = this.state.timeScale === 1 ? 2 : 1;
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

  buyArcher(): boolean {
    if (this.state.phase === 'paused') return false;
    const success = buyArcher(this.state);
    this.notify();
    return success;
  }

  upgradeArcherDamage(): boolean {
    if (this.state.phase === 'paused') return false;
    const success = upgradeArcherDamage(this.state);
    this.notify();
    return success;
  }

  upgradeArcherSpeed(): boolean {
    if (this.state.phase === 'paused') return false;
    const success = upgradeArcherSpeed(this.state);
    this.notify();
    return success;
  }

  /** '궁수 레벨 강화': 같은 등급 10명을 상위 궁수 1명으로 승급한다(무료, 1회). */
  promoteArchers(): boolean {
    if (this.state.phase === 'paused') return false;
    const success = promoteArchers(this.state);
    this.notify();
    return success;
  }

  buyMage(): boolean {
    if (this.state.phase === 'paused') return false;
    const success = buyMage(this.state, this.random);
    this.notify();
    return success;
  }

  upgradeCastle(): boolean {
    if (this.state.phase === 'paused') return false;
    const success = upgradeCastle(this.state);
    this.notify();
    return success;
  }

  recruitGuardian(): boolean {
    if (this.state.phase === 'paused') return false;
    const success = recruitGuardian(this.state);
    this.notify();
    return success;
  }

  upgradeGuardian(kind: GuardianUpgrade): boolean {
    const success = upgradeGuardian(this.state, kind);
    this.notify();
    return success;
  }

  buyArchers(count = 10): void {
    if (this.state.phase === 'paused') return;
    batchAction(this.state, count, 'archerRecruit', () => buyArcher(this.state));
    this.notify();
  }

  buyMages(count = 10): void {
    if (this.state.phase === 'paused') return;
    batchAction(this.state, count, 'mageSummon', () => buyMage(this.state, this.random));
    this.notify();
  }

  upgradeArchersDamage(count = 10): void {
    if (this.state.phase === 'paused') return;
    batchAction(this.state, count, 'archerDamage', () => upgradeArcherDamage(this.state));
    this.notify();
  }

  upgradeArchersSpeed(count = 10): void {
    if (this.state.phase === 'paused') return;
    batchAction(this.state, count, 'archerSpeed', () => upgradeArcherSpeed(this.state));
    this.notify();
  }

  upgradeMages(count = 10): void {
    if (this.state.phase === 'paused') return;
    batchAction(this.state, count, 'mageUpgrade', () => upgradeMage(this.state));
    this.notify();
  }

  update(deltaMs: number): void {
    if (this.state.phase === 'paused') return;
    const delta = Math.min(deltaMs, 100);
    for (let step = 0; step < this.state.timeScale; step += 1) {
      this.advance(delta);
    }
    this.notify();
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
    moveProjectiles(this.state, delta);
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
      const kind = this.random() < airChance ? 'air' : 'ground';
      spawnMonster(this.state, kind, this.state.activeWave, this.random, this.getId);
      if (kind === 'air') this.waveAirRemaining -= 1;
      this.state.waveRemainingToSpawn -= 1;
      this.spawnTimer += waveSpawnInterval(this.state.activeWave);
    }
  }

  private checkWaveComplete(): void {
    const wave = this.state.activeWave;
    if (this.state.phase !== 'wave' || wave === null) return;
    if (this.state.waveRemainingToSpawn > 0 || this.state.monsters.length > 0) return;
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
