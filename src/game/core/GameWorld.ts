import {
  BALANCE,
  waveAirCount,
  waveMonsterCount,
  waveSpawnInterval,
  type MonsterKind,
  type TargetMode,
} from '../../data/balance';
import type { GameState, MonsterState } from '../state/GameState';
import {
  buyArcher,
  buyMage,
  recruitGuardian,
  upgradeArcherDamage,
  upgradeCastle,
} from '../systems/economy';
import {
  activateFrost,
  fireArcher,
  fireMage,
  moveMonsters,
  moveProjectiles,
  removeDefeatedMonsters,
  updateGuardian,
} from '../systems/combat';
import { emitEvent } from '../systems/events';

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
    this.state = {
      phase: 'idle',
      timeScale: 1,
      pausedFrom: 'idle',
      clearedWave: 0,
      activeWave: null,
      gold: BALANCE.initialGold,
      castleHealth: BALANCE.castleHealth,
      castleMaxHealth: BALANCE.castleHealth,
      castleLevel: 1,
      archerCount: BALANCE.archer.initialCount,
      archerAttackTimersMs: Array.from(
        { length: BALANCE.archer.initialCount },
        (_, index) => (index * BALANCE.archer.attackIntervalMs) / BALANCE.archer.squadSize,
      ),
      archerDamageLevel: 0,
      mageCount: BALANCE.mage.initialCount,
      guardianHealth: BALANCE.guardian.initialHealth,
      guardianMaxHealth: BALANCE.guardian.initialHealth,
      guardianAttackTimerMs: 0,
      mageAttackTimerMs: 0,
      frostCooldownMs: 0,
      waveTotal: 0,
      waveDefeated: 0,
      elapsedMs: 0,
      events: [],
      nextEventId: 1,
      targetMode: 'nearest',
      targetZone: { start: 300, end: 620 },
      monsters: [],
      projectiles: [],
      waveRemainingToSpawn: 0,
      message: '자동 사냥 중 · 웨이브를 시작할 수 있습니다.',
    };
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
    this.state.message = `${wave} 웨이브 시작!`;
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
    const success = buyArcher(this.state);
    this.notify();
    return success;
  }

  upgradeArcherDamage(): boolean {
    const success = upgradeArcherDamage(this.state);
    this.notify();
    return success;
  }

  buyMage(): boolean {
    if (this.state.phase === 'paused') return false;
    const success = buyMage(this.state);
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

  activateFrost(): boolean {
    const success = activateFrost(this.state);
    this.notify();
    return success;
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
    this.state.frostCooldownMs = Math.max(0, this.state.frostCooldownMs - delta);
    for (let index = 0; index < this.state.archerCount; index += 1) {
      const remaining = (this.state.archerAttackTimersMs[index] ?? 0) - delta;
      this.state.archerAttackTimersMs[index] =
        remaining <= 0 && fireArcher(this.state, index, this.getId)
          ? BALANCE.archer.attackIntervalMs
          : Math.max(0, remaining);
    }
    this.state.mageAttackTimerMs -= delta;
    if (this.state.mageAttackTimerMs <= 0) {
      fireMage(this.state, this.getId);
      this.state.mageAttackTimerMs = BALANCE.mage.attackIntervalMs;
    }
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
      if (this.idleGroupRemaining === 0 && this.idleGroupTimer <= 0) {
        this.idleGroupRemaining = this.random() < 0.5 ? 2 : 3;
        this.idleGroupTimer = BALANCE.idle.groupIntervalMs;
        this.spawnTimer = 0;
      }
      if (this.idleGroupRemaining > 0) {
        this.spawnTimer -= deltaMs;
        if (this.spawnTimer <= 0) {
          this.spawnMonster('ground', 0);
          this.idleGroupRemaining -= 1;
          this.spawnTimer = BALANCE.idle.spawnIntervalMs;
        }
      }
      return;
    }

    if (this.state.waveRemainingToSpawn <= 0 || this.state.activeWave === null) return;
    this.spawnTimer -= deltaMs;
    if (this.spawnTimer <= 0) {
      const airChance = this.waveAirRemaining / this.state.waveRemainingToSpawn;
      const kind = this.random() < airChance ? 'air' : 'ground';
      this.spawnMonster(kind, this.state.activeWave);
      if (kind === 'air') this.waveAirRemaining -= 1;
      this.state.waveRemainingToSpawn -= 1;
      this.spawnTimer = waveSpawnInterval(this.state.activeWave);
    }
  }

  private spawnMonster(kind: MonsterKind, wave: number): void {
    const template = BALANCE.monster[kind];
    const health = Math.ceil(template.health * (1 + wave * BALANCE.wave.healthGrowth));
    const monster: MonsterState = {
      id: this.getId(),
      kind,
      x: BALANCE.spawnX,
      y: kind === 'air' ? BALANCE.airY : BALANCE.groundY,
      health,
      maxHealth: health,
      speed:
        template.speed *
        (wave === 0 ? 1 : BALANCE.wave.speedMultiplier * (1 + wave * BALANCE.wave.speedGrowth)),
      damage: template.damage,
      gold: template.gold,
    };
    this.state.monsters.push(monster);
  }

  private checkWaveComplete(): void {
    const wave = this.state.activeWave;
    if (this.state.phase !== 'wave' || wave === null) return;
    if (this.state.waveRemainingToSpawn > 0 || this.state.monsters.length > 0) return;
    this.state.clearedWave = wave;
    const reward = BALANCE.wave.completionGold + wave * BALANCE.wave.completionGrowth;
    this.state.gold += reward;
    this.state.activeWave = null;
    this.state.phase = 'idle';
    this.state.projectiles = [];
    this.state.castleHealth = this.state.castleMaxHealth;
    this.idleGroupTimer = BALANCE.idle.groupIntervalMs;
    this.state.message = `${wave} 웨이브 완료 · 보상 +${reward}G`;
    emitEvent(this.state, 'gold', 500, 155, reward);
  }

  private failWave(): void {
    const failedWave = this.state.activeWave ?? 1;
    const previousWave = Math.max(1, failedWave - 1);
    this.state.clearedWave = previousWave - 1;
    this.state.activeWave = null;
    this.state.phase = 'idle';
    this.state.waveRemainingToSpawn = 0;
    this.state.monsters = [];
    this.state.projectiles = [];
    this.state.castleHealth = this.state.castleMaxHealth;
    this.idleGroupRemaining = 0;
    this.idleGroupTimer = BALANCE.idle.groupIntervalMs;
    this.state.message = `성 파괴! ${previousWave} 웨이브로 강등 · 자동 사냥 후 재도전`;
    emitEvent(this.state, 'castle', BALANCE.castleX, BALANCE.groundY);
  }
}
