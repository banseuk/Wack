import type Phaser from 'phaser';
import type { ProjectileState } from '../state/GameState';

type Graphics = Phaser.GameObjects.Graphics;

/** Draws a mage's basic attack in the shape of its element. */
export function drawSpellProjectile(g: Graphics, projectile: ProjectileState, time: number): void {
  const { x, y } = projectile;
  const angle = Math.atan2((projectile.impactY ?? y) - y, (projectile.impactX ?? x + 1) - x);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const flicker = Math.sin(time * 0.05 + projectile.id);
  switch (projectile.element ?? 'fire') {
    case 'fire':
      for (let i = 4; i >= 1; i -= 1) {
        g.fillStyle(i > 2 ? 0xc8402a : 0xff8a34, 0.25 + 0.12 * (4 - i));
        g.fillCircle(x - cos * i * 5, y - sin * i * 5 + flicker * (i * 0.6), 9 - i * 1.4);
      }
      g.fillStyle(0xff9a3c).fillCircle(x, y, 8);
      g.fillStyle(0xffe08a).fillCircle(x + cos * 2, y + sin * 2 - 1, 4.5);
      break;
    case 'water':
      for (let i = 1; i <= 3; i += 1) {
        g.fillStyle(0x9ad8f8, 0.6 - i * 0.15).fillCircle(
          x - cos * i * 7 - sin * Math.sin(time * 0.02 + i) * 4,
          y - sin * i * 7 + cos * Math.sin(time * 0.02 + i) * 4,
          3 - i * 0.6,
        );
      }
      g.fillStyle(0x2a7ac0, 0.35).fillEllipse(x, y, 20 + flicker * 2, 16 - flicker * 2);
      g.fillStyle(0x4aa8e8).fillEllipse(x, y, 13 + flicker, 11 - flicker);
      g.fillStyle(0xe0f6ff).fillCircle(x - 2, y - 2, 2.5);
      break;
    case 'lightning': {
      const points: Phaser.Types.Math.Vector2Like[] = [];
      for (let i = 0; i <= 5; i += 1) {
        const jitter = i === 0 || i === 5 ? 0 : Math.sin(time * 0.09 + i * 3.1 + projectile.id) * 5;
        points.push({ x: x - cos * i * 6 - sin * jitter, y: y - sin * i * 6 + cos * jitter });
      }
      g.lineStyle(5, 0xa890ff, 0.4).strokePoints(points);
      g.lineStyle(2, 0xfff6a0).strokePoints(points);
      g.fillStyle(0xfff27a, 0.45).fillCircle(x, y, 9);
      g.fillStyle(0xffffff).fillCircle(x, y, 4);
      break;
    }
    case 'earth': {
      const spin = time * 0.012 + projectile.id;
      const corners: Phaser.Types.Math.Vector2Like[] = [];
      for (let i = 0; i < 6; i += 1) {
        const a = spin + (i / 6) * Math.PI * 2;
        const r = i % 2 ? 6 : 8;
        corners.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r });
      }
      g.fillStyle(0x8a7a64, 0.35).fillCircle(x - cos * 10, y - sin * 10, 5);
      g.fillStyle(0x5a4630).fillPoints(corners, true);
      g.fillStyle(0x9e7a4a).fillCircle(x - 1, y - 1, 4);
      g.fillStyle(0x9ccf5a).fillRect(x - 3, y - 5, 3, 2);
      break;
    }
    case 'ice':
      g.fillStyle(0xbaf4ff, 0.3).fillCircle(x - cos * 10, y - sin * 10, 4);
      g.fillStyle(0x6ac4e8).fillTriangle(
        x + cos * 12,
        y + sin * 12,
        x - sin * 4,
        y + cos * 4,
        x + sin * 4,
        y - cos * 4,
      );
      g.fillStyle(0xe8fcff).fillTriangle(
        x - cos * 10,
        y - sin * 10,
        x - sin * 4,
        y + cos * 4,
        x + sin * 4,
        y - cos * 4,
      );
      g.fillStyle(0xffffff).fillCircle(x + cos * 3, y + sin * 3, 1.5);
      break;
  }
}
