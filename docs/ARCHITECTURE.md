# 아키텍처

## 플레이어 랭킹

`ranking/profile.ts`는 이름 검증, `ranking/service.ts`는 Supabase 인증·RPC·Realtime, `ui/ranking.ts`는 최초 등록과 표시·동기화를 맡는다. 최고 클리어 기록은 `waveLifecycle`에서 갱신하고 `progressCodec`에서 이전 저장과 호환해 보존한다. 서버 적용은 [랭킹 안내](RANKING.md)를 따른다.

## 현재 폴더 역할

- `src/data`: 수치와 웨이브 비율. 화면과 전투 코드에서 분리된 콘텐츠 설정.
- `src/data/field.ts`: 좌측 1부터 우측 10까지의 공간 그리드와 화면 좌표 변환.
- `src/game/state`: 게임 진행 상태를 표현하는 타입.
- `src/game/core`: 시스템을 연결하고 시간 흐름과 상태 전환을 관리.
- `src/game/systems`: 타겟 선정, 경제, 전투 규칙.
- `src/game/systems/economy.ts`: 단일·10회 구매/강화와 비용 검증.
- `src/game/scenes`: Phaser를 사용한 전투 화면 표시.
- `src/audio`: Web Audio API 합성 효과음과 음소거 상태.
- `src/ui`: DOM 기반 상태 표시와 버튼 입력.

화면 마크업은 `src/ui/interfaceMarkup.ts`에 둔다. 전장 궁수·마법사는 `src/game/scenes/sprites/`의 문자 도트 맵을 장면 시작 시 캔버스 텍스처로 한 번 변환해 이미지로 배치한다(`heroTextures.ts`). 성 계단식 성벽(`CastleArt.ts`)의 난간은 각 줄 궁수보다 앞 깊이에 그려 다리를 가린다. 몬스터 종(`src/data/monsters.ts`)은 기본 지상·공중 수치에 곱하는 배율과 등장 웨이브를 가지며 외형은 `MonsterArt.ts`에서 그린다. 속성별 투사체는 `ElementVisuals.ts`, 착탄·스킬 이펙트는 `BattleEffects.ts`/`effectShapes.ts`가 이벤트의 `element`로 구분한다. 궁수 편제 좌표는 `src/data/balance.ts`에서 결정하고 장면 렌더링과 개별 궁수 공격 판정이 공유한다. 화살은 발사 순간 속도 벡터가 고정되며, 이동 구간의 첫 충돌 대상은 전투 시스템에서 판정한다.

- `tests`: 핵심 규칙과 브라우저 흐름 검증.

## 데이터 흐름

전장 규칙은 정규화된 1~10 좌표를 사용하고 Phaser 장면만 960×480 픽셀로 변환한다. 궁수 10명 승급은 `FUSION.archerCount`, 엘리멘털 변신 세트와 수치는 `data/elemental.ts`를 사용한다.

버튼 입력 → `GameWorld`의 공개 메서드 → 규칙 시스템 → `GameState` 변경 → 구독 중인 UI 갱신. Phaser 장면은 상태를 읽고 그린다. 장면의 `update(delta)`만 게임 시간을 진행한다. 배속은 `GameWorld`가 한 프레임에 동일한 제한 시간 단계를 1·2·3번 실행해 전투 규칙의 시간 간격을 유지한다. 일시정지 시 `GameWorld.update`가 즉시 반환한다.

몬스터는 고유 ID를 가지며 투사체는 해당 ID를 추적한다. 화염구는 마지막 착탄 좌표도 보존해 대상이 먼저 제거되어도 비행과 폭발을 마친다. 사망 판정과 보상 지급은 `combat.ts`에서 한 번 처리한다. 화면 객체를 저장 데이터로 사용하지 않는다.

전투 시스템은 상태에 순번이 있는 이벤트를 남긴다. 장면은 새 이벤트만 읽어 파티클·플로팅 텍스트를 만들고 사운드 엔진에 전달한다. 일반 피격에는 화면 흔들림을 쓰지 않으며, 수호기사 강타와 보스 처치에만 짧고 약한 카메라 흔들림을 허용한다. 유닛 고용과 자동 도전 설정은 `GameWorld`의 공개 메서드를 통해서만 호출한다. 지형, 캐릭터 픽셀 드로잉, 효과는 장면 안에서도 파일별로 분리한다.

