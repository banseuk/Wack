import type Phaser from 'phaser';

type Graphics = Phaser.GameObjects.Graphics;

/**
 * 잿빛 화산 황무지 배경. 특정 작품의 지명·문양을 복제하지 않고, 감시하는
 * 불꽃 눈과 검은 화산, 갈라진 재 지형이라는 분위기 요소를 픽셀 계단으로 표현한다.
 */
export type LandscapeChapter = 'primordial' | 'inferno' | 'sea' | 'clouds' | 'space';

export function landscapeChapter(wave: number): LandscapeChapter {
  const chapters: readonly LandscapeChapter[] = ['primordial', 'inferno', 'sea', 'clouds', 'space'];
  return chapters[Math.floor(Math.max(1, wave - 1) / 10) % chapters.length]!;
}

export function drawLandscape(g: Graphics, time: number, wave = 1): void {
  switch (landscapeChapter(wave)) {
    case 'primordial':
      drawPrimordial(g, time);
      break;
    case 'sea':
      drawSea(g, time);
      break;
    case 'clouds':
      drawClouds(g, time);
      break;
    case 'space':
      drawSpace(g, time);
      break;
    case 'inferno':
    default:
      drawInferno(g, time);
      break;
  }
}

function drawInferno(g: Graphics, time: number): void {
  drawAshSky(g);
  drawVolcanicHorizon(g, time);
  drawAshPlain(g, time);
  drawWatchfulEye(g, time);
}

function drawPrimordial(g: Graphics, time: number): void {
  for (let row = 0; row < 30; row += 1) {
    const shade = 94 + Math.floor(row * 1.8);
    g.fillStyle((shade << 16) | ((shade + 29) << 8) | (shade - 18)).fillRect(0, row * 11, 960, 11);
  }
  g.fillStyle(0xefd19b, 0.55).fillCircle(760, 85, 42);
  g.fillStyle(0xffe7b3, 0.65).fillCircle(760, 85, 25);
  g.fillStyle(0x43564a).fillTriangle(-80, 320, 180, 130, 410, 320);
  g.fillStyle(0x52674d).fillTriangle(290, 320, 540, 155, 780, 320);
  g.fillStyle(0x405943).fillTriangle(635, 320, 820, 170, 1040, 320);
  g.fillStyle(0x334633).fillRect(0, 296, 960, 51);
  for (let index = 0; index < 18; index += 1) {
    const x = index * 61 + 12;
    const height = 26 + (index % 4) * 11;
    g.fillStyle(index % 2 ? 0x2d4738 : 0x385742).fillTriangle(
      x - 18,
      313,
      x,
      313 - height,
      x + 18,
      313,
    );
  }
  g.fillStyle(0x8f7655).fillRect(0, 347, 960, 70);
  g.fillStyle(0xb09262).fillRect(0, 350, 960, 5);
  g.fillStyle(0x355339).fillRect(0, 417, 960, 63);
  for (let index = 0; index < 21; index += 1) {
    const x = 30 + index * 47;
    const y = 418 + (index % 3) * 7;
    g.fillStyle(0x3b633e).fillRect(x, y, 18, 17);
    g.fillStyle(0x6e874d).fillTriangle(x - 6, y + 12, x + 5, y - 9, x + 17, y + 12);
    if (index % 4 === 0) g.fillStyle(0xe0bd69).fillRect(x + 4, y - 2, 4, 4);
  }
  // 태초의 돌기둥과 작은 불씨 마을 실루엣.
  g.fillStyle(0x554d3e).fillRect(790, 265, 13, 54);
  g.fillStyle(0x7d6c4e).fillTriangle(785, 265, 796, 242, 808, 265);
  g.fillStyle(0x8e4f38, 0.75).fillRect(794, 286, 5, 5 + Math.round(Math.sin(time * 0.004) * 2));
}

