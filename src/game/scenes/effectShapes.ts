import type Phaser from 'phaser';
import type { Element } from '../../data/units';

type Graphics = Phaser.GameObjects.Graphics;
export type Shape = 'square' | 'shard' | 'rock' | 'drop';
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
  gravity: number;
  shape: Shape;
}

/** How each element's spell impact scatters: colours, particle shape and motion. */
export interface ImpactStyle {
  colors: readonly number[];
  shape: Shape;
  gravity: number;
  speed: number;
  lift: number;
  squash: number;
}

export const IMPACT: Record<Element, ImpactStyle> = {
  fire: {
    colors: [0xffe08a, 0xff9a3c, 0xe2452c],
    shape: 'square',
    gravity: -90,
    speed: 70,
    lift: 30,
    squash: 0.8,
  },
  water: {
    colors: [0xd8f4ff, 0x6ac8f4, 0x2a7ac0],
    shape: 'drop',
    gravity: 320,
    speed: 95,
    lift: 120,
    squash: 0.35,
  },
  lightning: {
    colors: [0xffffff, 0xfff27a, 0xc0a8ff],
    shape: 'shard',
    gravity: 0,
    speed: 190,
    lift: 0,
    squash: 1,
  },
  earth: {
    colors: [0xc49a64, 0x8a6a42, 0x5a4630],
    shape: 'rock',
    gravity: 460,
    speed: 85,
    lift: 150,
    squash: 0.3,
  },
  ice: {
    colors: [0xffffff, 0xbaf4ff, 0x6ac4e8],
    shape: 'shard',
    gravity: 40,
    speed: 110,
    lift: 20,
    squash: 0.6,
  },
};

export function drawParticle(g: Graphics, p: Particle): void {
  const alpha = Math.max(0, p.life / p.maxLife);
  g.fillStyle(p.color, alpha);
  if (p.shape === 'shard') {
    const angle = Math.atan2(p.vy, p.vx);
    const cos = Math.cos(angle) * p.size;
    const sin = Math.sin(angle) * p.size;
    g.fillTriangle(
      p.x + cos,
      p.y + sin,
      p.x - sin * 0.3,
      p.y + cos * 0.3,
      p.x + sin * 0.3,
      p.y - cos * 0.3,
    );
    g.fillTriangle(
      p.x - cos,
      p.y - sin,
      p.x - sin * 0.3,
      p.y + cos * 0.3,
      p.x + sin * 0.3,
      p.y - cos * 0.3,
    );
  } else if (p.shape === 'drop') {
    g.fillCircle(p.x, p.y, p.size * 0.8);
    g.fillTriangle(
      p.x - p.size * 0.7,
      p.y,
      p.x + p.size * 0.7,
      p.y,
      p.x - p.vx * 0.02,
      p.y - p.vy * 0.02 - 2,
    );
  } else if (p.shape === 'rock') {
    g.fillRect(p.x, p.y, p.size + 1, p.size);
    g.fillStyle(0x2c2218, alpha).fillRect(p.x, p.y + p.size - 1, p.size + 1, 1);
  } else {
    g.fillRect(p.x, p.y, p.size, p.size);
  }
}
