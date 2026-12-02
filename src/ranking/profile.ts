export const PROFILE_KEY = 'castle-defense.player-name';

export function normalizeName(value: string): string {
  return value.normalize('NFC').trim().replace(/\s+/g, ' ');
}

export function validName(value: string): boolean {
  return value === normalizeName(value) && /^[\p{L}\p{N} _-]{2,16}$/u.test(value);
}

export function readName(): string {
  try {
    const name = normalizeName(localStorage.getItem(PROFILE_KEY) ?? '');
    return validName(name) ? name : '';
  } catch {
    return '';
  }
}
