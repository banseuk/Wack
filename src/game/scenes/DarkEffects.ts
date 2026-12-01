import type Phaser from 'phaser';
import type { ShadowOrbState, VoidZoneState } from '../state/GameState';
import type { Particle, Shape } from './effectShapes';

type Graphics = Phaser.GameObjects.Graphics;

/** 암흑의 마법사 팔레트: 검은 핵, 검보라 그림자, 보라 마력, 자홍 하이라이트. */
export const DARK = {
  core: 0x07030d,
  deep: 0x1a0f2e,
  violet: 0x5b2a86,
  magenta: 0xc04bff,
  glow: 0xe7b3ff,
} as const;

/** 블랙홀 원은 지면 원근을 위해 세로로 눌러 그린다. */
const VOID_SQUASH = 0.42;

/** 풀 기반 이펙트를 만드는 쪽(BattleEffects)이 제공하는 최소 기능. */
export interface EffectSink {
  rand(): number;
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
  ): Particle | undefined;
  ring(x: number, y: number, color: number, max: number, squash: number, life: number): void;
}

/** 어둠 구체 발사: 손끝에서 보랏빛 마력이 퍼진다. */
export function shadowCast(sink: EffectSink, x: number, y: number): void {
  for (let i = 0; i < 8; i += 1) {
    const color = i % 2 ? DARK.magenta : DARK.violet;
    sink.spark(x, y, (i / 8) * Math.PI * 2, 36, color, 2, 0, 'square', 320);
  }
  sink.ring(x, y, DARK.magenta, 16, 1, 300);
}

/** 착탄: 주변의 그림자가 중심으로 빨려 들고, 검은 연기가 피어오른다. */
export function voidImpact(sink: EffectSink, x: number, y: number): void {
  for (let i = 0; i < 14; i += 1) {
    const angle = (i / 14) * Math.PI * 2;
    const startX = x + Math.cos(angle) * 56;
    const startY = y + Math.sin(angle) * 56 * VOID_SQUASH;
    const color = i % 3 === 0 ? DARK.glow : i % 3 === 1 ? DARK.magenta : DARK.violet;
    sink.spark(startX, startY, angle + Math.PI, 120, color, 3, 0, 'shard', 420);
  }
  for (let i = 0; i < 8; i += 1) {
    const angle = -Math.PI / 2 + (sink.rand() - 0.5) * 1.4;
    sink.spark(x, y, angle, 24 + sink.rand() * 20, DARK.deep, 4, -30, 'square', 900);
  }
  sink.ring(x, y, DARK.magenta, 70, VOID_SQUASH, 520);
  sink.ring(x, y, DARK.violet, 40, VOID_SQUASH, 360);
}

/** 떠 있는 엘리멘털 마법사 둘레의 맥동하는 다크 오라와 공전하는 마력 입자. */
export function drawDarkAura(g: Graphics, x: number, y: number, time: number, seed: number): void {
  const pulse = Math.sin(time * 0.006 + seed);
  g.fillStyle(DARK.deep, 0.34 + pulse * 0.06).fillCircle(x, y, 24 + pulse * 3);
  g.fillStyle(DARK.violet, 0.16).fillCircle(x, y, 17);
  g.lineStyle(1, DARK.magenta, 0.45 + pulse * 0.15).strokeCircle(x, y, 26 + pulse * 3);
  for (let i = 0; i < 3; i += 1) {
    const angle = time * 0.003 + seed + (i * Math.PI * 2) / 3;
    g.fillStyle(DARK.magenta, 0.8).fillRect(
      Math.round(x + Math.cos(angle) * 22) - 1,
      Math.round(y + Math.sin(angle) * 9) - 1,
      3,
      3,
    );
  }
}

/** 어둠 구체: 검은 핵, 보라 테두리, 뒤로 끌리는 그림자 꼬리. */
export function drawShadowOrb(g: Graphics, orb: ShadowOrbState, time: number): void {
  const angle = Math.atan2(orb.impactY - orb.y, orb.impactX - orb.x);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (let i = 4; i >= 1; i -= 1) {
    g.fillStyle(i > 2 ? DARK.deep : DARK.violet, 0.5 - i * 0.08);
    g.fillCircle(orb.x - cos * i * 6, orb.y - sin * i * 6, 9 - i * 1.3);
  }
  const flicker = Math.sin(time * 0.04 + orb.id);
  g.fillStyle(DARK.violet, 0.6).fillCircle(orb.x, orb.y, 10 + flicker);
  g.fillStyle(DARK.core).fillCircle(orb.x, orb.y, 7);
  g.lineStyle(2, DARK.magenta, 0.9).strokeCircle(orb.x, orb.y, 8);
  g.fillStyle(DARK.glow).fillRect(orb.x + cos * 3 - 1, orb.y + sin * 3 - 2, 2, 2);
}

/** 블랙홀: 검은 원판 위로 자홍 소용돌이 팔이 회전하며 중심으로 빨려 든다. */
export function drawVoidZone(g: Graphics, zone: VoidZoneState, time: number): void {
  const fade = Math.min(1, zone.remainingMs / 400, (3000 - zone.remainingMs) / 150 + 0.2);
  const r = zone.radius;
  g.fillStyle(DARK.core, 0.5 * fade).fillEllipse(zone.x, zone.y, r * 2, r * 2 * VOID_SQUASH);
  g.fillStyle(DARK.deep, 0.55 * fade).fillEllipse(zone.x, zone.y, r * 1.4, r * 1.4 * VOID_SQUASH);
  for (let arm = 0; arm < 4; arm += 1) {
    const base = -time * 0.005 + (arm * Math.PI) / 2;
    for (let step = 0; step < 6; step += 1) {
      const t = step / 6;
      const angle = base + t * 2.6;
      const radius = r * (1 - t) * 0.95;
      // 소용돌이 점은 사각 도트로 그려 원 분할 연산을 피한다(블랙홀이 많아도 가볍다).
      const size = Math.round(2 + t * 3);
      g.fillStyle(step % 2 ? DARK.magenta : DARK.violet, (0.25 + t * 0.6) * fade).fillRect(
        Math.round(zone.x + Math.cos(angle) * radius - size / 2),
        Math.round(zone.y + Math.sin(angle) * radius * VOID_SQUASH - size / 2),
        size,
        size,
      );
    }
  }
  g.lineStyle(2, DARK.magenta, 0.65 * fade).strokeEllipse(
    zone.x,
    zone.y,
    r * 2,
    r * 2 * VOID_SQUASH,
  );
  g.fillStyle(0x000000, 0.92 * fade).fillEllipse(zone.x, zone.y, 24, 11);
  g.lineStyle(1, DARK.glow, 0.7 * fade).strokeEllipse(zone.x, zone.y, 28, 13);
}
