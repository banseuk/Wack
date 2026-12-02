import type Phaser from 'phaser';

type Graphics = Phaser.GameObjects.Graphics;
const block = (g: Graphics, color: number, x: number, y: number, w: number, h: number) =>
  g.fillStyle(color).fillRect(Math.round(x), Math.round(y), w, h);

export function drawGuardian(
  g: Graphics,
  x: number,
  y: number,
  time: number,
  health: number,
  attacking = false,
): void {
  if (health <= 0) return;
  const bob = Math.sin(time * 0.006) > 0 ? 1 : 0;
  g.fillStyle(0x162824, 0.5).fillEllipse(x, y + 8, 36, 8);
  block(g, 0x3a463c, x - 8, y - 24 + bob, 18, 26);
  block(g, 0x7e8f79, x - 5, y - 20 + bob, 13, 18);
  block(g, 0xc3bda0, x - 7, y - 24 + bob, 19, 5);
  block(g, 0x393a37, x - 6, y - 3, 6, 11);
  block(g, 0x393a37, x + 5, y - 3, 6, 11);
  block(g, 0xd5b996, x - 3, y - 36 + bob, 10, 12);
  block(g, 0x5d5148, x - 5, y - 39 + bob, 14, 8);
  block(g, 0xc6c1a4, x - 6, y - 34 + bob, 16, 4);
  block(g, 0x9b6145, x - 13, y - 22 + bob, 7, 17);
  block(g, 0xc9b78b, x - 15, y - 25 + bob, 10, 22);
  block(g, 0x6b754e, x - 12, y - 20 + bob, 4, 13);
  const weaponX = attacking ? x + 25 : x + 13;
  const weaponY = attacking ? y - 42 + bob : y - 30 + bob;
  block(g, 0xd7d4c4, weaponX, weaponY, 3, 31);
  block(g, 0xe8dbc0, weaponX - 3, weaponY - 1, 9, 3);
  block(g, 0x72533f, x + 14, y - 1 + bob, 3, 8);
  if (attacking) {
    g.lineStyle(4, 0xffe7a6, 0.8).lineBetween(x + 8, y - 5, x + 48, y - 48);
    g.lineStyle(1, 0xffffff, 0.65).lineBetween(x + 5, y - 1, x + 55, y - 55);
  }
}
