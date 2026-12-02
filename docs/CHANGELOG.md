# 변경 내역

## 2026-12-02 외형 무변경 성능 정리·지침 축소

- 화면 갱신에서 같은 값을 다시 쓰던 버튼 문구·속성 쓰기를 생략해 DOM 변경 기록을 약 68%, 스타일·레이아웃 시간을 약 12% 줄였다. 화면·조작·규칙은 바뀌지 않는다.
- 회귀 기준선(상태 해시 스냅샷, 전장 픽셀 비교, DOM 헬퍼 검증)과 `npm run check`를 추가했다. 성능 측정에 스크립트·스타일·레이아웃 시간을 기록한다.
- 쓰지 않던 도트 UI 스타일·엠블럼 파일과 호출되지 않던 기사 저장 연결 함수를 삭제했다.
- `AGENTS.md`를 코드 지도·읽기 범위·검증 중심으로 재구성하고 문서 중복을 줄였다. 근거는 [결정 기록](decisions/2026-12-02-zero-change-performance.md).

## 2026-12-02 플레이어 이름·최고 웨이브 랭킹

- 최초 공개 이름 등록, 상단 내 순위·최고 기록과 펼침 랭킹 목록을 추가했다.
- 최고 클리어 기록을 강등과 분리해 저장하며 기존 저장은 현재 클리어 기록으로 이전한다.
- Supabase 익명 인증·인증 ID 기반 기록 제출·Realtime 구독·연결 실패 재시도를 추가했다. SQL과 환경변수 예제를 제공하며 원격 서버 적용은 미실시다.
- 동점 공동 순위·동명이인 허용 등 임시 정책과 검증 한계는 [랭킹 안내](RANKING.md) 참조.

## 2026-12-02 웹 화면 투명도 조절

- 게임 화면 전체에 즉시 적용되는 투명도 슬라이더와 백분율 표시를 추가했다. 조절 바는 선명하게 유지한다.
- 기본 0%, 최대 80%를 임시 UI 범위로 적용하고 별도 로컬 설정으로 저장한다. 키보드 조절, 잘못된 저장값 복구, 저장 차단 환경을 처리한다.
- 가로 모바일 전장 높이에 조절 바 높이를 반영했다. 전투 규칙과 진행 저장 형식은 변경하지 않았다.
- 브라우저 창 자체를 투명하게 하는 기능은 아니다.

## 2026-12-01 엘리멘털 마법사·성능 최적화·궁수 아이콘 UI

- 목적: 마법사 대량 배치 시 프레임 저하를 줄이고, 마법사 성장을 5속성 세트 변신으로 바꾸고, 궁수 버튼을 아이콘으로 정리했다.
- 구현: 화면 흔들림·처치 문구 제거. 대상 캐시·투사체 풀·이펙트 풀/예산·숫자 Text 풀·효과음 상한·그림자 텍스처화. 마법사 비용 `1000 + 500N`. 10명 합체를 폐지하고 엘리멘털 변신(하늘 배치, 어둠 구체, 블랙홀 초당 50% 도트)을 추가했다. 궁수 아이콘 버튼 4개를 만들고 10뽑기·10강화 버튼은 삭제했다. 마법사 1회 강화 버튼(2500G부터 ×1.2)을 유지하고, 마법사를 속성별 조감도 블록 대형(3열 × 5줄)으로 배치한다.
- 검증: 빌드·lint·format:check·단위·브라우저 테스트. 마법사 200명 부하에서 39 → 60 FPS(헤드리스).
- 미확정: [결정 기록](decisions/2026-12-01-elemental-mage-and-performance.md) 참조.

## 2026-12-01 궁수 수동 승급·관통 감쇠·궁수 인원 무제한

- 목적: 궁수 승급 시점을 플레이어가 정하게 하고, 강화궁수 관통 화살의 피해가 대상마다 줄도록 하며, 궁수를 승급 없이 제한 없이 늘릴 수 있게 했다.
- 구현: 궁수 자동 합체를 제거하고 무료 `궁수 레벨 강화` 버튼을 추가했다(1회에 가장 낮은 승급 가능 등급의 최근 10명 → 상위 1명, 가장 앞 소모 슬롯에 배치). 관통 피해는 `max(1, 첫 피해 × 0.5^순번)`. 궁수 인원 상한은 없고 성벽 슬롯 100개를 순환하며 전장에는 100명까지 그린다. 궁수 카드는 등급별 묶음 표시로 바꿨다.
- 검증: 빌드·lint·format:check 통과, 단위 테스트 81개, 브라우저 테스트 10개 통과. 궁수 191명 상태의 전장·버튼 바 스크린샷 확인.
- 미확정: [결정 기록](decisions/2026-12-01-manual-archer-promotion.md) 참조.

