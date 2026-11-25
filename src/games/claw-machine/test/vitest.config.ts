import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

const clawCoverageRoot = 'src/games/claw-machine/src';
const clawHarnessRoot = 'src/games/claw-machine/test';

const behaviorTests = `${clawHarnessRoot}/*.test.ts`;
const heapTest = `${clawHarnessRoot}/heap.test.ts`;

const declarationOnlyCoverageExcludes = [`${clawCoverageRoot}/**/*Types.ts`] as const;

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    setupFiles: ['./src/test/setup.ts'],
    clearMocks: true,
    projects: [
      {
        extends: true,
        test: {
          name: 'claw-node',
          environment: 'node',
          include: [heapTest],
        },
      },
      {
        extends: true,
        test: {
          name: 'claw-jsdom',
          environment: 'jsdom',
          setupFiles: ['./src/games/claw-machine/test/setup/hooks.ts'],
          include: [behaviorTests],
          exclude: [heapTest],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      enabled: false,
      reportOnFailure: true,
      include: [`${clawCoverageRoot}/**/*.ts`],
      exclude: [
        `${clawCoverageRoot}/**/*.{test,spec}.ts`,
        `${clawCoverageRoot}/**/*.d.ts`,
        ...declarationOnlyCoverageExcludes,
      ],
      thresholds: {
        statements: 80,
        lines: 80,
        functions: 80,
        branches: 75,
      },
    },
  },
});
