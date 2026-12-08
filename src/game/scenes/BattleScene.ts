import { isFinished } from '../systems/castle';
import { mageUnlocked } from '../systems/unlocks';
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
import { drawStormArcher, drawStormArrow } from './StormArcherArt';
import { STORM_ARCHER } from '../../data/units';
import { drawSpellProjectile } from './ElementVisuals';
import {
  ELEMENTAL_TEXTURE,
  GENERATED_ELEMENTAL_TEXTURE,
  GENERATED_ARCHER_TEXTURE,
  GENERATED_GUARDIAN_TEXTURE,
  GLOW_TEXTURE,
  archerTexture,
  generatedMageTexture,
  mageShadowTexture,
  registerHeroTextures,
} from './heroTextures';
import { drawDarkAura } from './DarkEffects';
import { ELEMENTAL_MAGE, elementalSkyPosition } from '../../data/elemental';
import { drawLandscape } from './Landscape';
import { drawMonster } from './MonsterArt';
import { drawBossShots } from './BossShotArt';
import { HYBRIDS, MAGMA_POOL, hybridBattlePosition } from '../../data/mageFusion';
import {
  MONSTER_ASSETS,
  MONSTER_RENDER_CONFIG,
  MONSTER_TEXTURE_KEYS,
  MONSTER_WALK_SHEETS,
  MONSTER_WALK_TEXTURE_KEYS,
} from '../../data/monsterAssets';
import { monsterCastleStrike, monsterWalkFrame } from './monsterWalk';
import type { MonsterSpecies } from '../../data/monsters';

// Depth layers: background < rampart rows < mages < monsters < sky elementals < effects.
const DEPTH = { rampart: 10, mage: 40, actors: 60, sky: 70, effects: 80 } as const;
const rampartDepth = (row: number) => DEPTH.rampart + (RAMPART.rows - row) * 2;

export class BattleScene extends Phaser.Scene {
  private background!: Phaser.GameObjects.Graphics;
  private castle!: Phaser.GameObjects.Graphics;
  private parapets: Phaser.GameObjects.Graphics[] = [];
  private markers!: Phaser.GameObjects.Graphics;
  private actors!: Phaser.GameObjects.Graphics;
  private debug!: Phaser.GameObjects.Graphics;
  private monsterImages = new Map<number, Phaser.GameObjects.Image>();
  private fx!: Phaser.GameObjects.Graphics;
  private archers: Phaser.GameObjects.Image[] = [];
  private guardianImage?: Phaser.GameObjects.Image;
  private mages: Phaser.GameObjects.Image[] = [];
  private elementals: Phaser.GameObjects.Image[] = [];
  private mageShadows: Phaser.GameObjects.Image[] = [];
  private mageGlows: Phaser.GameObjects.Image[] = [];
  private mageCounts: Phaser.GameObjects.Text[] = [];
  private battlefieldLabels: Phaser.GameObjects.Text[] = [];
  private sky!: Phaser.GameObjects.Graphics;
  private challengeBanner!: Phaser.GameObjects.Text;
  private effects!: BattleEffects;
  private parapetLevel = -1;
  private castleArtLevel = -1;
  private castleUpgradeFlashMs = 0;
  private failureEffectsCleared = false;
  private readonly world: GameWorld;
  private readonly soundEngine: SoundEngine;
  private readonly debugMonsters =
    import.meta.env.DEV && new URLSearchParams(window.location.search).get('debug') === 'monsters';

  constructor(world: GameWorld, sound: SoundEngine) {
    super('BattleScene');
    this.world = world;
    this.soundEngine = sound;
  }

