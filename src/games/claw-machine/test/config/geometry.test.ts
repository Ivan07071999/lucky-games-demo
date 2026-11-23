import { describe, expect, it } from 'vitest';

import { clamp, circlesOverlap, distanceSquared, rectCenter } from '../../src/config/geometry';

describe('clamp', () => {
  it('returns the value when it lies within the inclusive range', () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('returns min when below range and max when above', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
    expect(clamp(42, 0, 10)).toBe(10);
  });

  it('clamps to the lower bound when min and max are equal', () => {
    expect(clamp(99, 7, 7)).toBe(7);
  });
});

describe('rectCenter', () => {
  it('returns the geometric center of a rectangle', () => {
    expect(rectCenter({ x: 0, y: 0, width: 480, height: 360 })).toEqual({ x: 240, y: 180 });
    expect(rectCenter({ x: 24, y: 24, width: 432, height: 312 })).toEqual({ x: 240, y: 180 });
  });
});

describe('circlesOverlap edge cases', () => {
  it('returns true when circles touch at exactly the sum of radii', () => {
    expect(
      circlesOverlap(
        { center: { x: 0, y: 0 }, radius: 10 },
        { center: { x: 20, y: 0 }, radius: 10 },
      ),
    ).toBe(true);
  });

  it('returns false when centers are farther apart than the combined radii', () => {
    expect(
      circlesOverlap(
        { center: { x: 0, y: 0 }, radius: 10 },
        { center: { x: 20.01, y: 0 }, radius: 10 },
      ),
    ).toBe(false);
  });
});

describe('distanceSquared', () => {
  it('is zero for identical points', () => {
    expect(distanceSquared({ x: 7, y: -2 }, { x: 7, y: -2 })).toBe(0);
  });
});
