import type Phaser from 'phaser';
import { BALANCE } from '../../data/balance';
import type { MonsterSpecies } from '../../data/monsters';
import { MONSTER_RENDER_CONFIG } from '../../data/monsterAssets';
import type { MonsterState } from '../state/GameState';

type Graphics = Phaser.GameObjects.Graphics;
type Draw = (g: Graphics, x: number, y: number, step: number) => void;
/** 10웨이브 단계별 몸체 색조. 10단계 이후에는 순환한다. */
const TIER_TINTS = [
  0x4f9dff, 0xa45cff, 0xff4b4b, 0xffc23d, 0x2fe0c2, 0xff6ad0, 0xe6f0ff, 0x3a2f6e, 0xff7a1f,
  0x6dff5a,
] as const;
const TIER_TINT_AMOUNT = 0.38;
let tierTint = -1;
const mix = (color: number): number => {
  if (tierTint < 0) return color;
  const blend = (shift: number) => {
    const from = (color >> shift) & 0xff;
    const to = (tierTint >> shift) & 0xff;
    return Math.round(from + (to - from) * TIER_TINT_AMOUNT) << shift;
  };
  return blend(16) | blend(8) | blend(0);
};
const block = (g: Graphics, color: number, x: number, y: number, w: number, h: number) =>
  g.fillStyle(mix(color)).fillRect(Math.round(x), Math.round(y), w, h);
const eye = (g: Graphics, x: number, y: number, color = 0xffe07a) => {
  block(g, color, x, y, 3, 2);
  block(g, 0x1a1014, x, y, 1, 2);
};

