import type Phaser from 'phaser';
import type { Particle, Shape } from './effectShapes';

type Graphics = Phaser.GameObjects.Graphics;

/** 암흑의 마법사 팔레트: 검은 핵, 검보라 그림자, 보라 마력, 자홍 하이라이트. */
export const DARK = {
  deep: 0x1a0f2e,
  violet: 0x5b2a86,
  magenta: 0xc04bff,
  glow: 0xe7b3ff,
} as const;

/** 풀 기반 이펙트를 만드는 쪽(BattleEffects)이 제공하는 최소 기능. */
export interface EffectSink {
  rand(): number;
  spark(
    x: number,
    y: number,
    angle: number,
    speed: number,
    color: number,
    size: number,
    gravity: number,
    shape: Shape,
    life: number,
  ): Particle | undefined;
  ring(x: number, y: number, color: number, max: number, squash: number, life: number): void;
}

/** 떠 있는 엘리멘털 마법사 둘레의 맥동하는 다크 오라와 공전하는 마력 입자. */
export function drawDarkAura(
  g: Graphics,
  x: number,
  y: number,
  time: number,
  seed: number,
  attacking = false,
): void {
  const pulse = Math.sin(time * 0.006 + seed);
  g.fillStyle(DARK.deep, (attacking ? 0.48 : 0.34) + pulse * 0.06).fillCircle(
    x,
    y,
    (attacking ? 27 : 24) + pulse * 3,
  );
  g.fillStyle(DARK.violet, 0.16).fillCircle(x, y, 17);
  g.lineStyle(1, DARK.magenta, 0.45 + pulse * 0.15).strokeCircle(x, y, 26 + pulse * 3);
  for (let i = 0; i < 3; i += 1) {
    const angle = time * 0.003 + seed + (i * Math.PI * 2) / 3;
    g.fillStyle(DARK.magenta, 0.8).fillRect(
      Math.round(x + Math.cos(angle) * 22) - 1,
      Math.round(y + Math.sin(angle) * 9) - 1,
      3,
      3,
    );
  }
  if (attacking) {
    g.lineStyle(2, DARK.glow, 0.45).strokeCircle(x, y, 31 + pulse * 2);
    g.fillStyle(DARK.deep, 0.8).fillCircle(x, y, 7);
    g.fillStyle(DARK.glow, 0.9).fillCircle(x + 2, y - 2, 2);
  }
}
