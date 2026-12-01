import { rasterize, toGrid, type Palette, type PixelImage } from './pixelGrid';

// 30×44 공중에 떠 있는 암흑 로브 마법사. 발 대신 그림자 자락이 흩어진다.
// k 외곽선, H 후드, h 후드 그늘, R 로브, r 로브 그늘, e 빛나는 눈, o 오브, g 장식, m 자락.
const ELEMENTAL_MAGE = [
  '..............kk..............',
  '.............kHHk.............',
  '............kHHHHk............',
  '...........kHHHHHhk...........',
  '..........kHHHHHHhhk..........',
  '.........kHHHHHHHhhhk.........',
  '........kHHHHHHHHhhhhk........',
  '........kHHkkkkkkkhhhk........',
  '.......kHHkkkkkkkkkhhhk.......',
  '.......kHkkekkkkekkkhhk.......',
  '.......kHkkkkkkkkkkkhhk.......',
  '.......kHHkkkkkkkkkhhhk.......',
  '........kHHkkkkkkkhhhk........',
  '.......kgHHHHHHHHHhhhgk.......',
  '......kRgRRRRRRRRRrrrgRk......',
  '.....kRRRgRRRRRRRRrrgRRRk.....',
  '....kRRRRRgggggggggRRRRrRk....',
  '...kRRkRRRRRRgRRRRRRRRrkRRk...',
  '..kRRk.kRRRRRgRRRRRRRrk.kRRk..',
  '.kook...kRRRRgRRRRRRrk...kook.',
  'kooook..kRRRRgRRRRRRrk..kooook',
  'kooook..kRRRRgRRRRRrrk..kooook',
  '.kook...kRRRRgRRRRRrrk...kook.',
  '........kRRRRgRRRRrrrk........',
  '........kRRRRgRRRRrrrk........',
  '.......kRRRRRgRRRRRrrrk.......',
  '.......kRRRRRgRRRRRrrrk.......',
  '.......kRRRRRgRRRRRrrrk.......',
  '......kRRRRRRgRRRRRRrrrk......',
  '......kRRRRRRgRRRRRRrrrk......',
  '......kRRRRRRgRRRRRRrrrk......',
  '.....kRRRRRRRgRRRRRRRrrrk.....',
  '.....kRRRRRRRgRRRRRRRrrrk.....',
  '.....kmRmRRmRRmRRmRRmRrmk.....',
  '......kmkmkmkmkmkmkmkmkk......',
  '.......m.m..m.m..m..m.m.......',
  '......m...m....m...m...m......',
  '.......m.....m....m....m......',
  '........m..m.....m...m........',
  '..........m....m....m.........',
  '.............m....m...........',
  '...............m..............',
  '..............................',
  '..............................',
];

const PALETTE: Palette = {
  k: 0x07030d,
  H: 0x2c1a48,
  h: 0x1a0f2e,
  R: 0x3a2160,
  r: 0x241540,
  e: 0xff5cf0,
  o: 0xc04bff,
  g: 0x8f5bd6,
  m: 0x5b2a86,
};

export function elementalImage(): PixelImage {
  return rasterize(toGrid(ELEMENTAL_MAGE), PALETTE);
}
