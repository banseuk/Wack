export const FIELD_GRID = { min: 1, max: 10 } as const;

export type FieldZone = 'archer' | 'mage' | 'castle' | 'guardian' | 'enemyPath';

export const FIELD_ZONES: Record<FieldZone, { start: number; end: number }> = {
  archer: { start: 1.05, end: 2.05 },
  mage: { start: 1.15, end: 2.05 },
  castle: { start: 2.75, end: 3.25 },
  guardian: { start: 3.8, end: 4.2 },
  enemyPath: { start: 4.4, end: 10 },
};

export function fieldX(gridX: number, width: number): number {
  const clamped = Math.max(FIELD_GRID.min, Math.min(FIELD_GRID.max, gridX));
  return ((clamped - FIELD_GRID.min) / (FIELD_GRID.max - FIELD_GRID.min)) * width;
}

export function gridX(pixelX: number, width: number): number {
  return FIELD_GRID.min + (pixelX / width) * (FIELD_GRID.max - FIELD_GRID.min);
}
