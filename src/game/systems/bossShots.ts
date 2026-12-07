import { BALANCE } from '../../data/balance';
import { BEHAVIORS } from '../../data/behaviors';
import type { GameState, MonsterState } from '../state/GameState';
import { recordCastleDamage } from './battleReport';
import { emitEvent } from './events';

/** 성벽 쪽 투사체 도착 높이. 피해 표시 이벤트와 같은 위치를 쓴다. */
export const BOSS_SHOT_TARGET_Y = 120;

/** 10웨이브 기준 강공격 피해에 웨이브 성장 배율을 곱한다. 성 방어력 감쇠 전 값. */
export function bossSkillRawDamage(wave: number): number {
  const growth = 1 + Math.max(0, wave - 10) * BALANCE.boss.skillDamageGrowthPerWave;
  return BALANCE.boss.skillDamage * BEHAVIORS.boss.damageMultiplier * growth;
}

export function bossSkillDamage(state: GameState, wave: number): number {
  return Math.max(1, Math.round((bossSkillRawDamage(wave) * 100) / (100 + state.castleDefense)));
}

export function launchBossShot(state: GameState, boss: MonsterState): void {
  const wave = state.activeWave ?? 10;
  const distance = Math.hypot(boss.x - BALANCE.castleX, boss.y - BOSS_SHOT_TARGET_Y);
  const flightMs = Math.min(
    BALANCE.boss.shotMaxFlightMs,
    Math.max(BALANCE.boss.shotMinFlightMs, (distance / BALANCE.boss.shotSpeed) * 1000),
  );
  state.bossShots.push({
    id: (state.bossShots.at(-1)?.id ?? 0) + 1,
    fromX: boss.x,
    fromY: boss.y - 40,
    elapsedMs: 0,
    flightMs,
    damage: bossSkillDamage(state, wave),
  });
  state.message = '보스 강공격! 투사체가 성으로 날아옵니다';
}

/** 반환값: 이번 구간에 성이 무너졌는지. */
export function updateBossShots(state: GameState, deltaMs: number): boolean {
  if (state.phase !== 'wave' || state.bossShots.length === 0) return false;
  const flying = [];
  for (const shot of state.bossShots) {
    shot.elapsedMs += deltaMs;
    if (shot.elapsedMs < shot.flightMs) {
      flying.push(shot);
      continue;
    }
    recordCastleDamage(state, shot.damage);
    state.castleHealth = Math.max(0, state.castleHealth - shot.damage);
    state.message = `보스 강공격 적중! 성 -${shot.damage} HP`;
    emitEvent(state, 'castle', BALANCE.castleX, BOSS_SHOT_TARGET_Y, shot.damage);
  }
  state.bossShots = flying;
  return state.castleHealth === 0;
}