## 확장 방법

새 몬스터의 기본 수치는 데이터에 추가하고 공통 이동·피해 규칙을 재사용한다. 특수 행동이 필요하면 해당 시스템에 별도 처리 함수를 추가한다. 마법사는 유닛 상태와 스킬 데이터를 분리하고, 스킬 효과와 시각 연출을 나눈다. 저장 기능은 상태의 복구용 필드만 직렬화한다.

## 경계

현재 전투 규칙은 Phaser나 브라우저 API를 import하지 않는다. 따라서 향후 Chrome 확장 프로그램 패키징에도 핵심 로직 변경이 필요하지 않다. `vite.config.ts`의 상대 경로 빌드는 배포 위치가 바뀌어도 리소스 경로를 유지하기 위한 설정이다.

## 자동 성장과 속성 마법사

초기 상태는 `state/initialState.ts`에서 만들고 `GameWorld`는 시간 진행과 웨이브 전환을 담당한다. `systems/fusion.ts`는 궁수 승급(`GameWorld.promoteArchers` 호출 시에만), `systems/elementalFusion.ts`는 일반 5종·조합 4종 세트 판정과 수동 변신, `systems/magic.ts`는 일반 마법사 평타·자동 스킬, `systems/elementalMagic.ts`는 어둠 구체·블랙홀을 처리한다. 피해와 보상은 기존 전투 시스템을 공유한다. `data/units.ts`에 합체·속성·스킬·몬스터 깊이 배치 데이터를 둔다. UI·Phaser는 상태를 표시하며 전투 규칙을 실행하지 않는다. 궁수 아이콘 버튼 4개와 궁수 카드 갱신은 `src/ui/archerControls.ts`, 마법사 버튼·변신 버튼·카드는 `src/ui/mageControls.ts`가 담당한다. 아이콘 도트 맵은 `src/ui/actionIcons.ts`.

현재 규칙과 임시 수치는 [게임 설계](GAME_DESIGN.md)를 따른다. 엘리멘털 기본공격은 `elementalMagic.ts`가 최대 10명 대상에 즉시 피해를 적용하고 연쇄 점 목록 이벤트만 남긴다. 보스 마지막 처치는 `combat.ts`의 공통 사망 분기에서 보상 중복을 막고 런타임 연출 상태를 시작한다.

`systems/unlocks.ts`는 해금, `guardianGrowth.ts`는 기사 강화·회복, `spawning.ts`는 몬스터 생성, `waveLifecycle.ts`는 성공·실패 상태 전환을 담당한다. `state/progressSave.ts`가 전체 저장·백업·탭 충돌을 처리하고 `state/progressCodec.ts`가 순수 검증·직렬화를 담당한다. `state/guardianSave.ts`는 이전 기사 저장의 변환을 위해 유지한다. `GatehouseArt.ts`는 정적 성문 레이어를 성 레벨 변경 때만 다시 그린다.

## 성능 구조

