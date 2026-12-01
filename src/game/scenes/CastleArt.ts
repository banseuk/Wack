import type Phaser from 'phaser';
import { BALANCE, RAMPART, rampartY } from '../../data/balance';

type Graphics = Phaser.GameObjects.Graphics;
// 성문은 GatehouseArt에서 전장 3에, 궁수용 성벽은 궁수 편제 뒤에 둔다.
const CASTLE_OFFSET = 0;
const block = (g: Graphics, color: number, x: number, y: number, w: number, h: number) =>
  g.fillStyle(color).fillRect(Math.round(x + CASTLE_OFFSET), Math.round(y), w, h);

/** Right edge of each stepped rampart; higher rows sit slightly further back. */
export const rampartEdge = (row: number): number => 160 - row * 3;

function stoneFace(g: Graphics, top: number, right: number, bottom: number, seed: number): void {
  block(g, 0x263441, 0, top, right + 3, bottom - top);
  block(g, 0xa89a82, 0, top + 1, right, bottom - top - 1);
  block(g, 0x8a7e6c, right - 6, top + 1, 6, bottom - top - 1);
  for (let y = top + 8, row = 0; y < bottom - 2; y += 11, row += 1) {
    block(g, 0x857a69, 0, y, right - 6, 1);
    for (let x = (row + seed) % 2 ? 4 : 15; x < right - 8; x += 22)
      block(g, 0x857a69, x, y - 10, 1, 10);
  }
  for (let i = 0; i < 10; i += 1) {
    const x = (i * 47 + seed * 13) % Math.max(10, right - 16);
    const y = top + 6 + ((i * 29 + seed * 7) % Math.max(6, bottom - top - 12));
    block(g, i % 3 ? 0xbfb196 : 0x766c5e, x + 3, y, 4 + (i % 3) * 2, 2);
  }
}

/** Castle body on the far-left edge. Drawn behind archers. */
export function drawCastle(g: Graphics, level: number): void {
  if (level >= BALANCE.castle.modernLevel) {
    block(g, 0x192a35, 0, 55, 170, 115);
    block(g, 0x71858a, 4, 60, 150, 110);
    block(g, 0xb7c3bd, 8, 64, 6, 106);
    block(g, 0x344c57, 24, 78, 18, 20);
    block(g, 0x23333c, 28, 82, 10, 12);
    for (let x = 12; x < 160; x += 24) block(g, 0x415d65, x, 116, 14, 3);
    block(g, 0x14242c, 84, 112, 66, 58);
    block(g, 0x9caeaa, 88, 116, 58, 4);
    block(g, 0x3d5963, 102, 126, 30, 44);
    block(g, 0xd3b35e, 113, 140, 8, 8);
    block(g, 0xd3b35e, 72, 53, 8, 18);
    return;
  }
  const ground = BALANCE.groundY - 18;
  // Keep tower rising behind the ramparts.
  block(g, 0x263441, 0, 70, 58, 100);
  block(g, 0x9d907a, 0, 72, 54, 98);
  block(g, 0xc4b597, 2, 72, 4, 98);
  for (let x = 0; x <= 44; x += 14) block(g, 0xb4a68b, x, 60, 10, 12);
  block(g, 0x3b4851, 20, 92, 12, 20);
  block(g, 0xf0c66a, 24, 98, 4, 10);
  block(g, 0x674e3c, 26, 20, 3, 42);
  g.fillStyle(level > 1 ? 0xd8a84a : 0x9d3c39).fillTriangle(
    29 + CASTLE_OFFSET,
    22,
    58 + CASTLE_OFFSET,
    31,
    29 + CASTLE_OFFSET,
    42,
  );
  for (let row = RAMPART.rows - 1; row >= 0; row -= 1) {
    stoneFace(g, rampartY(row) + 4, rampartEdge(row), ground, row);
    if (row === 0) continue;
    const windowX = 40 + row * 14;
    block(g, 0x2c3640, windowX, rampartY(row) + 14, 8, 12);
    block(g, 0x5d8ea0, windowX + 2, rampartY(row) + 16, 4, 6);
  }
  // Gate on the lowest wall.
  block(g, 0x3c3940, 96, ground - 34, 40, 34);
  block(g, 0x604b43, 100, ground - 30, 32, 30);
  block(g, 0x8d684d, 102, ground - 28, 13, 28);
  block(g, 0x6b503e, 117, ground - 28, 13, 28);
  block(g, 0xe5bd66, 114, ground - 16, 4, 4);
  block(g, 0x54694b, 0, ground, 170, 4);
}

/** Front parapet of one rampart. Drawn in front of that row's archers to hide their legs. */
export function drawParapet(g: Graphics, row: number, level: number): void {
  const y = rampartY(row);
  const right = rampartEdge(row);
  block(g, 0x263441, 0, y - 10, right + 3, 16);
  block(g, 0xb8a98e, 0, y - 9, right, 14);
  block(g, 0xdccaa4, 0, y - 9, right, 2);
  block(g, 0x8a7e6c, 0, y + 3, right, 2);
  for (let x = 4; x < right - 6; x += 16) {
    block(g, 0x263441, x - 1, y - 17, 10, 8);
    block(g, 0xc4b597, x, y - 16, 8, 7);
    block(g, 0xe4d0a9, x, y - 16, 8, 1);
  }
  if (level > 1) {
    block(g, 0xa57845, 0, y - 2, right, 2);
    for (let i = 0; i < Math.min(level - 1, 5); i += 1)
      block(g, 0xf5d87c, 10 + i * 28, y - 3, 5, 4);
  }
}
