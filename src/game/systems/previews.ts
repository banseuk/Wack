import {
  BALANCE,
  archerTierDamage,
  archerTierAttackInterval,
  waveAirCount,
  waveMonsterCount,
  waveCompletionReward,
  archerKnockbackChance,
} from '../../data/balance';
import { ELEMENTS, ELEMENT_IDS, FUSION, archerTierStats } from '../../data/units';
import { elementalAttackDamage } from '../../data/elemental';
import {
  guardianDamageAt,
  guardianDefenseAt,
  guardianMaxHealthAt,
  guardianRegenRateAt,
  PROGRESSION,
} from '../../data/progression';
import { SPECIES, unlockedSpecies } from '../../data/monsters';
import type { GameState } from '../state/GameState';
import { archerPromotionTier } from './fusion';

const number = (value: number): string => Number(value.toFixed(2)).toLocaleString('ko-KR');
const change = (before: number, after: number): string => `${number(before)} → ${number(after)}`;

/** 모든 화살이 첫 대상에 적중한다고 가정한 이론값. 관통·사거리·과잉 피해는 제외한다. */
export function archerDps(tier: number, damageLevel: number, speedLevel: number): number {
  return (
    (archerTierDamage(tier, damageLevel) * archerTierStats(tier).projectileCount * 1000) /
    archerTierAttackInterval(tier, speedLevel)
  );
}

export function growthPreview(state: GameState): Record<string, string> {
  const highest = state.archerTiers.reduce((max, tier) => Math.max(max, tier), 0);
  const tier = archerPromotionTier(state);
  const dps = (value: number) => archerDps(value, state.archerDamageLevel, state.archerSpeedLevel);
  const missing = ELEMENT_IDS.filter(
    (element) => !state.mages.some((mage) => mage.element === element),
  );
  const regen = state.guardianRegenLevel;
  const hp = (level: number) => guardianMaxHealthAt(BALANCE.guardian.initialHealth, level);
  return {
    archer: `최고 등급 화살 피해 ${change(archerTierDamage(highest, state.archerDamageLevel), archerTierDamage(highest, state.archerDamageLevel + 1))} · 공속 강화 시 초당 공격 ${change(1000 / archerTierAttackInterval(highest, state.archerSpeedLevel), 1000 / archerTierAttackInterval(highest, state.archerSpeedLevel + 1))}`,
    knockback:
      state.clearedWave < BALANCE.archer.knockbackUnlockWave
        ? `${BALANCE.archer.knockbackUnlockWave}웨이브 클리어 후 해금`
        : state.archerKnockbackLevel >= BALANCE.archer.knockbackMaxLevel
          ? `넉백 최대 강화 · 적중 확률 ${Math.round(archerKnockbackChance(state.archerKnockbackLevel) * 100)}%`
          : `적중 시 넉백 확률 ${Math.round(archerKnockbackChance(state.archerKnockbackLevel) * 100)}% → ${Math.round(archerKnockbackChance(state.archerKnockbackLevel + 1) * 100)}% · ${BALANCE.archer.knockbackUpgradeCost.toLocaleString('ko-KR')}G`,
    promotion:
      tier === null
        ? '같은 등급 궁수 10명 필요'
        : `★${tier + 1} 10명 → ★${tier + 2} 1명 · 1회 ${archerTierStats(tier + 1).projectileCount}발 · 화살당 최대 ${archerTierStats(tier + 1).pierce + 1}명 타격. 소모 편성의 이론 초당 피해 ${change(FUSION.archerCount * dps(tier), dps(tier + 1))} (관통 제외·전탄 적중 가정)`,
    mage: `스킬 피해 계수 ${change(1 + state.mageSkillLevel * BALANCE.mage.skillUpgradeGrowth, 1 + (state.mageSkillLevel + 1) * BALANCE.mage.skillUpgradeGrowth)}배 · 엘리멘털 평타 ${change(elementalAttackDamage(state.mageSkillLevel), elementalAttackDamage(state.mageSkillLevel + 1))}`,
    elemental: missing.length
      ? `변신에 부족한 속성: ${missing.map((element) => ELEMENTS[element].name).join('·')}`
      : '물·불·얼음·전기·땅 각 1명 소모 → 엘리멘털 1명. 얼음 마법사를 소모하면 해당 마법사의 둔화 스킬도 사라집니다.',
    castle: `성 최대 체력 ${change(state.castleMaxHealth, state.castleMaxHealth + BALANCE.castle.healthPerLevel)} · 방어력 ${change(state.castleDefense, state.castleDefense + BALANCE.castle.defensePerLevel)}${state.castleLevel === 9 ? ' · 자동 석궁 해금' : ''}`,
    regen:
      regen >= PROGRESSION.guardianMaxLevels.regen
        ? '회복 최대 레벨'
        : `기사 최대 체력 ${change(hp(regen), hp(regen + 1))} · 초당 회복 ${change(hp(regen) * guardianRegenRateAt(regen), hp(regen + 1) * guardianRegenRateAt(regen + 1))}`,
    damage:
      state.guardianDamageLevel >= PROGRESSION.guardianMaxLevels.damage
        ? '기사 공격 최대 레벨'
        : `기사 공격력 ${change(guardianDamageAt(BALANCE.guardian.damage, state.guardianDamageLevel), guardianDamageAt(BALANCE.guardian.damage, state.guardianDamageLevel + 1))}`,
    defense:
      state.guardianDefenseLevel >= PROGRESSION.guardianMaxLevels.defense
        ? '기사 방어 최대 레벨'
        : `기사 방어력 ${change(guardianDefenseAt(state.guardianDefenseLevel), guardianDefenseAt(state.guardianDefenseLevel + 1))}`,
  };
}