// All monsters face left (toward the castle). y is the feet line.
const SPECIES_ART: Record<MonsterSpecies, Draw> = {
  goblin: (g, x, y, step) => {
    block(g, 0x2a2a20, x - 9, y - 24, 18, 22);
    block(g, 0x6e8a3a, x - 7, y - 22, 14, 13);
    block(g, 0x9ab454, x - 6, y - 21, 5, 4);
    block(g, 0x6e8a3a, x - 13, y - 20, 6, 3);
    eye(g, x - 5, y - 18);
    block(g, 0xe8e0c0, x - 6, y - 13, 2, 2);
    block(g, 0x6a3c2a, x - 8, y - 10, 16, 8);
    block(g, 0x2c2420, x - 7, y - 2, 5, 4 + step);
    block(g, 0x2c2420, x + 2, y - 2, 5, 4 - step);
    block(g, 0x8a8478, x - 15, y - 14, 3, 10);
    block(g, 0xc8c0a8, x - 16, y - 16, 5, 3);
  },
  orc: (g, x, y, step) => {
    block(g, 0x1e2418, x - 13, y - 34, 26, 32);
    block(g, 0x4e6a34, x - 11, y - 32, 22, 15);
    block(g, 0x6e8c46, x - 10, y - 31, 7, 5);
    eye(g, x - 8, y - 27, 0xff6a3a);
    block(g, 0xf0e8d0, x - 10, y - 21, 2, 4);
    block(g, 0xf0e8d0, x - 3, y - 21, 2, 4);
    block(g, 0x5a5c62, x - 12, y - 17, 24, 11);
    block(g, 0x8a8c94, x - 10, y - 16, 8, 3);
    block(g, 0x6a3c2a, x - 12, y - 7, 24, 3);
    block(g, 0x2c2420, x - 9, y - 4, 7, 4 + step);
    block(g, 0x2c2420, x + 3, y - 4, 7, 4 - step);
    block(g, 0x5a3a24, x - 20, y - 30, 3, 22);
    block(g, 0xb8bcc4, x - 26, y - 34, 12, 8);
    block(g, 0xe0e4ea, x - 26, y - 34, 12, 2);
  },
  wolf: (g, x, y, step) => {
    block(g, 0x141420, x - 16, y - 18, 32, 14);
    block(g, 0x3c3c58, x - 14, y - 17, 28, 10);
    block(g, 0x5c5c80, x - 12, y - 17, 18, 3);
    block(g, 0x3c3c58, x - 22, y - 20, 10, 9);
    block(g, 0x3c3c58, x - 18, y - 24, 3, 4);
    block(g, 0x3c3c58, x - 14, y - 24, 3, 4);
    eye(g, x - 20, y - 17, 0xb070ff);
    block(g, 0xe8e0e8, x - 22, y - 12, 4, 1);
    block(g, 0x2a2a40, x - 12, y - 7, 4, 7 + step);
    block(g, 0x2a2a40, x + 8, y - 7, 4, 7 - step);
    block(g, 0x2a2a40, x - 4, y - 7, 4, 7 - step);
    block(g, 0x5c5c80, x + 14, y - 20, 8, 4);
  },
  troll: (g, x, y, step) => {
    block(g, 0x22281e, x - 18, y - 46, 36, 44);
    block(g, 0x6a7864, x - 16, y - 44, 32, 30);
    block(g, 0x8a9884, x - 15, y - 43, 10, 8);
    block(g, 0x56604e, x - 6, y - 30, 14, 10);
    eye(g, x - 12, y - 38, 0xffb040);
    eye(g, x - 4, y - 38, 0xffb040);
    block(g, 0x3a2418, x - 13, y - 31, 10, 3);
    block(g, 0xe8e0c0, x - 12, y - 31, 2, 2);
    block(g, 0x5a4630, x - 16, y - 14, 32, 8);
    block(g, 0x3a4234, x - 14, y - 6, 10, 6 + step);
    block(g, 0x3a4234, x + 4, y - 6, 10, 6 - step);
    block(g, 0x6e5432, x - 28, y - 36, 6, 30);
    block(g, 0x8a6a42, x - 31, y - 42, 12, 10);
  },
  knight: (g, x, y, step) => {
    block(g, 0x16161c, x - 12, y - 38, 24, 36);
    block(g, 0xd8d4c4, x - 9, y - 36, 16, 12);
    block(g, 0x16161c, x - 7, y - 32, 4, 4);
    block(g, 0x16161c, x - 1, y - 32, 4, 4);
    block(g, 0x40f0d0, x - 6, y - 31, 2, 2);
    block(g, 0x40f0d0, x, y - 31, 2, 2);
    block(g, 0x3c4050, x - 11, y - 24, 22, 16);
    block(g, 0x6a7088, x - 10, y - 23, 8, 4);
    block(g, 0x7a1e28, x + 4, y - 24, 8, 18);
    block(g, 0xd8d4c4, x - 8, y - 8, 4, 8 + step);
    block(g, 0xd8d4c4, x + 3, y - 8, 4, 8 - step);
    block(g, 0x2c3040, x - 22, y - 26, 10, 16);
    block(g, 0x8a6a2a, x - 19, y - 22, 4, 8);
    block(g, 0xc0c8d4, x - 16, y - 44, 2, 20);
  },
  demon: (g, x, y, step) => {
    g.fillStyle(mix(0xff6a20), 0.25).fillCircle(x, y - 26, 26);
    block(g, 0x1a0a0c, x - 16, y - 48, 32, 46);
    block(g, 0x9a2420, x - 14, y - 46, 28, 30);
    block(g, 0xd04a2a, x - 13, y - 45, 9, 7);
    block(g, 0xe8d8b0, x - 14, y - 54, 4, 8);
    block(g, 0xe8d8b0, x + 8, y - 54, 4, 8);
    eye(g, x - 10, y - 38, 0xfff06a);
    eye(g, x - 2, y - 38, 0xfff06a);
    block(g, 0x2a0a0c, x - 10, y - 30, 12, 3);
    block(g, 0xff9a3c, x - 9, y - 29, 2, 1);
    block(g, 0x5a1418, x - 14, y - 16, 28, 10);
    block(g, 0x2a0a0c, x - 12, y - 6, 9, 6 + step);
    block(g, 0x2a0a0c, x + 3, y - 6, 9, 6 - step);
    g.fillStyle(mix(0x6a1418)).fillTriangle(x + 10, y - 40, x + 30, y - 56, x + 26, y - 26);
    g.fillStyle(mix(0xffb040)).fillCircle(x - 24, y - 26, 5);
    g.fillStyle(mix(0xfff0b0)).fillCircle(x - 24, y - 26, 2);
  },
  bat: (g, x, y, step) => {
    const flap = step * 4;
    g.fillStyle(mix(0x314759)).fillTriangle(x - 25, y - flap, x - 3, y - 13, x - 4, y + 10);
    g.fillStyle(mix(0x688ba2)).fillTriangle(x + 25, y - flap, x + 2, y - 13, x + 4, y + 10);
    block(g, 0x324153, x - 8, y - 12, 15, 23);
    block(g, 0x84b0bb, x - 5, y - 9, 9, 13);
    eye(g, x - 5, y - 7, 0xff5050);
    block(g, 0x263642, x - 6, y + 9, 4, 6);
    block(g, 0x263642, x + 3, y + 9, 4, 6);
  },
  wyvern: (g, x, y, step) => {
    const flap = step * 6;
    g.fillStyle(mix(0x2a5a3a)).fillTriangle(x - 8, y - 6, x + 6, y - 34 - flap, x + 24, y - 4);
    g.fillStyle(mix(0x4a8a5a)).fillTriangle(x - 2, y - 6, x + 8, y - 26 - flap, x + 18, y - 6);
    block(g, 0x1a2a1e, x - 16, y - 12, 34, 16);
    block(g, 0x3a7a4a, x - 14, y - 11, 30, 12);
    block(g, 0xc8d890, x - 10, y - 3, 20, 4);
    block(g, 0x3a7a4a, x - 26, y - 18, 14, 9);
    eye(g, x - 22, y - 16, 0xffe040);
    block(g, 0xf0e8d0, x - 26, y - 11, 6, 1);
    g.fillStyle(mix(0x3a7a4a)).fillTriangle(x + 16, y - 6, x + 34, y - 2, x + 16, y + 2);
    block(g, 0x1a2a1e, x - 6, y + 4, 4, 6);
    block(g, 0x1a2a1e, x + 6, y + 4, 4, 6);
  },
};

