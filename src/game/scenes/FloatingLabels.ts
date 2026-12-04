import type Phaser from 'phaser';
import { EFFECT_LIMITS } from './EffectPool';

interface Label {
  sprite: Phaser.GameObjects.Text;
  life: number;
  maxLife: number;
}

const STYLE = {
  fontFamily: 'monospace',
  fontSize: '16px',
  color: '#fff2d7',
  stroke: '#222031',
  strokeThickness: 4,
  fontStyle: 'bold',
} as const;

/**
 * 떠오르는 숫자(-피해, +G) Text 객체 풀. Text를 만들고 지우는 대신 숨겼다가 다시 쓴다.
 * 상한에 닿으면 수명이 가장 짧게 남은 숫자를 새 숫자로 덮어쓴다.
 */
export class FloatingLabels {
  private readonly labels: Label[] = [];
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  add(x: number, y: number, text: string, color: string, life: number): void {
    const label = this.slot();
    label.life = life;
    label.maxLife = life;
    label.sprite
      .setText(text)
      .setColor(color)
      .setPosition(x, y)
      .setAlpha(1)
      .setVisible(true)
      .setActive(true);
  }

  private slot(): Label {
    const idle = this.labels.find((label) => label.life <= 0);
    if (idle) return idle;
    if (this.labels.length < EFFECT_LIMITS.labels) {
      const sprite = this.scene.add.text(0, 0, '', STYLE).setOrigin(0.5).setDepth(95);
      const label = { sprite, life: 0, maxLife: 0 };
      this.labels.push(label);
      return label;
    }
    return this.labels.reduce((oldest, label) => (label.life < oldest.life ? label : oldest));
  }

  update(deltaMs: number): void {
    const delta = Math.min(deltaMs, 100) / 1000;
    for (const label of this.labels) {
      if (label.life <= 0) continue;
      label.life -= deltaMs;
      if (label.life <= 0) {
        label.sprite.setVisible(false).setActive(false);
        continue;
      }
      label.sprite.y -= 25 * delta;
      label.sprite.setAlpha(Math.min(1, label.life / 250));
    }
  }

  clear(): void {
    for (const label of this.labels) {
      label.life = 0;
      label.sprite.setVisible(false).setActive(false);
    }
  }

  get activeCount(): number {
    return this.labels.filter((label) => label.life > 0).length;
  }
}
