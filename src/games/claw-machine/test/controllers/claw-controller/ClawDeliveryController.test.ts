import './canvasJSDOMBoundary';
import type { ClawPosition } from '../../../src/mechanics/ClawRig';
import { describe, expect, it, vi } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../../src/config';
import { ClawDeliveryController } from '../../../src/controllers/claw-controller/ClawDeliveryController';
import { ClawEffects } from '../../../src/controllers/claw-controller/ClawEffects';
import type { ClawMovement } from '../../../src/controllers/claw-controller/ClawMovement';
import { ClawRig } from '../../../src/mechanics/ClawRig';
import type { Toy } from '../../../src/mechanics/ToyField';
import { ToyField } from '../../../src/mechanics/ToyField';
import { ToyPhysicsWorld } from '../../../src/mechanics/ToyPhysicsWorld';
import { createTickerHarness } from './ticker-harness';

const carriedToy: Toy = {
  id: 'delivery-toy',
  kind: 'ghost',
  x: 240,
  y: 200,
  state: 'grabbed',
};

function fakeMovement(
  rig: ClawRig,
  drive?: (onProgress: ((progress: number) => void) | undefined, render: () => void) => void,
): ClawMovement {
  return {
    animateTo: async (
      target: Partial<ClawPosition>,
      _durationMs: number,
      _signal: AbortSignal,
      render: () => void,
      onProgress?: (progress: number) => void,
    ) => {
      if (drive) {
        drive(onProgress, render);
      } else {
        rig.setPosition(
          target.x ?? rig.snapshot().position.x,
          target.y ?? rig.snapshot().position.y,
        );
        onProgress?.(1);
        render();
      }
    },
  } as unknown as ClawMovement;
}

function createDeliveryHarness(
  random: () => number = () => 1,
  movementDrive?: (
    onProgress: ((progress: number) => void) | undefined,
    render: () => void,
  ) => void,
) {
  const { application, tick, callbacks } = createTickerHarness();
  const rig = new ClawRig(CLAW_MACHINE_CONFIG.gameplay, {
    x: carriedToy.x,
    y: carriedToy.y,
    z: 0,
  });
  const field = new ToyField(CLAW_MACHINE_CONFIG.gameplay, [{ ...carriedToy, state: 'onField' }]);
  field.markGrabbed(carriedToy.id);
  rig.attachToy(carriedToy.id);
  const physics = new ToyPhysicsWorld(field);
  const effects = new ClawEffects();
  const movement = fakeMovement(rig, movementDrive);
  const render = vi.fn();

  const delivery = new ClawDeliveryController(
    application,
    rig,
    field,
    physics,
    movement,
    effects,
    random,
    render,
  );

  return { delivery, rig, field, physics, effects, render, tick, callbacks, application };
}

describe('ClawDeliveryController (harness)', () => {
  it('releaseCarriedToy returns null when nothing is carried', () => {
    const { delivery, rig } = createDeliveryHarness();
    rig.detachCarriedToy();
    expect(delivery.releaseCarriedToy()).toBeNull();
  });

  it('releaseCarriedToy begins fall and renders when physics accepts release', () => {
    const { delivery, field, render, rig } = createDeliveryHarness();
    const id = delivery.releaseCarriedToy();
    expect(id).toBe(carriedToy.id);
    expect(field.getToy(carriedToy.id)?.state).toBe('falling');
    expect(rig.snapshot().carriedToyId).toBeNull();
    expect(render).toHaveBeenCalled();
  });

  it('releaseCarriedToy keeps claw closed when openClaw is false', () => {
    const h = createDeliveryHarness();
    h.delivery.releaseCarriedToy(false);
    expect(h.rig.snapshot().isOpen).toBe(false);
  });

  it('moveToChute completes without slip when random exceeds slip chance', async () => {
    const h = createDeliveryHarness(() => 1);
    const result = await h.delivery.moveToChute(new AbortController().signal);
    expect(result).toBeNull();
    expect(h.effects.carriedToyRotation).toBe(0);
    expect(h.render).toHaveBeenCalled();
  });

  it('moveToChute slips toy off when progress passes slip threshold left of chute', async () => {
    const { gameplay } = CLAW_MACHINE_CONFIG;
    const random = vi.fn<() => number>().mockReturnValueOnce(0).mockReturnValueOnce(0.5);
    const h = createDeliveryHarness(random, (onProgress, render) => {
      onProgress?.(0);
      onProgress?.(0.5);
      onProgress?.(1);
      render();
    });
    h.rig.setPosition(gameplay.chute.x - 200, gameplay.chute.y);
    h.rig.attachToy(carriedToy.id);
    h.field.markGrabbed(carriedToy.id);

    const result = await h.delivery.moveToChute(new AbortController().signal);
    expect(result).toBe(carriedToy.id);
  });

  it('waitForToyOutcome resolves delivered, settled, and aborted', async () => {
    const { application, tick, callbacks } = createTickerHarness();
    const field = new ToyField(CLAW_MACHINE_CONFIG.gameplay, [{ ...carriedToy, state: 'onField' }]);
    field.markGrabbed(carriedToy.id);
    const physics = new ToyPhysicsWorld(field);
    const effects = new ClawEffects();
    const rig = new ClawRig();
    const movement = fakeMovement(rig);
    const delivery = new ClawDeliveryController(
      application,
      rig,
      field,
      physics,
      movement,
      effects,
      () => 0,
      () => undefined,
    );

    field.deliver(carriedToy.id);
    await expect(
      delivery.waitForToyOutcome(carriedToy.id, new AbortController().signal),
    ).resolves.toBe('delivered');
    expect(callbacks.size).toBe(0);

    await expect(delivery.waitForToyOutcome('missing', new AbortController().signal)).resolves.toBe(
      'settled',
    );

    const controller = new AbortController();
    controller.abort();
    await expect(delivery.waitForToyOutcome(carriedToy.id, controller.signal)).resolves.toBe(
      'aborted',
    );

    void tick;
  });
});
