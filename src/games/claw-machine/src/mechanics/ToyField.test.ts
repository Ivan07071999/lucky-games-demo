// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { CLAW_MACHINE_CONFIG } from '../config';
import type { ToyState } from './ToyField';
import { ToyField } from './ToyField';

const gameplay = CLAW_MACHINE_CONFIG.gameplay;

describe('ToyField snapshots', () => {
  it('ignores external mutation of returned toys and delivered ids', () => {
    const field = new ToyField(gameplay, [
      { id: 'toy-a', kind: 'sphere', x: 10, y: 10, state: 'onField' },
    ]);
    field.markGrabbed('toy-a');
    field.deliver('toy-a');

    const view = field.getToy('toy-a')!;
    const rogue = view as { state: ToyState };
    rogue.state = 'onField';

    expect(field.getToy('toy-a')!.state).toBe('delivered');
    expect(field.deliveredCount()).toBe(1);

    const delivered = field.deliveredToyIds();
    (delivered as string[]).push('forged-id');
    expect(field.deliveredToyIds()).toEqual(['toy-a']);
    expect(field.deliveredCount()).toBe(1);

    const list = field.listToys();
    const listRogue = list[0] as { state: ToyState };
    listRogue.state = 'grabbed';
    expect(field.getToy('toy-a')!.state).toBe('delivered');
  });
});