## 2026-12-01 경제 하향·강화궁수 관통·기사 스탯 개정

- 목적: 초반 골드 과다로 웨이브를 압살하는 현상을 줄이고, 마법사·강화궁수·수호기사의 역할을 사양 수치에 맞췄다.
- 구현: 처치·완료 골드 ×0.55, 처치 골드 증가율 4%. 마법사 뽑기 450G·누적 ×1.08, 평타 6·0.65회/초, 스킬 +20%/레벨, 승급 2.0배와 1.25배 외형·오라. 강화궁수 화살 4명 관통, 파워 1.5배·공속 1.4배 효율. 기사 1,200 HP·비율 회복(0.5초 틱)·`100/(100+방어력)` 경감·공격 혼합 성장·Lv.30/50 상한, 저장 버전 2와 버전 1 이전.
- 검증: 빌드·lint·format:check 통과, 단위 테스트 76개, 브라우저 테스트 9개 통과.
- 미확정: [결정 기록](decisions/2026-12-01-economy-and-unit-stats.md)의 임시값 목록 참조.

## 2026-12-01 웨이브 해금·수호기사·마법사 개정 완료 보고

- 목적: 웨이브 진행에 따른 유닛 해금, 마법사 성장 중심 개편과 기사 영구 1회 소환을 구현했다.
- 구현: 마법사 6웨이브 해금·같은 속성/등급 10명 승급·스킬 평타·초기 피해 너프·스킬 피해/범위/얼음 지속 강화. 기사 10웨이브 해금·전장 20% 사거리·회복/공격/방어 강화·소환 이력 저장. 사망 시 해당 웨이브에서 퇴장하고 성공·실패 종료 후 최대 체력으로 부활한다.
- 기존 기능 영향: 기존 초기 마법사/기사 배치와 기사 재고용을 제거했다. 궁수 10명 승급·다중 줄·조감도 깊이·자동 도전·X2는 유지했다. 성벽을 궁수 편제 뒤에 정렬하고 참고 이미지 기반 석조 쌍탑 성문을 추가했다. 웨이브 총량에 4배 계수를 적용하고 스폰 간격 1/4·생존 상한 96으로 조정했다.
- 검증: strict 빌드 통과, 단위 테스트 68개 통과, 브라우저 테스트 9개 통과, lint·format:check 통과. 데스크톱·세로/가로 모바일, 해금 5/6/9/10, 기사 저장 복구·부활, 강화 마법사 시각 표시 확인. 샌드박스 포트 제한은 승인받아 실행했고, 첫 브라우저 실행의 탐색 중단은 최종 재실행에서 재현되지 않았다.
- 제한: 전체 진행 저장은 미구현이며 기사 이력·체력·강화만 저장한다. 재접속하면 웨이브는 초기화되고 보유 기사는 유지된다. 자동사냥 중 사망은 회복 틱에 복귀한다(임시). 장시간/저사양 성능 측정은 미실시했으며 동시 스폰 상한은 성능 보장이 아니다. 빌드에는 Phaser 포함 번들 500KB 초과 경고가 남는다.
- 결정 필요/다음 단계: 기사 회복 1초·강화 최대 10, 마법사 3.2배·범위/둔화 상한, 스폰 상한의 실플레이 밸런스를 확정한 뒤 전체 진행 저장을 확장한다. 동일 속성/등급 승급과 웨이브 종료 부활은 사용자 확정 사항이다.
- 변경 관리: 기존 미커밋 변경을 보존했다. 의존성·package-lock.json은 변경하지 않았다. 아래 목록은 이번 작업에서 생성 또는 수정한 파일이며 기존 변경만 있는 파일은 제외했다. 모든 소스 파일은 300줄 이하다.

### 파일별 최종 줄 수

