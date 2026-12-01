import type { MonsterState, TargetCache } from '../state/GameState';

function nearestInRange(
  monsters: readonly MonsterState[],
  originX: number,
  range: number,
): MonsterState | undefined {
  let best: MonsterState | undefined;
  let bestDistance = Infinity;
  for (const monster of monsters) {
    if (monster.health <= 0) continue;
    const distance = Math.abs(monster.x - originX);
    if (distance <= range && distance < bestDistance) {
      best = monster;
      bestDistance = distance;
    }
  }
  return best;
}

/**
 * 여러 유닛이 함께 쓰는 대상 캐시. 캐시 대상이 살아 있고 사거리 안이면 retargetMs가 지날 때까지
 * 그대로 쓰고, 대상이 사라졌거나 간격이 지나면 한 번만 전수 탐색한다.
 * 시간은 게임 시간(delta)으로 줄어들어 FPS·배속과 무관하다.
 */
export function cachedTarget(
  cache: TargetCache,
  monsters: readonly MonsterState[],
  originX: number,
  range: number,
  deltaMs: number,
  retargetMs: number,
): MonsterState | undefined {
  cache.retargetMs -= deltaMs;
  if (cache.targetId !== null && cache.retargetMs > 0) {
    const current = monsters.find((monster) => monster.id === cache.targetId);
    if (current && current.health > 0 && Math.abs(current.x - originX) <= range) return current;
  }
  const target = nearestInRange(monsters, originX, range);
  cache.targetId = target?.id ?? null;
  cache.retargetMs = retargetMs;
  return target;
}
