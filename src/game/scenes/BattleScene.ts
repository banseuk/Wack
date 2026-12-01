import { mageUnlocked } from '../systems/unlocks';
import { drawGatehouse } from './GatehouseArt';
import Phaser from 'phaser';
import { ELEMENTS, magePositions } from '../../data/units';
import {
  ARCHER_WALL_SLOTS,
  BALANCE,
  RAMPART,
  archerAttackInterval,
  archerPosition,
} from '../../data/balance';
import type { SoundEngine } from '../../audio/SoundEngine';
import type { GameWorld } from '../core/GameWorld';
import type { GameState } from '../state/GameState';
import { BattleEffects } from './BattleEffects';
import { drawCastle, drawParapet } from './CastleArt';
import { drawSpellProjectile } from './ElementVisuals';
import { archerTexture, mageTexture, registerHeroTextures } from './heroTextures';
import { drawLandscape } from './Landscape';
import { drawMonster } from './MonsterArt';
import { drawGuardian } from './PixelActors';

// Depth layers: background < rampart rows (archers + parapet) < mages < monsters < effects.
const DEPTH = { rampart: 10, mage: 40, actors: 60, effects: 80 } as const;
const rampartDepth = (row: number) => DEPTH.rampart + (RAMPART.rows - row) * 2;

export class BattleScene extends Phaser.Scene {
  private gatehouse!: Phaser.GameObjects.Graphics;
  private background!: Phaser.GameObjects.Graphics;
  private parapets: Phaser.GameObjects.Graphics[] = [];
  private markers!: Phaser.GameObjects.Graphics;
  private actors!: Phaser.GameObjects.Graphics;
  private fx!: Phaser.GameObjects.Graphics;
  private archers: Phaser.GameObjects.Image[] = [];
  private mages: Phaser.GameObjects.Image[] = [];
  private effects!: BattleEffects;
  private parapetLevel = -1;
  private readonly world: GameWorld;
  private readonly soundEngine: SoundEngine;

  constructor(world: GameWorld, sound: SoundEngine) {
    super('BattleScene');
    this.world = world;
    this.soundEngine = sound;
  }

