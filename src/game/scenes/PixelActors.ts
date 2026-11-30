import type Phaser from 'phaser';
import type { MonsterState } from '../state/GameState';

type Graphics = Phaser.GameObjects.Graphics;
const block = (g: Graphics, color: number, x: number, y: number, w: number, h: number) =>
  g.fillStyle(color).fillRect(Math.round(x), Math.round(y), w, h);

export function drawCastle(g: Graphics, level: number): void {
  block(g, 0x263441, 19, 149, 213, 195);
  block(g, 0xb0a38b, 26, 146, 200, 188);
  block(g, 0xd9c8a3, 29, 149, 194, 7);
  block(g, 0x685d59, 19, 132, 47, 203);
  block(g, 0xb4a38b, 23, 131, 39, 202);
  block(g, 0xe4d0a9, 26, 134, 5, 198);
  block(g, 0x6f645c, 177, 114, 52, 221);
  block(g, 0xb4a38b, 181, 111, 44, 221);
  block(g, 0xe4d0a9, 184, 114, 5, 218);
  for (let x = 15; x <= 64; x += 18) block(g, 0xc3b194, x, 118, 12, 16);
  for (let x = 174; x <= 228; x += 18) block(g, 0xc3b194, x, 99, 12, 15);
  for (let x = 66; x <= 174; x += 21) block(g, 0xc7b697, x, 136, 14, 15);
  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const x = 38 + col * 23 + (row % 2 ? 10 : 0);
      if (x > 195) continue;
      block(g, 0x8a806f, x, 169 + row * 30, 18, 2);
      block(g, 0x8a806f, x + 18, 169 + row * 30, 2, 22);
    }
  }
  for (let i = 0; i < 40; i += 1) {
    const x = 38 + ((i * 47) % 154);
    const y = 161 + ((i * 29) % 148);
    block(g, i % 3 ? 0xc8b99a : 0x867c6d, x, y, 4 + (i % 4) * 2, 2);
  }
  block(g, 0x715b54, 77, 145, 7, 62);
  block(g, 0xe1c591, 80, 151, 2, 48);
  block(g, 0x715b54, 151, 145, 7, 62);
  block(g, 0xe1c591, 154, 151, 2, 48);
  block(g, 0x4b4744, 33, 232, 9, 38);
  block(g, 0xe2c88e, 37, 238, 2, 22);
  block(g, 0x4b4744, 211, 228, 9, 38);
  block(g, 0xe2c88e, 215, 234, 2, 22);
  block(g, 0x3c3940, 88, 259, 58, 75);
  block(g, 0x604b43, 94, 265, 46, 69);
  block(g, 0x8d684d, 98, 268, 19, 66);
  block(g, 0x3b3034, 118, 268, 18, 66);
  block(g, 0xe5bd66, 117, 294, 5, 6);
  for (const x of [45, 198]) {
    block(g, 0x3b4851, x, 190, 13, 23);
    block(g, 0x85baca, x + 3, 193, 6, 13);
    block(g, 0xe6d9af, x - 2, 187, 17, 4);
  }
  for (const [x, y] of [
    [94, 272],
    [144, 234],
    [191, 194],
  ] as const) {
    block(g, 0x4c423f, x - 18, y - 44, 36, 36);
    block(g, 0x364d58, x - 14, y - 40, 28, 30);
    block(g, 0xc9af82, x - 20, y - 7, 40, 5);
    block(g, 0xe5d3a5, x - 18, y - 8, 36, 2);
    block(g, 0x70665d, x - 16, y - 1, 32, 3);
    block(g, 0x5e4238, x - 19, y - 43, 3, 29);
    block(g, 0xe0bb78, x - 17, y - 44, 35, 2);
  }
  if (level > 1) {
    block(g, 0xa57845, 28, 152, 197, 5);
    block(g, 0xf4cf7d, 31, 152, 190, 2);
    for (let i = 0; i < Math.min(level - 1, 5); i += 1) {
      block(g, 0xf5d87c, 80 + i * 20, 153, 7, 4);
    }
  }
  block(g, 0x674e3c, 60, 139, 10, 56);
  g.fillStyle(0x9d3c39).fillTriangle(70, 145, 112, 158, 70, 178);
  block(g, 0xe3bd72, 70, 145, 3, 32);
  block(g, 0x54694b, 12, 331, 226, 11);
  block(g, 0x304532, 12, 340, 226, 4);
}

