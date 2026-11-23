import { describe, expect, it, vi } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../../src/config';
import { AnimationRunner } from '../../../src/controllers/claw-controller/AnimationRunner';
import { ClawMovement } from '../../../src/controllers/claw-controller/ClawMovement';
import { ClawRig } from '../../../src/mechanics/ClawRig';
import { createTickerHarness } from './ticker-harness';

describe('ClawMovement (harness)', () => {
  it('start and stop reset direction, velocity, and sway', () => {
    const rig = new ClawRig();
    const { application } = createTickerHarness();
    const movement = new ClawMovement(rig, () => true, new AnimationRunner(application));

    movement.setDirection({ x: 1, y: 0 });
    movement.update(0.05);
    movement.stop();

    const afterStop = movement.swayOffsetX;
    movement.start();
    expect(movement.swayOffsetX).toBe(0);
    expect(afterStop).toBeDefined();
  });

  it('applies acceleration while moving and braking after release', () => {
    const rig = new ClawRig();
    const { application } = createTickerHarness();
    const movement = new ClawMovement(rig, () => true, new AnimationRunner(application));
    movement.start();

    const startX = rig.snapshot().position.x;
    movement.setDirection({ x: 1, y: 0 });
    movement.update(0.016);
    const first = rig.snapshot().position.x;
    movement.update(0.016);
    const second = rig.snapshot().position.x;
    expect(second - first).toBeGreaterThan(first - startX);

    movement.setDirection({ x: 0, y: 0 });
    const beforeBrake = rig.snapshot().position.x;
    movement.update(0.016);
    const afterBrake = rig.snapshot().position.x;
    expect(afterBrake - beforeBrake).toBeLessThan(second - first);
  });

  it('zeros velocity when canMove returns false', () => {
    const rig = new ClawRig();
    const { application } = createTickerHarness();
    let allowed = true;
    const movement = new ClawMovement(rig, () => allowed, new AnimationRunner(application));
    movement.start();

    movement.setDirection({ x: 1, y: 0 });
    movement.update(0.05);
    const moved = rig.snapshot().position.x;

    allowed = false;
    movement.update(0.05);
    const frozen = rig.snapshot().position.x;
    expect(frozen).toBe(moved);
  });

  it('clamps movement to travel bounds', () => {
    const rig = new ClawRig();
    const { application } = createTickerHarness();
    const movement = new ClawMovement(rig, () => true, new AnimationRunner(application));
    movement.start();
    movement.setDirection({ x: -1, y: 0 });

    for (let i = 0; i < 200; i++) movement.update(0.05);

    const { x } = rig.snapshot().position;
    const bounds = CLAW_MACHINE_CONFIG.gameplay.clawTravelBounds;
    expect(x).toBeGreaterThanOrEqual(bounds.x);
    expect(x).toBeLessThanOrEqual(bounds.x + bounds.width);
  });

  it('animateTo interpolates position with smoothstep easing', async () => {
    const rig = new ClawRig(CLAW_MACHINE_CONFIG.gameplay, { x: 100, y: 100, z: 200 });
    const { application, tick } = createTickerHarness();
    const movement = new ClawMovement(rig, () => true, new AnimationRunner(application));
    const render = vi.fn();
    const onProgress = vi.fn();

    const duration = CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.returning / 4;

    const done = movement.animateTo(
      { x: 200, y: 150, z: 50 },
      duration,
      new AbortController().signal,
      render,
      onProgress,
    );
    tick(duration / 2);

    expect(onProgress.mock.calls.at(-1)?.[0]).toBeGreaterThan(0);
    expect(onProgress.mock.calls.at(-1)?.[0]).toBeLessThan(1);
    expect(render).toHaveBeenCalled();

    tick(duration / 2);
    await done;

    const pos = rig.snapshot().position;
    expect(pos.x).toBeCloseTo(200, 0);
    expect(pos.y).toBeCloseTo(150, 0);
    expect(pos.z).toBeCloseTo(50, 0);
  });

  it('animateTo forwards abort through the animation runner', async () => {
    const rig = new ClawRig();
    const { application, tick } = createTickerHarness();
    const movement = new ClawMovement(rig, () => true, new AnimationRunner(application));
    const controller = new AbortController();

    const done = movement.animateTo({ x: 300 }, 5000, controller.signal, () => undefined);
    tick(50);
    controller.abort();
    await done;
  });
});
