import type Phaser from 'phaser';
import type { GameEvent } from '../state/GameState';

type Graphics = Phaser.GameObjects.Graphics;
interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}
interface FloatText {
  life: number;
  sprite: Phaser.GameObjects.Text;
}

export class BattleEffects {
  private particles: Particle[] = [];
  private labels: FloatText[] = [];
  private rings: { x: number; y: number; age: number; color: number; max: number }[] = [];
  private lastEventId = 0;
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  consume(events: readonly GameEvent[]): GameEvent[] {
    const fresh = events.filter((event) => event.id > this.lastEventId);
    for (const event of fresh) {
      this.lastEventId = event.id;
      const color =
        event.type === 'frost'
          ? 0x8de9ff
          : event.type === 'magic'
            ? 0xffad5b
            : event.type === 'gold'
              ? 0xf4d17d
              : 0xf8e4bd;
      const amount =
        event.type === 'kill' ? 22 : event.type === 'magic' || event.type === 'frost' ? 16 : 6;
      if (event.type !== 'wave' && event.type !== 'arrow') {
        for (let i = 0; i < amount; i += 1) {
          const angle = (i / amount) * Math.PI * 2;
          const speed = 40 + ((i * 31) % 85);
          this.particles.push({
            x: event.x,
            y: event.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 38,
            life: 480 + (i % 4) * 80,
            maxLife: 720,
            color,
            size: 2 + (i % 3),
          });
        }
      }
      if (event.type === 'magic' || event.type === 'frost' || event.type === 'kill') {
        this.rings.push({
          x: event.x,
          y: event.y,
          age: 0,
          color,
          max: event.type === 'frost' ? 105 : 55,
        });
      }
      if (event.type === 'hit' && event.value)
        this.addLabel(event.x, event.y - 25, `-${event.value}`, '#fff2d7', 600);
      if (event.type === 'gold' && event.value)
        this.addLabel(
          event.x,
          event.y - 15,
          `${event.value > 0 ? '+' : ''}${event.value}G`,
          '#f8d77b',
          900,
        );
      if (event.type === 'kill' || event.type === 'castle')
        this.scene.cameras.main.shake(95, event.type === 'kill' ? 0.0014 : 0.003);
    }
    return fresh;
  }

  private addLabel(x: number, y: number, value: string, color: string, life: number): void {
    const sprite = this.scene.add
      .text(x, y, value, {
        fontFamily: 'monospace',
        fontSize: '16px',
        color,
        stroke: '#222031',
        strokeThickness: 4,
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.labels.push({ sprite, life });
  }

  update(deltaMs: number): void {
    const delta = Math.min(deltaMs, 100) / 1000;
    for (const p of this.particles) {
      p.x += p.vx * delta;
      p.y += p.vy * delta;
      p.vy += 150 * delta;
      p.life -= deltaMs;
    }
    for (const label of this.labels) {
      label.sprite.y -= 25 * delta;
      label.life -= deltaMs;
      label.sprite.setAlpha(Math.min(1, label.life / 250));
      if (label.life <= 0) label.sprite.destroy();
    }
    for (const ring of this.rings) ring.age += deltaMs;
    this.particles = this.particles.filter((p) => p.life > 0);
    this.labels = this.labels.filter((label) => label.life > 0);
    this.rings = this.rings.filter((ring) => ring.age < 430);
  }

  draw(g: Graphics): void {
    for (const ring of this.rings) {
      const progress = ring.age / 430;
      g.lineStyle(4 - progress * 2, ring.color, 1 - progress);
      g.strokeCircle(ring.x, ring.y, 6 + ring.max * progress);
    }
    for (const p of this.particles) {
      g.fillStyle(p.color, Math.max(0, p.life / p.maxLife)).fillRect(p.x, p.y, p.size, p.size);
    }
  }
}