export function drawMonster(
  g: Graphics,
  monster: MonsterState,
  time: number,
  drawBody = true,
): void {
  const species = monster.species ?? (monster.kind === 'air' ? 'bat' : 'goblin');
  const air = monster.kind === 'air';
  const x = Math.round(monster.x);
  const bob = Math.round(
    Math.sin(time * (air ? (species === 'bat' ? 0.024 : 0.011) : 0.013) + monster.id) *
      (air ? (species === 'bat' ? 3 : 2) : 1),
  );
  const y = Math.round(monster.y) + bob;
  const phase =
    time *
      (species === 'goblin'
        ? 0.034
        : species === 'orc' || species === 'troll'
          ? 0.009
          : species === 'wolf'
            ? 0.022
            : 0.015) +
    monster.id;
  const step = Math.sin(phase) > 0.25 ? 2 : Math.sin(phase) < -0.25 ? -1 : 0;
  const dash = Boolean(monster.dashRemainingMs);
  const scale = monster.isBoss ? BALANCE.boss.displayScale : 1;
  if (monster.isBoss) {
    g.lineStyle(3, 0xffc85f, 0.9).strokeCircle(x, y - 24 * scale, 34 * scale);
    g.lineStyle(1, 0xffe5a0, 0.42).strokeCircle(
      x,
      y - 24 * scale,
      (40 + Math.round(Math.sin(time * 0.012) * 2)) * scale,
    );
  }
  g.fillStyle(0x132723, 0.4).fillEllipse(
    x,
    air ? 332 : y,
    MONSTER_RENDER_CONFIG[species].shadowWidth * scale,
    7,
  );
  const tier = monster.tier ?? 0;
  tierTint = tier > 0 ? TIER_TINTS[(tier - 1) % TIER_TINTS.length]! : -1;
  if (drawBody) SPECIES_ART[species](g, x, y, step);
  tierTint = -1;
  if (species === 'wolf' && monster.warningMs) {
    // 0.6초 예고는 몸체 전체보다 눈·등선을 황금색으로 띄워 돌진 직전임을 알린다.
    block(g, 0xffd15c, x - 19, y - 19, 5, 3);
    block(g, 0xffe99a, x - 20, y - 23, 3, 2);
    g.lineStyle(2, 0xffd15c, 0.8).lineBetween(x - 12, y - 21, x + 10, y - 21);
  }
  if (species === 'wolf' && dash) {
    // 돌진 중에는 후방 잔상과 낮춘 자세를 겹쳐 속도 방향을 읽게 한다.
    g.lineStyle(2, 0xbfa0ff, 0.45).lineBetween(x + 18, y - 9, x + 52, y - 9);
    g.lineStyle(2, 0xd9c8ff, 0.28).lineBetween(x + 13, y - 3, x + 42, y - 3);
    block(g, 0xf0d16a, x - 22, y - 23, 4, 3);
  }
  if ((monster.hitFlashMs ?? 0) > 0) {
    g.fillStyle(0xffffff, 0.6).fillEllipse(
      x,
      y - MONSTER_RENDER_CONFIG[species].healthBarOffset / 2,
      MONSTER_RENDER_CONFIG[species].shadowWidth,
      MONSTER_RENDER_CONFIG[species].healthBarOffset - 4,
    );
  }
  for (let i = 0; i < (monster.stuckArrows ?? 0); i += 1) {
    block(g, 0xe8d09b, x - 4 - i * 2, y - 20 + i * 5, 12, 2);
    block(g, 0xcbd7d5, x - 6 - i * 2, y - 22 + i * 5, 4, 5);
  }
  if (monster.slowMs) {
    g.fillStyle(0xbaf4ff, 0.22).fillEllipse(x, y - 8, 34, 14);
    block(g, 0xc9f7ff, x - 20, y - 4, 4, 4);
    block(g, 0xc9f7ff, x + 15, y - 13, 4, 4);
    block(g, 0x7bd7f0, x - 4, y - 22, 3, 5);
  }
  const top = y - MONSTER_RENDER_CONFIG[species].healthBarOffset * scale;
  if (monster.warningMs) {
    g.lineStyle(3, 0xffbf52).strokeCircle(
      x,
      monster.isBoss ? y - 24 * scale : y - 12,
      monster.isBoss ? 36 * scale : 23,
    );
    block(g, 0xffe6a1, x - 2, top - 15, 4, 8);
    block(g, 0xffe6a1, x - 2, top - 5, 4, 3);
  }
  if (monster.dashRemainingMs) g.lineStyle(2, 0xbfa0ff).lineBetween(x + 15, y - 15, x + 42, y - 15);
  if (monster.species === 'troll' && !monster.isBoss && (monster.behaviorTimerMs ?? 0) > 820) {
    const pulse = Math.round(((monster.behaviorTimerMs ?? 0) - 820) / 90);
    block(g, 0x84d990, x + 18, top - pulse, 3, 9 + pulse * 2);
    block(g, 0x84d990, x + 15 - pulse, top + 3, 9 + pulse * 2, 3);
    block(g, 0xd1ff9d, x + 19, top + 1, 1, 5);
  }
  const blocked =
    monster.kind === 'ground' &&
    Math.abs(monster.x - BALANCE.guardian.blockX) <= BALANCE.guardian.blockRange;
  if (blocked && monster.health > 0) {
    g.lineStyle(2, 0x9bb8d0, 0.9).strokeCircle(x - 17, y - 19, 8);
    block(g, 0xd8e6e8, x - 19, y - 24, 4, 10);
    block(g, 0xd8e6e8, x - 22, y - 21, 10, 4);
  }
  block(g, 0x1d2630, x - 16, top, 32, 5);
  block(
    g,
    monster.slowMs ? 0x87dced : 0xe79a69,
    x - 15,
    top + 1,
    Math.max(0, Math.round((monster.health / monster.maxHealth) * 30)),
    3,
  );
  if (monster.isBoss) {
    g.fillStyle(0xffc85f).fillTriangle(x - 5, top - 10, x, top - 17, x + 5, top - 10);
    g.fillStyle(0x291720).fillRect(x - 28, top - 25, 56, 10);
    g.fillStyle(0xffdf8a).fillRect(x - 22, top - 22, 44, 3);
  }
}
