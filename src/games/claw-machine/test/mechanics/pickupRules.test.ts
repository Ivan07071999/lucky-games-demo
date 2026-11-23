import { describe, expect, it } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../src/config';
import { ClawRig } from '../../src/mechanics/ClawRig';
import {
  overlapsAnyToy,
  previewPickupTarget,
  resolvePickupTarget,
} from '../../src/mechanics/pickupRules';
import type { Toy } from '../../src/mechanics/ToyField';

const gameplay = CLAW_MACHINE_CONFIG.gameplay;
const reach = gameplay.clawFootprint.radius + gameplay.toyFootprintRadius;

function toy(id: string, x: number, y: number): Toy {
  return { id, kind: 'ghost', x, y, state: 'onField' };
}

describe('previewPickupTarget', () => {
  it('returns empty result when no toys overlap reach', () => {
    const center = { x: 0, y: 0 };
    const far = toy('far', center.x + reach + 1, center.y);
    expect(previewPickupTarget(center, [far], gameplay)).toEqual({
      toyId: null,
      candidates: [],
    });
  });

  it('includes toys on the inclusive reach boundary', () => {
    const center = { x: 100, y: 100 };
    const onEdge = toy('edge', center.x + reach, center.y);
    const inside = previewPickupTarget(center, [onEdge], gameplay);
    expect(inside.toyId).toBe('edge');
    expect(inside.candidates).toEqual(['edge']);
  });

  it('uses depth-scaled dy so vertical reach is elongated', () => {
    const center = { x: 100, y: 100 };
    const verticalEdge = toy('v', center.x, center.y + reach * 2.5);
    const beyond = toy('beyond', center.x, center.y + reach * 2.5 + 0.01);
    expect(previewPickupTarget(center, [verticalEdge], gameplay).toyId).toBe('v');
    expect(previewPickupTarget(center, [beyond], gameplay).toyId).toBeNull();
  });

  it('lists all overlapping candidates sorted by distance then id', () => {
    const center = { x: 200, y: 200 };
    const toys = [toy('toy-c', 210, 200), toy('toy-a', 201, 200), toy('toy-b', 205, 200)];
    const result = previewPickupTarget(center, toys, gameplay);
    expect(result.candidates).toEqual(['toy-a', 'toy-b', 'toy-c']);
    expect(result.toyId).toBe('toy-a');
  });
});

describe('resolvePickupTarget', () => {
  it('delegates to preview when claw is at grab depth', () => {
    const claw = new ClawRig(gameplay, { x: 120, y: 260, z: gameplay.grabDepthZ });
    const toys = [toy('toy-a', 120, 260)];
    const preview = previewPickupTarget(claw.footprintCenter, toys, gameplay);
    expect(resolvePickupTarget(claw, toys, gameplay)).toEqual(preview);
  });

  it('returns no candidates when the toy list is empty at depth', () => {
    const claw = new ClawRig(gameplay, { z: gameplay.grabDepthZ });
    expect(resolvePickupTarget(claw, [], gameplay)).toEqual({ toyId: null, candidates: [] });
  });
});

describe('overlapsAnyToy', () => {
  it('is false for an empty toy list', () => {
    expect(overlapsAnyToy({ x: 50, y: 50 }, [], gameplay)).toBe(false);
  });

  it('detects overlap without selecting a target id', () => {
    const center = { x: 100, y: 100 };
    const near = toy('near', 100, 100);
    const far = toy('far', center.x + reach + 5, center.y);
    expect(overlapsAnyToy(center, [far], gameplay)).toBe(false);
    expect(overlapsAnyToy(center, [near, far], gameplay)).toBe(true);
  });
});
