import { CAMPAIGN } from '../../data/campaign';
import type Phaser from 'phaser';
import type { Element } from '../../data/units';
import type { GameEvent } from '../state/GameState';
import { type EffectSink } from './DarkEffects';
import { EFFECT_LIMITS, ImpactBudget, PooledList, mergeNumbers } from './EffectPool';
import { FloatingLabels } from './FloatingLabels';
import { IMPACT, drawParticle, type Particle, type Shape } from './effectShapes';
import { DARK } from './DarkEffects';
import { stormFusionBurst, stormPierceFlash } from './StormEffects';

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
  points: Phaser.Types.Math.Vector2Like[];
  branches: Phaser.Types.Math.Vector2Like[][];
  life: number;
  color: number;
}

const newParticle = (): Particle => ({
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  life: 0,
  maxLife: 1,
  color: 0,
  size: 1,
  gravity: 0,
  shape: 'square',
});

/**
 * 전투 이벤트를 파티클·고리·번개·떠오르는 숫자로 바꾼다. 모든 이펙트 객체는 풀에서 재사용하고,
 * 프레임당 생성 예산과 동시 활성 상한을 넘지 않는다. 화면 흔들림은 사용하지 않는다.
 */
export class BattleEffects implements EffectSink {
  private readonly particles = new PooledList(newParticle, EFFECT_LIMITS.particles);
  private readonly rings = new PooledList<Ring>(
    () => ({ x: 0, y: 0, age: 0, color: 0, max: 0, squash: 1, life: 1 }),
    EFFECT_LIMITS.rings,
  );
  private readonly bolts = new PooledList<Bolt>(
    () => ({ points: [], branches: [], life: 0, color: 0 }),
    EFFECT_LIMITS.bolts,
  );
  private readonly impacts = new ImpactBudget();
  private readonly bursts = new ImpactBudget(16);
  private readonly labels: FloatingLabels;
  private readonly waveBanner: Phaser.GameObjects.Text;
  private lastEventId = 0;
  private seed = 1;

