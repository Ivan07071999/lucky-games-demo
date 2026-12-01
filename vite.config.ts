import { setDefaultResultOrder } from 'node:dns';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { configDefaults, defineConfig } from 'vitest/config';

// https://vite.dev/config/
setDefaultResultOrder('ipv4first');

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: 'localhost',
    port: 5400,
    proxy: {
      '/api/slot': { target: 'http://127.0.0.1:3001', ws: true },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    exclude: [
      ...configDefaults.exclude,
      'src/games/claw-machine/e2e/**',
      'src/games/egypt-slot/e2e/**',
      'src/react/e2e/**',
    ],
    clearMocks: true,
  },
});
