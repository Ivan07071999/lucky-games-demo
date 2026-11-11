// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { circlesOverlap, distanceSquared } from './geometry';

describe('geometry', () => {
  it('detects overlapping circles', () => {
    expect(
      circlesOverlap(
        { center: { x: 0, y: 0 }, radius: 10 },
        { center: { x: 15, y: 0 }, radius: 10 },
      ),
    ).toBe(true);
    expect(
      circlesOverlap(
        { center: { x: 0, y: 0 }, radius: 10 },
        { center: { x: 25, y: 0 }, radius: 10 },
      ),
    ).toBe(false);
  });

  it('computes distance squared', () => {
    expect(distanceSquared({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(25);
  });
});
