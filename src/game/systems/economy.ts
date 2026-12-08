import { mageUnlocked, guardianUnlocked } from './unlocks';
import { ELEMENTS, ELEMENT_IDS } from '../../data/units';
import { HYBRIDS, HYBRID_IDS, HYBRID_ATTACK } from '../../data/mageFusion';
import { PROGRESSION } from '../../data/progression';
import { BALANCE, archerSpeedMaxed } from '../../data/balance';
import { magePositions } from '../../data/units';
import type { BatchActionResult, GameState } from '../state/GameState';
import { emitEvent } from './events';

export function archerCost(count: number): number {
  const bought = Math.max(0, count - BALANCE.archer.initialCount);
  return Math.floor(BALANCE.archer.purchaseCost * BALANCE.archer.purchaseGrowth ** bought);
}

export function repeatedCost(
  costAt: (index: number) => number,
  start: number,
  count: number,
): number {
  return Array.from({ length: count }, (_, index) => costAt(start + index)).reduce(
    (sum, cost) => sum + cost,
    0,
  );
}

export function archerBatchCost(state: GameState, count: number): number {
  return repeatedCost(archerCost, state.archersRecruited, count);
}

export function damageBatchCost(level: number, count: number): number {
  return repeatedCost(damageUpgradeCost, level, count);
}

/** 마법사 뽑기 비용은 누적 횟수와 관계없이 고정된다. */
export function mageCost(summoned: number): number {
  return BALANCE.mage.purchaseCost + BALANCE.mage.purchaseStep * summoned;
}

/** N회 연속 뽑기 총액. 고정 비용이므로 count × 5000이다. */
export function mageBatchCost(state: GameState, count: number): number {
  const start = state.magesSummoned;
  return (
    count * BALANCE.mage.purchaseCost +
    BALANCE.mage.purchaseStep * (count * start + (count * (count - 1)) / 2)
  );
}

export function mageUpgradeBatchCost(state: GameState, count: number): number {
  return repeatedCost(mageUpgradeCost, state.mageDamageLevel + state.mageSkillLevel, count);
}

export function damageUpgradeCost(level: number): number {
  return Math.floor(BALANCE.archer.upgradeCost * BALANCE.archer.upgradeGrowth ** level);
}

export function speedUpgradeCost(level: number): number {
  return Math.floor(BALANCE.archer.speedUpgradeCost * BALANCE.archer.speedUpgradeGrowth ** level);
}

export function archerKnockbackUpgradeCost(): number {
  return BALANCE.archer.knockbackUpgradeCost;
}

export function mageUpgradeCost(level: number): number {
  return Math.floor(BALANCE.mage.upgradeCost * BALANCE.mage.upgradeGrowth ** level);
}

export function batchAction(
  state: GameState,
  count: number,
  action: BatchActionResult['action'],
  execute: () => boolean,
): BatchActionResult {
  const before = state.gold;
  const snapshot = structuredClone(state);
  let completedCount = 0;
  const promotions: number[] = [];
  for (let index = 0; index < count; index += 1) {
    if (!execute()) break;
    completedCount += 1;
    const match = state.message.match(/(\d+)강화/);
    if (match) promotions.push(Number(match[1]));
  }
  if (completedCount < count) {
    const reason = state.message;
    Object.assign(state, snapshot);
    state.message = `${count}회 실행 실패: ${reason} 필요한 골드와 해금 조건을 확인하세요.`;
    return {
      action,
      requestedCount: count,
      completedCount: 0,
      spentGold: 0,
      acquiredCount: 0,
      promotions: [],
      message: state.message,
    };
  }
  const result = {
    action,
    requestedCount: count,
    completedCount,
    spentGold: before - state.gold,
    acquiredCount: action === 'archerRecruit' || action === 'mageSummon' ? count : 0,
    promotions,
    message: `${count}회 일괄 실행 완료 · ${before - state.gold}G 소모`,
  } satisfies BatchActionResult;
  state.lastBatchResult = result;
  state.message = result.message;
  return result;
}

