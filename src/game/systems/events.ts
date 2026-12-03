import type { Element } from '../../data/units';
import type { GameEvent, GameState } from '../state/GameState';

export function emitEvent(
  state: GameState,
  type: GameEvent['type'],
  x: number,
  y: number,
  value?: number,
  element?: Element,
  options?: Pick<GameEvent, 'points' | 'isBossWave' | 'style'>,
): void {
  state.events.push({ id: state.nextEventId++, type, x, y, value, element, ...options });
  if (state.events.length > 80) state.events.splice(0, state.events.length - 80);
}
