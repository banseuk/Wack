# 콘텐츠 데이터 지침

공간 좌표와 전장 구역은 `src/data/field.ts`에서 관리한다. 궁수 승급은 10명 단위다. 마법사 합체는 폐지되었고 엘리멘털 변신 세트·수치·하늘 좌표는 `src/data/elemental.ts`에서 관리한다.

현재 밸런스 값은 `src/data/balance.ts`에 있다. 궁수·마법사 기본 공격·수호기사·비용은 이 파일에서 관리한다. 속성별 스킬의 피해·범위·주기, 궁수 승급 인원, 몬스터 깊이 배치는 `src/data/units.ts`에서 관리한다. 얼음 둔화 시간은 `balance.ts`의 `frost.slowMs`다. 몬스터 이동 계층은 `ground`, `air` ID를 사용하고, 종(고블린·오크 등)의 배율·가중치·등장 웨이브는 `src/data/monsters.ts`에서 관리한다. 궁수 성벽 좌표(`RAMPART`)와 공격속도 강화 수치는 `balance.ts`, 속성별 마법사 배치(`magePositions`)는 `units.ts`에 있다. 웨이브 공중 비율과 수량 계산도 이 파일에서 관리한다.

## 변경 방법

1. 수치와 ID를 데이터에 추가한다.
2. 기존 시스템이 그 데이터를 읽도록 연결한다. 새 행동이 없으면 시스템에 종류별 분기를 추가하지 않는다.
3. 비용·비율·상한·경계 웨이브의 테스트를 수정한다.
4. 게임 설계 문서에 플레이 경험상 의미가 있는 변경을 기록한다.

20웨이브 공중 비율 2%, 100웨이브 30%는 고정된 설계 조건이다. 100웨이브 이후에는 50%에 점근한다. 웨이브별 실제 공중 수량은 반올림하되 20웨이브부터 최소 한 마리다. 기본 상태는 현재 지상 몬스터만 생성한다. 데이터 값은 음수, 0 이하의 속도, 0~1 밖의 확률처럼 유효하지 않은 값이 되지 않게 검증한다.

마법 스킬을 추가할 때에는 고유 ID, 속성, 등급, 레벨, 수치, 재사용 대기시간, 공격 가능한 대상, 구매·강화 비용을 별도 스키마로 정의한다. 궁수는 '궁수 레벨 강화' 버튼으로 같은 등급 10명을 소비해 추가 비용 없이 상위 1명이 된다. 관통 감쇠율과 하한은 `units.ts`의 `ARCHER_PIERCE`, 성벽 슬롯 수(`companiesPerWall`, `ARCHER_WALL_SLOTS`)는 `balance.ts`에 있다. 궁수는 등급별 데이터(`ARCHER_TIERS`의 발사 수·관통·파워/공속 효율)를 사용한다. 골드 하향 배율은 `BALANCE.goldRewardMultiplier`, 마법사 뽑기 비용은 `BALANCE.mage.purchaseCost`(1000)·`purchaseStep`(500), 마법사 1회 강화 비용은 `upgradeCost`(2500)·`upgradeGrowth`(1.2), 조감도 대형은 `units.ts`의 `MAGE_FORMATION`, 대상 캐시 간격은 `BALANCE.mage.retargetMs`, 이펙트 상한은 `src/game/scenes/EffectPool.ts`의 `EFFECT_LIMITS`, 기사 성장 공식은 `src/data/progression.ts`에서 조정한다. 뽑기 속성 목록은 균등 확률을 사용한다.

최신 해금·승급·수호기사·4배 스폰 규칙과 임시 수치는 [게임 설계](GAME_DESIGN.md)의 2026-12-01 개정 항목을 따른다.
