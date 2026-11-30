import type { MonsterState } from '../state/GameState';
import type { TargetMode } from '../../data/balance';

export function chooseTarget(
  monsters: readonly MonsterState[],
  originX: number,
  range: number,
  mode: TargetMode,
  zone: { start: number; end: number },
): MonsterState | undefined {
  const inRange = monsters.filter(
    (monster) => monster.health > 0 && Math.abs(monster.x - originX) <= range,
  );
  const preferred =
    mode === 'zone'
      ? inRange.filter((monster) => monster.x >= zone.start && monster.x <= zone.end)
      : inRange;
  const candidates = preferred.length > 0 ? preferred : inRange;
  return candidates.reduce<MonsterState | undefined>((nearest, monster) => {
    if (!nearest) return monster;
    return Math.abs(monster.x - originX) < Math.abs(nearest.x - originX) ? monster : nearest;
  }, undefined);
}
