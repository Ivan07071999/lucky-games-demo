import { describe, expect, it } from 'vitest';

import { ClawSway } from '../../src/mechanics/ClawSway';

describe('ClawSway', () => {
  it('starts with zero offset when pivot is unchanged', () => {
    const sway = new ClawSway(100);
    expect(sway.update(100, 1 / 60)).toBe(0);
  });

  it('reacts to pivot movement with spring-like offset', () => {
    const sway = new ClawSway(0);
    const afterMove = sway.update(10, 0.05);
    expect(afterMove).not.toBe(0);
    const settling = sway.update(10, 0.05);
    expect(Math.abs(settling)).toBeLessThan(Math.abs(afterMove));
  });

  it('clamps extreme offsets after a large pivot jump', () => {
    const sway = new ClawSway(0);
    sway.update(200, 0.1);
    const offset = sway.update(200, 0.1);
    expect(Math.abs(offset)).toBeLessThanOrEqual(18);
  });

  it('reset clears velocity and offset', () => {
    const sway = new ClawSway(0);
    sway.update(30, 0.05);
    sway.reset(30);
    expect(sway.update(30, 1 / 60)).toBe(0);
  });

  it('tracks pivot changes after reset', () => {
    const sway = new ClawSway(10);
    sway.reset(10);
    const offset = sway.update(20, 0.05);
    expect(offset).toBeLessThan(0);
  });
});
