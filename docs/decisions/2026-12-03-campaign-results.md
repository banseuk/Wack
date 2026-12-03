# 성 체력 유지와 150웨이브 캠페인

사용자 확정 규칙: 성 체력은 웨이브 전환 시 유지하고 기본 초당 1 회복, 150 최종 승리, 110 이후 중장갑 보스, 패배 후 모든 진행 중단, 결과에서 완전 재시작.

- 성 성장의 기존 비용·HP·방어는 보존하고 회복만 단계당 0.15 추가했다. 회복량은 레벨에서 계산하여 저장 불일치를 방지한다.
- 종료를 `victory`/`defeat`로 명시하고 World 시간·조작 진입점에서 차단한다. 종료 프레임은 UI 갱신 제한을 우회하여 즉시 통지한다.
- 저장은 기존 v1과 호환되는 선택적 outcome 필드를 추가한다. 성 HP 0과 150 완료도 종료 상태로 복원한다. 전투 재접속의 성 완전 회복은 폐지한다.
- 재시작은 저장 콜백을 먼저 무력화하고 진행·백업·구형 기사·이름 키만 삭제한 뒤 문서를 재로드한다. 기존 Phaser·효과 풀·랭킹 폴링·구독·전투 타이머를 전부 폐기하며 음소거·투명도는 보존한다. 서버 랭킹 기록 삭제는 하지 않는다.
- 기존 보스 주기(10)를 유지한다. 110 이후 보스의 체력·방어·속도는 종별 무작위 배율과 분리한다. 방어는 기존 비율식이므로 150 방어 460에서도 원본 피해의 17.86%가 들어간다.
- 기존 후반 빠른 대량 생성은 정상 구매 편성에서도 30초 안에 성이 무너졌다. 일반 적 체력은 계속 증가하되 60 이후 지수율을 낮추고, 속도 상한과 생성 간격 완화를 추가했다. 많은 적·공중 적·트롤 회복에 대응하는 광역/둔화/기사 조합을 보존한다.
- 최종 웨이브만 성 도달 적이 사라지지 않고 반복 공격한다. 따라서 보스를 흘려보내거나 일반 몬스터가 모두 지나간 뒤 승리하는 우회가 불가능하다.
- 수치와 경제 목표는 이번 시뮬레이션에 기반한 조정값이다. 1~150 전체를 한 번도 대기하지 않는 자동 도전 성공을 보장하지 않는다. 대기 사냥·회복과 구매 선택이 필요하다.

## 재현 결과

`scripts/campaign-analysis.mjs`, 시드 42, 게임 시간 100ms 단계. 2,000,000G 예산에서 공개 구매 메서드만 호출, 실제 지출 1,605,262G. 성 Lv17, 궁수 38명/공격15/속도9, 마법사 50회 소환 후 엘리멘털 5명 변신·스킬20, 기사 공격35/방어35/회복29. 남은 골드는 전투 중 사용하지 않는다. 강화 부족 편성은 성·궁수만 동일하게 구매(198,663G).

| 웨이브 | 혼합 전체 전투 시간 | 처치 | 결과      | 보스 단독 처치 시간 |
| ------ | ------------------: | ---: | --------- | ------------------: |
| 110    |             821.6초 |  912 | 클리어    |              71.7초 |
| 130    |             968.3초 | 1072 | 클리어    |             101.1초 |
| 150    |            1115.7초 | 1232 | 최종 승리 |             223.4초 |

부족 편성은 전체 웨이브에서 각각 125.3/111.6/27.5초에 패배했다. 보스 단독 110·130은 느리게 처치 가능했으나 최종 보스 단독은 217.2초에 성이 파괴됐다. 전체 전투와 보스 단독 결과는 분리해 해석한다. 150 전체 게임 시간은 18.6분(3배속 약 6.2분)이다.

이는 지정된 후반 출발 편성의 도달 가능성 검증이며 실제 사용자의 전체 성장 경로·소환 시드 전체에 대한 보장은 아니다. 초반부터 누적 구매와 대기 시간을 포함한 장기 플레이 검증은 추가 밸런스 과제다.

## 수정 파일과 규모

아래는 변경 후 파일 전체 줄 수이며 추가·삭제 줄 수가 아니다.

