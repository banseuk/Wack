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
  const tier = BALANCE.castle.appearanceLevels.filter((start) => level >= start).length;
  if (tier >= 4) {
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
    if (tier >= 5) {
      // 첨단·미래 티어: 에너지 코어와 상부 방어 링을 같은 기준선에 추가한다.
      block(g, tier >= 6 ? 0x66e9f2 : 0x56b8c8, 72, 86, 10, 20);
      block(g, 0x152d3c, 68, 82, 18, 28);
      block(g, tier >= 6 ? 0xa7ffff : 0x8de5ec, 74, 88, 6, 14);
      block(g, 0x35a6b6, 4, 54, 150, 3);
      if (tier >= 6) {
        block(g, 0x203e55, 0, 45, 170, 5);
        block(g, 0x74f5ff, 7, 46, 156, 1);
        block(g, 0x274b61, 156, 37, 8, 34);
        block(g, 0x9bfaff, 158, 40, 3, 28);
      }
    } else if (tier >= 3) {
      // 근대 요새의 두꺼운 철제 방벽과 양측 사격구.
      block(g, 0x263b45, 0, 48, 170, 15);
      block(g, 0xb5c0bb, 5, 50, 158, 3);
      for (let x = 16; x < 160; x += 28) block(g, 0x263b45, x, 48, 7, 15);
      block(g, 0xa9b7b4, 48, 70, 5, 32);
      block(g, 0xa9b7b4, 126, 70, 5, 32);
    } else {
      // 중세 후기 성채에는 석재 망루와 톱니형 흉벽을 더한다.
      block(g, 0x586d70, 0, 52, 170, 12);
      block(g, 0xc3c7b8, 3, 50, 164, 3);
      for (let x = 5; x < 165; x += 19) block(g, 0xb7b9ad, x, 43, 10, 9);
      block(g, 0xaab6b1, 18, 65, 8, 45);
      block(g, 0xaab6b1, 138, 65, 8, 45);
    }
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
  if (tier >= 2) {
    // 후기 중세 성문 앞채와 양쪽 낮은 감시탑.
    block(g, 0x53646a, 88, ground - 47, 54, 47);
    block(g, 0xc2b69d, 92, ground - 44, 46, 44);
    block(g, 0x3a4143, 105, ground - 35, 21, 35);
    block(g, 0x8b674b, 108, ground - 31, 15, 31);
    block(g, 0xb8b9ac, 90, ground - 54, 10, 10);
    block(g, 0xb8b9ac, 130, ground - 54, 10, 10);
  }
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
