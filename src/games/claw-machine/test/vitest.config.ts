import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

const clawCoverageRoot = 'src/games/claw-machine/src';
const clawHarnessRoot = 'src/games/claw-machine/test';

const nodeEnvironmentIncludes = [
  `${clawHarnessRoot}/config/**/*.{test,spec}.{ts,tsx}`,
  `${clawHarnessRoot}/mechanics/**/*.{test,spec}.{ts,tsx}`,
  `${clawHarnessRoot}/assets/ClawAssetKey.test.ts`,
  `${clawHarnessRoot}/scene/clawProjection.test.ts`,
  `${clawHarnessRoot}/scene/clawSceneTypes.test.ts`,
  `${clawHarnessRoot}/scene/mainSceneLayout.test.ts`,
  `${clawHarnessRoot}/scene/MainSceneTextures.test.ts`,
  `${clawCoverageRoot}/**/*.{test,spec}.{ts,tsx}`,
] as const;

const jsdomHarnessExcludes = [
  `${clawHarnessRoot}/config/**/*.{test,spec}.{ts,tsx}`,
  `${clawHarnessRoot}/mechanics/**/*.{test,spec}.{ts,tsx}`,
  `${clawHarnessRoot}/assets/ClawAssetKey.test.ts`,
  `${clawHarnessRoot}/scene/clawProjection.test.ts`,
  `${clawHarnessRoot}/scene/clawSceneTypes.test.ts`,
  `${clawHarnessRoot}/scene/mainSceneLayout.test.ts`,
  `${clawHarnessRoot}/scene/MainSceneTextures.test.ts`,
] as const;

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
          include: [...nodeEnvironmentIncludes],
        },
      },
      {
        extends: true,
        test: {
          name: 'claw-jsdom',
          environment: 'jsdom',
          setupFiles: ['./src/games/claw-machine/test/setup/hooks.ts'],
          include: [`${clawHarnessRoot}/**/*.{test,spec}.{ts,tsx}`],
          exclude: [...jsdomHarnessExcludes],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      enabled: false,
      reportOnFailure: true,
      include: [`${clawCoverageRoot}/**/*.ts`],
      exclude: [`${clawCoverageRoot}/**/*.{test,spec}.ts`, `${clawCoverageRoot}/**/*.d.ts`],
      thresholds: {
        statements: 80,
        lines: 80,
        functions: 80,
        branches: 75,
      },
    },
  },
});
