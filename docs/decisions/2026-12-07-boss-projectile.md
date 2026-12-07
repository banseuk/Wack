# 2026-12-07 보스 강공격 투사체·크기 1.5배·피해 성장

## 결정 (사용자 확정)

- 보스는 같은 종 일반 몬스터 그림을 그대로 쓰고 크기만 1.5배로 키운다(기존 1.18배).
- 강공격은 실제 투사체(바위)가 성까지 날아가고, 성에 닿는 순간 피해가 들어간다.
- 강공격 피해는 웨이브에 따라 커진다.

## 구현

- `src/game/systems/bossShots.ts`: 발사(`launchBossShot`)·비행·적중(`updateBossShots`). 피해는 발사 시점의 웨이브·성 방어력으로 정한다.
- `BALANCE.boss`: `skillDamageGrowthPerWave 0.05`, `shotSpeed 520`, `shotMinFlightMs 450`, `shotMaxFlightMs 1400`, `displayScale 1.5`.
- 피해 = 55×1.8×(1+0.05×(웨이브−10)) → 10W 99, 50W 297, 100W 545, 150W 792 (방어력 감쇠 전).
- 웨이브 완료·실패 시 투사체는 피해 없이 사라진다(`waveLifecycle.ts`).
- 그리기는 `src/game/scenes/BossShotArt.ts`가 비행 진행도로 포물선 위치만 계산한다.

## 미확정

- 성장률 0.05는 임시값. 30분 50웨이브 밸런스 점검 때 다시 조정한다.

## 회귀 기준선

- `determinism.test.ts` 스냅샷: 피해 시점·크기가 바뀌어 의도적으로 갱신.
- `visual.spec.ts` 기준 화면: 보스 크기·12-03·12-07 그림 변경을 반영해 갱신.
