# 성 방어 프로젝트 작업 지침

브라우저 중세 판타지 성 방어 게임(TypeScript strict, Phaser 3, DOM UI)을 단계적으로 개발한다. 문서와 사용자 설명은 한국어로, 코드 식별자는 영어로 쓴다.

## 코드 지도

| 경로                      | 책임                                               | 진입점                                                                    |
| ------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------- |
| `src/app.ts`              | 월드·저장·UI·Phaser 조립                           | —                                                                         |
| `src/data`                | 유닛·몬스터·웨이브·비용·좌표 수치                  | `balance.ts`, `units.ts`, `monsters.ts`, `elemental.ts`, `progression.ts` |
| `src/game/core`           | 시간 진행·웨이브 전환·UI가 호출하는 공개 메서드    | `GameWorld.ts`                                                            |
| `src/game/systems`        | 전투·경제·해금 규칙 (Phaser·DOM import 금지)       | `combat.ts`, `economy.ts`, `magic.ts`, `waveLifecycle.ts`                 |
| `src/game/state`          | 상태 타입·초기값·저장 직렬화                       | `GameState.ts`, `progressSave.ts`, `progressCodec.ts`                     |
| `src/game/scenes`         | 상태를 읽어 그리기만 함                            | `BattleScene.ts`                                                          |
| `src/ui`                  | DOM 표시·입력. 반복 갱신 쓰기는 `domWrite.ts` 사용 | `GameInterface.ts`                                                        |
| `src/ranking`, `supabase` | 플레이어 랭킹                                      | `docs/RANKING.md`                                                         |
| `tests/unit`, `tests/e2e` | Vitest 규칙 테스트, Playwright 브라우저 테스트     | —                                                                         |

## 읽기 범위

- 심볼을 검색해 필요한 줄 범위만 읽는다. 이미 읽었고 바뀌지 않은 내용은 다시 읽지 않는다.
- 기본으로 읽지 않는다: `node_modules`, `.tools`, `dist`, `test-results`, `package-lock.json`, 스냅샷(`*.snap`, `*-snapshots/`), `docs/CHANGELOG.md`, `docs/decisions/`(이력·근거가 필요할 때만).
- 문서는 작업에 맞는 것만 연다: 규칙 `GAME_DESIGN`, 구조 `ARCHITECTURE`, 수치 위치 `DATA_GUIDE`, 화면 `UI_GUIDE`, 테스트 `TEST_GUIDE`, 성능 `BALANCE_PERFORMANCE`, 랭킹 `RANKING`, 일정 `ROADMAP`. 최초 파악이나 여러 시스템에 걸친 설계 변경일 때만 `README`와 설계·구조·일정 문서를 함께 읽는다.
- Git 상태·diff·이력은 요청이 있거나 원인·의도 확인에 필요할 때 관련 파일로 한정해 본다. 첨부 파일은 질문과 관련 있을 때만 읽는다.

## 작업 규칙

- 작업 전에 범위·영향 시스템·검증 방법을 한두 줄로 알린다. 기존 사용자 변경을 덮어쓰지 않는다.
- 사용자와 확정한 규칙을 우선한다. 미확정 규칙은 임의로 확정하지 않고 문서에 표시한다.
- 전투 규칙은 `src/game/systems`에만 둔다. 장면·UI는 상태를 읽고 `GameWorld` 공개 메서드로만 변경을 요청한다.
- 수치는 `src/data`에서 관리한다. 시간은 밀리초 경과량으로 다루고 FPS·`setTimeout`에 규칙을 의존시키지 않는다.
- 순환 참조, 중복 보상, 절대 경로 의존을 만들지 않는다. 요청과 무관한 리팩터링·추상화·기능·폴더는 추가하지 않는다.
- 파일이 250줄에 가까우면 책임을 검토하고, 300줄을 넘으면 분리하거나 보고에 이유를 적는다.
- 주요 설계 변경은 `docs/decisions/`에 근거를 기록하고 관련 문서를 갱신한다.
- 삭제·초기화·강제 병합·원격 업로드는 사용자 승인 없이 하지 않는다.

## 검증

- WSL에서는 저장소의 Linux Node를 쓴다: `export PATH=$PWD/.tools/node-v24.22.3-linux-x64/bin:$PATH` (PATH의 Windows npm은 실패한다).
- 수정 중에는 관련 테스트만 실행한다: `npx vitest run tests/unit/<파일>`, `npx playwright test tests/e2e/<파일>`.
- 완료 시 `npm run check`(build·test·lint·format:check)를 한 번 실행한다. 사용자 흐름·화면 변경은 해당 e2e를 실행한다. 통과 후 관련 변경이 없으면 반복하지 않는다. 성공은 요약만, 실패는 관련 로그만 본다.
- 규칙 변경에는 단위 테스트를 추가한다. 회귀 기준선(`determinism.test.ts`, `visual.spec.ts`)은 규칙·화면을 의도적으로 바꿨을 때만 갱신하고 보고에 적는다.
- 문서만 수정했다면 내용·링크·형식을 확인하고 코드 검증을 생략한 이유를 보고한다.

## 완료 보고

목적, 변경 파일과 줄 수, 주요 변경, 검증 결과, 기존 기능 영향, 미완료·결정 필요 항목, 다음 단계를 한국어로 짧게 보고한다. 실행 로그와 앞선 설명은 반복하지 않는다.
