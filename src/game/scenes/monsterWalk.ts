import type { MonsterWalkSheet } from '../../data/monsterAssets';

/**
 * 지상 몬스터는 프레임을 시간이 아닌 이동 거리로 고른다. 멈추면 발도 멈추고,
 * 둔화·돌진처럼 속도가 바뀌어도 발이 땅에서 미끄러지지 않는다(-x 방향으로 걷는다).
 * 공중 몬스터는 정지 중에도 날갯짓하도록 경과 시간으로 고른다.
 */
export function monsterWalkFrame(
  sheet: MonsterWalkSheet,
  x: number,
  id: number,
  elapsedMs: number,
): number {
  const progress =
    'strideLength' in sheet
      ? -x / sheet.strideLength + (id * 2) / sheet.frames
      : elapsedMs / sheet.cycleMs + (id * 2) / sheet.frames;
  const index = Math.floor(progress * sheet.frames);
  return ((index % sheet.frames) + sheet.frames) % sheet.frames;
}