  constructor(scene: Phaser.Scene) {
    this.labels = new FloatingLabels(scene);
    this.waveBanner = scene.add
      .text(480, 112, '', {
        fontFamily: 'monospace',
        fontSize: '28px',
        color: '#f7d487',
        stroke: '#211b24',
        strokeThickness: 8,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(120)
      .setAlpha(0);
  }

  rand(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return this.seed / 2147483647;
  }

  /** 풀이 많이 차면 새 이펙트의 파티클 수를 절반으로 줄인다. */
  private density(count: number): number {
    const scale = this.particles.load > EFFECT_LIMITS.lodThreshold ? 0.5 : 1;
    return Math.max(1, Math.round(count * scale));
  }

  consume(events: readonly GameEvent[]): GameEvent[] {
    const fresh = events.filter((event) => event.id > this.lastEventId);
    this.impacts.reset();
    this.bursts.reset();
    const hits: { x: number; y: number; value: number }[] = [];
    for (const event of fresh) {
      this.lastEventId = event.id;
      const element = event.element ?? 'fire';
      const { x, y } = event;
      if (event.type === 'cast') {
        if (this.impacts.allow(`cast:${element}`, x, y)) this.cast(x, y, element);
      } else if (event.type === 'magic' || event.type === 'skill') {
        if (this.impacts.allow(`${event.type}:${element}`, x, y))
          this.impact(x, y, element, event.type === 'skill');
      } else if (event.type === 'chain') {
        if (this.impacts.allow('chain', x, y)) this.chain(event.points ?? []);
      } else if (event.type === 'wave') {
        this.showWaveBanner(event.value ?? 1, event.isBossWave ?? false);
      } else if (event.type === 'fusion') {
        stormFusionBurst(this, x, y);
        this.labels.add(x + 40, y - 30, '★3 폭풍 궁수!', '#8fe3ff', 1600);
      } else if (event.style === 'storm') {
        if (this.bursts.allow('storm', x, y)) stormPierceFlash(this, x, y);
      } else if (event.type !== 'arrow') {
        if (this.bursts.allow(event.type, x, y)) this.burst(event);
      }
      if (event.type === 'hit' && event.value) hits.push({ x, y: y - 25, value: event.value });
      if (event.type === 'gold' && event.value)
        this.labels.add(x, y - 15, `${event.value > 0 ? '+' : ''}${event.value}G`, '#f8d77b', 900);
    }
    for (const hit of mergeNumbers(hits, 14))
      this.labels.add(hit.x, hit.y, `-${Math.max(1, Math.round(hit.value))}`, '#fff2d7', 600);
    return fresh;
  }

  clear(): void {
    this.particles.clear();
    this.rings.clear();
    this.bolts.clear();
    this.labels.clear();
    this.impacts.reset();
    this.bursts.reset();
    this.lastEventId = 0;
  }

  private showWaveBanner(wave: number, boss: boolean): void {
    this.waveBanner
      .setText(boss ? `Wave ${wave} 도전 !  BOSS` : `Wave ${wave} 도전 !`)
      .setColor(boss ? '#ffbd6b' : '#f7d487')
      .setScale(0.55)
      .setAlpha(0);
    this.waveBanner.scene.tweens.add({
      targets: this.waveBanner,
      alpha: { from: 0, to: 1 },
      scale: { from: 0.55, to: 1 },
      duration: 180,
      hold: 520,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  private burst(event: GameEvent): void {
    const color = event.type === 'gold' ? 0xf4d17d : event.type === 'boss' ? 0xffbd6b : 0xf8e4bd;
    const amount = this.density(
      event.type === 'kill' || event.type === 'boss' ? 22 : event.type === 'slam' ? 14 : 6,
    );
    for (let i = 0; i < amount; i += 1) {
      const angle = (i / amount) * Math.PI * 2;
      const speed = 40 + ((i * 31) % 85);
      const p = this.particles.acquire();
      if (!p) break;
      Object.assign(p, {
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
    if (event.type === 'guard') {
      this.ring(event.x, event.y, 0xe8dbc0, 52, 0.28, 220);
      this.ring(event.x, event.y, 0xffd37d, 30, 0.5, 160);
    }
    if (event.type === 'slam') this.ring(event.x, event.y, 0xffd37d, 76, 0.24, 300);
    if (event.type === 'boss') {
      const final = event.value === CAMPAIGN.maxWave;
      this.ring(event.x, event.y, 0xffbd6b, final ? 220 : 82, 0.7, final ? 1800 : 700);
      if (final) {
        this.ring(event.x, event.y, 0xffefbb, 150, 1, 1300);
        this.labels.add(480, 180, '최종 보스 격파', '#ffe6a0', 2400);
      }
    }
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
    const count = this.density((skill ? 34 : 16) * (element === 'lightning' ? 0.7 : 1));
    for (let i = 0; i < count; i += 1) {
      const angle = this.rand() * Math.PI * 2;
      const speed = style.speed * scale * (0.4 + this.rand() * 0.8);
      const size = (element === 'earth' ? 3 : 2) + Math.floor(this.rand() * 3);
      const life = skill ? 900 : 620;
      const particle = this.spark(
        x,
        y,
        angle,
        speed,
        style.colors[i % 3]!,
        size,
        style.gravity,
        style.shape,
        life,
      );
      if (!particle) break;
      particle.vy -= style.lift * (0.5 + this.rand());
      if (element === 'fire') particle.vy = -Math.abs(particle.vy) * 0.6;
    }
    this.ring(x, y, style.colors[1]!, (skill ? 60 : 28) * scale, style.squash, skill ? 620 : 380);
    if (element === 'lightning') {
      for (let i = 0; i < (skill ? 3 : 1); i += 1) this.bolt(x + (i - 1) * 22 * (skill ? 1 : 0), y);
    }
    if (element === 'water') this.ring(x, y + 6, 0xd8f4ff, (skill ? 120 : 40) * 1.1, 0.25, 700);
    if (element === 'ice') {
      const shards = skill ? 10 : 5;
      for (let i = 0; i < shards; i += 1)
        this.spark(x, y, (i / shards) * Math.PI * 2, 25 * scale, 0xffffff, 6, 0, 'shard', 700);
    }
    if (element === 'earth' && skill) this.ring(x, y + 8, 0x5a4630, 130, 0.22, 800);
  }

  spark(
    x: number,
    y: number,
    angle: number,
    speed: number,
    color: number,
    size: number,
    gravity: number,
    shape: Shape,
    life: number,
  ): Particle | undefined {
    const particle = this.particles.acquire();
    if (!particle) return undefined;
    particle.x = x;
    particle.y = y;
    particle.vx = Math.cos(angle) * speed;
    particle.vy = Math.sin(angle) * speed;
    particle.life = life * (0.6 + this.rand() * 0.4);
    particle.maxLife = life;
    particle.color = color;
    particle.size = size;
    particle.gravity = gravity;
    particle.shape = shape;
    return particle;
  }

  ring(x: number, y: number, color: number, max: number, squash: number, life: number): void {
    const ring = this.rings.acquire();
    if (ring) Object.assign(ring, { x, y, age: 0, color, max, squash, life });
  }

  private bolt(x: number, y: number): void {
    const bolt = this.bolts.acquire();
    if (!bolt) return;
    const segments = 9;
    bolt.points.length = 0;
    bolt.points.push({ x: x + (this.rand() - 0.5) * 40, y: 0 });
    for (let i = 1; i <= segments; i += 1) {
      const offset = i === segments ? 0 : (this.rand() - 0.5) * 34;
      bolt.points.push({ x: x + offset, y: (i / segments) * y });
    }
    bolt.life = 260;
    bolt.color = 0xfff6a0;
  }

  private chain(points: readonly { x: number; y: number }[]): void {
    if (points.length < 2) return;
    const bolt = this.bolts.acquire();
    if (!bolt) return;
    bolt.points.length = 0;
    bolt.branches.length = 0;
    points.forEach((point, index) => {
      bolt.points.push({
        x: point.x + (index === 0 || index === points.length - 1 ? 0 : (this.rand() - 0.5) * 10),
        y: point.y + (index === 0 || index === points.length - 1 ? 0 : (this.rand() - 0.5) * 10),
      });
    });
    bolt.life = 240;
    bolt.color = DARK.glow;
    for (let index = 1; index < bolt.points.length - 1; index += 1) {
      const point = bolt.points[index]!;
      const branch = [
        point,
        { x: point.x + (this.rand() - 0.5) * 30, y: point.y + (this.rand() - 0.5) * 24 },
        { x: point.x + (this.rand() - 0.5) * 52, y: point.y + (this.rand() - 0.5) * 38 },
      ];
      bolt.branches.push(branch);
    }
    this.ring(points[0]!.x, points[0]!.y, DARK.magenta, 34, 0.55, 260);
    this.ring(points[points.length - 1]!.x, points[points.length - 1]!.y, DARK.glow, 24, 0.8, 220);
  }

  update(deltaMs: number): void {
    const delta = Math.min(deltaMs, 100) / 1000;
    for (const p of this.particles.active) {
      p.x += p.vx * delta;
      p.y += p.vy * delta;
      p.vy += p.gravity * delta;
      p.life -= deltaMs;
    }
    for (const ring of this.rings.active) ring.age += deltaMs;
    for (const bolt of this.bolts.active) bolt.life -= deltaMs;
    this.particles.sweep((p) => p.life > 0);
    this.rings.sweep((ring) => ring.age < ring.life);
    this.bolts.sweep((bolt) => bolt.life > 0);
    this.labels.update(deltaMs);
  }

  draw(g: Graphics): void {
    for (const ring of this.rings.active) {
      const progress = ring.age / ring.life;
      const radius = 6 + ring.max * progress;
      g.lineStyle(4 - progress * 2, ring.color, 1 - progress);
      g.strokeEllipse(ring.x, ring.y, radius * 2, radius * 2 * ring.squash);
    }
    for (const bolt of this.bolts.active) {
      const alpha = bolt.life / 260;
      if (bolt.color === DARK.glow) {
        g.lineStyle(10, DARK.deep, alpha * 0.82).strokePoints(bolt.points);
        g.lineStyle(5, DARK.violet, alpha * 0.72).strokePoints(bolt.points);
        for (const branch of bolt.branches)
          g.lineStyle(3, DARK.magenta, alpha * 0.74).strokePoints(branch);
        g.lineStyle(2, DARK.glow, alpha).strokePoints(bolt.points);
      } else {
        g.lineStyle(6, 0xc0a8ff, alpha * 0.4).strokePoints(bolt.points);
        g.lineStyle(2, bolt.color, alpha).strokePoints(bolt.points);
      }
      const last = bolt.points[bolt.points.length - 1]!;
      g.fillStyle(0xffffff, alpha * 0.5).fillCircle(last.x, last.y, 16);
    }
    for (const p of this.particles.active) drawParticle(g, p);
  }
}
