import { describe, expect, it } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../src/config/gameConfig';
import { clampToPlayArea } from '../../src/config/coordinates';

describe('clampToPlayArea', () => {
  const playArea = CLAW_MACHINE_CONFIG.gameplay.playArea;

  it('returns the point unchanged when already inside the play area', () => {
    expect(clampToPlayArea({ x: 120, y: 200 }, playArea)).toEqual({ x: 120, y: 200 });
  });

  it('clamps negative coordinates to the origin', () => {
    expect(clampToPlayArea({ x: -50, y: -10 }, playArea)).toEqual({ x: 0, y: 0 });
  });

  it('clamps coordinates beyond width and height', () => {
    expect(clampToPlayArea({ x: playArea.width + 100, y: playArea.height + 50 }, playArea)).toEqual(
      {
        x: playArea.width,
        y: playArea.height,
      },
    );
  });

  it('clamps each axis independently', () => {
    expect(clampToPlayArea({ x: -1, y: playArea.height / 2 }, playArea)).toEqual({
      x: 0,
      y: playArea.height / 2,
    });
    expect(clampToPlayArea({ x: playArea.width / 2, y: playArea.height + 1 }, playArea)).toEqual({
      x: playArea.width / 2,
      y: playArea.height,
    });
  });
});
