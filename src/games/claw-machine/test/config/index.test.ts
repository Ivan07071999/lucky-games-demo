import { describe, expect, it } from 'vitest';

import * as config from '../../src/config';

describe('config barrel exports', () => {
  it('re-exports gameplay constants, layout, geometry helpers, and types', () => {
    expect(config.CLAW_MACHINE_CONFIG.gameplay.initialToys).toBe(config.TOY_LAYOUT);
    expect(config.clamp(3, 0, 10)).toBe(3);
    expect(config.distanceSquared({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(25);
    expect(
      config.circlesOverlap(
        { center: { x: 0, y: 0 }, radius: 1 },
        { center: { x: 0, y: 0 }, radius: 1 },
      ),
    ).toBe(true);
    expect(config.rectCenter({ x: 0, y: 0, width: 4, height: 2 })).toEqual({ x: 2, y: 1 });
    expect(
      config.clampToPlayArea({ x: -1, y: 0 }, config.CLAW_MACHINE_CONFIG.gameplay.playArea),
    ).toEqual({
      x: 0,
      y: 0,
    });
  });
});
