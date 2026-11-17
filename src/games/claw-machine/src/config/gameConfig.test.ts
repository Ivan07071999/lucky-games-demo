import { describe, expect, it } from 'vitest';
import { CLAW_MACHINE_CONFIG } from './gameConfig';

describe('initial toy pile', () => {
  it('fills the bottom of the cabinet without spilling into the prize chute', () => {
    const { initialToys, playArea, chute, clawTravelBounds, toyFootprintRadius } =
      CLAW_MACHINE_CONFIG.gameplay;

    expect(initialToys.length).toBeGreaterThanOrEqual(24);
    expect(new Set(initialToys.map((toy) => toy.id)).size).toBe(initialToys.length);
    expect(new Set(initialToys.map((toy) => toy.kind))).toEqual(
      new Set(['frankenstein', 'ghost', 'skeleton', 'vampire', 'zombie']),
    );

    for (const toy of initialToys) {
      expect(toy.x - toyFootprintRadius).toBeGreaterThanOrEqual(chute.x + chute.width);
      expect(toy.x + toyFootprintRadius).toBeLessThanOrEqual(playArea.x + playArea.width);
      expect(toy.y).toBeGreaterThanOrEqual(playArea.y + playArea.height - 100);
      expect(toy.y + toyFootprintRadius).toBeLessThanOrEqual(playArea.y + playArea.height);
      expect(toy.y).toBeLessThanOrEqual(clawTravelBounds.y + clawTravelBounds.height);
    }
  });
});
