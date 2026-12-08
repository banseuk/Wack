import { CAMPAIGN, armoredBossStats } from '../../data/campaign';
import { BALANCE, type MonsterKind } from '../../data/balance';
import {
  SPECIES,
  monsterArmorAt,
  monsterGoldMultiplier,
  monsterTier,
  monsterTierHealthMultiplier,
  pickSpecies,
} from '../../data/monsters';
import { MONSTER_DEPTH } from '../../data/units';
import type { GameState, MonsterState } from '../state/GameState';
export function spawnMonster(
  state: GameState,
  kind: MonsterKind,
  wave: number,
  random: () => number,
  getId: () => number,
  isBoss = false,
): void {
  const template = BALANCE.monster[kind];
  const species = pickSpecies(kind, wave, random());
  const stats = SPECIES[species];
  const health = Math.ceil(
    template.health *
      stats.health *
      (1 + wave * BALANCE.wave.healthGrowth) *
      (1 + BALANCE.wave.healthExponentialGrowth) ** Math.min(wave, CAMPAIGN.lateWave.firstWave) *
      (1 + CAMPAIGN.lateWave.healthGrowthAfter) ** Math.max(0, wave - CAMPAIGN.lateWave.firstWave) *
      monsterTierHealthMultiplier(wave),
  );
  const tier = monsterTier(wave);
  const armor = monsterArmorAt(wave);
  const lane = Math.floor(random() * MONSTER_DEPTH.lanes);
  const monster: MonsterState = {
    id: getId(),
    kind,
    species,
    x: BALANCE.spawnX - lane * MONSTER_DEPTH.horizontalSpacing,
    y: (kind === 'air' ? BALANCE.airY : BALANCE.groundY) + (lane - 2) * MONSTER_DEPTH.spacing,
    health,
    maxHealth: health,
    speed:
      template.speed *
      stats.speed *
      (wave === 0
        ? 1
        : BALANCE.wave.speedMultiplier *
          (1 + Math.min(wave, CAMPAIGN.lateWave.speedGrowthCapWave) * BALANCE.wave.speedGrowth)),
    damage: Math.round(template.damage * stats.damage * (1 + wave * CAMPAIGN.damageGrowth)),
    gold: Math.max(
      1,
      Math.round(
        template.gold *
          stats.gold *
          monsterGoldMultiplier(wave) *
          BALANCE.goldRewardMultiplier *
          (wave === 0 ? BALANCE.idle.goldMultiplier : 1),
      ),
    ),
    ...(armor > 0 ? { armor } : {}),
    ...(tier > 0 ? { tier } : {}),
    ...(isBoss ? { isBoss: true } : {}),
  };
  if (isBoss) {
    monster.health = Math.ceil(health * BALANCE.boss.healthMultiplier);
    monster.maxHealth = monster.health;
    monster.armor = Math.round(armor * BALANCE.boss.armorMultiplier * 10) / 10;
    monster.speed *= BALANCE.boss.speedMultiplier;
    monster.damage = Math.round(monster.damage * BALANCE.boss.damageMultiplier);
    monster.gold = Math.round(monster.gold * BALANCE.boss.goldMultiplier);
    if (wave >= CAMPAIGN.armoredBoss.firstWave) {
      const heavy = armoredBossStats(wave);
      monster.health = monster.maxHealth = heavy.health;
      monster.armor = heavy.armor;
      monster.speed = heavy.speed;
      monster.species = 'knight';
    }
    monster.bossSkillTimerMs = BALANCE.boss.skillIntervalMs;
  }
  state.monsters.push(monster);
}
