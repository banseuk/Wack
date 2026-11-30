# 001 초기 기술 구성

상태: 채택

TypeScript strict, Phaser 3.90, Vite, Vitest, Playwright, npm을 사용한다. Phaser 3는 요청한 엔진이고 2D 브라우저 게임에 적합하다. Phaser 4 전환은 실제 필요와 호환성 검증 후 별도 결정한다. 전투 규칙을 Phaser 밖에 두어 엔진과 브라우저 배포 방식에 대한 결합을 줄인다. UI는 초기 구현에서 DOM을 사용해 전투 화면과 조작 화면을 분리한다.

Node.js 24 LTS를 개발 기준으로 삼는다. 의존성은 잠금 파일로 고정하고 버전 갱신 시 빌드와 테스트를 다시 수행한다.