  preload(): void {
    this.load.spritesheet(GENERATED_ARCHER_TEXTURE, '/assets/heroes/generated/archer-strip.png', {
      frameWidth: 914,
      frameHeight: 860,
    });
    this.load.spritesheet(
      GENERATED_GUARDIAN_TEXTURE,
      '/assets/heroes/generated/guardian-strip.png',
      {
        frameWidth: 887,
        frameHeight: 887,
      },
    );
    this.load.spritesheet(
      GENERATED_ELEMENTAL_TEXTURE,
      '/assets/heroes/generated/elemental-strip.png',
      {
        frameWidth: 887,
        frameHeight: 887,
      },
    );
    for (const element of ELEMENT_IDS) {
      this.load.spritesheet(
        generatedMageTexture(element),
        `/assets/heroes/generated/mage-${element}-strip.png`,
        { frameWidth: 887, frameHeight: 887 },
      );
    }
    for (const species of Object.keys(MONSTER_TEXTURE_KEYS) as MonsterSpecies[]) {
      this.load.image(MONSTER_TEXTURE_KEYS[species], MONSTER_ASSETS[species].battle);
      const walk = MONSTER_WALK_SHEETS[species];
      if (walk)
        this.load.spritesheet(MONSTER_WALK_TEXTURE_KEYS[species], walk.path, {
          frameWidth: walk.frameSize,
          frameHeight: walk.frameSize,
        });
    }
  }

