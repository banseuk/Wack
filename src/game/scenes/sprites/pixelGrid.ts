// Pure pixel-map helpers shared by the Phaser texture loader and offline previews.
export type Palette = Record<string, number>;
export interface PixelSprite {
  rows: readonly string[];
  palette: Palette;
}
export interface PixelImage {
  width: number;
  height: number;
  data: Uint8ClampedArray;
}

export function toGrid(rows: readonly string[]): string[][] {
  const width = Math.max(...rows.map((row) => row.length));
  return rows.map((row) => row.padEnd(width, '.').split(''));
}

export function put(grid: string[][], x: number, y: number, char: string): void {
  const row = grid[y];
  if (row && x >= 0 && x < row.length) row[x] = char;
}

export function line(
  grid: string[][],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  char: string,
): void {
  const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
  for (let step = 0; step <= steps; step += 1) {
    put(
      grid,
      Math.round(x1 + ((x2 - x1) * step) / steps),
      Math.round(y1 + ((y2 - y1) * step) / steps),
      char,
    );
  }
}

export function rasterize(grid: string[][], palette: Palette): PixelImage {
  const height = grid.length;
  const width = grid[0]?.length ?? 0;
  const data = new Uint8ClampedArray(width * height * 4);
  grid.forEach((row, y) =>
    row.forEach((char, x) => {
      const color = palette[char];
      if (color === undefined) return;
      const offset = (y * width + x) * 4;
      data[offset] = (color >> 16) & 0xff;
      data[offset + 1] = (color >> 8) & 0xff;
      data[offset + 2] = color & 0xff;
      data[offset + 3] = 0xff;
    }),
  );
  return { width, height, data };
}
