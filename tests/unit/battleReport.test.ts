import { describe, expect, it } from 'vitest';
import { GameWorld } from '../../src/game/core/GameWorld';
import { damageMonster, moveMonsters } from '../../src/game/systems/combat';
import { completeWave, failWave } from '../../src/game/systems/waveLifecycle';
import { BALANCE, waveCompletionReward } from '../../src/data/balance';
import { growthPreview, wavePreview } from '../../src/game/systems/previews';

describe('전투 결과와 성장 안내', () => {
  it('과잉 피해와 중복 처치 보상을 통계에 포함하지 않는다', () => {
    const world = new GameWorld(() => 0);
    world.startWave();
    world.update(0);
    const enemy = world.state.monsters[0]!;
    const hp = enemy.health;
    const gold = enemy.gold;
    damageMonster(world.state, enemy, hp + 1000, 'archer');
    damageMonster(world.state, enemy, 100, 'mage');
    world.state.gold -= 50;
    completeWave(world.state, 1);
    const report = world.state.lastBattleReport!;
    expect(report.damage.archer).toBe(hp);
    expect(report.damage.mage).toBe(0);
    expect(report.kills).toBe(1);
    expect(report.earnedGold).toBe(gold + waveCompletionReward(1));
    world.startWave();
    expect(world.state.lastBattleReport).toEqual(report);
    expect(world.state.battleReport!.kills).toBe(0);
  });

  it('패배 전 성 체력과 성 도달 수를 보존하고 중복 종료하지 않는다', () => {
    const world = new GameWorld(() => 0);
    world.startWave();
    world.update(0);
    world.state.castleHealth = 1;
    world.state.monsters[0]!.x = BALANCE.castleX;
    expect(moveMonsters(world.state, 0)).toBe(false);
    expect(moveMonsters(world.state, BALANCE.monsterCastleAttack.intervalMs)).toBe(true);
    failWave(world.state);
    const report = structuredClone(world.state.lastBattleReport!);
    expect(report.castleHealth).toBe(0);
    expect(report.castleDamage).toBe(1);
    expect(report.leaked).toBe(1);
    failWave(world.state);
    expect(world.state.lastBattleReport).toEqual(report);
  });

  it('공중·보스 예고와 승급 전후 화력을 표시한다', () => {
    expect(wavePreview(19)).toContain('공중 0');
    expect(wavePreview(20)).toContain('보스 등장');
    const world = new GameWorld();
    world.state.archerTiers = Array(10).fill(0);
    const text = growthPreview(world.state);
    expect(text.promotion).toContain('127.27 → 130.17');
    expect(text.elemental).toContain('부족한 속성');
  });
});
