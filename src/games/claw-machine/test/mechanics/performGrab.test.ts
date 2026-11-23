import { afterEach, describe, expect, it, vi } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../src/config';
import { ClawRig } from '../../src/mechanics/ClawRig';
import { performGrab } from '../../src/mechanics/performGrab';
import { ToyField, type Toy } from '../../src/mechanics/ToyField';

const gameplay = CLAW_MACHINE_CONFIG.gameplay;

function toy(id: string, x: number, y: number): Toy {
  return { id, kind: 'ghost', x, y, state: 'onField' };
}

function readyClaw(x: number, y: number): ClawRig {
  const claw = new ClawRig(gameplay, { x, y, z: gameplay.zRange.max });
  claw.setZ(gameplay.grabDepthZ);
  return claw;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('performGrab', () => {
  it('returns attached false when claw is above grab depth', () => {
    const field = new ToyField(gameplay, [toy('toy-a', 120, 260)]);
    const claw = new ClawRig(gameplay, { x: 120, y: 260, z: 50 });
    const result = performGrab(claw, field, gameplay, () => true, gameplay.grabDepthZ, {
      successChance: 1,
      random: () => 0,
    });
    expect(result).toMatchObject({ toyId: null, attached: false, candidates: [] });
  });

  it('fails the random branch when random >= successChance', () => {
    const field = new ToyField(gameplay, [toy('toy-a', 120, 260)]);
    const claw = readyClaw(120, 260);
    const result = performGrab(claw, field, gameplay, () => true, gameplay.grabDepthZ, {
      successChance: 0.5,
      random: () => 0.5,
    });
    expect(result.attached).toBe(false);
    expect(result.toyId).toBeNull();
    expect(result.candidates).toContain('toy-a');
    expect(field.getToy('toy-a')!.state).toBe('onField');
  });

  it('attaches when random < successChance', () => {
    const field = new ToyField(gameplay, [toy('toy-a', 120, 260)]);
    const claw = readyClaw(120, 260);
    const result = performGrab(claw, field, gameplay, () => true, gameplay.grabDepthZ, {
      successChance: 0.5,
      random: () => 0.49,
    });
    expect(result).toMatchObject({ toyId: 'toy-a', attached: true });
    expect(claw.snapshot().carriedToyId).toBe('toy-a');
    expect(field.getToy('toy-a')!.state).toBe('grabbed');
  });

  it('respects canPick filter before resolving a target', () => {
    const field = new ToyField(gameplay, [toy('toy-a', 120, 260)]);
    const claw = readyClaw(120, 260);
    const result = performGrab(
      claw,
      field,
      gameplay,
      (t) => t.id !== 'toy-a',
      gameplay.grabDepthZ,
      {
        successChance: 1,
        random: () => 0,
      },
    );
    expect(result).toMatchObject({ toyId: null, attached: false, candidates: [] });
  });

  it('returns unattached when markGrabbed fails', () => {
    const field = new ToyField(gameplay, [toy('toy-a', 120, 260)]);
    const claw = readyClaw(120, 260);
    vi.spyOn(field, 'markGrabbed').mockReturnValue(false);
    const result = performGrab(claw, field, gameplay, () => true, gameplay.grabDepthZ, {
      successChance: 1,
      random: () => 0,
    });
    expect(result.attached).toBe(false);
    expect(result.toyId).toBeNull();
    expect(result.candidates).toEqual(['toy-a']);
  });

  it('releases field state when claw attach fails', () => {
    const field = new ToyField(gameplay, [toy('toy-a', 120, 260), toy('toy-b', 125, 265)]);
    const claw = readyClaw(120, 260);
    claw.attachToy('toy-b');
    const releaseSpy = vi.spyOn(field, 'releaseGrabbed');
    const result = performGrab(claw, field, gameplay, () => true, gameplay.grabDepthZ, {
      successChance: 1,
      random: () => 0,
    });
    expect(result.attached).toBe(false);
    expect(releaseSpy).toHaveBeenCalledWith('toy-a');
    expect(field.getToy('toy-a')!.state).toBe('onField');
  });
});
