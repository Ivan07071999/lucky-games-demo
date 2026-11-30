import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

const egyptHarnessRoot = 'src/games/egypt-slot/test';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    setupFiles: ['./src/test/setup.ts'],
    clearMocks: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'egypt-slot',
          environment: 'jsdom',
          setupFiles: [`./${egyptHarnessRoot}/setup/hooks.ts`],
          include: [`${egyptHarnessRoot}/*.test.ts`],
        },
      },
    ],
  },
});
