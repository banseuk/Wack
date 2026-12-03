import type Phaser from 'phaser';
import type { ProjectileState } from '../state/GameState';

type Graphics = Phaser.GameObjects.Graphics;

/** ★3 폭풍 궁수 팔레트: 청은 갑주, 금 장식, 하늘빛 마력. */
export const STORM_COLORS = {
  steel: 0x3c5f86,
  plate: 0x8fb3d6,
  gold: 0xf2cf6b,
  energy: 0x7fe4ff,
  core: 0xf4fdff,
} as const;

/**
 * ★3 궁수 덧그림(픽셀 사각형만 사용): 어깨 갑주·금 투구 장식, 몸보다 큰 장궁, 활대를 따라 흐르는 마력 점.
 * 사격 중에는 시위가 당겨지고 활 끝이 빛난다. 기존 스프라이트 위에 얹어 픽셀아트 톤을 유지한다.
 */
export function drawStormArcher(
  g: Graphics,
  x: number,
  y: number,
  elapsedMs: number,
  index: number,
  firing: boolean,
): void {
  const c = STORM_COLORS;
  // 망토 끝자락과 어깨 갑주.
  g.fillStyle(c.steel, 0.9).fillRect(x - 9, y - 26, 4, 14);
  g.fillStyle(c.plate).fillRect(x - 6, y - 29, 12, 3);
  g.fillStyle(c.gold)
    .fillRect(x - 6, y - 29, 2, 3)
    .fillRect(x + 4, y - 29, 2, 3);
  // 투구 위 금 장식과 등급 표시(하늘빛 마름모).
  g.fillStyle(c.gold)
    .fillRect(x - 3, y - 41, 6, 2)
    .fillRect(x - 1, y - 44, 2, 3);
  g.fillStyle(c.energy).fillTriangle(x, y - 52, x - 4, y - 47, x + 4, y - 47);
  g.fillTriangle(x - 4, y - 47, x + 4, y - 47, x, y - 43);

  // 몸보다 큰 장궁: 활대는 금빛 픽셀 계단, 시위는 하늘빛.
  const bowX = x + 13;
  const top = y - 44;
  const bottom = y - 6;
  const pull = firing ? 4 : 1;
  g.fillStyle(c.gold);
  for (let step = 0; step <= 9; step += 1) {
    const t = step / 9;
    const bend = Math.round(Math.sin(t * Math.PI) * 6);
    g.fillRect(bowX + bend, top + t * (bottom - top), 2, 4);
  }
  g.lineStyle(1, c.energy, firing ? 0.95 : 0.6);
  g.lineBetween(bowX, top + 1, bowX - pull, (top + bottom) / 2);
  g.lineBetween(bowX - pull, (top + bottom) / 2, bowX, bottom + 2);
  // 활대를 따라 위→아래로 흐르는 마력 점 3개.
  for (let spark = 0; spark < 3; spark += 1) {
    const t = (((elapsedMs * 0.0016 + index * 0.37 + spark / 3) % 1) + 1) % 1;
    const bend = Math.sin(t * Math.PI) * 6;
    g.fillStyle(c.energy, 0.85).fillRect(bowX + bend - 1, top + t * (bottom - top), 3, 3);
  }
  if (firing) {
    const flicker = 0.35 + 0.25 * Math.sin(elapsedMs * 0.06 + index);
    g.fillStyle(c.energy, flicker).fillCircle(bowX + 4, y - 17, 5);
    g.fillStyle(c.core, 0.9).fillRect(bowX + 2, y - 18, 4, 2);
  }
}

/**
 * ★3 에너지 화살: 길게 뻗은 빛줄기와 잔상, 날카로운 화살촉. 같은 직선 위로 연속 발사되면 잔상이 이어져
 * 하나의 화살 줄기처럼 보인다. 잔상은 반투명이라 몬스터·보스를 가리지 않는다.
 */
export function drawStormArrow(g: Graphics, projectile: ProjectileState): void {
  const c = STORM_COLORS;
  const vx = projectile.vx ?? 1;
  const vy = projectile.vy ?? 0;
  const length = Math.hypot(vx, vy) || 1;
  const cos = vx / length;
  const sin = vy / length;
  const { x, y } = projectile;
  g.lineStyle(5, c.energy, 0.12).lineBetween(x - cos * 70, y - sin * 70, x, y);
  g.lineStyle(3, c.energy, 0.32).lineBetween(x - cos * 38, y - sin * 38, x, y);
  g.lineStyle(1.5, c.core, 0.95).lineBetween(x - cos * 16, y - sin * 16, x + cos * 6, y + sin * 6);
  g.fillStyle(c.core).fillTriangle(
    x + cos * 4 - sin * 3,
    y + sin * 4 + cos * 3,
    x + cos * 14,
    y + sin * 14,
    x + cos * 4 + sin * 3,
    y + sin * 4 - cos * 3,
  );
}
