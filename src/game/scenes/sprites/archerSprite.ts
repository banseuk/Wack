import { line, put, rasterize, toGrid, type Palette, type PixelImage } from './pixelGrid';

// 24×34 hooded ranger facing the enemy side. Each character is one canvas pixel.
const BODY = [
  '.....kkkkkkk............',
  '...kkGGGGGGGkk..........',
  '..kGGLLLLGGGGGk.........',
  '.kGLLGGGGGGGGGGk........',
  '.kGGhhhhhhhhhhGk........',
  '.kGhhHHhhhHHhhhGk.......',
  '.kGhsssssssssshGk.......',
  '.kghsHHsssHHssshk.......',
  '.kghswesssweSsShk.......',
  '.kgSswesssweSSShk.......',
  '.kgSsssssSsssSSgk.......',
  '..kgSssssssssSgk........',
  '..kgSsssmmmsSSgk........',
  '...kgSSsssSSSgk.........',
  '...kkgSSSSSSgkk.........',
  '..kGGGkSSSSkGGGk........',
  '.kGLLGGkkkkGGGGGkkkkk...',
  '.kGLGGBBbbbGGGGBBBBBss..',
  '.kGLGBbbbbbbGGGkkkkkk...',
  '.kGGGGbbBbbbGGGk........',
  '.kgGGGbbBbbbGGgk........',
  '.kgGGkyyyyyykGgk........',
  '.kggGbbbybbbbGgk........',
  '..kgGbbbbbbbbGk.........',
  '..kggbbbbbbbbgk.........',
  '...kgpppkppppk..........',
  '...kkpppkpppk...........',
  '....kpppkpppk...........',
  '....kpppkpppk...........',
  '....kpPpkpPpk...........',
  '....koookoook...........',
  '...kooookooook..........',
  '...kkkkkkkkkkk..........',
];

export const ARCHER_PALETTE: Palette = {
  k: 0x181a22,
  g: 0x27402f,
  G: 0x46703f,
  L: 0x8bb05d,
  h: 0x4a3024,
  H: 0x7b5234,
  s: 0xf0c09a,
  S: 0xc48464,
  w: 0xf8f3e6,
  e: 0x26304a,
  m: 0xa44a44,
  b: 0x6b4a32,
  B: 0x9c7349,
  y: 0xe4c172,
  p: 0x3e3c48,
  P: 0x5a5866,
  o: 0x3a2820,
  W: 0xb07a40,
  V: 0xe2b56a,
  T: 0xefe6cc,
  a: 0xe8d4a2,
  A: 0xcfdadc,
  f: 0xd65a4a,
};

function drawBow(grid: string[][], drawn: boolean): void {
  const stringX = drawn ? 15 : 20;
  line(grid, 20, 3, stringX, 17, 'T');
  line(grid, stringX, 17, 20, 30, 'T');
  line(grid, 20, 2, 21, 5, 'W');
  line(grid, 22, 6, 22, 27, 'W');
  line(grid, 21, 28, 20, 31, 'W');
  put(grid, 21, 2, 'k');
  put(grid, 21, 31, 'k');
  line(grid, 23, 8, 23, 25, 'k');
  line(grid, 21, 8, 21, 25, 'V');
  put(grid, 22, 17, 's');
  put(grid, 23, 17, 'k');
  if (drawn) {
    line(grid, 14, 17, 23, 17, 'a');
    put(grid, 23, 17, 'A');
    put(grid, 13, 16, 'f');
    put(grid, 13, 18, 'f');
  }
}

function drawQuiver(grid: string[][]): void {
  for (let y = 14; y <= 23; y += 1) put(grid, 0, y, y === 14 ? 'k' : 'b');
  put(grid, 0, 12, 'f');
  put(grid, 1, 11, 'f');
  put(grid, 0, 13, 'a');
}

export function archerImage(drawn: boolean): PixelImage {
  const grid = toGrid(BODY);
  drawQuiver(grid);
  drawBow(grid, drawn);
  return rasterize(grid, ARCHER_PALETTE);
}
