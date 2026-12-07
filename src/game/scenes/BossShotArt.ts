import type Phaser from 'phaser';
import { BALANCE } from '../../data/balance';
import type { GameState } from '../state/GameState';
import { BOSS_SHOT_TARGET_Y } from '../systems/bossShots';

type Graphics = Phaser.GameObjects.Graphics;

/** 보스가 던진 바위를 포물선으로 그린다. 위치는 상태의 비행 진행도에서만 계산한다. */
export function drawBossShots(g: Graphics, state: GameState): void {
  for (const shot of state.bossShots) {
    const t = Math.min(1, shot.elapsedMs / shot.flightMs);
    const arc = Math.min(160, 60 + Math.abs(shot.fromX - BALANCE.castleX) * 0.25);
    const at = (p: number) => ({
      x: shot.fromX + (BALANCE.castleX - shot.fromX) * p,
      y: shot.fromY + (BOSS_SHOT_TARGET_Y - shot.fromY) * p - Math.sin(Math.PI * p) * arc,
    });
    for (let i = 3; i >= 1; i -= 1) {
      const trail = at(Math.max(0, t - i * 0.05));
      g.fillStyle(0xffb04a, 0.12 * (4 - i)).fillCircle(trail.x, trail.y, 6 + (3 - i) * 2);
    }
    const { x, y } = at(t);
    const spin = shot.elapsedMs * 0.012;
    g.fillStyle(0xff8a3d, 0.35).fillCircle(x, y, 17);
    g.fillStyle(0x5d4a3e).fillCircle(x, y, 11);
    g.fillStyle(0x8a7262).fillCircle(x - 3, y - 3, 6);
    g.fillStyle(0x3a2d26).fillCircle(x + Math.cos(spin) * 5, y + Math.sin(spin) * 5, 3);
    g.lineStyle(2, 0xffd27a, 0.8).strokeCircle(x, y, 12);
  }
}