| 파일                                                                                                        | 작업 | 줄 수 |
| ----------------------------------------------------------------------------------------------------------- | ---- | ----- |
| [docs/CHANGELOG.md](CHANGELOG.md)                                                                           | 수정 | 104   |
| [README.md](../README.md)                                                                                   | 수정 | 46    |
| [docs/ARCHITECTURE.md](ARCHITECTURE.md)                                                                     | 수정 | 43    |
| [docs/DATA_GUIDE.md](DATA_GUIDE.md)                                                                         | 수정 | 18    |
| [docs/GAME_DESIGN.md](GAME_DESIGN.md)                                                                       | 수정 | 65    |
| [docs/ROADMAP.md](ROADMAP.md)                                                                               | 수정 | 23    |
| [docs/UI_GUIDE.md](UI_GUIDE.md)                                                                             | 수정 | 19    |
| [docs/decisions/2026-12-01-wave-unlocks-and-guardian.md](decisions/2026-12-01-wave-unlocks-and-guardian.md) | 신설 | 5     |
| [src/app.ts](../src/app.ts)                                                                                 | 수정 | 39    |
| [src/data/balance.ts](../src/data/balance.ts)                                                               | 수정 | 171   |
| [src/data/units.ts](../src/data/units.ts)                                                                   | 수정 | 84    |
| [src/data/progression.ts](../src/data/progression.ts)                                                       | 신설 | 21    |
| [src/game/core/GameWorld.ts](../src/game/core/GameWorld.ts)                                                 | 수정 | 289   |
| [src/game/scenes/BattleScene.ts](../src/game/scenes/BattleScene.ts)                                         | 수정 | 182   |
| [src/game/scenes/CastleArt.ts](../src/game/scenes/CastleArt.ts)                                             | 수정 | 82    |
| [src/game/scenes/GatehouseArt.ts](../src/game/scenes/GatehouseArt.ts)                                       | 신설 | 63    |
| [src/game/state/GameState.ts](../src/game/state/GameState.ts)                                               | 수정 | 107   |
| [src/game/state/initialState.ts](../src/game/state/initialState.ts)                                         | 수정 | 49    |
| [src/game/state/guardianSave.ts](../src/game/state/guardianSave.ts)                                         | 신설 | 89    |
| [src/game/systems/combat.ts](../src/game/systems/combat.ts)                                                 | 수정 | 206   |
| [src/game/systems/economy.ts](../src/game/systems/economy.ts)                                               | 수정 | 215   |
| [src/game/systems/fusion.ts](../src/game/systems/fusion.ts)                                                 | 수정 | 45    |
| [src/game/systems/magic.ts](../src/game/systems/magic.ts)                                                   | 수정 | 78    |
| [src/game/systems/guardianGrowth.ts](../src/game/systems/guardianGrowth.ts)                                 | 신설 | 44    |
| [src/game/systems/spawning.ts](../src/game/systems/spawning.ts)                                             | 신설 | 46    |
| [src/game/systems/unlocks.ts](../src/game/systems/unlocks.ts)                                               | 신설 | 8     |
| [src/game/systems/waveLifecycle.ts](../src/game/systems/waveLifecycle.ts)                                   | 신설 | 39    |
| [src/ui/GameInterface.ts](../src/ui/GameInterface.ts)                                                       | 수정 | 264   |
| [src/ui/interfaceMarkup.ts](../src/ui/interfaceMarkup.ts)                                                   | 수정 | 38    |
| [src/ui/guardianControls.ts](../src/ui/guardianControls.ts)                                                 | 신설 | 41    |
| [tests/unit/game.test.ts](../tests/unit/game.test.ts)                                                       | 수정 | 295   |
| [tests/unit/progression.test.ts](../tests/unit/progression.test.ts)                                         | 수정 | 210   |
| [tests/unit/timeScale.test.ts](../tests/unit/timeScale.test.ts)                                             | 수정 | 69    |
| [tests/unit/batchActions.test.ts](../tests/unit/batchActions.test.ts)                                       | 수정 | 46    |
| [tests/unit/unlocks.test.ts](../tests/unit/unlocks.test.ts)                                                 | 신설 | 210   |
| [tests/e2e/game.spec.ts](../tests/e2e/game.spec.ts)                                                         | 수정 | 111   |
| [tests/e2e/guardian.spec.ts](../tests/e2e/guardian.spec.ts)                                                 | 신설 | 62    |

## 0.3.0 — 2026-11-30

