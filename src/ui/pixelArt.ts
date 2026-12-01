type Emblem = 'bow' | 'staff';

const colors: Record<string, string> = {
  k: '#151b26',
  W: '#b07a40',
  V: '#e2b56a',
  T: '#efe6cc',
  y: '#d5a75e',
  O: '#f29043',
  o: '#ffd080',
  c: '#fff6dc',
  w: '#79564a',
};

// 16×24 pixel emblems shown in the party panels instead of character portraits.
const EMBLEMS: Record<Emblem, string[]> = {
  bow: [
    '.....kk.........',
    '....kWVk........',
    '....kTkWk.......',
    '....kT.kWk......',
    '....kT..kWk.....',
    '....kT...kVk....',
    '....kT....kWk...',
    '....kT....kWVk..',
    '....kT.....kWk..',
    '....kT.....kWVk.',
    '....kT.....kyyk.',
    '....kT.....kyyk.',
    '....kT.....kWVk.',
    '....kT.....kWk..',
    '....kT....kWVk..',
    '....kT....kWk...',
    '....kT...kVk....',
    '....kT..kWk.....',
    '....kT.kWk......',
    '....kTkWk.......',
    '....kWVk........',
    '.....kk.........',
  ],
  staff: [
    '......kkkk......',
    '.....kOOoOk.....',
    '....kOOcoOOk....',
    '....kOooOOOk....',
    '....kOOOOOOk....',
    '.....kOOOOk.....',
    '....kykkkkyk....',
    '.....kyWVyk.....',
    '......kWVk......',
    '......kWVk......',
    '......kWVk......',
    '......kwVk......',
    '......kWVk......',
    '......kWVk......',
    '......kyyk......',
    '......kWVk......',
    '......kWVk......',
    '......kWVk......',
    '......kwVk......',
    '......kWVk......',
    '......kWVk......',
    '......kkkk......',
  ],
};

/** 문자 도트 맵을 crispEdges SVG로 바꾼다. 팔레트에 없는 문자는 투명. */
export function pixelSvg(
  rows: readonly string[],
  palette: Record<string, string>,
  cell: number,
  className: string,
): string {
  const width = Math.max(...rows.map((row) => row.length));
  const rects = rows
    .flatMap((row, y) =>
      row.split('').map((char, x) => {
        const color = palette[char];
        return color ? `<rect x="${x}" y="${y}" width="1" height="1" fill="${color}"/>` : '';
      }),
    )
    .join('');
  return `<svg class="${className}" viewBox="0 0 ${width} ${rows.length}" width="${width * cell}" height="${rows.length * cell}" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;
}

export function pixelEmblem(emblem: Emblem): string {
  return pixelSvg(EMBLEMS[emblem], colors, 6, 'pixel-emblem');
}
