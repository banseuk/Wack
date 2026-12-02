import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  base: './',
  // Vercel Supabase 연동은 NEXT_PUBLIC_ 이름으로 환경변수를 넣는다.
  envPrefix: ['VITE_', 'NEXT_PUBLIC_'],
  cacheDir: mode === 'e2e' ? 'node_modules/.vite-e2e' : 'node_modules/.vite',
  server: {
    host: '127.0.0.1',
    port: mode === 'e2e' ? 4188 : 4187,
    strictPort: true,
    // Windows 드라이브를 WSL에서 편집할 때도 변경을 감지한다.
    watch: { usePolling: true, interval: 500 },
  },
  preview: { host: '127.0.0.1', port: 4189, strictPort: true },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
  },
}));
