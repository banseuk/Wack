import type Phaser from 'phaser';

type Graphics = Phaser.GameObjects.Graphics;

export function drawLandscape(g: Graphics, time: number): void {
  for (let row = 0; row < 30; row += 1) {
    const t = row / 29;
    const red = Math.round(22 + t * 75);
    const green = Math.round(45 + t * 72);
    const blue = Math.round(72 + t * 56);
    g.fillStyle((red << 16) | (green << 8) | blue).fillRect(0, row * 11, 960, 11);
  }
  g.fillStyle(0xffd5a1, 0.2).fillCircle(770, 95, 72);
  g.fillStyle(0xffe6b9, 0.65).fillCircle(770, 95, 39);
  g.fillStyle(0xfff1d7, 0.35).fillCircle(770, 95, 26);
  for (let i = 0; i < 7; i += 1) {
    const x = ((i * 193 + time * (i % 2 ? 0.003 : 0.006)) % 1170) - 100;
    const y = 48 + (i % 3) * 33;
    g.fillStyle(0xe2e7d5, 0.16).fillEllipse(x, y, 100, 18);
    g.fillEllipse(x + 23, y - 8, 55, 20);
  }
  g.fillStyle(0x485b70).fillTriangle(-90, 322, 110, 116, 295, 322);
  g.fillTriangle(108, 320, 350, 85, 598, 320);
  g.fillStyle(0x687684).fillTriangle(252, 320, 555, 129, 808, 320);
  g.fillTriangle(580, 320, 823, 109, 1050, 320);
  g.fillStyle(0xc1c6bc, 0.6).fillTriangle(312, 138, 350, 85, 390, 137);
  g.fillTriangle(781, 146, 823, 109, 865, 146);
  for (let i = 0; i < 72; i += 1) {
    const x = (i * 167) % 960;
    const y = 205 + ((i * 41) % 100);
    g.fillStyle(i % 2 ? 0xa6b2af : 0x273d51, 0.24).fillRect(x, y, 14 + (i % 5) * 7, 2);
  }
  g.fillStyle(0x354e57).fillRect(0, 293, 960, 53);
  for (let i = 0; i < 20; i += 1) {
    const x = i * 58 - 20;
    const height = 35 + (i % 4) * 16;
    g.fillStyle(i % 2 ? 0x314b4a : 0x395654).fillTriangle(
      x - 20,
      310,
      x + 8,
      310 - height,
      x + 36,
      310,
    );
    g.fillRect(x + 3, 302, 9, 33);
    g.fillStyle(0x648374, 0.27).fillTriangle(
      x + 1,
      309 - height * 0.66,
      x + 8,
      310 - height,
      x + 9,
      309 - height * 0.66,
    );
  }
  g.fillStyle(0x385a42).fillRect(0, 318, 960, 162);
  g.fillStyle(0x4f7347).fillRect(0, 325, 960, 22);
  g.fillStyle(0x8f785a).fillRect(0, 347, 960, 70);
  g.fillStyle(0xb19a72).fillRect(0, 351, 960, 5);
  g.fillStyle(0x705b49).fillRect(0, 407, 960, 9);
  g.fillStyle(0x294d35).fillRect(0, 422, 960, 58);
  for (let i = 0; i < 120; i += 1) {
    const x = (i * 83) % 960;
    const y = 421 + ((i * 37) % 58);
    g.fillStyle(i % 4 ? 0x547d49 : 0x94a75e).fillRect(x, y, 2, 6 + (i % 4));
    if (i % 9 === 0) g.fillStyle(0xe7c67b).fillRect(x + 2, y - 2, 2, 2);
  }
  for (let i = 0; i < 35; i += 1) {
    const x = (i * 137) % 960;
    const y = 367 + ((i * 19) % 34);
    g.fillStyle(i % 2 ? 0xceb68e : 0x6d5b49, 0.7).fillRect(x, y, 5 + (i % 4), 2);
  }
  for (let i = 0; i < 15; i += 1) {
    const x = (i * 241 + 67) % 960;
    const y = 433 + ((i * 23) % 40);
    g.fillStyle(0x1f4031).fillEllipse(x, y + 5, 28, 9);
    g.fillStyle(0x6d8f55).fillTriangle(x - 12, y + 3, x - 5, y - 10, x + 1, y + 3);
    g.fillStyle(0x85a465).fillTriangle(x - 3, y + 4, x + 7, y - 13, x + 13, y + 4);
    if (i % 3 === 0) {
      g.fillStyle(0xe7c379).fillCircle(x + 3, y - 7, 2);
      g.fillStyle(0xe9e1c7).fillCircle(x - 8, y - 3, 2);
    }
  }
  g.fillStyle(0x193a32, 0.4).fillEllipse(480, 422, 850, 26);
}