  create(): void {
    registerHeroTextures(this);
    this.background = this.add.graphics().setDepth(0);
    for (let row = 0; row < RAMPART.rows; row += 1)
      this.parapets.push(this.add.graphics().setDepth(rampartDepth(row) + 1));
    this.castle = this.add.graphics().setDepth(5);
    this.markers = this.add.graphics().setDepth(DEPTH.mage + 5);
    this.actors = this.add.graphics().setDepth(DEPTH.actors);
    this.debug = this.add
      .graphics()
      .setDepth(DEPTH.effects + 10)
      .setVisible(this.debugMonsters);
    this.sky = this.add.graphics().setDepth(DEPTH.sky - 1);
    this.challengeBanner = this.add
      .text(480, 235, '도전 실패!', {
        fontFamily: 'monospace',
        fontSize: '34px',
        color: '#ffe09a',
        stroke: '#321d19',
        strokeThickness: 8,
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(130)
      .setVisible(false);
    this.fx = this.add.graphics().setDepth(DEPTH.effects);
    this.effects = new BattleEffects(this);
    this.draw();
  }

  update(_time: number, delta: number): void {
    this.world.update(delta);
    const events = this.effects.consume(this.world.state.events);
    for (const event of events) this.soundEngine.play(event);
    if (this.world.state.phase !== 'paused' && !isFinished(this.world.state)) {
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
    if (state.challengeFailedMs > 0 && !this.failureEffectsCleared) {
      this.effects.clear();
      this.failureEffectsCleared = true;
    } else if (state.challengeFailedMs === 0) this.failureEffectsCleared = false;
    this.challengeBanner
      .setVisible(state.challengeFailedMs > 0)
      .setAlpha(Math.min(1, state.challengeFailedMs / 300));
    const g = this.background;
    g.clear();
    drawLandscape(g, state.elapsedMs, state.activeWave ?? state.clearedWave + 1);
    if (state.targetMode === 'zone') {
      const width = state.targetZone.end - state.targetZone.start;
      g.fillStyle(0xf7d487, 0.08).fillRect(state.targetZone.start, 180, width, 230);
      g.lineStyle(2, 0xf7d487, 0.45).strokeRect(state.targetZone.start, 180, width, 230);
    }
    for (const pool of state.magmaPools) {
      const alpha = Math.min(1, pool.remainingMs / 500);
      g.fillStyle(0x9d2714, 0.4 * alpha).fillEllipse(pool.x, pool.y, MAGMA_POOL.radius * 2, 36);
      g.lineStyle(3, 0xff7b25, 0.8 * alpha).strokeEllipse(
        pool.x,
        pool.y,
        MAGMA_POOL.radius * 2,
        36,
      );
      g.fillStyle(0xffbc49, 0.35 * alpha).fillEllipse(pool.x, pool.y, MAGMA_POOL.radius, 12);
    }
    if (this.castleArtLevel !== state.castleLevel) {
      this.castle.clear();
      drawCastle(this.castle, state.castleLevel);
      if (this.castleArtLevel >= 0) this.castleUpgradeFlashMs = 420;
      this.castleArtLevel = state.castleLevel;
    }
    if (this.parapetLevel !== state.castleLevel) {
      this.parapetLevel = state.castleLevel;
      this.parapets.forEach((parapet, row) => {
        parapet.clear();
        drawParapet(parapet, row, state.castleLevel);
      });
    }
    this.markers.clear();
    this.drawArchers(state);
    this.drawMages(state);
    this.drawElementals(state);
    this.drawBattlefieldLabels(state);
    this.debug.clear();
    this.drawActors(state);
    this.fx.clear();
    for (const projectile of state.projectiles) {
      if ((projectile.launchDelayMs ?? 0) > 0) continue;
      if (projectile.kind === 'fireball') drawSpellProjectile(this.fx, projectile, state.elapsedMs);
      else if (projectile.kind === 'tornado') {
        const sway = Math.sin(state.elapsedMs * 0.02) * 5;
        this.fx.fillStyle(0xc7e9ef, 0.4).fillEllipse(projectile.x, projectile.y - 58, 30, 115);
        this.fx
          .lineStyle(3, 0xe6faff, 0.8)
          .strokeEllipse(projectile.x + sway, projectile.y - 42, 43, 18)
          .strokeEllipse(projectile.x - sway, projectile.y - 72, 33, 14);
      } else if (projectile.kind === 'storm') drawStormArrow(this.fx, projectile);
      else this.drawArrow(projectile.x, projectile.y, projectile.vx ?? 1, projectile.vy ?? 0);
      if (this.debugMonsters) {
        this.debug.fillStyle(0xfff08a, 0.9).fillCircle(projectile.x, projectile.y, 3);
      }
    }
    for (const monster of state.monsters) {
      if (!monster.freezeMs || monster.health <= 0) continue;
      const alpha = Math.min(0.75, monster.freezeMs / 350);
      this.fx
        .fillStyle(0x8deaff, alpha)
        .fillTriangle(
          monster.x - 16,
          monster.y + 5,
          monster.x,
          monster.y - 72,
          monster.x + 16,
          monster.y + 5,
        );
      this.fx
        .lineStyle(2, 0xf0ffff, alpha)
        .strokeTriangle(
          monster.x - 16,
          monster.y + 5,
          monster.x,
          monster.y - 72,
          monster.x + 16,
          monster.y + 5,
        );
    }
    drawBossShots(this.fx, state);
    this.effects.draw(this.fx);
    if (this.castleUpgradeFlashMs > 0) {
      this.castleUpgradeFlashMs = Math.max(0, this.castleUpgradeFlashMs - 16);
      const alpha = this.castleUpgradeFlashMs / 420;
      this.fx
        .fillStyle(0xffe69b, alpha * 0.16)
        .fillCircle(BALANCE.castleX - 30, 285, 52 + (1 - alpha) * 35);
      for (let i = 0; i < 7; i += 1) {
        const phase = (1 - alpha) * Math.PI * 2 + (i * Math.PI * 2) / 7;
        const radius = 34 + (1 - alpha) * 46;
        this.fx
          .fillStyle(i % 2 ? 0xffd76b : 0x9ff6ff, alpha * 0.9)
          .fillRect(
            BALANCE.castleX - 30 + Math.cos(phase) * radius,
            286 + Math.sin(phase) * radius,
            3,
            3,
          );
      }
    }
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
      const tier = state.archerTiers[index] ?? 0;
      const storm = tier >= STORM_ARCHER.tier;
      // ★3은 대상이 있는 동안 연속 사격하므로 발사 간격마다 시위를 당기고 놓는 동작을 번갈아 그린다.
      const firing = storm && state.monsters.length > 0;
      const drawn = storm
        ? firing && Math.floor(state.elapsedMs / STORM_ARCHER.streamIntervalMs) % 2 === 0
        : (state.archerAttackTimersMs[index] ?? 0) > drawThreshold;
      this.archers[index]!.setTexture(GENERATED_ARCHER_TEXTURE)
        .setFrame(drawn ? 1 : 0)
        .setOrigin(0.42, 1)
        .setPosition(x, y + bob)
        .setScale(storm ? 0.062 : 0.055)
        .setTint(storm ? 0xd9ecff : 0xffffff)
        .setDepth(rampartDepth(row));
      if (storm) {
        drawStormArcher(this.markers, x, y + bob, state.elapsedMs, index, firing);
      } else if (tier > 0) {
        this.markers.fillStyle(0xffdc75).fillTriangle(x - 5, y - 38, x + 5, y - 38, x, y - 45);
      }
    }
  }

  /** 조감도 블록 대형으로 그린다. 블록 정원을 넘는 인원은 자리를 공유하므로 ×N으로만 표시한다. */
  private drawMages(state: GameState): void {
    const unlocked = mageUnlocked(state);
    const feet = unlocked ? magePositions(state.mages) : [];
    const shown = [
      ...state.mages.flatMap((mage, index) =>
        feet[index] && !feet[index].overflow
          ? [
              {
                mage,
                index,
                element: mage.element,
                glow: ELEMENTS[mage.element].color,
                star: mage.star ?? 1,
                ...feet[index],
              },
            ]
          : [],
      ),
      ...(unlocked ? state.hybridMages : []).map((mage, slot) => ({
        mage,
        index: state.mages.length + slot,
        element: HYBRIDS[mage.kind].recipe[0],
        glow: HYBRIDS[mage.kind].color,
        star: mage.star,
        ...hybridBattlePosition(mage.kind, slot),
      })),
    ];
    this.pooled(this.mages, shown.length);
    this.pooled(this.mageShadows, shown.length, mageShadowTexture('fire'), 1);
    this.pooled(this.mageGlows, shown.length, GLOW_TEXTURE, DEPTH.mage + 5);
    shown.forEach(({ mage, index, element, glow, star, x, y }, slot) => {
      const bob = Math.round(Math.sin((state.elapsedMs + index * 250) * 0.004) * 1.5);
      const casting = mage.attackTimerMs > BALANCE.mage.attackIntervalMs - 350;
      const hybrid = index >= state.mages.length;
      this.mages[slot]!.setTexture(generatedMageTexture(element))
        .setFrame(casting ? 1 : 0)
        .setOrigin(0.42, 1)
        .setPosition(x, y + bob)
        .setScale(hybrid ? 0.06 : 0.05)
        .setTint(hybrid ? glow : 0xffffff)
        .setDepth(DEPTH.mage + y * 0.01);
      // 발밑 그림자와 지팡이 빛은 미리 만든 텍스처라 마법사가 많아도 도형 분할 연산이 없다.
      this.mageShadows[slot]!.setTexture(mageShadowTexture(element)).setPosition(x, y);
      this.mageGlows[slot]!.setPosition(x + 11, y - 37 + bob)
        .setTint(glow)
        .setAlpha(casting || hybrid ? 0.35 : 0.16)
        .setScale(casting ? 1 : hybrid ? 0.9 : 0.7);
      // ★2 이상은 머리 위에 ★ 수만큼 금색 마름모를 띄운다.
      if (star < 2) return;
      const color = star >= 3 ? 0xffd04a : 0xfff2d7;
      for (let i = 0; i < star; i += 1) {
        const px = x + 2 + (i - (star - 1) / 2) * 7;
        const py = y - 54 + bob;
        this.markers.fillStyle(0x1b1624).fillRect(px - 3, py - 3, 6, 6);
        this.markers.fillStyle(color).fillTriangle(px - 3, py, px, py - 3, px + 3, py);
        this.markers.fillStyle(color).fillTriangle(px - 3, py, px, py + 3, px + 3, py);
      }
    });
    this.drawMageCounts(state, mageUnlocked(state));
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

  /** 참고 이미지의 직업명 라벨을 전투 화면에도 축약해 표시한다. */
  private drawBattlefieldLabels(state: GameState): void {
    const mageVisible = mageUnlocked(state) && state.mages.length > 0;
    const guardianVisible = state.guardianSummoned;
    const labels = [
      { text: `ARCHER  ×${state.archerCount} / +${state.archerDamageLevel}`, visible: true },
      { text: `MAGICIAN  ×${state.mages.length} / +${state.mageSkillLevel}`, visible: mageVisible },
      {
        text: `ELEMENTAL  ×${state.elementalMages.length}`,
        visible: mageVisible && state.elementalMages.length > 0,
      },
      {
        text: `GUARDIAN  ×1 / +${state.guardianDamageLevel}`,
        visible: guardianVisible,
      },
    ];
    const positions = [
      { x: 118, y: 20 },
      { x: 285, y: 20 },
      { x: 480, y: 20 },
      { x: 685, y: 20 },
    ];
    labels.forEach((entry, index) => {
      const label = (this.battlefieldLabels[index] ??= this.add
        .text(0, 0, '', {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: index === 2 ? '#e7b3ff' : '#fff2d7',
          stroke: '#18131e',
          strokeThickness: 3,
          fontStyle: 'bold',
        })
        .setOrigin(0.5, 0)
        .setDepth(115));
      label
        .setText(entry.text)
        .setPosition(positions[index]!.x, positions[index]!.y)
        .setVisible(entry.visible);
    });
  }

  /** 엘리멘털 마법사: 궁수·성 위 하늘 라인에 떠서 다크 오라를 두른다. */
  private drawElementals(state: GameState): void {
    const unlocked = mageUnlocked(state);
    const visible = unlocked ? Math.min(state.elementalMages.length, ELEMENTAL_MAGE.skySlots) : 0;
    this.pooled(this.elementals, visible, ELEMENTAL_TEXTURE);
    this.sky.clear();
    if (!unlocked) return;
    for (let index = 0; index < visible; index += 1) {
      const { x, y } = elementalSkyPosition(index);
      const hover = Math.round(Math.sin(state.elapsedMs * 0.003 + index * 1.7) * 3);
      const motion = state.elementalMages[index]?.attackMotionMs ?? 0;
      const attacking = motion > 0;
      const recoil = attacking ? Math.round(Math.sin((280 - motion) * 0.025) * 3) : 0;
      drawDarkAura(this.sky, x + recoil, y - 22 + hover, state.elapsedMs, index, attacking);
      this.elementals[index]!.setTexture(GENERATED_ELEMENTAL_TEXTURE)
        .setFrame(attacking ? 1 : 0)
        .setOrigin(0.5, 1)
        .setPosition(x + recoil, y + hover)
        .setScale(attacking ? 0.054 : 0.05)
        .setAngle(attacking ? -8 : 0)
        .setDepth(DEPTH.sky);
    }
  }

  private drawActors(state: GameState): void {
    const g = this.actors;
    g.clear();
    const guardX = BALANCE.guardian.blockX;
    const guardianActive = state.guardianSummoned && state.guardianHealth > 0;
    if (state.guardianSummoned && !this.guardianImage) {
      this.guardianImage = this.add
        .image(0, 0, GENERATED_GUARDIAN_TEXTURE, 0)
        .setOrigin(0.5, 1)
        .setScale(0.065)
        .setDepth(DEPTH.actors);
    }
    const guardianAttacking =
      guardianActive && state.guardianAttackTimerMs > BALANCE.guardian.attackIntervalMs - 280;
    this.guardianImage
      ?.setVisible(guardianActive)
      .setFrame(guardianAttacking ? 1 : 0)
      .setPosition(guardX, BALANCE.groundY);
    if (guardianActive) {
      g.fillStyle(0x17252c).fillRect(guardX - 22, 316, 44, 5);
      g.fillStyle(0x8fbf8e).fillRect(
        guardX - 21,
        317,
        (42 * state.guardianHealth) / state.guardianMaxHealth,
        3,
      );
    }
    for (const monster of [...state.monsters].sort((a, b) => a.y - b.y || a.id - b.id)) {
      const species = monster.species ?? (monster.kind === 'air' ? 'bat' : 'goblin');
      const render = MONSTER_RENDER_CONFIG[species];
      const walk = MONSTER_WALK_SHEETS[species];
      const key = walk ? MONSTER_WALK_TEXTURE_KEYS[species] : MONSTER_TEXTURE_KEYS[species];
      let image = this.monsterImages.get(monster.id);
      if (!image) {
        image = this.add.image(0, 0, key).setOrigin(0.5, 1);
        this.monsterImages.set(monster.id, image);
      }
      const bob = monster.kind === 'air' ? Math.sin(state.elapsedMs * 0.01 + monster.id) * 3 : 0;
      const dash = monster.dashRemainingMs ? -2 : 0;
      const hit = (monster.hitFlashMs ?? 0) > 0;
      const strike =
        monster.health > 0
          ? monsterCastleStrike(Boolean(monster.reachedCastle), monster.attackTimerMs)
          : 0;
      image
        .setTexture(
          key,
          walk ? monsterWalkFrame(walk, monster.x, monster.id, state.elapsedMs) : undefined,
        )
        .setVisible(monster.health > 0 || Boolean(monster.deathMs))
        .setOrigin(render.anchor.x, render.anchor.y)
        .setPosition(monster.x - 9 * strike, monster.y + bob + dash - 3 * strike)
        .setDisplaySize(
          render.displaySize * (monster.isBoss ? BALANCE.boss.displayScale : 1),
          render.displaySize * (monster.isBoss ? BALANCE.boss.displayScale : 1),
        )
        .setAlpha(monster.deathMs ? Math.max(0, monster.deathMs / 420) : 1)
        .setTint(hit ? 0xffa8a8 : 0xffffff)
        .setAngle(-10 * strike)
        .setDepth(DEPTH.actors + monster.y * 0.01 + 1);
      // 체력바·상태 연출·보스 연출은 기존 공통 렌더링을 재사용한다.
      drawMonster(g, monster, state.elapsedMs, false);
      if (this.debugMonsters) this.drawMonsterDebug(image, monster);
    }
    const activeIds = new Set(state.monsters.map((monster) => monster.id));
    for (const [id, image] of this.monsterImages) {
      if (!activeIds.has(id)) image.setVisible(false);
    }
  }

  private drawMonsterDebug(
    image: Phaser.GameObjects.Image,
    monster: GameState['monsters'][number],
  ): void {
    const bounds = image.getBounds();
    const feetX = bounds.centerX;
    const headY = bounds.top;
    const feetY = bounds.bottom;
    this.debug
      .lineStyle(1, 0x65e6a5, 0.9)
      .strokeRect(bounds.x, bounds.y, bounds.width, bounds.height);
    this.debug.lineStyle(1, 0xffdb70, 0.9).lineBetween(feetX, headY, feetX, feetY);
    this.debug.fillStyle(0x65e6a5, 0.95).fillCircle(feetX, feetY, 3);
    this.debug.fillStyle(0xffdb70, 0.95).fillCircle(feetX, headY, 3);
    this.debug.lineStyle(1, 0xff6d8d, 0.9).strokeCircle(monster.x, monster.y, 13);
    this.debug
      .lineStyle(1, 0xff6d8d, 0.9)
      .lineBetween(monster.x - 6, monster.y, monster.x + 6, monster.y);
    this.debug
      .lineStyle(1, 0xff6d8d, 0.9)
      .lineBetween(monster.x, monster.y - 6, monster.x, monster.y + 6);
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
