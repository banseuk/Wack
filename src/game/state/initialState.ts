import { BALANCE } from '../../data/balance';
import { ELEMENTS } from '../../data/units';
import type { GameState } from './GameState';

export function createInitialState(): GameState {
  return {
    phase: 'idle',
    autoWave: false,
    archerTiers: Array(BALANCE.archer.initialCount).fill(0),
    archersRecruited: BALANCE.archer.initialCount,
    mages: [{ element: 'fire', tier: 0, attackTimerMs: 0, skillTimerMs: ELEMENTS.fire.intervalMs }],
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
    archerSpeedLevel: 0,
    mageCount: BALANCE.mage.initialCount,
    guardianHealth: BALANCE.guardian.initialHealth,
    guardianMaxHealth: BALANCE.guardian.initialHealth,
    guardianAttackTimerMs: 0,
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
