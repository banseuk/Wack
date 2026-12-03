import type { MonsterSpecies } from './monsters';

/** 종족 ID와 프로젝트 정적 이미지 경로의 단일 연결 지점. */
export const MONSTER_ASSETS: Record<MonsterSpecies, { portrait: string; battle: string }> = {
  goblin: {
    portrait: '/assets/monsters/goblin/portrait.png',
    battle: '/assets/monsters/goblin/portrait.png',
  },
  orc: {
    portrait: '/assets/monsters/orc/portrait.png',
    battle: '/assets/monsters/orc/portrait.png',
  },
  wolf: {
    portrait: '/assets/monsters/wolf/portrait.png',
    battle: '/assets/monsters/wolf/portrait.png',
  },
  troll: {
    portrait: '/assets/monsters/troll/portrait.png',
    battle: '/assets/monsters/troll/portrait.png',
  },
  knight: {
    portrait: '/assets/monsters/knight/portrait.png',
    battle: '/assets/monsters/knight/portrait.png',
  },
  demon: {
    portrait: '/assets/monsters/demon/portrait.png',
    battle: '/assets/monsters/demon/portrait.png',
  },
  bat: {
    portrait: '/assets/monsters/bat/portrait.png',
    battle: '/assets/monsters/bat/portrait.png',
  },
  wyvern: {
    portrait: '/assets/monsters/wyvern/portrait.png',
    battle: '/assets/monsters/wyvern/portrait.png',
  },
};

export const MONSTER_TEXTURE_KEYS: Record<MonsterSpecies, string> = {
  goblin: 'monster-goblin',
  orc: 'monster-orc',
  wolf: 'monster-wolf',
  troll: 'monster-troll',
  knight: 'monster-knight',
  demon: 'monster-demon',
  bat: 'monster-bat',
  wyvern: 'monster-wyvern',
};

/** 그래픽 크기만 조정하며 충돌·공격 판정 수치에는 영향을 주지 않는다. */
export const MONSTER_RENDER_SCALE: Record<MonsterSpecies, number> = {
  goblin: 0.13,
  orc: 0.15,
  wolf: 0.13,
  troll: 0.18,
  knight: 0.15,
  demon: 0.17,
  bat: 0.1,
  wyvern: 0.17,
};