export function wavePreview(wave: number): string {
  const air = waveAirCount(wave);
  const names = [
    ...unlockedSpecies('ground', wave),
    ...(air ? unlockedSpecies('air', wave) : []),
  ].map(
    (id) =>
      SPECIES[id].name + (id === 'wolf' ? '(예고 후 돌진)' : id === 'troll' ? '(체력 회복)' : ''),
  );
  return `${wave} 웨이브 · 총 ${waveMonsterCount(wave)}마리 (공중 ${air}) · ${wave % 10 === 0 ? '보스 등장 · ' : ''}완료 보상 ${waveCompletionReward(wave)}G · 출현 후보: ${names.join('·')}`;
}

const SPECIES_BADGES: Record<keyof typeof SPECIES, { icon: string; role: string; tags: string[] }> =
  {
    goblin: { icon: '♟', role: '지상 · 기동', tags: ['종종걸음', '기본'] },
    orc: { icon: '●', role: '지상 · 중장', tags: ['묵직함', '갑주'] },
    wolf: { icon: '◆', role: '지상 · 돌진', tags: ['6초 이동', '2.2배 돌진'] },
    troll: { icon: '✚', role: '지상 · 재생', tags: ['1% 회복', '대형'] },
    knight: { icon: '♜', role: '지상 · 방어', tags: ['갑주', '차단 저항'] },
    demon: { icon: '♨', role: '지상 · 화염', tags: ['화염', '고위험'] },
    bat: { icon: '⌁', role: '공중 · 기동', tags: ['비행', '부유'] },
    wyvern: { icon: '◈', role: '공중 · 중형', tags: ['비행', '활공'] },
  };

export function wavePreviewMarkup(wave: number): string {
  const air = waveAirCount(wave);
  const ids = [...unlockedSpecies('ground', wave), ...(air ? unlockedSpecies('air', wave) : [])];
  const tier = Math.floor(Math.max(0, wave) / 10);
  const cards = ids
    .map((id) => {
      const badge = SPECIES_BADGES[id];
      const unlock = SPECIES[id].firstWave === 0 ? '기본' : `${SPECIES[id].firstWave}W 해금`;
      return `<article class="species-chip species-${SPECIES[id].kind}" aria-label="${SPECIES[id].name}, ${badge.role}, ${badge.tags.join(', ')}"><b class="species-icon" aria-hidden="true">${badge.icon}</b><span class="species-copy"><strong>${SPECIES[id].name}</strong><small>${badge.role} · ${unlock}</small><span>${badge.tags.map((tag) => `<em>${tag}</em>`).join('')}</span></span></article>`;
    })
    .join('');
  const boss = wave % 10 === 0;
  return `<div class="wave-summary-grid"><span><b>${waveMonsterCount(wave)}</b> 총량</span><span><b>${air}</b> 공중</span><span class="${boss ? 'is-boss' : ''}"><b>${boss ? 'BOSS' : '—'}</b> ${boss ? '첫 등장' : '보스 없음'}</span><span><b>${waveCompletionReward(wave)}G</b> 완료 보상</span></div><div class="wave-candidate-head"><span>출현 후보</span><span>강화 단계 T${tier} · 10W 순환 색조</span></div><div class="species-chip-grid">${cards}</div>`;
}
