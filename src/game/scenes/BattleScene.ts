import Phaser from 'phaser';
import { BALANCE, archerPosition } from '../../data/balance';
import type { SoundEngine } from '../../audio/SoundEngine';
import type { GameWorld } from '../core/GameWorld';
import { BattleEffects } from './BattleEffects';
import { drawLandscape } from './Landscape';
import { drawArcher, drawCastle, drawGuardian, drawMage, drawMonster } from './PixelActors';

export class BattleScene extends Phaser.Scene {
  private graphics!: Phaser.GameObjects.Graphics;
  private effects!: BattleEffects;
  private readonly world: GameWorld;
  private readonly soundEngine: SoundEngine;

  constructor(world: GameWorld, sound: SoundEngine) {
    super('BattleScene');
    this.world = world;
    this.soundEngine = sound;
  }

  create(): void {
    this.graphics = this.add.graphics();
    this.effects = new BattleEffects(this);
    this.draw();
  }

  update(_time: number, delta: number): void {
    this.world.update(delta);
    const events = this.effects.consume(this.world.state.events);
    for (const event of events) this.soundEngine.play(event);
    if (this.world.state.phase !== 'paused') {
      for (let step = 0; step < this.world.state.timeScale; step += 1) {
        this.effects.update(delta);
      }
    }
    this.draw();
  }

  private draw(): void {
    const g = this.graphics;
    const state = this.world.state;
    g.clear();
    drawLandscape(g, state.elapsedMs);
    if (state.targetMode === 'zone') {
      g.fillStyle(0xf7d487, 0.08).fillRect(
        state.targetZone.start,
        180,
        state.targetZone.end - state.targetZone.start,
        230,
      );
      g.lineStyle(2, 0xf7d487, 0.45).strokeRect(
        state.targetZone.start,
        180,
        state.targetZone.end - state.targetZone.start,
        230,
      );
    }
    drawCastle(g, state.castleLevel);
    for (let index = state.archerCount - 1; index >= 0; index -= 1) {
      const { x, y } = archerPosition(index);
      g.fillStyle(index % 5 === 0 ? 0xb39a69 : 0x74805d, 0.72);
      g.fillTriangle(x - 10, y + 6, x + 2, y + 1, x + 15, y + 6);
      g.fillTriangle(x - 10, y + 6, x + 15, y + 6, x + 3, y + 11);
      g.lineStyle(1, 0x2d493e, 0.8).lineBetween(x - 10, y + 7, x + 3, y + 12);
    }
    for (let index = state.archerCount - 1; index >= 0; index -= 1) {
      const { x, y } = archerPosition(index);
      drawArcher(
        g,
        x,
        y,
        state.elapsedMs + index * 94,
        (state.archerAttackTimersMs[index] ?? 0) > 850,
      );
    }
    const heroSlots = [
      [94, 272],
      [144, 234],
      [191, 194],
    ] as const;
    for (let index = 0; index < state.mageCount; index += 1) {
      const slot = heroSlots[index];
      if (slot) drawMage(g, slot[0], slot[1], state.elapsedMs + index * 250);
    }
    drawGuardian(
      g,
      BALANCE.guardian.blockX,
      BALANCE.groundY,
      state.elapsedMs,
      state.guardianHealth,
    );
    if (state.guardianHealth > 0) {
      g.fillStyle(0x17252c).fillRect(226, 316, 44, 5);
      g.fillStyle(0x8fbf8e).fillRect(
        227,
        317,
        (42 * state.guardianHealth) / state.guardianMaxHealth,
        3,
      );
    }
    for (const monster of state.monsters) drawMonster(g, monster, state.elapsedMs);
    for (const projectile of state.projectiles) {
      if (projectile.kind === 'fireball') {
        g.fillStyle(0xd35a32, 0.28).fillCircle(projectile.x - 5, projectile.y, 13);
        g.fillStyle(0xf29043).fillCircle(projectile.x, projectile.y, 8);
        g.fillStyle(0xffe7a6).fillCircle(projectile.x + 2, projectile.y - 2, 4);
      } else {
        const angle = Math.atan2(projectile.vy ?? 0, projectile.vx ?? 1);
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        g.lineStyle(2, 0xf7d898, 0.35).lineBetween(
          projectile.x - cos * 21,
          projectile.y - sin * 21,
          projectile.x,
          projectile.y,
        );
        g.lineStyle(3, 0xf4dbac).lineBetween(
          projectile.x - cos * 7,
          projectile.y - sin * 7,
          projectile.x + cos * 7,
          projectile.y + sin * 7,
        );
        g.fillStyle(0xbfcbd0).fillTriangle(
          projectile.x + cos * 7 - sin * 3,
          projectile.y + sin * 7 + cos * 3,
          projectile.x + cos * 14,
          projectile.y + sin * 14,
          projectile.x + cos * 7 + sin * 3,
          projectile.y + sin * 7 - cos * 3,
        );
      }
    }
    this.effects.draw(g);
    if (state.phase === 'paused') g.fillStyle(0x07131f, 0.62).fillRect(0, 0, 960, 480);
  }
}
