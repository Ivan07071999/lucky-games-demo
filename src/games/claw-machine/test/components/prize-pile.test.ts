import { describe, expect, it } from 'vitest';

import {
  PRIZE_FLOOR_Y,
  PRIZE_MAX_X,
  PRIZE_PILE_LAYOUT,
  choosePrizeLanding,
} from '../../src/components/prize-pile';

describe('prize-pile', () => {
  it('exports floor layout constants used by the hatch', () => {
    expect(PRIZE_FLOOR_Y).toBe(PRIZE_PILE_LAYOUT.floorY);
    expect(PRIZE_MAX_X).toBe(PRIZE_PILE_LAYOUT.maxX);
  });

  it('choosePrizeLanding stays within horizontal bounds with deterministic random', () => {
    const random = () => 0.25;
    const landing = choosePrizeLanding([], random);
    expect(landing.x).toBeGreaterThanOrEqual(-PRIZE_PILE_LAYOUT.maxX);
    expect(landing.x).toBeLessThanOrEqual(PRIZE_PILE_LAYOUT.maxX);
    expect(landing.y).toBeLessThanOrEqual(PRIZE_PILE_LAYOUT.floorY);
    expect(landing.rotation).toBeGreaterThanOrEqual(-0.35);
    expect(landing.rotation).toBeLessThanOrEqual(0.35);
  });

  it('pick lowest resting y among multiple attempts', () => {
    let call = 0;
    const random = () => {
      call += 1;
      return call % 2 === 0 ? 0.9 : 0.1;
    };
    const landing = choosePrizeLanding([{ x: 0, y: 200 }], random);
    expect(landing.y).toBeGreaterThanOrEqual(
      PRIZE_PILE_LAYOUT.floorY - PRIZE_PILE_LAYOUT.maxPileRise,
    );
  });
});
