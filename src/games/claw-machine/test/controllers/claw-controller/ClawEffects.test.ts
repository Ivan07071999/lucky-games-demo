import { describe, expect, it, vi } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../../src/config';
import { AnimationRunner } from '../../../src/controllers/claw-controller/AnimationRunner';
import { ClawEffects } from '../../../src/controllers/claw-controller/ClawEffects';
import type { Toy } from '../../../src/mechanics/ToyField';
import { ToyField } from '../../../src/mechanics/ToyField';
import { ToyPhysicsWorld } from '../../../src/mechanics/ToyPhysicsWorld';
import { createTickerHarness } from './ticker-harness';

const sampleToy: Toy = {
  id: 'fx-toy',
  kind: 'ghost',
  x: 200,
  y: 200,
  state: 'onField',
};

describe('ClawEffects (harness)', () => {
  it('reset clears carried rotation and presentation state', () => {
    const effects = new ClawEffects();
    effects.setCarriedToyRotation(0.5);
    effects.reset();

    expect(effects.carriedToyRotation).toBe(0);
    expect(effects.getToyEffect('any').highlighted).toBe(false);
  });

  it('getToyEffect defaults exclude other toys from effect state', () => {
    const effects = new ClawEffects();
    const other = effects.getToyEffect('other-toy');
    expect(other.highlighted).toBe(false);
    expect(other.inFrontOfGlass).toBe(false);
    expect(other.rotationOverride).toBeNull();
  });

  it('setCarriedToyRotation is exposed through getToyEffect on carried path only', () => {
    const effects = new ClawEffects();
    effects.setCarriedToyRotation(0.42);
    expect(effects.carriedToyRotation).toBe(0.42);
    effects.reset();
    expect(effects.carriedToyRotation).toBe(0);
  });

  it('animateFailedGrab no-ops for missing or non-field toys', async () => {
    const effects = new ClawEffects();
    const field = new ToyField(CLAW_MACHINE_CONFIG.gameplay, [sampleToy]);
    const { application } = createTickerHarness();
    const animations = new AnimationRunner(application);
    const render = vi.fn();
    const signal = new AbortController().signal;

    await effects.animateFailedGrab('missing', signal, field, animations, render);
    expect(render).not.toHaveBeenCalled();

    field.markGrabbed(sampleToy.id);
    await effects.animateFailedGrab(sampleToy.id, signal, field, animations, render);
    expect(render).not.toHaveBeenCalled();
  });

  it('animateFailedGrab runs presentation frames then resets', async () => {
    const effects = new ClawEffects();
    const field = new ToyField(CLAW_MACHINE_CONFIG.gameplay, [sampleToy]);
    const { application, tick } = createTickerHarness();
    const animations = new AnimationRunner(application);
    const render = vi.fn();
    const duration = CLAW_MACHINE_CONFIG.presentation.failedGrabAnimation.durationMs;

    const done = effects.animateFailedGrab(
      sampleToy.id,
      new AbortController().signal,
      field,
      animations,
      render,
    );
    tick(duration / 2);
    const mid = effects.getToyEffect(sampleToy.id);
    expect(mid.highlighted).toBe(true);
    expect(mid.offsetY).not.toBe(0);

    tick(duration);
    await done;

    expect(effects.getToyEffect(sampleToy.id).highlighted).toBe(false);
    expect(render.mock.calls.length).toBeGreaterThan(1);
  });

  it('updateGlassContact clears state when no qualifying toy exists', () => {
    const effects = new ClawEffects();
    const field = new ToyField(CLAW_MACHINE_CONFIG.gameplay, [sampleToy]);
    const physics = new ToyPhysicsWorld(field);

    effects.updateGlassContact(0.1, field, physics);
    expect(effects.getToyEffect(sampleToy.id).inFrontOfGlass).toBe(false);
  });
});