export function upgradeMage(state: GameState): boolean {
  if (!mageUnlocked(state)) {
    state.message = '마법사는 웨이브 6부터 해금됩니다.';
    return false;
  }
  const cost = mageUpgradeCost(state.mageDamageLevel + state.mageSkillLevel);
  if (state.gold < cost) {
    state.message = '골드가 부족합니다.';
    return false;
  }
  state.gold -= cost;
  state.mageSkillLevel += 1;
  state.message = '마법사 스킬 피해·범위·지속시간이 강화되었습니다.';
  emitEvent(state, 'gold', BALANCE.castleX, 160, -cost);
  return true;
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
  state.castleDefense += BALANCE.castle.defensePerLevel;
  state.message =
    state.castleLevel === BALANCE.castle.modernLevel
      ? `성 ${state.castleLevel}레벨 · 현대식 요새와 자동 석궁이 해금되었습니다!`
      : `성 ${state.castleLevel}레벨 · 최대 체력·방어력 증가`;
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
  state.archerCount = state.archerTiers.length;
  state.message = '궁수 1명이 증원되었습니다.';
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
  if (archerSpeedMaxed(state.archerSpeedLevel)) {
    state.message = '궁수 공격 속도가 최대 단계입니다.';
    return false;
  }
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

export function upgradeArcherKnockback(state: GameState): boolean {
  if (state.clearedWave < BALANCE.archer.knockbackUnlockWave) {
    state.message = `궁수 넉백 강화는 ${BALANCE.archer.knockbackUnlockWave}웨이브 클리어 후 해금됩니다.`;
    return false;
  }
  if (state.archerKnockbackLevel >= BALANCE.archer.knockbackMaxLevel) {
    state.message = '궁수 넉백 강화가 최대 단계입니다.';
    return false;
  }
  const cost = archerKnockbackUpgradeCost();
  if (state.gold < cost) {
    state.message = '골드가 부족합니다.';
    return false;
  }
  state.gold -= cost;
  state.archerKnockbackLevel += 1;
  state.message = `궁수 넉백 강화 Lv${state.archerKnockbackLevel} · 적중 확률 ${Math.round(state.archerKnockbackLevel * BALANCE.archer.knockbackChancePerLevel * 100)}%`;
  emitEvent(state, 'gold', BALANCE.castleX, BALANCE.groundY - 76, -cost);
  return true;
}

export function buyMage(state: GameState, random: () => number = Math.random): boolean {
  if (!mageUnlocked(state)) {
    state.message = '마법사는 웨이브 6부터 해금됩니다.';
    return false;
  }
  const cost = mageCost(state.magesSummoned);
  if (state.gold < cost) {
    state.message = '골드가 부족합니다.';
    return false;
  }
  state.gold -= cost;
  state.magesSummoned += 1;
  const totalKinds = ELEMENT_IDS.length + HYBRID_IDS.length;
  const roll = Math.min(totalKinds - 1, Math.floor(random() * totalKinds));
  if (roll >= ELEMENT_IDS.length) {
    const kind = HYBRID_IDS[roll - ELEMENT_IDS.length]!;
    state.hybridMages.push({
      kind,
      star: 1,
      recruits: 1,
      attackTimerMs: 0,
      skillTimerMs: HYBRIDS[kind].intervalMs,
      ...(kind === 'thunderstorm' ? { health: HYBRID_ATTACK.crystal.maxHealth } : {}),
    });
    state.message = `랜덤 뽑기 결과: ${HYBRIDS[kind].name} 마법사가 합류했습니다.`;
    return true;
  }
  const element = ELEMENT_IDS[roll]!;
  state.mages.push({
    element,
    attackTimerMs: 0,
    skillTimerMs: ELEMENTS[element].intervalMs,
  });
  state.mageCount = state.mages.length;
  state.message = '랜덤 뽑기 결과: ' + ELEMENTS[element].name + ' 마법사가 합류했습니다.';
  const position = magePositions(state.mages).at(-1)!;
  emitEvent(state, 'cast', position.x, position.y - 20, undefined, element);
  return true;
}

export function recruitGuardian(state: GameState): boolean {
  if (!guardianUnlocked(state) || state.guardianSummoned) {
    state.message = `수호기사는 ${PROGRESSION.guardianWave}웨이브 클리어 후 한 번만 뽑을 수 있습니다.`;
    return false;
  }
  if (state.gold < BALANCE.guardian.recruitCost) {
    state.message = '골드가 부족합니다.';
    return false;
  }
  state.gold -= BALANCE.guardian.recruitCost;
  state.guardianSummoned = true;
  state.guardianHealth = state.guardianMaxHealth;
  state.message = '수호기사를 소환했습니다. 뽑기가 영구 소진되었습니다.';
  emitEvent(state, 'guard', BALANCE.guardian.blockX, BALANCE.groundY);
  return true;
}
