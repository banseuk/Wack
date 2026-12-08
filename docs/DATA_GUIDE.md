# 콘텐츠 데이터 지침

현재 규칙과 임시 수치는 [게임 설계](GAME_DESIGN.md)를 따른다.

## 값의 위치

| 조정할 값                                                                                                         | 위치                            |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| 공간 좌표·전장 구역                                                                                               | `src/data/field.ts`             |
| 궁수·마법사 기본 공격, 수호기사, 비용                                                                             | `src/data/balance.ts`           |
| 궁수 성벽 좌표 `RAMPART`, 성벽 슬롯 `companiesPerWall`·`ARCHER_WALL_SLOTS`, 공격속도 강화 수치                    | `src/data/balance.ts`           |
| 골드 하향 배율 `BALANCE.goldRewardMultiplier`                                                                     | `src/data/balance.ts`           |
| 넉백 면역 시간 `BALANCE.knockbackImmunityMs`(3000ms, 궁수·기사·석궁 공통)                                         | `src/data/balance.ts`           |
| 마법사 뽑기 `BALANCE.mage.purchaseCost`(5000)·`purchaseStep`(0), 강화 `upgradeCost`(2500)·`upgradeGrowth`(1.2)    | `src/data/balance.ts`           |
| 마법사 대상 캐시 간격 `BALANCE.mage.retargetMs`, 얼음 둔화 `frost.slowMs`                                         | `src/data/balance.ts`           |
| 웨이브 공중 비율·수량 계산                                                                                        | `src/data/balance.ts`           |
| 속성별 스킬 피해·범위·주기, 궁수 승급 인원, 몬스터 깊이 배치                                                      | `src/data/units.ts`             |
| 궁수 등급 `ARCHER_TIERS`(발사 수·관통·파워/공속 효율), 관통 감쇠·하한 `ARCHER_PIERCE`                             | `src/data/units.ts`             |
| 3차 궁수 `STORM_ARCHER`(합성 인원·비용, 연속 발사 간격, 최대 관통·감쇠율, 화살 속도·판정 반경, 조준 후보)         | `src/data/units.ts`             |
| 속성별 마법사 배치 `magePositions`, 조감도 대형 `MAGE_FORMATION`                                                  | `src/data/units.ts`             |
| 몬스터 종(고블린·오크 등) 배율·가중치·등장 웨이브. 이동 계층 ID는 `ground`, `air`                                 | `src/data/monsters.ts`          |
| 적 방어력·10웨이브 강화 단계(`MONSTER_GROWTH`)                                                                    | `src/data/monsters.ts`          |
| 성 도달 후 근접공격 주기·피해 배율(`monsterCastleAttack`)                                                         | `src/data/balance.ts`           |
| 몬스터 이미지 경로·표시 크기, 걷기 시트(`MONSTER_WALK_SHEETS`: 가로 1줄 정사각 프레임, 왼쪽 향함, 발은 하단 중앙) | `src/data/monsterAssets.ts`     |
| 늑대·트롤·보스 특수 행동 수치                                                                                     | `src/data/behaviors.ts`         |
| 엘리멘털 변신 세트·수치·하늘 좌표 (마법사 합체는 폐지)                                                            | `src/data/elemental.ts`         |
| 기사 성장 공식                                                                                                    | `src/data/progression.ts`       |
| 이펙트 상한 `EFFECT_LIMITS`                                                                                       | `src/game/scenes/EffectPool.ts` |

궁수 승급은 '궁수 레벨 강화' 버튼으로 ★1 10명을 소비해 추가 비용 없이 ★2 1명이 된다. ★3은 3차 합성(`STORM_ARCHER.fusionCount`명 + 공속 MAX + `fusionCost`)으로만 만든다. 뽑기 속성 목록은 균등 확률을 사용한다.

## 고정 조건

- 20웨이브 공중 비율 2%, 100웨이브 30%는 고정된 설계 조건이다. 100웨이브 이후에는 50%에 점근한다.
- 웨이브별 실제 공중 수량은 반올림하되 20웨이브부터 최소 한 마리다. 기본 상태는 현재 지상 몬스터만 생성한다.
- 데이터 값은 음수, 0 이하의 속도, 0~1 밖의 확률처럼 유효하지 않은 값이 되지 않게 검증한다.

## 변경 방법

1. 수치와 ID를 데이터에 추가한다.
2. 기존 시스템이 그 데이터를 읽도록 연결한다. 새 행동이 없으면 시스템에 종류별 분기를 추가하지 않는다.
3. 비용·비율·상한·경계 웨이브의 테스트를 수정한다. 규칙이 바뀌면 `tests/unit/determinism.test.ts` 스냅샷을 갱신한다.
4. 게임 설계 문서에 플레이 경험상 의미가 있는 변경을 기록한다.

마법 스킬을 추가할 때는 고유 ID, 속성, 등급, 레벨, 수치, 재사용 대기시간, 공격 가능한 대상, 구매·강화 비용을 별도 스키마로 정의한다.

## 150웨이브 캠페인

- `data/balance.ts`: 성 강화 비용(100G ×1.45), HP +120, 방어 +4, 기본 회복 1 HP/초, 단계당 회복 +0.15.
- `data/campaign.ts`: 최대 150, 일반 적 공격 성장, 후반 생성 간격·속도 상한·체력 성장률, 110 이후 중장갑 보스 HP/방어/속도/최종 배율. 110 이전 일반 보스의 체력·방어 배율은 `data/balance.ts`의 `boss` 항목.
- 보스 출현 주기는 기존 10웨이브를 유지한다. 자세한 공식과 실제 전투 시간은 [캠페인 검증 기록](decisions/2026-12-03-campaign-results.md)을 참고한다.
