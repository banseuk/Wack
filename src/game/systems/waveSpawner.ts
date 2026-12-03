import { BALANCE, waveAirCount, waveSpawnInterval } from '../../data/balance';
import type { GameState } from '../state/GameState';
import { spawnMonster } from './spawning';

export class WaveSpawner {
  private spawnTimer = 0;
  private idleGroupTimer = BALANCE.idle.groupIntervalMs;
  private idleGroupRemaining = 2;
  private waveAirRemaining = 0;
  private bossPending = false;
  constructor(
    private state: GameState,
    private random: () => number,
    private getId: () => number,
  ) {}
  begin(wave: number): void {
    this.waveAirRemaining = waveAirCount(wave);
    this.bossPending = wave % 10 === 0;
    this.spawnTimer = 0;
    this.idleGroupRemaining = 0;
  }
  finish(): void {
    this.idleGroupRemaining = 0;
    this.idleGroupTimer = BALANCE.idle.groupIntervalMs;
  }
  update(deltaMs: number): void {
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
}
