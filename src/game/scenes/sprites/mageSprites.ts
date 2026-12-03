import type { Element } from '../../../data/units';
import { line, put, rasterize, toGrid, type Palette, type PixelImage } from './pixelGrid';

// 26×40 robed mage facing the enemy side. Palette letters swap per element.
const HAT_MAGE = [
  '...........kk.............',
  '..........kRrk............',
  '.........kRRrk............',
  '........kRRrrk............',
  '........kRRrrk............',
  '.......kRRRrrrk...........',
  '.......kRRRrrrrk..........',
  '......kRRRRrrrrk..........',
  '.....kyyyyyyyyyyk.........',
  '...kkRRRRRRRRRRrrkk.......',
  '..kqqqqqqqqqqqqqqqqk......',
  '....kkhhhhhhhhhhkk........',
  '....khhsssssssshhk........',
  '....khsHHsssHHsshk........',
  '....khswesssweSShk........',
  '....kSswesssweSSSk........',
  '....kSsssssSsssSSk........',
  '.....kSsssssssSSk.........',
  '.....kSssmmmssSk..........',
  '......kSSsssSSk...........',
  '.....kkkSSSSSkkk..........',
  '....kRRRkyyykRRRk.........',
  '...kRRrRRkyRRRrrRk........',
  '..kRRrRRRRyRRRrrRRkkkk....',
  '..kRrRRRRRyRRRrrRqqqqss...',
  '..kRrRRRRRyRRRrrkkkkkk....',
  '..kRrRRkyyyyykrrRk........',
  '..kRrRRRRyRRRRrrRk........',
  '..kRrRRRRyRRRRrrRk........',
  '..kRrRRRRyRRRRrrrk........',
  '.kRRrRRRRyRRRRRrrrk.......',
  '.kRrRRRRRyRRRRRrrrk.......',
  '.kRrRRRRRyRRRRRrrrrk......',
  'kRRrRRRRRyRRRRRRrrrk......',
  'kRrRRRRRRyRRRRRRrrrrk.....',
  'kqqqqqqqqqqqqqqqqqqqk.....',
  '.kkkkkkkkkkkkkkkkkkk......',
  '....koook...koook.........',
  '....kkkkk...kkkkk.........',
];

// Water mage: adult sorceress with flowing hair, an ornate circlet, a fitted bodice,
// a short jewel-trimmed skirt, and a curvy silhouette.
const WATER_MAGE = [
  '......kkkkkkk.............',
  '....kkhhhhhhhkk...........',
  '...khhHHHhhhhhhk..........',
  '..khHHhhhhhhhhhhk.........',
  '..khHhyyyyOyyyhhhk........',
  '..khhhsssssssshhhk........',
  '..khhsssssssssshhk........',
  '..khhskkssskkSshhk........',
  '..khhswesssweSshhk........',
  '..khhswesssweSShhk........',
  '..khhSssssSsssShhk........',
  '..khhhSsssssssShhhk.......',
  '..khhhSssmmssShhhhk.......',
  '.khhhhkSSssSSkhhhhk.......',
  '.khhhhhkSSSSkhhhhhk.......',
  '.khhhkkkRssRkkkkhhhk......',
  '.khhkRRRrxxrRRRRkhk......',
  '.khkRRRRRssSRRRRRRkkkkk...',
  '.khkRrxRRRssRRRxrRRqqqqss..',
  '.khkRrrRRRssRRRrrRRkkkkk...',
  '.khkRRRRRRsSRRRRRRk........',
  '..hkkRrRRRyyRRRrkk.........',
  '..hh.kRrRRyRRRrk...........',
  '..h...kyyyOyyyk............',
  '......kRrRRRRRk............',
  '.....kRrRRRRRRRk...........',
  '....kRrRRRRRRRRRk..........',
  '....kRrRRRRRRRRRk..........',
  '.....kRrRRRRRRRk............',
  '......kSSSkkSSSk.............',
  '......kSSSkkSSSk.............',
  '......kRRRkkRRRk.............',
  '......kRRRkkRRRk.............',
  '.....kRRRRkkRRRRk............',
  '.....kRRRRkkRRRRk............',
  '....kRRRRRkkRRRRRk...........',
  '...kqqqqqk..kqqqqqk...........',
  '..kqqqqqqqqqqqqqqqqk......',
  '...kkkkkkkkkkkkkkkk.......',
  '......ksok..ksok..........',
  '......kkkk..kkkk..........',
];

