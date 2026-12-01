import type Phaser from 'phaser';
import { BALANCE } from '../../data/balance';

/** 참고 이미지의 회색 쌍탑·아치 성문을 기존 픽셀 전장에 맞춘다. */
export function drawGatehouse(g: Phaser.GameObjects.Graphics, level: number): void {
  const x = Math.round(BALANCE.castleX - 54);
  const base = BALANCE.groundY - 8;
  const rect = (color: number, dx: number, y: number, w: number, h: number) =>
    g.fillStyle(color).fillRect(x + dx, base + y, w, h);
  if (level >= BALANCE.castle.modernLevel) {
    rect(0x263c49, 13, -132, 88, 132);
    rect(0x9aa9a8, 17, -128, 80, 128);
    rect(0x1d303b, 36, -83, 38, 83);
    rect(0x405d68, 41, -78, 28, 78);
    rect(0xd8b864, 53, -45, 8, 8);
    rect(0x6c8587, 0, -164, 29, 164);
    rect(0x6c8587, 82, -164, 29, 164);
    return;
  }
  g.fillStyle(0x14232b, 0.4).fillEllipse(x + 55, base + 6, 144, 23);
  rect(0x35444f, 13, -132, 88, 132);
  rect(0x88979a, 17, -128, 80, 128);
  for (let row = 0; row < 12; row++) {
    const y = -123 + row * 10;
    rect(0x57676d, 17, y, 80, 1);
    for (let col = row % 2 ? 20 : 29; col < 95; col += 18) rect(0x57676d, col, y - 9, 1, 9);
  }
  for (let i = 19; i < 95; i += 15) rect(0xb7c0bd, i, -142, 9, 15);
  // 높이가 다른 아치 블록으로 중앙의 깊은 목재 성문을 감싼다.
  rect(0xc2c7bf, 31, -87, 48, 87);
  rect(0xc2c7bf, 37, -97, 36, 12);
  rect(0xc2c7bf, 44, -103, 22, 10);
  rect(0x202e36, 37, -81, 36, 81);
  rect(0x202e36, 42, -91, 26, 14);
  rect(0x483e37, 40, -77, 30, 77);
  rect(0x483e37, 45, -87, 20, 10);
  for (let dx = 43; dx < 70; dx += 5) rect(0x71604b, dx, -75, 1, 74);
  rect(0x1d2a30, 54, -83, 2, 83);
  for (const y of [-66, -37, -11]) {
    rect(0x8b9490, 40, y, 30, 3);
    for (const dx of [42, 50, 59, 66]) rect(0xc2c7bf, dx, y, 1, 1);
  }
  rect(level > 1 ? 0xf0cb72 : 0xadb4ae, 51, -44, 3, 5);
  for (const dx of [0, 82]) {
    rect(0x35444f, dx, -164, 29, 164);
    rect(0x7d8e93, dx + 3, -162, 23, 160);
    rect(0xb0bcb9, dx + 5, -159, 5, 155);
    for (let row = 0; row < 15; row++) {
      rect(0x52666f, dx + 3, -150 + row * 10, 23, 1);
      rect(0x52666f, dx + (row % 2 ? 12 : 19), -159 + row * 10, 1, 9);
    }
    for (const y of [-155, -128, -10]) {
      rect(0xc0c7c0, dx - 2, y, 33, 4);
      rect(0x52666f, dx - 2, y + 4, 33, 2);
    }
    rect(0x273b48, dx + 12, -112, 7, 23);
    rect(0x4f6977, dx + 14, -110, 2, 18);
    rect(0x9caaa9, dx - 4, -173, 37, 15);
    rect(0xd0d3c8, dx - 4, -174, 37, 3);
    for (let merlon = -3; merlon < 30; merlon += 10) rect(0xbdc7c2, dx + merlon, -184, 6, 13);
    g.fillStyle(0x647b87).fillTriangle(
      x + dx + 4,
      base - 184,
      x + dx + 14,
      base - 207,
      x + dx + 25,
      base - 184,
    );
    rect(0xbcc6c1, dx + 13, -211, 2, 6);
  }
  rect(0xaab4ae, 29, 0, 53, 4);
  rect(0x7e9290, 24, 4, 63, 4);
}
