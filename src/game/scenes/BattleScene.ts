import { mageUnlocked } from '../systems/unlocks';
import { drawGatehouse } from './GatehouseArt';
import Phaser from 'phaser';
import {
  ELEMENTS,
  ELEMENT_IDS,
  MAGE_SLOTS_PER_ELEMENT,
  mageFormationSlot,
  magePositions,
} from '../../data/units';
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
import {
  ELEMENTAL_TEXTURE,
  GLOW_TEXTURE,
  archerTexture,
  mageShadowTexture,
  mageTexture,
  registerHeroTextures,
} from './heroTextures';
import { drawDarkAura, drawShadowOrb, drawVoidZone } from './DarkEffects';
import { ELEMENTAL_MAGE, elementalSkyPosition } from '../../data/elemental';
import { drawLandscape } from './Landscape';
import { drawMonster } from './MonsterArt';
import { drawGuardian } from './PixelActors';

// Depth layers: background < rampart rows < mages < void zones < monsters < sky elementals < effects.
const DEPTH = { rampart: 10, mage: 40, voids: 55, actors: 60, sky: 70, effects: 80 } as const;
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
  private elementals: Phaser.GameObjects.Image[] = [];
  private mageShadows: Phaser.GameObjects.Image[] = [];
  private mageGlows: Phaser.GameObjects.Image[] = [];
  private mageCounts: Phaser.GameObjects.Text[] = [];
  private voids!: Phaser.GameObjects.Graphics;
  private sky!: Phaser.GameObjects.Graphics;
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
    this.voids = this.add.graphics().setDepth(DEPTH.voids);
    this.sky = this.add.graphics().setDepth(DEPTH.sky - 1);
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

  private pooled(
    pool: Phaser.GameObjects.Image[],
    count: number,
    key = archerTexture(false),
    depth?: number,
  ): void {
    while (pool.length < count) {
      const image = this.add.image(0, 0, key);
      if (depth !== undefined) image.setDepth(depth);
      pool.push(image);
    }
    pool.forEach((image, index) => image.setVisible(index < count));
  }

  private draw(): void {
    const state = this.world.state;
    const g = this.background;
    g.clear();
    drawLandscape(g, state.elapsedMs, state.activeWave ?? state.clearedWave + 1);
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
    this.drawElementals(state);
    this.drawActors(state);
    this.fx.clear();
    for (const orb of state.shadowOrbs) drawShadowOrb(this.fx, orb, state.elapsedMs);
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

  /** 조감도 블록 대형으로 그린다. 블록 정원을 넘는 인원은 자리를 공유하므로 ×N으로만 표시한다. */
  private drawMages(state: GameState): void {
    const unlocked = mageUnlocked(state);
    const feet = unlocked ? magePositions(state.mages) : [];
    const shown = state.mages.flatMap((mage, index) =>
      feet[index] && !feet[index].overflow ? [{ mage, index, ...feet[index] }] : [],
    );
    this.pooled(this.mages, shown.length);
    this.pooled(this.mageShadows, shown.length, mageShadowTexture('fire'), 1);
    this.pooled(this.mageGlows, shown.length, GLOW_TEXTURE, DEPTH.mage + 5);
    shown.forEach(({ mage, index, x, y }, slot) => {
      const bob = Math.round(Math.sin((state.elapsedMs + index * 250) * 0.004) * 1.5);
      const casting = mage.attackTimerMs > BALANCE.mage.attackIntervalMs - 350;
      this.mages[slot]!.setTexture(mageTexture(mage.element, casting))
        .setOrigin(0.42, 1)
        .setPosition(x, y + bob)
        .setDepth(DEPTH.mage + y * 0.01);
      // 발밑 그림자와 지팡이 빛은 미리 만든 텍스처라 마법사가 많아도 도형 분할 연산이 없다.
      this.mageShadows[slot]!.setTexture(mageShadowTexture(mage.element)).setPosition(x, y);
      this.mageGlows[slot]!.setPosition(x + 11, y - 37 + bob)
        .setTint(ELEMENTS[mage.element].color)
        .setAlpha(casting ? 0.35 : 0.16)
        .setScale(casting ? 1 : 0.7);
    });
    this.drawMageCounts(state, unlocked);
  }

  private drawMageCounts(state: GameState, unlocked: boolean): void {
    ELEMENT_IDS.forEach((element, column) => {
      const count = state.mages.filter((mage) => mage.element === element).length;
      const label = (this.mageCounts[column] ??= this.add
        .text(0, 0, '', {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#fff2d7',
          stroke: '#222031',
          strokeThickness: 3,
          fontStyle: 'bold',
        })
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.mage + 6));
      const visible = unlocked && count > MAGE_SLOTS_PER_ELEMENT;
      label.setVisible(visible);
      if (!visible) return;
      const back = mageFormationSlot(element, MAGE_SLOTS_PER_ELEMENT - 2);
      label.setText(`×${count}`).setPosition(back.x + 4, back.y - 44);
    });
  }

  /** 엘리멘털 마법사: 궁수·성 위 하늘 라인에 떠서 다크 오라를 두른다. */
  private drawElementals(state: GameState): void {
    const unlocked = mageUnlocked(state);
    const visible = unlocked ? Math.min(state.elementalMages.length, ELEMENTAL_MAGE.skySlots) : 0;
    this.pooled(this.elementals, visible, ELEMENTAL_TEXTURE);
    this.sky.clear();
    this.voids.clear();
    if (!unlocked) return;
    for (const zone of state.voidZones) drawVoidZone(this.voids, zone, state.elapsedMs);
    for (let index = 0; index < visible; index += 1) {
      const { x, y } = elementalSkyPosition(index);
      const hover = Math.round(Math.sin(state.elapsedMs * 0.003 + index * 1.7) * 3);
      drawDarkAura(this.sky, x, y - 22 + hover, state.elapsedMs, index);
      this.elementals[index]!.setTexture(ELEMENTAL_TEXTURE)
        .setOrigin(0.5, 1)
        .setPosition(x, y + hover)
        .setDepth(DEPTH.sky);
    }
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