function drawSea(g: Graphics, time: number): void {
  for (let row = 0; row < 32; row += 1) {
    const blue = 76 + row * 3;
    g.fillStyle((12 << 16) | (blue << 8) | Math.min(120, blue + 26)).fillRect(0, row * 11, 960, 11);
  }
  g.fillStyle(0xf2c985, 0.6).fillCircle(790, 82, 35);
  g.fillStyle(0xd8edf0, 0.22).fillRect(0, 205, 960, 17);
  g.fillStyle(0x2c7180).fillRect(0, 224, 960, 122);
  for (let row = 0; row < 8; row += 1) {
    const y = 234 + row * 15;
    for (let index = 0; index < 14; index += 1) {
      const x = ((index * 89 + Math.round(time * (row % 2 ? 0.06 : -0.04))) % 1000) - 20;
      g.fillStyle(row % 2 ? 0x4ca2a0 : 0x246274, 0.68).fillRect(x, y, 34 + (index % 3) * 9, 3);
      g.fillStyle(0xa5d7c1, 0.42).fillRect(x + 8, y - 4, 12, 2);
    }
  }
  g.fillStyle(0x1c3e4b).fillRect(0, 346, 960, 74);
  g.fillStyle(0x90745b).fillRect(0, 350, 960, 7);
  g.fillStyle(0x23414b).fillRect(0, 420, 960, 60);
  for (let index = 0; index < 18; index += 1) {
    const x = index * 61 + 5;
    g.fillStyle(0x377c78).fillRect(x, 398 - (index % 4) * 9, 3, 40);
    g.fillRect(x + 8, 405 - (index % 3) * 7, 2, 34);
  }
}

function drawClouds(g: Graphics, time: number): void {
  for (let row = 0; row < 30; row += 1) {
    const red = 127 - row * 2;
    const green = 177 - row * 2;
    const blue = 205 - row;
    g.fillStyle((red << 16) | (green << 8) | blue).fillRect(0, row * 11, 960, 11);
  }
  g.fillStyle(0xffe0a7, 0.65).fillCircle(184, 79, 37);
  g.fillStyle(0xffffff, 0.5).fillRect(0, 218, 960, 13);
  for (let index = 0; index < 20; index += 1) {
    const x = ((index * 83 + Math.round(time * 0.025 * (index % 2 ? 1 : -1))) % 1040) - 40;
    const y = 235 + (index % 5) * 16;
    g.fillStyle(index % 3 ? 0xf4f4ec : 0xcbdde2, 0.88).fillRect(x, y, 80, 14);
    g.fillRect(x + 16, y - 8, 42, 10);
    g.fillRect(x + 44, y - 14, 25, 16);
  }
  g.fillStyle(0x8ba9b6).fillTriangle(0, 345, 180, 272, 360, 345);
  g.fillStyle(0x7595a6).fillTriangle(300, 345, 530, 250, 760, 345);
  g.fillStyle(0x608293).fillTriangle(670, 345, 850, 277, 1050, 345);
  g.fillStyle(0x9ab6bd).fillRect(0, 346, 960, 72);
  g.fillStyle(0x7d9ba4).fillRect(0, 417, 960, 63);
  for (let index = 0; index < 28; index += 1) {
    const x = index * 39 + 10;
    g.fillStyle(index % 2 ? 0xc3d6d1 : 0x718e9b).fillRect(x, 423 + (index % 4) * 8, 14, 4);
  }
}

function drawSpace(g: Graphics, time: number): void {
  g.fillStyle(0x090b1d).fillRect(0, 0, 960, 346);
  for (let index = 0; index < 80; index += 1) {
    const x = (index * 137) % 960;
    const y = (index * 67) % 300;
    const twinkle = index % 7 === 0 ? 0.9 : 0.55;
    g.fillStyle(index % 5 === 0 ? 0xffd39a : 0xb6d8ff, twinkle).fillRect(
      x,
      y,
      index % 7 === 0 ? 3 : 2,
      2,
    );
  }
  g.fillStyle(0x642a63, 0.36).fillCircle(730, 104, 94);
  g.fillStyle(0xb44c73, 0.25).fillCircle(730, 104, 52);
  g.fillStyle(0x30265c).fillCircle(815, 147, 31);
  g.fillStyle(0xdbc2ef, 0.75).fillCircle(808, 139, 8);
  g.fillStyle(0x11152b).fillTriangle(-80, 346, 250, 220, 470, 346);
  g.fillStyle(0x171b36).fillTriangle(290, 346, 590, 184, 850, 346);
  g.fillStyle(0x201736).fillTriangle(680, 346, 860, 232, 1040, 346);
  g.fillStyle(0x281c2b).fillRect(0, 346, 960, 74);
  g.fillStyle(0x15172a).fillRect(0, 420, 960, 60);
  for (let index = 0; index < 35; index += 1) {
    const x = (index * 79 + Math.floor(time * 0.01)) % 960;
    g.fillStyle(index % 3 ? 0x432942 : 0x8f4350, 0.72).fillRect(x, 365 + (index % 7) * 7, 7, 3);
  }
}