- UI 캐릭터 초상화 제거: 궁수 카드는 활, 마법사 카드는 지팡이 도트 엠블럼만 표시
- 궁수 강화를 파워·공격속도 두 갈래로 분리
- 마법사 구매를 '랜덤 마법사 뽑기'로 변경
- 성을 화면 왼쪽 끝으로 옮기고 궁수는 계단식 성벽 위, 마법사·수호기사는 성 밖에 배치
- 마법사를 속성별 열로 모아 배치
- 속성별 투사체(화염구·물방울·전격·바위·얼음 조각)와 착탄·스킬 이펙트 분리
- 궁수·마법사 전장 스프라이트를 얼굴이 보이는 도트 맵 텍스처로 교체, 물 마법사는 여성 캐릭터
- 웨이브 진행에 따라 오크·늑대·트롤·해골 기사·화염 악마·와이번 등장, 처치·웨이브 보상 증가
- 성 체력·골드·웨이브를 전장 안 소형 HUD로 이동, 뽑기·강화 버튼을 전장 아래 버튼 바로 이동
- 가로 휴대폰 화면에서 전장을 화면에 맞추고 버튼 바를 하단에 고정

## 0.2.3 — 2026-11-30

- 화염구 대상이 먼저 죽어도 마지막 착탄점까지 비행한 뒤 광역 피해를 주도록 수정
- X2 배속의 실제 몬스터 이동량 회귀 검증과 현재 배율 표시 추가

## 0.2.2 — 2026-11-30

- 개발 서버와 브라우저 E2E 검증 주소를 4187 포트로 통일
- 초기 화면에서 일시정지 버튼이 없고 X2 배속 버튼이 표시되는지 회귀 검증 추가

## 0.2.1 — 2026-11-30

- 개발·디버그 주소를 4187 포트로 통일해 5173 포트의 다른 서버와 구분
- 궁수 활 중앙과 화살 생성 좌표를 일치시키고 활의 형태를 보강
- 새 UI 초상화와 영웅 카드가 실제 브라우저에 표시되는지 검증 추가

## 0.2.0 — 2026-11-30

- 화염 마법사 광역 공격, 수호기사 저지·넉백·재고용, 수동 빙결 폭풍 추가
- 다층 전장·유닛 픽셀 드로잉·파티클·플로팅 텍스트·화면 흔들림 추가
- 합성 효과음과 음소거, 웨이브 진행도·스킬 쿨타임 HUD 추가
- 성 강화와 3칸 마법사 영웅 배치, 성키우기 중심 성장 흐름 반영

## 0.1.0 — 2026-11-30

- 프로젝트 기본 설정과 개발 문서 작성
- 기본 자동 사냥, 웨이브, 성 체력과 실패·강등 흐름 추가
- 궁수 집단 자동 공격, 증원, 공격력 강화와 공격 구역 설정 추가
- 공중 몬스터 출현 비율 규칙과 임시 픽셀아트 화면 추가

## 2026-11-30 자동 성장과 속성 전투

- 연속 웨이브 자동 도전·실패 시 자동 사냥 복귀, 전투 중 강화 유지
- 궁수·동일 속성 마법사 5명 자동 합체와 등급 강조
- 물·불·전기·땅·얼음 뽑기, 개별 자동 스킬과 얼음 전용 빙결 폭풍
- 상단 소형 자원 HUD와 깊이별 몬스터 겹침 배치
- 합체 배율·속성 조건·뽑기·스킬 밸런스는 임시값으로 문서화

## 2026-12-01 황혼의 요새 UI

- 잉크색·황동색 패널, SVG 장비 아이콘, 기능명이 있는 궁수 버튼 적용.
- 수비대 3종 카드와 펼침 도움말, 모바일·키보드·동작 감소 설정 대응.
- 전투 수치·저장·전장 스프라이트는 유지. 반실사 아트 전체 전환은 후속 작업.

## 2026-12-01 화산 황무지 전장

- 푸른 산·초원 배경을 잿빛 화산 황무지 픽셀아트로 교체했다.
- 원경 화산 위에 독자적인 계단형 불꽃 눈, 연기, 용암빛 지평선과 갈라진 재 평원을 추가했다.
- 10웨이브마다 태초 마을 → 암흑 화산 → 바다 → 구름 위 → 우주로 배경 장면을 전환하고 51웨이브부터 순환한다.

## 2026-12-01 진행 저장·전투 정보·특수 행동