export function drawArcher(
  g: Graphics,
  x: number,
  y: number,
  time: number,
  shooting: boolean,
): void {
  const bob = Math.sin(time * 0.007 + x) > 0 ? 1 : 0;
  block(g, 0x172c2a, x - 7, y - 21 + bob, 17, 23);
  block(g, 0x446a43, x - 5, y - 19 + bob, 12, 16);
  block(g, 0x8da36a, x - 4, y - 18 + bob, 3, 11);
  block(g, 0x594334, x - 2, y - 4, 4, 8);
  block(g, 0x594334, x + 4, y - 4, 4, 8);
  block(g, 0xd9ad82, x - 2, y - 30 + bob, 9, 10);
  block(g, 0x5a422f, x - 4, y - 32 + bob, 11, 6);
  block(g, 0x856246, x + 3, y - 28 + bob, 5, 3);
  block(g, 0x263c32, x - 7, y - 24 + bob, 5, 12);
  block(g, 0xa9815d, x + 6, y - 16 + bob, 7, 3);
  block(g, 0xe5cb85, x + 13, y - 31 + bob, 3, 5);
  block(g, 0xe5cb85, x + 16, y - 26 + bob, 2, 15);
  block(g, 0xe5cb85, x + 13, y - 11 + bob, 3, 5);
  block(g, 0x473b32, x + 11, y - 29 + bob, 1, 21);
  block(g, 0xf3dfab, x + 11, y - 19 + bob, 6, 1);
  if (shooting) block(g, 0xf8e8bb, x + 14, y - 19 + bob, 11, 2);
}

export function drawMage(g: Graphics, x: number, y: number, time: number, color = 0xf29043): void {
  const bob = Math.round(Math.sin(time * 0.004) * 2);
  g.fillStyle(color, 0.18).fillCircle(x + 10, y - 37 + bob, 20);
  block(g, 0x522e39, x - 11, y - 20 + bob, 22, 26);
  block(g, color, x - 8, y - 19 + bob, 17, 22);
  block(g, 0xe2a44e, x - 4, y - 17 + bob, 5, 20);
  block(g, 0xb96a45, x - 2, y - 32 + bob, 11, 12);
  block(g, 0x8d392d, x - 5, y - 36 + bob, 15, 8);
  block(g, color, x + 3, y - 39 + bob, 8, 5);
  block(g, 0xdec28d, x - 10, y - 17 + bob, 4, 5);
  block(g, 0x6d463b, x + 13, y - 36 + bob, 3, 42);
  block(g, color, x + 11, y - 40 + bob, 7, 9);
  block(g, 0xffe4a4, x + 13, y - 43 + bob, 3, 7);
}

export function drawGuardian(
  g: Graphics,
  x: number,
  y: number,
  time: number,
  health: number,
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
  block(g, 0xd7d4c4, x + 13, y - 30 + bob, 3, 31);
  block(g, 0xe8dbc0, x + 10, y - 31 + bob, 9, 3);
  block(g, 0x72533f, x + 14, y - 1 + bob, 3, 8);
}

export function drawMonster(g: Graphics, monster: MonsterState, time: number): void {
  const x = Math.round(monster.x);
  const y = Math.round(monster.y);
  const bob = Math.round(
    Math.sin(time * (monster.kind === 'air' ? 0.009 : 0.013) + monster.id) * 2,
  );
  g.fillStyle(0x132723, 0.4).fillEllipse(x, monster.kind === 'air' ? 332 : y + 10, 33, 7);
  if (monster.kind === 'air') {
    g.fillStyle(0x314759).fillTriangle(x - 25, y + bob, x - 3, y - 13 + bob, x - 4, y + 10 + bob);
    g.fillStyle(0x688ba2).fillTriangle(x + 25, y + bob, x + 2, y - 13 + bob, x + 4, y + 10 + bob);
    block(g, 0x324153, x - 8, y - 12 + bob, 15, 23);
    block(g, 0x84b0bb, x - 5, y - 9 + bob, 9, 13);
    block(g, 0xe9d2a2, x + 2, y - 5 + bob, 4, 3);
    block(g, 0x263642, x - 6, y + 9 + bob, 4, 8);
    block(g, 0x263642, x + 3, y + 9 + bob, 4, 8);
  } else {
    block(g, 0x3b2b38, x - 12, y - 25 + bob, 24, 27);
    block(g, 0x6b3b45, x - 9, y - 22 + bob, 18, 20);
    block(g, 0xa6544b, x - 9, y - 31 + bob, 17, 11);
    block(g, 0x462d37, x - 12, y - 30 + bob, 8, 12);
    block(g, 0xe8b76f, x + 2, y - 25 + bob, 5, 3);
    block(g, 0x2c2932, x - 10, y + 1 + bob, 7, 9);
    block(g, 0x2c2932, x + 4, y + 1 + bob, 7, 9);
    block(g, 0x8f6960, x - 19, y - 17 + bob, 9, 5);
    block(g, 0x8f6960, x + 10, y - 16 + bob, 9, 5);
    block(g, 0xbbb6a1, x - 22, y - 19 + bob, 5, 12);
  }
  if ((monster.hitFlashMs ?? 0) > 0) {
    g.fillStyle(0xffffff, 0.7).fillEllipse(x, y - 10 + bob, 27, 28);
  }
  for (let i = 0; i < (monster.stuckArrows ?? 0); i += 1) {
    block(g, 0xe8d09b, x - 14 - i * 2, y - 15 + i * 5, 12, 2);
    block(g, 0xcbd7d5, x - 3 - i * 2, y - 17 + i * 5, 4, 5);
  }
  block(g, 0x1d2630, x - 16, y - 39, 32, 5);
  block(
    g,
    monster.slowMs ? 0x87dced : 0xe79a69,
    x - 15,
    y - 38,
    Math.max(0, Math.round((monster.health / monster.maxHealth) * 30)),
    3,
  );
}
