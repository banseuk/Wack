import { BALANCE } from '../../data/balance';
import type { GameState } from '../state/GameState';
import { damageMonster } from './combat';
import { emitEvent } from './events';
import { applyKnockback } from './knockback';

export function updateCrossbow(state: GameState, deltaMs: number): void {
  if (state.castleLevel < BALANCE.crossbow.unlockLevel || state.phase !== 'wave') {
    state.crossbowChargeMs = 0;
    state.crossbowReady = false;
    return;
  }
  state.crossbowChargeMs += deltaMs;
  if (state.crossbowChargeMs < BALANCE.crossbow.chargeMs) return;
  const target = state.monsters
    .filter((monster) => monster.health > 0)
    .sort((a, b) => a.x - b.x)[0];
  if (!target) return;
  state.crossbowChargeMs -= BALANCE.crossbow.chargeMs;
  state.crossbowReady = false;
  for (const monster of state.monsters) {
    if (
      monster.health <= 0 ||
      Math.hypot(monster.x - target.x, monster.y - target.y) > BALANCE.crossbow.splashRadius
    )
      continue;
    damageMonster(state, monster, BALANCE.crossbow.damage, 'castle');
    if (monster.health > 0)
      applyKnockback(
        monster,
        BALANCE.crossbow.knockback *
          (monster.isBoss ? BALANCE.crossbow.bossKnockbackMultiplier : 1),
      );
  }
  emitEvent(state, 'castle', target.x, target.y, BALANCE.crossbow.damage);
  state.message = '자동 석궁 발사 · 광역 피해와 넉백';
}