function drawAshSky(g: Graphics): void {
  const bands: readonly [number, number, number][] = [
    [13, 17, 27],
    [31, 20, 30],
    [49, 25, 31],
    [67, 30, 31],
    [85, 35, 30],
    [103, 39, 29],
    [121, 41, 28],
    [139, 43, 28],
    [157, 45, 27],
    [175, 47, 27],
    [193, 50, 27],
    [211, 53, 27],
    [229, 57, 27],
    [247, 62, 28],
    [265, 68, 30],
    [283, 75, 32],
    [301, 83, 34],
  ];
  for (let index = 0; index < bands.length; index += 1) {
    const [y, red, green] = bands[index]!;
    g.fillStyle((red << 16) | (green << 8) | Math.max(22, 36 - index)).fillRect(0, y, 960, 18);
  }
  // 작은 직사각형을 겹쳐 잿빛 구름 덩어리를 만든다.
  for (let index = 0; index < 10; index += 1) {
    const x = ((index * 157 + 23) % 1120) - 80;
    const y = 34 + (index % 4) * 31;
    const drift = Math.round((Math.sin(index + 1) + 1) * 5);
    g.fillStyle(0x63605b, 0.16).fillRect(x + drift, y, 90, 8);
    g.fillRect(x + 17 + drift, y - 5, 54, 6);
    g.fillStyle(0x171c27, 0.2).fillRect(x - 12 + drift, y + 8, 123, 4);
  }
}

function drawVolcanicHorizon(g: Graphics, time: number): void {
  g.fillStyle(0x191923).fillTriangle(-100, 328, 110, 157, 322, 328);
  g.fillStyle(0x211b22).fillTriangle(100, 328, 361, 110, 615, 328);
  g.fillStyle(0x171821).fillTriangle(446, 328, 666, 143, 888, 328);
  g.fillStyle(0x12151d).fillTriangle(702, 328, 870, 184, 1080, 328);
  g.fillStyle(0x602a27, 0.55).fillTriangle(351, 215, 361, 110, 370, 215);
  g.fillStyle(0xe05b31, 0.5).fillRect(358, 154, 5, 62);
  g.fillStyle(0x9d3626, 0.65).fillRect(359, 184, 3, 39);
  g.fillStyle(0x6c2925, 0.5).fillTriangle(661, 214, 666, 143, 672, 214);
  for (let index = 0; index < 44; index += 1) {
    const x = (index * 173 + 21) % 960;
    const y = 207 + ((index * 43) % 90);
    g.fillStyle(index % 3 === 0 ? 0xa8492e : 0x6b3430, 0.32).fillRect(x, y, 8 + (index % 5) * 7, 2);
  }
  g.fillStyle(0x7d3427, 0.42).fillRect(0, 300, 960, 17);
  g.fillStyle(0xe06034, 0.18).fillRect(0, 310, 960, 8);
  g.fillStyle(0x17151b).fillRect(0, 317, 960, 29);
  for (let index = 0; index < 26; index += 1) {
    const x = ((index * 53 + Math.round(time * 0.01 * ((index % 2) + 1))) % 980) - 10;
    g.fillStyle(index % 3 ? 0x5a2725 : 0xb64b2d, 0.42).fillRect(x, 305 + (index % 3) * 3, 6, 2);
  }
}