- 전체 진행 자동 저장, 직전 정상 백업 복구, 기존 기사 저장 이전, 다른 탭 변경 감지를 추가했다.
- 전투 중 재접속은 같은 웨이브 재도전 대기로 복구한다(임시 정책).
- 웨이브 예고·다음 강화 미리보기·최근 전투 결과 패널을 추가했다.
- 늑대 돌진·트롤 회복·보스 강공격 예고를 추가했다(임시 수치, `data/behaviors.ts`).
- 배속을 1·2·3배 순환으로 바꾸고, DOM 갱신을 100ms 간격으로 묶었다.
- `npm run analyze`와 선택 실행 성능 e2e를 추가하고 [밸런스·성능 검증](BALANCE_PERFORMANCE.md)에 결과를 기록했다.
- `GAME_DESIGN.md`를 현재 규칙만 담도록 정리하고 이전 본문은 [개정 이력](decisions/2026-12-01-rule-history.md)으로 옮겼다.

## 2026-12-02 작업 검증 및 파일 목록

- 검증: build·lint·format:check 통과. 단위 테스트 124개·브라우저 테스트 18개 통과. 선택 실행 성능 테스트 1개 제외. 데스크톱·세로/가로 모바일 배치 확인.
- 기존 영향: 전투 수치 유지, 최고 기록 저장 추가(기존 저장 호환), 최초 이름 등록창 추가. Supabase 의존성 추가.
- 제한: Phaser 포함 번들 500KB 경고 유지. 실제 Supabase SQL·RLS·사용자 간 실시간 갱신은 서버 연결 후 검증 필요.
- 다음 단계: 서버 프로젝트 연결, 두 브라우저 갱신 검증, 임시 순위 정책 확정.
- 아래는 이번 생성·수정 파일의 최종 줄 수다. 잠금 파일은 자동 생성 파일이다.

| 파일                                                                                  | 줄 수 |
| ------------------------------------------------------------------------------------- | ----- |
| [.env.example](../.env.example)                                                       | 2     |
| [.gitignore](../.gitignore)                                                           | 10    |
| [README.md](../README.md)                                                             | 50    |
| [docs/ARCHITECTURE.md](ARCHITECTURE.md)                                               | 73    |
| [docs/CHANGELOG.md](CHANGELOG.md)                                                     | 200   |
| [docs/GAME_DESIGN.md](GAME_DESIGN.md)                                                 | 82    |
| [docs/RANKING.md](RANKING.md)                                                         | 29    |
| [docs/ROADMAP.md](ROADMAP.md)                                                         | 24    |
| [docs/UI_GUIDE.md](UI_GUIDE.md)                                                       | 45    |
| [docs/decisions/2026-12-02-player-ranking.md](decisions/2026-12-02-player-ranking.md) | 7     |
| [package-lock.json](../package-lock.json)                                             | 2816  |
| [package.json](../package.json)                                                       | 38    |
| [playwright.config.ts](../playwright.config.ts)                                       | 23    |
| [src/game/state/GameState.ts](../src/game/state/GameState.ts)                         | 173   |
| [src/game/state/initialState.ts](../src/game/state/initialState.ts)                   | 59    |
| [src/game/state/progressCodec.ts](../src/game/state/progressCodec.ts)                 | 170   |
| [src/game/systems/waveLifecycle.ts](../src/game/systems/waveLifecycle.ts)             | 45    |
| [src/ranking/profile.ts](../src/ranking/profile.ts)                                   | 18    |
| [src/ranking/service.ts](../src/ranking/service.ts)                                   | 52    |
| [src/ui/GameInterface.ts](../src/ui/GameInterface.ts)                                 | 168   |
| [src/ui/opacity-control.css](../src/ui/opacity-control.css)                           | 44    |
| [src/ui/opacityControl.ts](../src/ui/opacityControl.ts)                               | 38    |
| [src/ui/ranking.css](../src/ui/ranking.css)                                           | 63    |
| [src/ui/ranking.ts](../src/ui/ranking.ts)                                             | 143   |
| [supabase/ranking.sql](../supabase/ranking.sql)                                       | 55    |
| [tests/e2e/opacity.spec.ts](../tests/e2e/opacity.spec.ts)                             | 34    |
| [tests/e2e/ranking.spec.ts](../tests/e2e/ranking.spec.ts)                             | 17    |
| [tests/unit/ranking.test.ts](../tests/unit/ranking.test.ts)                           | 37    |