  create(): void {
    registerHeroTextures(this);
    this.background = this.add.graphics().setDepth(0);
    for (let row = 0; row < RAMPART.rows; row += 1)
      this.parapets.push(this.add.graphics().setDepth(rampartDepth(row) + 1));
    this.gatehouse = this.add.graphics().setDepth(25);
    this.markers = this.add.graphics().setDepth(DEPTH.mage + 5);
    this.actors = this.add.graphics().setDepth(DEPTH.actors);
    this.fx = this.add.graphics().setDepth(DEPTH.effects);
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

  private pooled(pool: Phaser.GameObjects.Image[], count: number): void {
    while (pool.length < count) pool.push(this.add.image(0, 0, archerTexture(false)));
    pool.forEach((image, index) => image.setVisible(index < count));
  }

  private draw(): void {
    const state = this.world.state;
    const g = this.background;
    g.clear();
    drawLandscape(g, state.elapsedMs);
    if (state.targetMode === 'zone') {
      const width = state.targetZone.end - state.targetZone.start;
      g.fillStyle(0xf7d487, 0.08).fillRect(state.targetZone.start, 180, width, 230);
      g.lineStyle(2, 0xf7d487, 0.45).strokeRect(state.targetZone.start, 180, width, 230);
    }
    drawCastle(g, state.castleLevel);
    if (this.parapetLevel !== state.castleLevel) {
      this.parapetLevel = state.castleLevel;
      this.gatehouse.clear();
      drawGatehouse(this.gatehouse, state.castleLevel);
      this.parapets.forEach((parapet, row) => {
        parapet.clear();
        drawParapet(parapet, row, state.castleLevel);
      });
    }
    this.markers.clear();
    this.drawArchers(state);
    this.drawMages(state);
    this.drawActors(state);
    this.fx.clear();
    for (const projectile of state.projectiles) {
      if (projectile.kind === 'fireball') drawSpellProjectile(this.fx, projectile, state.elapsedMs);
      else this.drawArrow(projectile.x, projectile.y, projectile.vx ?? 1, projectile.vy ?? 0);
    }
    this.effects.draw(this.fx);
    if (state.phase === 'paused') this.fx.fillStyle(0x07131f, 0.62).fillRect(0, 0, 960, 480);
  }

  private drawArchers(state: GameState): void {
    // 궁수 수에는 상한이 없지만 성벽 슬롯(100명)까지만 그린다. 나머지는 같은 슬롯에서 사격한다.
    const visible = Math.min(state.archerCount, ARCHER_WALL_SLOTS);
    this.pooled(this.archers, visible);
    const drawThreshold = archerAttackInterval(state.archerSpeedLevel) * 0.72;
    for (let index = 0; index < visible; index += 1) {
      const { x, y } = archerPosition(index);
      const row = Math.floor(index / BALANCE.archer.squadSize) % RAMPART.rows;
      const bob = Math.sin(state.elapsedMs * 0.005 + index) > 0.6 ? 1 : 0;
      const drawn = (state.archerAttackTimersMs[index] ?? 0) > drawThreshold;
      this.archers[index]!.setTexture(archerTexture(drawn))
        .setOrigin(0.42, 1)
        .setPosition(x, y + bob)
        .setDepth(rampartDepth(row));
      if ((state.archerTiers[index] ?? 0) > 0) {
        this.markers.fillStyle(0xffdc75).fillTriangle(x - 5, y - 38, x + 5, y - 38, x, y - 45);
      }
    }
  }

  private drawMages(state: GameState): void {
    this.pooled(this.mages, mageUnlocked(state) ? state.mages.length : 0);
    if (!mageUnlocked(state)) return;
    const feet = magePositions(state.mages);
    state.mages.forEach((mage, index) => {
      const { x, y } = feet[index]!;
      const bob = Math.round(Math.sin((state.elapsedMs + index * 250) * 0.004) * 1.5);
      const casting = mage.attackTimerMs > BALANCE.mage.attackIntervalMs - 350;
      const color = ELEMENTS[mage.element].color;
      const promoted = mage.tier > 0;
      this.mages[index]!.setTexture(mageTexture(mage.element, casting))
        .setOrigin(0.42, 1)
        .setScale(promoted ? 1.25 : 1)
        .setPosition(x, y + bob)
        .setDepth(DEPTH.mage + y * 0.01);
      this.background.fillStyle(0x132723, 0.4).fillEllipse(x, y, 26, 6);
      this.background.lineStyle(1, color, 0.55).strokeEllipse(x, y, 24, 6);
      this.markers
        .fillStyle(color, casting ? 0.35 : 0.16)
        .fillCircle(x + 11, y - 37 + bob, casting ? 10 : 7);
      if (promoted) {
        // 승급 마법사: 1.25배 외형, 속성색 오라, 금빛 왕관·발밑 고리로 일반 마법사와 구분한다.
        this.markers.fillStyle(color, casting ? 0.22 : 0.12).fillCircle(x + 2, y - 26 + bob, 22);
        this.markers.fillStyle(0xffdc75).fillTriangle(x - 6, y - 56, x + 6, y - 56, x, y - 64);
        this.markers.lineStyle(2, 0xffdc75, 0.8).strokeEllipse(x, y + 1, 36, 10);
      }
    });
  }

  private drawActors(state: GameState): void {
    const g = this.actors;
    g.clear();
    const guardX = BALANCE.guardian.blockX;
    drawGuardian(g, guardX, BALANCE.groundY, state.elapsedMs, state.guardianHealth);
    if (state.guardianHealth > 0) {
      g.fillStyle(0x17252c).fillRect(guardX - 22, 316, 44, 5);
      g.fillStyle(0x8fbf8e).fillRect(
        guardX - 21,
        317,
        (42 * state.guardianHealth) / state.guardianMaxHealth,
        3,
      );
    }
    for (const monster of [...state.monsters].sort((a, b) => a.y - b.y || a.id - b.id)) {
      drawMonster(g, monster, state.elapsedMs);
    }
  }

  private drawArrow(x: number, y: number, vx: number, vy: number): void {
    const angle = Math.atan2(vy, vx);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const g = this.fx;
    g.lineStyle(2, 0xf7d898, 0.35).lineBetween(x - cos * 21, y - sin * 21, x, y);
    g.lineStyle(3, 0xf4dbac).lineBetween(x - cos * 7, y - sin * 7, x + cos * 7, y + sin * 7);
    g.fillStyle(0xbfcbd0).fillTriangle(
      x + cos * 7 - sin * 3,
      y + sin * 7 + cos * 3,
      x + cos * 14,
      y + sin * 14,
      x + cos * 7 + sin * 3,
      y + sin * 7 - cos * 3,
    );
  }
}
