import type { MonsterKind } from './balance';

/**
 * Monster species. Stats are multipliers on BALANCE.monster[kind].
 * A species joins the spawn pool from `firstWave`; later species are stronger.
 */
export const SPECIES = {
  goblin: {
    kind: 'ground',
    name: '고블린',
    firstWave: 0,
    health: 1,
    speed: 1,
    damage: 1,
    gold: 1,
    weight: 10,
  },
  orc: {
    kind: 'ground',
    name: '오크 전사',
    firstWave: 5,
    health: 2.4,
    speed: 0.85,
    damage: 1.6,
    gold: 2,
    weight: 6,
  },
  wolf: {
    kind: 'ground',
    name: '그림자 늑대',
    firstWave: 10,
    health: 1.3,
    speed: 1.75,
    damage: 1.2,
    gold: 2,
    weight: 5,
  },
  troll: {
    kind: 'ground',
    name: '바위 트롤',
    firstWave: 15,
    health: 5,
    speed: 0.65,
    damage: 2.5,
    gold: 4,
    weight: 3,
  },
  knight: {
    kind: 'ground',
    name: '해골 기사',
    firstWave: 30,
    health: 3.6,
    speed: 1.05,
    damage: 2.2,
    gold: 4,
    weight: 4,
  },
  demon: {
    kind: 'ground',
    name: '화염 악마',
    firstWave: 45,
    health: 8,
    speed: 0.95,
    damage: 3.5,
    gold: 7,
    weight: 2,
  },
  bat: {
    kind: 'air',
    name: '박쥐',
    firstWave: 0,
    health: 1,
    speed: 1,
    damage: 1,
    gold: 1,
    weight: 10,
  },
  wyvern: {
    kind: 'air',
    name: '와이번',
    firstWave: 35,
    health: 3.2,
    speed: 1.15,
    damage: 2,
    gold: 3,
    weight: 4,
  },
} as const;

export type MonsterSpecies = keyof typeof SPECIES;
const SPECIES_IDS = Object.keys(SPECIES) as MonsterSpecies[];

/** Species that may appear at this wave for the given movement layer. */
export function unlockedSpecies(kind: MonsterKind, wave: number): MonsterSpecies[] {
  return SPECIES_IDS.filter((id) => SPECIES[id].kind === kind && SPECIES[id].firstWave <= wave);
}

/** Weighted pick among unlocked species; `roll` is in [0, 1). */
export function pickSpecies(kind: MonsterKind, wave: number, roll: number): MonsterSpecies {
  const pool = unlockedSpecies(kind, wave);
  const total = pool.reduce((sum, id) => sum + SPECIES[id].weight, 0);
  let cursor = roll * total;
  for (const id of pool) {
    cursor -= SPECIES[id].weight;
    if (cursor < 0) return id;
  }
  return pool[pool.length - 1]!;
}

/** 처치 골드는 웨이브마다 4%씩만 늘어 체력·물량 증가보다 느리게 따라간다. */
export function monsterGoldMultiplier(wave: number): number {
  return 1 + wave * 0.04;
}

/** Korean name of a species first appearing at exactly this wave, if any. */
export function newSpeciesAt(wave: number): string | undefined {
  const names = SPECIES_IDS.filter((id) => SPECIES[id].firstWave === wave && wave > 0).map(
    (id) => SPECIES[id].name,
  );
  return names.length ? names.join(', ') : undefined;
}

/**
 * 웨이브 성장(임시안). 방어력은 웨이브마다 조금씩, 10웨이브 단계마다 체력·방어력이 크게 오른다.
 * 피해는 성·기사와 같은 공식 피해×100/(100+방어력)으로 줄어든다.
 */
export const MONSTER_GROWTH = {
  tierWaves: 10,
  armorPerWave: 0.25,
  armorPerTier: 5,
  healthPerTier: 0.15,
} as const;

/** 10웨이브 단위 강화 단계. 1~9웨이브와 사냥은 0단계다. */
export function monsterTier(wave: number): number {
  return Math.floor(Math.max(0, wave) / MONSTER_GROWTH.tierWaves);
}

export function monsterTierHealthMultiplier(wave: number): number {
  return 1 + monsterTier(wave) * MONSTER_GROWTH.healthPerTier;
}

export function monsterArmorAt(wave: number): number {
  const safeWave = Math.max(0, wave);
  return (
    Math.round(
      (safeWave * MONSTER_GROWTH.armorPerWave + monsterTier(wave) * MONSTER_GROWTH.armorPerTier) *
        10,
    ) / 10
  );
}
