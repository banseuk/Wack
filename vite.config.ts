import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  server: { port: 4187, strictPort: true },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.ts'],
  },
});