function drawAshPlain(g: Graphics, time: number): void {
  g.fillStyle(0x241b1e).fillRect(0, 346, 960, 134);
  g.fillStyle(0x332226).fillRect(0, 347, 960, 70);
  g.fillStyle(0x12161e).fillRect(0, 408, 960, 12);
  g.fillStyle(0x1d1e25).fillRect(0, 420, 960, 60);
  for (let index = 0; index < 40; index += 1) {
    const x = (index * 137 + 19) % 960;
    const y = 359 + ((index * 23) % 46);
    g.fillStyle(index % 4 === 0 ? 0x76504a : 0x4a3032, 0.6).fillRect(x, y, 5 + (index % 4) * 2, 2);
  }
  for (let index = 0; index < 105; index += 1) {
    const x = (index * 79) % 960;
    const y = 423 + ((index * 31) % 56);
    const ember = index % 11 === 0;
    g.fillStyle(ember ? 0xd25c32 : index % 3 ? 0x493136 : 0x70504a, ember ? 0.8 : 0.62);
    g.fillRect(x, y, ember ? 3 : 2, ember ? 2 : 5 + (index % 4));
  }
  for (let index = 0; index < 15; index += 1) {
    const x = (index * 71 + 27) % 920;
    const y = 431 + ((index * 17) % 36);
    g.lineStyle(2, 0x0b0e14, 0.9).lineBetween(x, y, x + 13, y + 6);
    g.lineStyle(1, 0x9e3b29, 0.32).lineBetween(x + 4, y + 2, x + 9, y + 4);
    if (index % 4 === 0) {
      const glow = 0.35 + (Math.sin(time * 0.004 + index) + 1) * 0.12;
      g.fillStyle(0xe66035, glow).fillRect(x + 8, y + 4, 2, 2);
    }
  }
}

function drawWatchfulEye(g: Graphics, time: number): void {
  const pulse = 0.78 + (Math.sin(time * 0.003) + 1) * 0.08;
  const cx = 666;
  const cy = 143;
  // 화산 꼭대기의 암흑 왕좌.
  g.fillStyle(0x0b0d13).fillRect(cx - 23, cy - 8, 46, 8);
  g.fillRect(cx - 15, cy - 16, 30, 8);
  g.fillRect(cx - 8, cy - 22, 16, 6);
  g.fillStyle(0x542326, 0.5).fillRect(cx - 8, cy - 9, 16, 2);
  // 눈의 외곽과 안쪽을 계단형 마름모로 만든다.
  g.fillStyle(0x090b11, 0.9).fillRect(cx - 92, cy - 5, 184, 10);
  g.fillRect(cx - 67, cy - 15, 134, 30);
  g.fillRect(cx - 40, cy - 24, 80, 48);
  g.fillStyle(0x762d27, 0.78).fillRect(cx - 60, cy - 7, 120, 14);
  g.fillRect(cx - 39, cy - 14, 78, 28);
  g.fillStyle(0xe35d32, pulse).fillRect(cx - 27, cy - 8, 54, 16);
  g.fillStyle(0xffb34e, pulse).fillRect(cx - 13, cy - 5, 26, 10);
  g.fillStyle(0xffe0a0, pulse).fillRect(cx - 4, cy - 3, 8, 6);
  g.fillStyle(0x21131a, 0.92).fillRect(cx - 3, cy - 10, 6, 20);
  for (let index = 0; index < 9; index += 1) {
    const x = cx - 60 + index * 15;
    const y = cy - 30 - ((index * 13 + Math.floor(time * 0.02)) % 34);
    g.fillStyle(index % 2 ? 0x9d3628 : 0xe05a30, 0.16 + (index % 3) * 0.05).fillRect(x, y, 3, 7);
  }
  for (const x of [cx - 108, cx + 103]) {
    const y = cy + 7 + ((Math.floor(time * 0.02) + x) % 17);
    g.fillStyle(0xe35c31, 0.7).fillRect(x, y, 3, 3);
  }
}
