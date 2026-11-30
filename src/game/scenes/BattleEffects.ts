import type Phaser from 'phaser';
import type { Element } from '../../data/units';
import type { GameEvent } from '../state/GameState';
import { IMPACT, drawParticle, type Particle, type Shape } from './effectShapes';

type Graphics = Phaser.GameObjects.Graphics;
interface Ring {
  x: number;
  y: number;
  age: number;
  color: number;
  max: number;
  squash: number;
  life: number;
}
interface Bolt {
  points: number[];
  life: number;
  color: number;
}
interface FloatText {
  life: number;
  sprite: Phaser.GameObjects.Text;
}

export class BattleEffects {
  private particles: Particle[] = [];
  private labels: FloatText[] = [];
  private rings: Ring[] = [];
  private bolts: Bolt[] = [];
  private lastEventId = 0;
  private seed = 1;
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  private rand(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  consume(events: readonly GameEvent[]): GameEvent[] {
    const fresh = events.filter((event) => event.id > this.lastEventId);
    for (const event of fresh) {
      this.lastEventId = event.id;
      if (event.type === 'cast') this.cast(event.x, event.y, event.element ?? 'fire');
      else if (event.type === 'magic')
        this.impact(event.x, event.y, event.element ?? 'fire', false);
      else if (event.type === 'skill') this.impact(event.x, event.y, event.element ?? 'fire', true);
      else if (event.type !== 'wave' && event.type !== 'arrow') this.burst(event);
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
      if (event.type === 'skill' && event.element === 'earth')
        this.scene.cameras.main.shake(220, 0.006);
    }
    return fresh;
  }

  private burst(event: GameEvent): void {
    const color = event.type === 'gold' ? 0xf4d17d : 0xf8e4bd;
    const amount = event.type === 'kill' ? 22 : 6;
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
        gravity: 150,
        shape: 'square',
      });
    }
    if (event.type === 'kill') this.ring(event.x, event.y, color, 55, 1, 430);
  }

  private cast(x: number, y: number, element: Element): void {
    const style = IMPACT[element];
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2;
      this.spark(x, y, angle, 30, style.colors[i % 3]!, 2, 0, 'square', 260);
    }
    this.ring(x, y, style.colors[1]!, 14, 1, 260);
  }

  private impact(x: number, y: number, element: Element, skill: boolean): void {
    const style = IMPACT[element];
    const scale = skill ? 2.2 : 1;
    const count = Math.round((skill ? 34 : 16) * (element === 'lightning' ? 0.7 : 1));
    for (let i = 0; i < count; i += 1) {
      const angle = this.rand() * Math.PI * 2;
      const speed = style.speed * scale * (0.4 + this.rand() * 0.8);
      const particle = this.spark(
        x,
        y,
        angle,
        speed,
        style.colors[i % 3]!,
        (element === 'earth' ? 3 : 2) + Math.floor(this.rand() * 3),
        style.gravity,
        style.shape,
        skill ? 900 : 620,
      );
      particle.vy -= style.lift * (0.5 + this.rand());
      if (element === 'fire') particle.vy = -Math.abs(particle.vy) * 0.6;
    }
    this.ring(x, y, style.colors[1]!, (skill ? 60 : 28) * scale, style.squash, skill ? 620 : 380);
    if (element === 'lightning') {
      for (let i = 0; i < (skill ? 3 : 1); i += 1) this.bolt(x + (i - 1) * 22 * (skill ? 1 : 0), y);
    }
    if (element === 'water') this.ring(x, y + 6, 0xd8f4ff, (skill ? 120 : 40) * 1.1, 0.25, 700);
    if (element === 'ice') {
      for (let i = 0; i < (skill ? 10 : 5); i += 1) {
        const angle = (i / (skill ? 10 : 5)) * Math.PI * 2;
        this.spark(x, y, angle, 25 * scale, 0xffffff, 6, 0, 'shard', 700);
      }
    }
    if (element === 'earth' && skill) this.ring(x, y + 8, 0x5a4630, 130, 0.22, 800);
  }

  private spark(
    x: number,
    y: number,
    angle: number,
    speed: number,
    color: number,
    size: number,
    gravity: number,
    shape: Shape,
    life: number,
  ): Particle {
    const particle: Particle = {
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: life * (0.6 + this.rand() * 0.4),
      maxLife: life,
      color,
      size,
      gravity,
      shape,
    };
    this.particles.push(particle);
    return particle;
  }

  private ring(
    x: number,
    y: number,
    color: number,
    max: number,
    squash: number,
    life: number,
  ): void {
    this.rings.push({ x, y, age: 0, color, max, squash, life });
  }

  private bolt(x: number, y: number): void {
    const points = [x + (this.rand() - 0.5) * 40, 0];
    const segments = 9;
    for (let i = 1; i <= segments; i += 1) {
      const t = i / segments;
      points.push(x + (i === segments ? 0 : (this.rand() - 0.5) * 34), t * y);
    }
    this.bolts.push({ points, life: 260, color: 0xfff6a0 });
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
      .setOrigin(0.5)
      .setDepth(95);
    this.labels.push({ sprite, life });
  }

  update(deltaMs: number): void {
    const delta = Math.min(deltaMs, 100) / 1000;
    for (const p of this.particles) {
      p.x += p.vx * delta;
      p.y += p.vy * delta;
      p.vy += p.gravity * delta;
      p.life -= deltaMs;
    }
    for (const label of this.labels) {
      label.sprite.y -= 25 * delta;
      label.life -= deltaMs;
      label.sprite.setAlpha(Math.min(1, label.life / 250));
      if (label.life <= 0) label.sprite.destroy();
    }
    for (const ring of this.rings) ring.age += deltaMs;
    for (const bolt of this.bolts) bolt.life -= deltaMs;
    this.particles = this.particles.filter((p) => p.life > 0);
    this.labels = this.labels.filter((label) => label.life > 0);
    this.rings = this.rings.filter((ring) => ring.age < ring.life);
    this.bolts = this.bolts.filter((bolt) => bolt.life > 0);
  }

  draw(g: Graphics): void {
    for (const ring of this.rings) {
      const progress = ring.age / ring.life;
      const radius = 6 + ring.max * progress;
      g.lineStyle(4 - progress * 2, ring.color, 1 - progress);
      g.strokeEllipse(ring.x, ring.y, radius * 2, radius * 2 * ring.squash);
    }
    for (const bolt of this.bolts) {
      const alpha = bolt.life / 260;
      g.lineStyle(6, 0xc0a8ff, alpha * 0.4).strokePoints(this.toPoints(bolt.points));
      g.lineStyle(2, bolt.color, alpha).strokePoints(this.toPoints(bolt.points));
      const last = bolt.points.length - 2;
      g.fillStyle(0xffffff, alpha * 0.5).fillCircle(bolt.points[last]!, bolt.points[last + 1]!, 16);
    }
    for (const p of this.particles) drawParticle(g, p);
  }

  private toPoints(values: number[]): Phaser.Types.Math.Vector2Like[] {
    const points: Phaser.Types.Math.Vector2Like[] = [];
    for (let i = 0; i < values.length; i += 2) points.push({ x: values[i]!, y: values[i + 1]! });
    return points;
  }
}
