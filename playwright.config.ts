import { defineConfig } from '@playwright/test';

// 개발 서버의 오래된 모듈 캐시를 재사용하지 않도록 검증 서버를 분리한다.
export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL: 'http://127.0.0.1:4188',
    storageState: {
      cookies: [],
      origins: [
        {
          origin: 'http://127.0.0.1:4188',
          localStorage: [{ name: 'castle-defense.player-name', value: '테스트 수호자' }],
        },
      ],
    },
  },
  webServer: {
    command: 'npm run dev:e2e',
    url: 'http://127.0.0.1:4188',
    reuseExistingServer: false,
  },
});
