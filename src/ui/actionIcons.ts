import { pixelSvg } from './pixelArt';

// 궁수 카테고리 버튼용 16×16 도트 아이콘. 그림은 모두 코드로 정의한다.
export type ActionIcon = 'bow' | 'fist' | 'arrows' | 'promote';

const PALETTE: Record<string, string> = {
  k: '#151b26',
  W: '#b07a40',
  V: '#e2b56a',
  T: '#efe6cc',
  S: '#d9c7a0',
  F: '#e24a3c',
  P: '#cfd8dc',
  s: '#e8b48a',
  h: '#b97a56',
  c: '#5b7fb8',
  C: '#8fb0e0',
  Y: '#ffdc75',
  y: '#c99a2e',
};

const BOW = [
  '.....kk.........',
  '....kTWk........',
  '....kT.kWk......',
  '....kT..kVk.....',
  '....kT...kWk....',
  '....kT....kWk...',
  'Fk..kT....kVk.k.',
  'FFSSSSSSSSSSSSPk',
  'Fk..kT....kVk.k.',
  '....kT....kWk...',
  '....kT...kWk....',
  '....kT..kVk.....',
  '....kT.kWk......',
  '....kTWk........',
  '.....kk.........',
  '................',
];

const FIST = [
  '................',
  '....kkkkkkkk....',
  '...ksskssksskk..',
  '..kssskssksssSk.',
  '..kssskssksssSk.',
  '..kkkkkkkkkkkSk.',
  '..ksssssssssSSk.',
  '.kkkkksssssSSSk.',
  '.ksssskssssSSSk.',
  '.kSSSSkssssSSk..',
  '..kkkkssssSSSk..',
  '...khhhhhhhhk...',
  '....kkkkkkkk....',
  '....kccccccck...',
  '....kcCCCCCck...',
  '....kkkkkkkkk...',
].map((row) => row.replace(/S/g, 'h'));

const PROMOTE = [
  '................',
  '.......kk.......',
  '......kYYk......',
  '.....kYYYYk.....',
  '....kYYkkYYk....',
  '...kYYk..kYYk...',
  '..kYYk....kYYk..',
  '..kkk..kk..kkk..',
  '......kYYk......',
  '.....kYyyYk.....',
  '....kYYkkYYk....',
  '...kYyk..kyYk...',
  '..kYyk....kyYk..',
  '..kkk......kkk..',
  '................',
  '................',
];

/** 겹친 화살 2개: 좌하→우상, 우하→좌상으로 교차하며 둘 다 위를 향한다. */
function crossedArrows(): string[] {
  const grid = Array.from({ length: 16 }, () => Array<string>(16).fill('.'));
  const set = (x: number, y: number, char: string) => {
    if (x >= 0 && x < 16 && y >= 0 && y < 16) grid[y]![x] = char;
  };
  for (let step = 3; step <= 12; step += 1) {
    set(step, 15 - step, 'S');
    set(15 - step, 15 - step, 'S');
  }
  for (const [x, y, dx] of [
    [13, 2, -1],
    [2, 2, 1],
  ] as const) {
    set(x, y, 'P');
    set(x + dx, y, 'P');
    set(x, y + 1, 'P');
    set(x - dx, y - 1, 'k');
  }
  for (const [x, dx] of [
    [2, 1],
    [13, -1],
  ] as const) {
    set(x, 13, 'F');
    set(x - dx, 13, 'F');
    set(x, 14, 'F');
    set(x + dx, 12, 'F');
  }
  return grid.map((row) => row.join(''));
}

const ICONS: Record<ActionIcon, readonly string[]> = {
  bow: BOW,
  fist: FIST,
  arrows: crossedArrows(),
  promote: PROMOTE,
};

export function actionIcon(icon: ActionIcon): string {
  return pixelSvg(ICONS[icon], PALETTE, 2, 'action-icon');
}
