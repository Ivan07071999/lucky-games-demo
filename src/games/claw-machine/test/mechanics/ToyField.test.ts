import { describe, expect, it } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../src/config';
import { ToyField, type Toy } from '../../src/mechanics/ToyField';

const gameplay = CLAW_MACHINE_CONFIG.gameplay;

function seedToy(id: string, x = 10, y = 10): Toy {
  return { id, kind: 'ghost', x, y, state: 'onField' };
}

describe('ToyField construction', () => {
  it('seeds from gameplay initial toys when no iterable is provided', () => {
    const field = new ToyField(gameplay);
    expect(field.listToys().length).toBeGreaterThan(0);
    expect(field.toysAvailableForPickup().length).toBe(field.listToys().length);
  });

  it('throws on duplicate ids in the seed iterable', () => {
    expect(() => new ToyField(gameplay, [seedToy('dup'), seedToy('dup')])).toThrow(
      /duplicate toy id/,
    );
  });
});

describe('ToyField pickup and motion', () => {
  it('markGrabbed only succeeds for on-field toys', () => {
    const field = new ToyField(gameplay, [seedToy('toy-a')]);
    expect(field.markGrabbed('toy-a')).toBe(true);
    expect(field.markGrabbed('toy-a')).toBe(false);
    expect(field.markGrabbed('missing')).toBe(false);
    expect(field.toysAvailableForPickup()).toHaveLength(0);
  });

  it('beginFall and settle transition grabbed toys back to onField', () => {
    const field = new ToyField(gameplay, [seedToy('toy-a')]);
    field.markGrabbed('toy-a');
    expect(field.beginFall('toy-a')).toBe(true);
    expect(field.getToy('toy-a')!.state).toBe('falling');
    expect(field.beginFall('toy-a')).toBe(false);
    field.settle('toy-a');
    expect(field.getToy('toy-a')!.state).toBe('onField');
    field.settle('toy-a');
    expect(field.getToy('toy-a')!.state).toBe('onField');
  });

  it('moveToy ignores delivered toys but updates others', () => {
    const field = new ToyField(gameplay, [seedToy('toy-a')]);
    field.markGrabbed('toy-a');
    field.deliver('toy-a');
    field.moveToy('toy-a', 99, 99);
    expect(field.getToy('toy-a')).toMatchObject({ x: 10, y: 10 });

    const moving = new ToyField(gameplay, [seedToy('toy-b', 1, 1)]);
    moving.moveToy('toy-b', 40, 50);
    expect(moving.getToy('toy-b')).toMatchObject({ x: 40, y: 50 });
    moving.moveToy('missing', 0, 0);
  });

  it('releaseGrabbed only reverts grabbed state', () => {
    const field = new ToyField(gameplay, [seedToy('toy-a')]);
    field.releaseGrabbed('missing');
    field.markGrabbed('toy-a');
    field.releaseGrabbed('toy-a');
    expect(field.getToy('toy-a')!.state).toBe('onField');
    field.releaseGrabbed('toy-a');
    expect(field.getToy('toy-a')!.state).toBe('onField');
  });
});

describe('ToyField deliver', () => {
  it('reports not_found, already_delivered, and invalid_state', () => {
    const field = new ToyField(gameplay, [seedToy('toy-a')]);
    expect(field.deliver('missing')).toEqual({
      toyId: 'missing',
      newlyDelivered: false,
      reason: 'not_found',
    });
    expect(field.deliver('toy-a')).toEqual({
      toyId: 'toy-a',
      newlyDelivered: false,
      reason: 'invalid_state',
    });

    field.markGrabbed('toy-a');
    expect(field.deliver('toy-a')).toEqual({ toyId: 'toy-a', newlyDelivered: true });
    expect(field.deliver('toy-a')).toEqual({
      toyId: 'toy-a',
      newlyDelivered: false,
      reason: 'already_delivered',
    });
  });

  it('records delivery order for deliveredToyIds and deliveredCount', () => {
    const field = new ToyField(gameplay, [seedToy('toy-a'), seedToy('toy-b', 20, 20)]);
    field.markGrabbed('toy-a');
    field.deliver('toy-a');
    field.markGrabbed('toy-b');
    field.deliver('toy-b');
    expect(field.deliveredToyIds()).toEqual(['toy-a', 'toy-b']);
    expect(field.deliveredCount()).toBe(2);
  });

  it('getToy returns undefined for unknown ids', () => {
    expect(new ToyField(gameplay, []).getToy('nope')).toBeUndefined();
  });
});
