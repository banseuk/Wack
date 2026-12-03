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

export interface MonsterRenderConfig {
  /** 원본 이미지의 실제 표시 높이. 원본이 정사각형이므로 가로도 같은 크기다. */
  displaySize: number;
  /** 이미지 기준점. 전투 좌표는 지상 발밑/공중 기준점에 고정한다. */
  anchor: { x: number; y: number };
  /** 기준점에서 체력바가 놓일 머리 위까지의 거리. */
  healthBarOffset: number;
  /** 기준점에서 피격 이펙트가 시작되는 위치. 전투 판정 좌표와 별개인 시각 보정이다. */
  impactOffset: { x: number; y: number };
  shadowWidth: number;
}

/**
 * 이미지 표시 규격만 관리한다. x/y, 충돌 반경, 이동 속도와 같은 전투 수치는
 * 이 테이블에 두지 않아 렌더링 보정이 규칙을 바꾸지 않도록 한다.
 */
export const MONSTER_RENDER_CONFIG: Record<MonsterSpecies, MonsterRenderConfig> = {
  goblin: {
    displaySize: 34,
    anchor: { x: 0.5, y: 1 },
    healthBarOffset: 40,
    impactOffset: { x: 0, y: -18 },
    shadowWidth: 34,
  },
  orc: {
    displaySize: 43,
    anchor: { x: 0.5, y: 1 },
    healthBarOffset: 49,
    impactOffset: { x: 0, y: -23 },
    shadowWidth: 40,
  },
  wolf: {
    displaySize: 38,
    anchor: { x: 0.5, y: 1 },
    healthBarOffset: 35,
    impactOffset: { x: -5, y: -13 },
    shadowWidth: 44,
  },
  troll: {
    displaySize: 57,
    anchor: { x: 0.5, y: 1 },
    healthBarOffset: 63,
    impactOffset: { x: 0, y: -30 },
    shadowWidth: 50,
  },
  knight: {
    displaySize: 51,
    anchor: { x: 0.5, y: 1 },
    healthBarOffset: 57,
    impactOffset: { x: 0, y: -27 },
    shadowWidth: 40,
  },
  demon: {
    displaySize: 65,
    anchor: { x: 0.5, y: 1 },
    healthBarOffset: 71,
    impactOffset: { x: 0, y: -34 },
    shadowWidth: 54,
  },
  bat: {
    displaySize: 43,
    anchor: { x: 0.5, y: 0.5 },
    healthBarOffset: 30,
    impactOffset: { x: 0, y: -8 },
    shadowWidth: 32,
  },
  wyvern: {
    displaySize: 58,
    anchor: { x: 0.5, y: 0.5 },
    healthBarOffset: 39,
    impactOffset: { x: 0, y: -15 },
    shadowWidth: 46,
  },
};
