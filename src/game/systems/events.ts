import type { GameEvent, GameState } from '../state/GameState';

export function emitEvent(
  state: GameState,
  type: GameEvent['type'],
  x: number,
  y: number,
  value?: number,
): void {
  state.events.push({ id: state.nextEventId++, type, x, y, value });
  if (state.events.length > 80) state.events.splice(0, state.events.length - 80);
}
