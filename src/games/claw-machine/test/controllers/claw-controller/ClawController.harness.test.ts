import './canvasJSDOMBoundary';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CLAW_MACHINE_CONFIG } from '../../../src/config';
import { ClawController } from '../../../src/controllers/claw-controller/ClawController';
import type { Toy } from '../../../src/mechanics/ToyField';
import { ToyField } from '../../../src/mechanics/ToyField';
import type { ClawSceneMotionView } from '../../../src/scene/clawSceneTypes';
import { createTickerHarness, motionSceneStub } from './ticker-harness';

const toy: Toy = { id: 'ctrl-toy', kind: 'ghost', x: 240, y: 200, state: 'onField' };

function createController(random: () => number = () => 0, canMove: () => boolean = () => true) {
  const harness = createTickerHarness();
  const field = new ToyField(CLAW_MACHINE_CONFIG.gameplay, [toy]);
  const updateClaw = vi.fn();
  const updateToys = vi.fn();
  const scene = { ...motionSceneStub(), updateClaw, updateToys } as ClawSceneMotionView;

  const controller = new ClawController(harness.application, scene, canMove, field, random);
  return { controller, ...harness, updateClaw, updateToys, field };
}

describe('ClawController (harness)', () => {
  const running: Array<{
    controller: ClawController;
    harness: ReturnType<typeof createTickerHarness>;
  }> = [];

  afterEach(() => {
    for (const item of running) {
      item.controller.stop();
    }
    running.length = 0;
  });

  it('start and stop manage ticker subscription idempotently', () => {
    const h = createController();
    running.push({ controller: h.controller, harness: h });

    h.controller.start();
    h.controller.start();
    expect(h.callbacks.size).toBe(1);

    h.controller.stop();
    h.controller.stop();
    expect(h.callbacks.size).toBe(0);
  });

  it('openClaw and closeClaw trigger scene renders', () => {
    const h = createController();
    running.push({ controller: h.controller, harness: h });
    h.controller.start();

    h.controller.openClaw();
    expect(h.updateClaw).toHaveBeenCalledWith(expect.objectContaining({ open: true }));

    h.controller.closeClaw();
    expect(h.updateClaw).toHaveBeenCalledWith(expect.objectContaining({ open: false }));
  });

  it('snapshot and getToy expose rig and field state', () => {
    const h = createController();
    expect(h.controller.getToy(toy.id)?.id).toBe(toy.id);
    expect(h.controller.snapshot().position).toEqual(
      expect.objectContaining({ x: expect.any(Number) }),
    );
  });

  it('tryGrab and prepareGrabDepth delegate to grab service', async () => {
    const h = createController(() => 0);
    running.push({ controller: h.controller, harness: h });
    h.controller.start();
    h.controller.closeClaw();
    await h.controller.animateTo({ x: toy.x, y: toy.y, z: 0 }, 0, new AbortController().signal);

    const depth = h.controller.prepareGrabDepth();
    expect(depth).toBeGreaterThanOrEqual(CLAW_MACHINE_CONFIG.gameplay.zRange.min);

    const result = h.controller.tryGrab();
    expect(result.attached).toBe(true);
    expect(h.controller.snapshot().carriedToyId).toBe(toy.id);
  });

  it('ticks movement, physics, effects, and render together', () => {
    const h = createController();
    running.push({ controller: h.controller, harness: h });
    h.controller.start();
    const before = h.updateToys.mock.calls.length;
    h.tick(16);
    expect(h.updateToys.mock.calls.length).toBeGreaterThan(before);
  });

  it('animateFailedGrab runs effect animation for a missed toy', async () => {
    const h = createController(() => 0.99);
    running.push({ controller: h.controller, harness: h });
    h.controller.start();
    h.controller.closeClaw();
    h.controller.animateTo({ x: toy.x, y: toy.y, z: 0 }, 0, new AbortController().signal);
    h.controller.tryGrab();

    const missed = h.field.listToys().find((t) => t.state === 'onField');
    expect(missed).toBeDefined();
    const duration = CLAW_MACHINE_CONFIG.presentation.failedGrabAnimation.durationMs;
    const done = h.controller.animateFailedGrab(missed!.id, new AbortController().signal);
    h.tick(duration);
    await done;
    expect(h.updateToys.mock.calls.length).toBeGreaterThan(0);
  });

  it('releaseCarriedToy and waitForToyOutcome integrate delivery', async () => {
    const h = createController(() => 0);
    running.push({ controller: h.controller, harness: h });
    h.controller.start();
    h.controller.closeClaw();
    await h.controller.animateTo({ x: toy.x, y: toy.y, z: 0 }, 0, new AbortController().signal);
    h.controller.tryGrab();

    const id = h.controller.releaseCarriedToy();
    expect(id).toBe(toy.id);

    h.field.deliver(toy.id);
    const outcome = h.controller.waitForToyOutcome(toy.id, new AbortController().signal);
    h.tick(16);
    await expect(outcome).resolves.toBe('delivered');
  });

  it('moveToChute animates toward the chute center', async () => {
    const h = createController(() => 1);
    running.push({ controller: h.controller, harness: h });
    h.controller.start();
    h.controller.closeClaw();
    await h.controller.animateTo({ x: toy.x, y: toy.y, z: 0 }, 0, new AbortController().signal);
    h.controller.tryGrab();

    const duration = CLAW_MACHINE_CONFIG.presentation.phaseDurationsMs.delivering;
    const done = h.controller.moveToChute(new AbortController().signal);
    h.tick(duration);
    await done;

    const { gameplay } = CLAW_MACHINE_CONFIG;
    const targetX = gameplay.chute.x + gameplay.chute.width / 2;
    expect(h.controller.snapshot().position.x).toBeCloseTo(targetX, 0);
  });

  it('setDirection respects canMove gate during ticks', () => {
    let movable = true;
    const h = createController(
      () => 0,
      () => movable,
    );
    running.push({ controller: h.controller, harness: h });
    h.controller.start();
    h.controller.setDirection({ x: 1, y: 0 });
    h.tick(50);
    const moved = h.controller.snapshot().position.x;

    movable = false;
    h.tick(50);
    expect(h.controller.snapshot().position.x).toBe(moved);
  });
});
