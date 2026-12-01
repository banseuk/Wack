import { describe, expect, it } from 'vitest';
import { landscapeChapter } from '../../src/game/scenes/Landscape';

describe('wave landscape chapters', () => {
  it.each([
    [1, 'primordial'],
    [10, 'primordial'],
    [11, 'inferno'],
    [20, 'inferno'],
    [21, 'sea'],
    [31, 'clouds'],
    [41, 'space'],
    [51, 'primordial'],
  ] as const)('selects %s for wave %s', (wave, chapter) => {
    expect(landscapeChapter(wave)).toBe(chapter);
  });
});
