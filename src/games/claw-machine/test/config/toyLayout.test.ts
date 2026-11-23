import { describe, expect, it } from 'vitest';

import { TOY_LAYOUT, type ToyKind } from '../../src/config/toyLayout';

const ALL_KINDS: ToyKind[] = ['frankenstein', 'ghost', 'skeleton', 'vampire', 'zombie'];

describe('TOY_LAYOUT', () => {
  it('defines eighteen toys in three vertical tiers', () => {
    expect(TOY_LAYOUT).toHaveLength(18);
    const tierCounts = {
      bottom: TOY_LAYOUT.filter((t) => t.id.startsWith('toy-bottom-')).length,
      middle: TOY_LAYOUT.filter((t) => t.id.startsWith('toy-middle-')).length,
      top: TOY_LAYOUT.filter((t) => t.id.startsWith('toy-top-')).length,
    };
    expect(tierCounts).toEqual({ bottom: 8, middle: 8, top: 2 });
  });

  it('assigns unique ids and only known kinds', () => {
    expect(new Set(TOY_LAYOUT.map((t) => t.id)).size).toBe(TOY_LAYOUT.length);
    for (const toy of TOY_LAYOUT) {
      expect(ALL_KINDS).toContain(toy.kind);
    }
  });

  it('marks glass-row spawns and tier-specific initial heights', () => {
    const behindGlass = TOY_LAYOUT.filter((t) => t.behindGlass);
    expect(behindGlass.map((t) => t.id).sort()).toEqual(
      ['toy-bottom-6', 'toy-bottom-7', 'toy-middle-6', 'toy-middle-7'].sort(),
    );

    for (const toy of TOY_LAYOUT.filter((t) => t.id.includes('middle'))) {
      expect(toy.initialHeight).toBe(66);
    }
    for (const toy of TOY_LAYOUT.filter((t) => t.id.includes('top'))) {
      expect(toy.initialHeight).toBe(110);
    }
    for (const toy of TOY_LAYOUT.filter((t) => t.id.startsWith('toy-bottom'))) {
      expect(toy.initialHeight).toBeUndefined();
    }
  });
});
