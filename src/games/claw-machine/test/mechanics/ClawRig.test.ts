import { describe, expect, it } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../src/config';
import { ClawRig } from '../../src/mechanics/ClawRig';

const gameplay = CLAW_MACHINE_CONFIG.gameplay;

describe('ClawRig lifecycle and state', () => {
  it('starts at claw home with jaws open and no carried toy', () => {
    const rig = new ClawRig(gameplay);
    const snap = rig.snapshot();
    expect(snap.position.x).toBe(gameplay.clawHome.x);
    expect(snap.position.y).toBe(gameplay.clawHome.y);
    expect(snap.position.z).toBe(gameplay.zRange.max);
    expect(snap.isOpen).toBe(true);
    expect(snap.carriedToyId).toBeNull();
  });

  it('returns independent snapshot copies', () => {
    const rig = new ClawRig(gameplay);
    const first = rig.snapshot();
    rig.setZ(gameplay.zRange.min);
    const second = rig.snapshot();
    expect(second.position.z).toBe(gameplay.zRange.min);
    expect(first.position.z).toBe(gameplay.zRange.max);
  });

  it('exposes footprintCenter matching xy position', () => {
    const rig = new ClawRig(gameplay, { x: 80, y: 120, z: 40 });
    expect(rig.footprintCenter).toEqual({ x: 80, y: 120 });
  });

  it('reports grab depth only when z is within threshold', () => {
    const rig = new ClawRig(gameplay, { z: gameplay.zRange.max });
    expect(rig.isAtGrabDepth()).toBe(false);
    rig.setZ(gameplay.grabDepthZ);
    expect(rig.isAtGrabDepth()).toBe(true);
    expect(rig.isAtGrabDepth(gameplay.grabDepthZ + 1)).toBe(true);
    expect(rig.isAtGrabDepth(gameplay.grabDepthZ - 1)).toBe(false);
  });
});

describe('ClawRig jaws and carry', () => {
  it('open and close toggle isOpen', () => {
    const rig = new ClawRig(gameplay);
    rig.close();
    expect(rig.snapshot().isOpen).toBe(false);
    rig.open();
    expect(rig.snapshot().isOpen).toBe(true);
  });

  it('throws when opening while carrying a toy', () => {
    const rig = new ClawRig(gameplay);
    rig.attachToy('toy-a');
    expect(() => rig.open()).toThrow(/carrying a toy/);
  });

  it('attachToy closes jaws and rejects a second attach', () => {
    const rig = new ClawRig(gameplay);
    expect(rig.attachToy('toy-a')).toBe(true);
    expect(rig.snapshot()).toMatchObject({ isOpen: false, carriedToyId: 'toy-a' });
    expect(rig.attachToy('toy-b')).toBe(false);
    expect(rig.snapshot().carriedToyId).toBe('toy-a');
  });

  it('detachCarriedToy clears carry and reopens jaws', () => {
    const rig = new ClawRig(gameplay);
    rig.attachToy('toy-a');
    expect(rig.detachCarriedToy()).toBe('toy-a');
    expect(rig.snapshot()).toMatchObject({ isOpen: true, carriedToyId: null });
    expect(rig.detachCarriedToy()).toBeNull();
  });
});

describe('ClawRig setPosition and setZ clamping', () => {
  it('clamps setPosition and setZ to gameplay ranges', () => {
    const bounds = gameplay.clawTravelBounds;
    const rig = new ClawRig(gameplay);
    rig.setPosition(-100, 99_999);
    let pos = rig.snapshot().position;
    expect(pos.x).toBe(bounds.x);
    expect(pos.y).toBe(bounds.y + bounds.height);
    rig.setZ(-5);
    pos = rig.snapshot().position;
    expect(pos.z).toBe(gameplay.zRange.min);
    rig.setZ(9_999);
    expect(rig.snapshot().position.z).toBe(gameplay.zRange.max);
  });
});
