import type { EffectSink } from './DarkEffects';
import { STORM_COLORS } from './StormArcherArt';

/** ★3 화살 관통 섬광: 작은 십자 불꽃 4개와 짧은 고리. 프레임 예산(ImpactBudget)을 통과한 것만 그린다. */
export function stormPierceFlash(sink: EffectSink, x: number, y: number): void {
  for (let i = 0; i < 4; i += 1) {
    const angle = (i / 4) * Math.PI * 2 + sink.rand() * 0.6;
    sink.spark(
      x,
      y - 14,
      angle,
      70,
      i % 2 ? STORM_COLORS.core : STORM_COLORS.energy,
      2,
      0,
      'shard',
      180,
    );
  }
  sink.ring(x, y - 14, STORM_COLORS.energy, 12, 0.7, 160);
}

/** 3차 합성 완료: 궁수 자리에서 솟는 하늘빛 기둥 입자와 이중 고리. 일반 증원과 구분되는 전용 연출이다. */
export function stormFusionBurst(sink: EffectSink, x: number, y: number): void {
  for (let i = 0; i < 28; i += 1) {
    const angle = -Math.PI / 2 + (sink.rand() - 0.5) * 1.3;
    const color =
      i % 3 === 0 ? STORM_COLORS.gold : i % 3 === 1 ? STORM_COLORS.energy : STORM_COLORS.core;
    sink.spark(x, y, angle, 90 + sink.rand() * 120, color, 2 + (i % 3), -40, 'shard', 900);
  }
  sink.ring(x, y + 18, STORM_COLORS.energy, 46, 0.35, 700);
  sink.ring(x, y, STORM_COLORS.gold, 28, 1, 520);
}
