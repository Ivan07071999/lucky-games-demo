import { describe, expect, it } from 'vitest';

import { ToyBodyStore } from '../../../src/mechanics/toy-physics/ToyBodyStore';

import { defaultGameplay, gameplayWithSpawns, makeField, seedToy } from './fixtures';

describe('ToyBodyStore', () => {
  it('creates one body per field toy with field coordinates', () => {
    const field = makeField([seedToy('toy-a', 40, 50), seedToy('toy-b', 120, 80)]);
    const store = new ToyBodyStore(field, defaultGameplay);
    expect(store.values()).toHaveLength(2);
    expect(store.get('toy-a')).toMatchObject({ x: 40, depth: 50 });
    expect(store.get('toy-b')).toMatchObject({ x: 120, depth: 80 });
  });

  it('maps spawn layout angle, height, and behindGlass when ids match', () => {
    const gameplay = gameplayWithSpawns([
      {
        id: 'toy-a',
        kind: 'ghost',
        x: 0,
        y: 0,
        angle: 0.42,
        initialHeight: 66,
        behindGlass: true,
      },
    ]);
    const field = makeField([seedToy('toy-a', 10, 20)]);
    const store = new ToyBodyStore(field, gameplay);
    const body = store.get('toy-a');
    expect(body).toMatchObject({
      height: 66,
      angle: 0.42,
      restAngle: 0.42,
      canOverlapGlass: true,
    });
  });

  it('defaults height to footprint radius and neutral rotation when spawn is missing', () => {
    const gameplay = gameplayWithSpawns([]);
    const field = makeField([seedToy('orphan', 5, 5)]);
    const store = new ToyBodyStore(field, gameplay);
    expect(store.get('orphan')).toMatchObject({
      height: defaultGameplay.toyFootprintRadius,
      angle: 0,
      restAngle: 0,
      canOverlapGlass: false,
    });
  });

  it('getMotion mirrors height and angle; unknown ids return undefined', () => {
    const field = makeField([seedToy('toy-a', 1, 2)]);
    const store = new ToyBodyStore(field, defaultGameplay);
    const body = store.get('toy-a')!;
    body.height = 88;
    body.angle = -0.2;
    expect(store.getMotion('toy-a')).toEqual({ height: 88, rotation: -0.2 });
    expect(store.get('missing')).toBeUndefined();
    expect(store.getMotion('missing')).toBeUndefined();
  });

  it('values returns a fresh array on each call with the current body set', () => {
    const field = makeField([seedToy('toy-a')]);
    const store = new ToyBodyStore(field, defaultGameplay);
    const first = store.values();
    const second = store.values();
    expect(first).not.toBe(second);
    expect(first).toEqual(second);
    store.get('toy-a')!.x = 77;
    expect(store.values()[0].x).toBe(77);
  });
});