const SHARED: Palette = {
  k: 0x181a22,
  s: 0xf2c4a0,
  S: 0xc88a6a,
  w: 0xf8f3e6,
  e: 0x26304a,
  m: 0xb04a50,
  y: 0xe6c470,
  o: 0x3a2820,
  W: 0x7a5232,
  V: 0xb88a52,
  c: 0xffffff,
};

const ELEMENT_PALETTES: Record<Element, Palette> = {
  fire: {
    R: 0xb83a2c,
    r: 0xe8743a,
    q: 0x5e1c24,
    h: 0x6e2418,
    H: 0xb4482a,
    O: 0xffb040,
    x: 0xffd080,
  },
  water: {
    R: 0x2a64a8,
    r: 0x5aa4dc,
    q: 0x173462,
    h: 0x1c2846,
    H: 0x3c5c90,
    O: 0x70d8ff,
    x: 0x9ad4f4,
    m: 0xc04a64,
    e: 0x1e4a7a,
  },
  lightning: {
    R: 0x55409a,
    r: 0x8a6cd0,
    q: 0x2a1e52,
    h: 0xc8a040,
    H: 0xf0d870,
    O: 0xfff06a,
    x: 0xfff6b0,
  },
  earth: {
    R: 0x6e5030,
    r: 0x9e7a4a,
    q: 0x3a2a18,
    h: 0x8a8478,
    H: 0xc0baa8,
    O: 0x9ccf5a,
    x: 0xd0e0a0,
  },
  ice: {
    R: 0x5f9cbc,
    r: 0xb8e4f4,
    q: 0x2a5672,
    h: 0xdfe8f0,
    H: 0xffffff,
    O: 0xbaf4ff,
    x: 0xe8fcff,
  },
};

function drawStaff(grid: string[][], casting: boolean): void {
  line(grid, 22, 5, 22, 38, 'W');
  line(grid, 23, 6, 23, 38, 'k');
  line(grid, 21, 6, 21, 37, 'k');
  put(grid, 22, 24, 's');
  put(grid, 22, 18, 's');
  const top = casting ? 0 : 1;
  for (const [dx, dy] of [
    [0, 0],
    [1, 0],
    [2, 0],
    [-1, 1],
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 1],
    [-1, 2],
    [0, 2],
    [1, 2],
    [2, 2],
    [3, 2],
    [0, 3],
    [1, 3],
    [2, 3],
  ] as const)
    put(grid, 21 + dx, top + dy, 'O');
  put(grid, 21, top + 1, 'c');
  put(grid, 22, top + 1, 'x');
  line(grid, 20, top + 4, 24, top + 4, 'y');
}

function drawBeard(grid: string[][]): void {
  for (let y = 17; y <= 21; y += 1)
    for (let x = 6 + (y - 17); x <= 15 - (y - 17); x += 1)
      if (y > 17 || x < 9 || x > 12) put(grid, x, y, 'H');
}

export function mageImage(element: Element, casting: boolean): PixelImage {
  const grid = toGrid(element === 'water' ? WATER_MAGE : HAT_MAGE);
  if (element === 'earth') drawBeard(grid);
  drawStaff(grid, casting);
  if (casting) {
    put(grid, 25, 0, 'x');
    put(grid, 19, 0, 'x');
    put(grid, 25, 4, 'x');
  }
  return rasterize(grid, { ...SHARED, ...ELEMENT_PALETTES[element] });
}
