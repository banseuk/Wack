import { STORM_ARCHER } from '../../data/units';
import {
  BALANCE,
  archerBowPosition,
  archerKnockbackChance,
  archerTierDamage,
} from '../../data/balance';
import type { GameState, MonsterState } from '../state/GameState';
import { chooseTarget } from './targeting';
import { emitEvent } from './events';
import { acquireProjectile } from './projectilePool';

interface Point {
  x: number;
  y: number;
}

/** 활에서 aim 방향으로 뻗는 직선이 지나는 살아 있는 몬스터 수(최대 maxTargets). */
function countOnRay(monsters: readonly MonsterState[], bow: Point, aim: Point): number {
  const dx = aim.x - bow.x;
  const dy = aim.y - bow.y;
  const length = Math.hypot(dx, dy) || 1;
  const ux = dx / length;
  const uy = dy / length;
  let count = 0;
  for (const monster of monsters) {
    if (monster.health <= 0) continue;
    const rx = monster.x - bow.x;
    const ry = monster.y - bow.y;
    // 활 뒤쪽은 제외하고, 직선과의 수직 거리가 판정 반경 안이면 관통 후보다.
    if (rx * ux + ry * uy <= 0 || Math.abs(rx * uy - ry * ux) > STORM_ARCHER.hitRadius) continue;
    count += 1;
    if (count >= STORM_ARCHER.maxTargets) break;
  }
  return count;
}

/**
 * 직선 화살이 가장 많이 관통하도록 겨눌 지점. 대상 주변 몬스터 몇 마리를 지나는 직선만 비교하므로
 * 비용은 aimCandidates × 몬스터 수로 제한된다. 동률이면 원래 대상을 겨눈다.
 */
export function stormAimPoint(monsters: readonly MonsterState[], bow: Point, target: Point): Point {
  let best: Point = target;
  let bestCount = countOnRay(monsters, bow, target);
  let checked = 1;
  for (const monster of monsters) {
    if (checked >= STORM_ARCHER.aimCandidates || bestCount >= STORM_ARCHER.maxTargets) break;
    if (monster.health <= 0 || monster === target) continue;
    if (Math.abs(monster.x - target.x) > STORM_ARCHER.aimClusterRadius) continue;
    checked += 1;
    const count = countOnRay(monsters, bow, monster);
    if (count > bestCount) {
      best = monster;
      bestCount = count;
    }
  }
  return best;
}

/** 3차 궁수 화살 1발: 중력·유도 없이 겨눈 방향으로 일정 속도로 날아가며 최대 STORM_ARCHER.maxTargets명(7명)을 관통한다. */
export function fireStormArrow(state: GameState, index: number, nextId: () => number): boolean {
  const bow = archerBowPosition(index);
  const target = chooseTarget(
    state.monsters,
    bow.x,
    BALANCE.archer.range,
    state.targetMode,
    state.targetZone,
  );
  if (!target) return false;
  const aim = stormAimPoint(state.monsters, bow, target);
  const length = Math.hypot(aim.x - bow.x, aim.y - bow.y) || 1;
  const speed = STORM_ARCHER.projectileSpeed;
  const id = nextId();
  if (id % STORM_ARCHER.arrowEventEvery === 0) emitEvent(state, 'arrow', bow.x, bow.y);
  state.projectiles.push(
    acquireProjectile({
      id,
      x: bow.x,
      y: bow.y,
      targetId: target.id,
      damage: archerTierDamage(STORM_ARCHER.tier, state.archerDamageLevel),
      speed,
      kind: 'storm',
      // 넉백 강화는 ★3에도 적용한다. 넉백된 몬스터는 3초 면역이라 연속 사격으로도 상시 경직되지 않는다.
      knockbackChance: archerKnockbackChance(state.archerKnockbackLevel),
      pierceLeft: STORM_ARCHER.maxTargets - 1,
      hitIds: [],
      vx: ((aim.x - bow.x) / length) * speed,
      vy: ((aim.y - bow.y) / length) * speed,
    }),
  );
  return true;
}

/**
 * 3차 궁수의 연속 사격 타이머. 틱이 발사 간격보다 길어도 남은 시간을 이어 받아(최대 maxShotsPerStep발)
 * 초당 발사 수가 FPS와 무관하게 유지된다. 대상이 없으면 다음 대상이 나타나는 즉시 쏜다.
 */
export function advanceStormArcher(
  state: GameState,
  index: number,
  deltaMs: number,
  nextId: () => number,
): void {
  let timer = (state.archerAttackTimersMs[index] ?? 0) - deltaMs;
  let shots = 0;
  while (timer <= 0 && shots < STORM_ARCHER.maxShotsPerStep) {
    if (!fireStormArrow(state, index, nextId)) {
      timer = 0;
      break;
    }
    timer += STORM_ARCHER.streamIntervalMs;
    shots += 1;
  }
  state.archerAttackTimersMs[index] = Math.max(0, timer);
}
