import { ELEMENTS, ELEMENT_IDS } from '../../data/units';
import { fuseArchers, fuseMages } from './fusion';
import { BALANCE } from '../../data/balance';
import { magePositions } from '../../data/units';
import type { GameState } from '../state/GameState';
import { emitEvent } from './events';

export function archerCost(count: number): number {
  const bought = Math.max(0, count - BALANCE.archer.initialCount);
  return Math.floor(BALANCE.archer.purchaseCost * BALANCE.archer.purchaseGrowth ** bought);
}

export function damageUpgradeCost(level: number): number {
  return Math.floor(BALANCE.archer.upgradeCost * BALANCE.archer.upgradeGrowth ** level);
}

export function speedUpgradeCost(level: number): number {
  return Math.floor(BALANCE.archer.speedUpgradeCost * BALANCE.archer.speedUpgradeGrowth ** level);
}

export function castleUpgradeCost(level: number): number {
  return Math.floor(BALANCE.castle.upgradeCost * BALANCE.castle.costGrowth ** (level - 1));
}

export function upgradeCastle(state: GameState): boolean {
  const cost = castleUpgradeCost(state.castleLevel);
  if (state.gold < cost) {
    state.message = '골드가 부족합니다.';
    return false;
  }
  state.gold -= cost;
  state.castleLevel += 1;
  state.castleMaxHealth += BALANCE.castle.healthPerLevel;
  state.castleHealth += BALANCE.castle.healthPerLevel;
  state.message = `성 ${state.castleLevel}레벨 · 최대 체력 증가`;
  emitEvent(state, 'gold', BALANCE.castleX, 160, -cost);
  return true;
}

export function buyArcher(state: GameState): boolean {
  const cost = archerCost(state.archersRecruited);
  if (state.gold < cost) {
    state.message = '골드가 부족합니다.';
    return false;
  }
  state.gold -= cost;
  state.archersRecruited += 1;
  state.archerTiers.push(0);
  state.archerAttackTimersMs.push(BALANCE.archer.attackIntervalMs / BALANCE.archer.squadSize);
  state.message = '궁수 1명이 증원되었습니다.';
  fuseArchers(state);
  emitEvent(state, 'gold', BALANCE.castleX, BALANCE.groundY - 76, -cost);
  return true;
}

export function upgradeArcherDamage(state: GameState): boolean {
  const cost = damageUpgradeCost(state.archerDamageLevel);
  if (state.gold < cost) {
    state.message = '골드가 부족합니다.';
    return false;
  }
  state.gold -= cost;
  state.archerDamageLevel += 1;
  state.message = '궁수 파워가 강화되었습니다.';
  emitEvent(state, 'gold', BALANCE.castleX, BALANCE.groundY - 76, -cost);
  return true;
}

export function upgradeArcherSpeed(state: GameState): boolean {
  const cost = speedUpgradeCost(state.archerSpeedLevel);
  if (state.gold < cost) {
    state.message = '골드가 부족합니다.';
    return false;
  }
  state.gold -= cost;
  state.archerSpeedLevel += 1;
  state.message = '궁수 공격 속도가 강화되었습니다.';
  emitEvent(state, 'gold', BALANCE.castleX, BALANCE.groundY - 76, -cost);
  return true;
}

export function buyMage(state: GameState, random: () => number = Math.random): boolean {
  if (state.gold < BALANCE.mage.purchaseCost) {
    state.message = '골드가 부족합니다.';
    return false;
  }
  state.gold -= BALANCE.mage.purchaseCost;
  const element =
    ELEMENT_IDS[Math.min(ELEMENT_IDS.length - 1, Math.floor(random() * ELEMENT_IDS.length))]!;
  state.mages.push({
    element,
    tier: 0,
    attackTimerMs: 0,
    skillTimerMs: ELEMENTS[element].intervalMs,
  });
  state.message = '랜덤 뽑기 결과: ' + ELEMENTS[element].name + ' 마법사가 합류했습니다.';
  fuseMages(state);
  const position = magePositions(state.mages).at(-1)!;
  emitEvent(state, 'cast', position.x, position.y - 20, undefined, element);
  return true;
}

export function recruitGuardian(state: GameState): boolean {
  if (state.guardianHealth > 0) return false;
  if (state.gold < BALANCE.guardian.recruitCost) {
    state.message = '골드가 부족합니다.';
    return false;
  }
  state.gold -= BALANCE.guardian.recruitCost;
  state.guardianHealth = state.guardianMaxHealth;
  state.message = '수호기사가 전선에 복귀했습니다.';
  emitEvent(state, 'guard', BALANCE.guardian.blockX, BALANCE.groundY);
  return true;
}