| 코드·테스트 파일                                                             | 전체 줄 수 |
| ---------------------------------------------------------------------------- | ---------: |
| [src/app.ts](../../src/app.ts)                                               |         45 |
| [src/data/balance.ts](../../src/data/balance.ts)                             |        255 |
| [src/data/campaign.ts](../../src/data/campaign.ts)                           |         34 |
| [src/game/core/GameWorld.ts](../../src/game/core/GameWorld.ts)               |        243 |
| [src/game/state/GameState.ts](../../src/game/state/GameState.ts)             |        166 |
| [src/game/state/progressCodec.ts](../../src/game/state/progressCodec.ts)     |        185 |
| [src/game/state/progressSave.ts](../../src/game/state/progressSave.ts)       |        144 |
| [src/game/systems/castle.ts](../../src/game/systems/castle.ts)               |         13 |
| [src/game/systems/waveSpawner.ts](../../src/game/systems/waveSpawner.ts)     |         73 |
| [src/game/systems/waveLifecycle.ts](../../src/game/systems/waveLifecycle.ts) |         44 |
| [src/game/systems/spawning.ts](../../src/game/systems/spawning.ts)           |         81 |
| [src/game/systems/monsterCombat.ts](../../src/game/systems/monsterCombat.ts) |         74 |
| [src/game/systems/combat.ts](../../src/game/systems/combat.ts)               |        274 |
| [src/game/systems/previews.ts](../../src/game/systems/previews.ts)           |        119 |
| [src/game/scenes/BattleScene.ts](../../src/game/scenes/BattleScene.ts)       |        436 |
| [src/game/scenes/BattleEffects.ts](../../src/game/scenes/BattleEffects.ts)   |        333 |
| [src/ui/GameInterface.ts](../../src/ui/GameInterface.ts)                     |        264 |
| [src/ui/ranking.ts](../../src/ui/ranking.ts)                                 |        161 |
| [src/ui/gameResult.ts](../../src/ui/gameResult.ts)                           |         49 |
| [src/ui/game-result.css](../../src/ui/game-result.css)                       |         41 |
| [tests/unit/campaign.test.ts](../../tests/unit/campaign.test.ts)             |        154 |
| [tests/unit/game.test.ts](../../tests/unit/game.test.ts)                     |        303 |
| [tests/unit/progression.test.ts](../../tests/unit/progression.test.ts)       |        204 |
| [tests/unit/progressSave.test.ts](../../tests/unit/progressSave.test.ts)     |         91 |
| [tests/unit/ranking.test.ts](../../tests/unit/ranking.test.ts)               |         38 |
| [tests/unit/unlocks.test.ts](../../tests/unit/unlocks.test.ts)               |        266 |
| [tests/e2e/campaign.spec.ts](../../tests/e2e/campaign.spec.ts)               |        122 |
| [tests/e2e/progress.spec.ts](../../tests/e2e/progress.spec.ts)               |         74 |
| [scripts/campaign-analysis.mjs](../../scripts/campaign-analysis.mjs)         |         60 |

규칙 변경으로 determinism 스냅샷 2개를 갱신했다. 시각 스냅샷은 갱신하지 않았다. README, GAME_DESIGN, ARCHITECTURE, TEST_GUIDE, DATA_GUIDE, ROADMAP도 현 규칙으로 보완했다.

GameWorld는 생성 책임을 분리하여 243줄로 유지한다. 기존 BattleScene(436줄)과 BattleEffects(333줄)은 기존 렌더링 책임을 유지하며 종료 차단·최종 보스 효과만 추가했다. 이번 변경과 무관한 전체 장면 분리는 수행하지 않았다.

## 최종 검증

- `npm run check` 통과: TypeScript·배포 빌드, 단위 테스트 20파일/142개, ESLint, Prettier.
- 브라우저 관련 6개 시나리오 통과: 패배 저장 복구·진행 정지·3회 재시작·소리/투명도 보존, 최종 보스/잔여 적/승리/151 차단, 성장 저장 복구, 모바일 미리보기·결과, 다른 탭 충돌, 보스 강공격 예고.
- 초기 브라우저 검증의 전체 load 대기와 모바일 안내 가림 실패를 테스트 준비 절차에서 해결하고 해당 항목을 재검증했다. 로컬 4188 검증 서버를 샌드박스 밖에서 실행했다.
- 종료 상태 즉시 통지, 치명타의 3배속 후속 스텝 차단, 최종 웨이브 적의 성 도달 후 잔류, 성 체력 유지·회복·강화·상한을 단위 테스트로 확인했다.
- 새 런타임 개발 치트는 추가하지 않았다. 기존 e2e 모드의 `window.__world`와 별도 시뮬레이션 스크립트만 사용했다.