- 대상 탐색: 일반 마법사 무리와 엘리멘털 무리는 각각 상태의 `TargetCache`(`mageTarget`, `elementalTarget`)를 공유한다. 대상이 유효하면 게임 시간 200ms(`BALANCE.mage.retargetMs`)마다 한 번만 전수 탐색하고, 대상이 죽거나 사거리를 벗어나면 즉시 다시 찾는다(`systems/targetCache.ts`). 마법사 수 × 몬스터 수 탐색이 프레임당 1회로 줄었다.
- 투사체 풀: `systems/projectilePool.ts`가 소멸한 화살·속성 구체 객체를 상태 밖에 보관했다가 선택 필드를 초기화해 재사용한다.
- 이펙트 풀: `scenes/EffectPool.ts`(Phaser 미의존)의 `PooledList`가 파티클 600·고리 80·번개 12개 상한으로 객체를 재사용하고, `ImpactBudget`이 프레임당 착탄·스킬 이펙트 12개, 같은 종류 24px 이내 중복을 합친다. 사용률 70% 초과 시 새 이펙트 파티클을 절반으로 줄인다.
- 떠오르는 숫자: `scenes/FloatingLabels.ts`가 Phaser Text 40개를 재사용하고, 같은 프레임의 가까운 피해 숫자를 합친다.
- 그리기: 마법사 발밑 그림자·지팡이 빛을 장면 시작 시 텍스처로 만들어 이미지로 배치한다(매 프레임 타원 분할 연산 제거). 블랙홀 소용돌이는 사각 도트로 그린다.
- 효과음: 같은 종류 40ms 간격, 동시 16음 상한.
- 측정상 렌더 비용 대부분은 투사체 원의 Phaser earcut 분할이다. 외형을 바꾸지 않는 범위에서 검토한 방안과 기각 이유는 [밸런스·성능 검증](BALANCE_PERFORMANCE.md#렌더링-비용-분석-2026-12-02)에 있다.

## UI 테마

현재 DOM UI는 `fortress-theme.css`, `fortress-actions.css`, `fortress-layout.css`, `fortress-responsive.css`로 색상·버튼·카드·반응형을 분리한다. `actionIcons.ts`가 SVG 선형 아이콘과 수비대 엠블럼을 공급한다. 이전 도트 UI 스타일(`pixel-ui.css`, `pixel-party.css`)과 도트 엠블럼(`pixelArt.ts`)은 2026-12-02에 삭제했으며 전장 텍스처 생성은 유지한다. 도움말은 기본 HTML details/summary로 구현하여 전투 상태와 분리한다.

전장 배경은 `scenes/Landscape.ts`가 전담한다. 잿빛 하늘·화산 능선·용암빛 지평선·감시하는 불꽃 눈·재 평원을 Phaser Graphics의 정수 좌표 도형으로 그리며, 좌측 성은 별도 Graphics 레이어로 유지한다. 시간 값은 연기·불씨·눈의 밝기 애니메이션에만 사용한다.
`landscapeChapter(wave)`가 10웨이브 단위 장을 선택하고, 장면은 진행 중 웨이브 또는 다음 도전 웨이브를 전달한다. 장면별 배경은 게임 로직과 분리되어 있다.

## 진행 저장·전투 정보·특수 행동

- `progressCodec`는 복구용 필드만 직렬화하고 유한 수·명단/누적 인원 일치·스키마 버전을 검증한다. 전투 객체와 브라우저 참조는 제외한다.
- `progressSave`는 원본/직전 정상 백업/기사 저장 순으로 읽는다. 미래 버전과 양쪽 손상은 덮어쓰지 않는다. UI는 별도 `saveStatus`로 실패를 지속 표시한다.
- `battleReport`는 처치·실제 피해·성 도달·획득 골드를 집계한다. 웨이브 종료 시 남은 체력으로 결과를 확정하고 자동 도전 시 직전 결과를 유지한다.
- `previews`는 기존 데이터/공식을 읽어 강화·웨이브 정보를 제공한다. `ui/battleInfo.ts`는 표시만 담당한다.
- `monsterCombat`는 이동·기사 차단·성 도달, `monsterBehaviors`는 늑대/트롤/보스 행동을 맡는다. 수치는 `data/behaviors.ts`에 있다.
- DOM 구독자는 `subscribe(listener, 100)`으로 실제 시간 100ms마다 갱신하며 구매·설정 조작 알림은 즉시 전달한다. 기본 구독과 전투 갱신 주기는 유지한다. 마법사 목록은 5속성별 인원과 가장 빠른 다음 스킬로 요약한다. 반복 갱신되는 버튼 문구·`disabled`·`title`·`aria-pressed`는 `ui/domWrite.ts`로 결과가 같으면 쓰지 않는다.
- `scripts/analyze.mjs`는 Vite 모듈 로더로 실제 GameWorld를 불러와 고정 시드·구매 정책을 측정한다. 렌더링 성능은 별도 Playwright 시나리오로 측정한다.

## 캠페인 종료와 회복

`systems/castle.ts`가 성 회복과 종료 상태 판정을 담당한다. `waveSpawner.ts`는 생성 타이머를 소유하며 `GameWorld`는 종료 후 시간 진행과 조작을 차단한다. `data/campaign.ts`는 최대 웨이브·후반 일반 적·중장갑 보스 성장 수치를 관리한다. `ui/gameResult.ts`는 결과 표시와 저장 중단·현재 진행 삭제·문서 재시작을 연결한다. 페이지 재로드로 이전 Phaser, 구독, 타이머를 모두 폐기한다.
