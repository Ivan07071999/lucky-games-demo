import { describe, expect, it, vi } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../../src/config';
import { ClawEffects } from '../../../src/controllers/claw-controller/ClawEffects';
import { ClawGrabService } from '../../../src/controllers/claw-controller/ClawGrabService';
import { ClawMovement } from '../../../src/controllers/claw-controller/ClawMovement';
import { ClawScenePresenter } from '../../../src/controllers/claw-controller/ClawScenePresenter';
import { AnimationRunner } from '../../../src/controllers/claw-controller/AnimationRunner';
import { ClawRig } from '../../../src/mechanics/ClawRig';
import type { Toy } from '../../../src/mechanics/ToyField';
import { ToyField } from '../../../src/mechanics/ToyField';
import { ToyPhysicsWorld } from '../../../src/mechanics/ToyPhysicsWorld';
import type { ClawSceneMotionView } from '../../../src/scene/clawSceneTypes';
import { createTickerHarness } from './ticker-harness';

const toy: Toy = { id: 'presenter-toy', kind: 'ghost', x: 240, y: 200, state: 'onField' };

function createPresenterHarness(canMove: () => boolean = () => true) {
  const rig = new ClawRig(CLAW_MACHINE_CONFIG.gameplay, { x: toy.x, y: toy.y, z: 0 });
  const field = new ToyField(CLAW_MACHINE_CONFIG.gameplay, [toy]);
  const physics = new ToyPhysicsWorld(field);
  const { application } = createTickerHarness();
  const movement = new ClawMovement(rig, canMove, new AnimationRunner(application));
  const grab = new ClawGrabService(rig, field, physics, () => 0);
  const effects = new ClawEffects();
  const updateClaw = vi.fn();
  const updateToys = vi.fn();
  const scene = { updateClaw, updateToys } as unknown as ClawSceneMotionView;

  const presenter = new ClawScenePresenter(
    scene,
    rig,
    field,
    physics,
    movement,
    grab,
    effects,
    canMove,
  );

  return { presenter, rig, field, effects, updateClaw, updateToys, movement };
}

describe('ClawScenePresenter (harness)', () => {
  it('updates claw snapshot with sway and open state', () => {
    const { presenter, rig, updateClaw, movement } = createPresenterHarness();
    rig.open();
    movement.start();
    movement.setDirection({ x: 1, y: 0 });
    movement.update(0.02);

    presenter.render();

    expect(updateClaw).toHaveBeenCalledWith(
      expect.objectContaining({
        open: true,
        x: rig.snapshot().position.x,
        swayX: movement.swayOffsetX,
      }),
    );
  });

  it('highlights pickup target only while movement is allowed', () => {
    let movable = true;
    const harness = createPresenterHarness(() => movable);
    harness.rig.setZ(0);

    harness.presenter.render();
    const highlighted = harness.updateToys.mock.calls[0][0][0];
    expect(highlighted.highlighted).toBe(true);

    movable = false;
    harness.presenter.render();
    const idle = harness.updateToys.mock.calls.at(-1)?.[0][0];
    expect(idle.highlighted).toBe(false);
  });

  it('positions carried toys at the claw and applies carried rotation', () => {
    const h = createPresenterHarness();
    h.field.markGrabbed(toy.id);
    h.rig.attachToy(toy.id);
    h.effects.setCarriedToyRotation(0.2);

    h.presenter.render();
    const view = h.updateToys.mock.calls[0][0][0];
    expect(view.carried).toBe(true);
    expect(view.x).toBe(h.rig.snapshot().position.x);
    expect(view.rotation).toBe(0.2);
  });

  it('hides delivered toys from the scene update', () => {
    const h = createPresenterHarness();
    h.field.markGrabbed(toy.id);
    h.field.deliver(toy.id);

    h.presenter.render();
    const view = h.updateToys.mock.calls[0][0][0];
    expect(view.visible).toBe(false);
  });
});
