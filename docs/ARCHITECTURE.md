# 아키텍처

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

UI 엠블럼(활·지팡이)은 `src/ui/pixelArt.ts`의 도트 맵 SVG로 생성하고, 화면 마크업은 `src/ui/interfaceMarkup.ts`에 둔다. 전장 궁수·마법사는 `src/game/scenes/sprites/`의 문자 도트 맵을 장면 시작 시 캔버스 텍스처로 한 번 변환해 이미지로 배치한다(`heroTextures.ts`). 성 계단식 성벽(`CastleArt.ts`)의 난간은 각 줄 궁수보다 앞 깊이에 그려 다리를 가린다. 몬스터 종(`src/data/monsters.ts`)은 기본 지상·공중 수치에 곱하는 배율과 등장 웨이브를 가지며 외형은 `MonsterArt.ts`에서 그린다. 속성별 투사체는 `ElementVisuals.ts`, 착탄·스킬 이펙트는 `BattleEffects.ts`/`effectShapes.ts`가 이벤트의 `element`로 구분한다. 궁수 편제 좌표는 `src/data/balance.ts`에서 결정하고 장면 렌더링과 개별 궁수 공격 판정이 공유한다. 화살은 발사 순간 속도 벡터가 고정되며, 이동 구간의 첫 충돌 대상은 전투 시스템에서 판정한다.

- `tests`: 핵심 규칙과 브라우저 흐름 검증.

## 데이터 흐름

전장 규칙은 정규화된 1~10 좌표를 사용하고 Phaser 장면만 960×480 픽셀로 변환한다. 궁수 10명 승급과 마법사 10명 합체는 서로 다른 데이터 상수를 사용한다.

버튼 입력 → `GameWorld`의 공개 메서드 → 규칙 시스템 → `GameState` 변경 → 구독 중인 UI 갱신. Phaser 장면은 상태를 읽고 그린다. 장면의 `update(delta)`만 게임 시간을 진행한다. X2 배속은 `GameWorld`가 한 프레임에 동일한 제한 시간 단계를 두 번 실행해 전투 규칙의 시간 간격을 유지한다. 일시정지 시 `GameWorld.update`가 즉시 반환한다.

몬스터는 고유 ID를 가지며 투사체는 해당 ID를 추적한다. 화염구는 마지막 착탄 좌표도 보존해 대상이 먼저 제거되어도 비행과 폭발을 마친다. 사망 판정과 보상 지급은 `combat.ts`에서 한 번 처리한다. 화면 객체를 저장 데이터로 사용하지 않는다.

전투 시스템은 상태에 순번이 있는 이벤트를 남긴다. 장면은 새 이벤트만 읽어 파티클·플로팅 텍스트·화면 흔들림을 만들고 사운드 엔진에 전달한다. 유닛 고용과 자동 도전 설정은 `GameWorld`의 공개 메서드를 통해서만 호출한다. 지형, 캐릭터 픽셀 드로잉, 효과는 장면 안에서도 파일별로 분리한다.

## 확장 방법

새 몬스터의 기본 수치는 데이터에 추가하고 공통 이동·피해 규칙을 재사용한다. 특수 행동이 필요하면 해당 시스템에 별도 처리 함수를 추가한다. 마법사는 유닛 상태와 스킬 데이터를 분리하고, 스킬 효과와 시각 연출을 나눈다. 저장 기능은 상태의 복구용 필드만 직렬화한다.

## 경계

현재 전투 규칙은 Phaser나 브라우저 API를 import하지 않는다. 따라서 향후 Chrome 확장 프로그램 패키징에도 핵심 로직 변경이 필요하지 않다. `vite.config.ts`의 상대 경로 빌드는 배포 위치가 바뀌어도 리소스 경로를 유지하기 위한 설정이다.

## 자동 성장과 속성 마법사

초기 상태는 `state/initialState.ts`에서 만들고 `GameWorld`는 시간 진행과 웨이브 전환을 담당한다. `systems/fusion.ts`는 실제 명단과 타이머를 합치고(궁수는 `GameWorld.promoteArchers` 호출 시에만), `systems/magic.ts`는 마법사별 자동 공격·스킬을 처리한다. 피해와 보상은 기존 전투 시스템을 공유한다. `data/units.ts`에 합체·속성·스킬·몬스터 깊이 배치 데이터를 둔다. UI·Phaser는 상태를 표시하며 전투 규칙을 실행하지 않는다. 궁수 승급 버튼과 궁수 카드 갱신은 `src/ui/archerControls.ts`가 담당한다.

최신 해금·승급·수호기사·4배 스폰 규칙과 임시 수치는 [게임 설계](GAME_DESIGN.md)의 2026-12-01 개정 항목을 따른다.

`systems/unlocks.ts`는 해금, `guardianGrowth.ts`는 기사 강화·회복, `spawning.ts`는 몬스터 생성, `waveLifecycle.ts`는 성공·실패 상태 전환을 담당한다. `state/guardianSave.ts`만 브라우저 저장 API를 사용한다. `GatehouseArt.ts`는 정적 성문 레이어를 성 레벨 변경 때만 다시 그린다.
