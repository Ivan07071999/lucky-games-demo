import './controllers/claw-controller/canvasJSDOMBoundary';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { AnimationRunner } from '../src/controllers/claw-controller/AnimationRunner';
import { ClawController } from '../src/controllers/claw-controller/ClawController';
import { ClawGrabService } from '../src/controllers/claw-controller/ClawGrabService';
import { ClawMovement } from '../src/controllers/claw-controller/ClawMovement';
import { ClawRig } from '../src/mechanics/ClawRig';
import { ClawSway } from '../src/mechanics/ClawSway';
import { performGrab } from '../src/mechanics/performGrab';
import type { Toy } from '../src/mechanics/ToyField';
import { ToyField } from '../src/mechanics/ToyField';
import { ToyPhysicsWorld } from '../src/mechanics/ToyPhysicsWorld';
import type { ClawSceneMotionView } from '../src/scene/clawSceneTypes';

import { defaultGameplay, seedToy, singleToyField } from './setup/heap';
import { createTickerHarness, motionSceneStub } from './controllers/claw-controller/ticker-harness';

const gameplay = defaultGameplay;

function fieldToy(id: string, x: number, y: number): Toy {
  return seedToy(id, x, y);
}

describe('claw rig movement and clamp', () => {
  it('clamps planar travel and depth to gameplay ranges', () => {
    const rig = new ClawRig(gameplay);
    const travel = gameplay.clawTravelBounds;
    rig.setPosition(-50, 9999);
    const pos = rig.snapshot().position;
    expect(pos.x).toBe(travel.x);
    expect(pos.y).toBe(travel.y + travel.height);
    rig.setZ(-1);
    expect(rig.snapshot().position.z).toBe(gameplay.zRange.min);
    rig.setZ(999);
    expect(rig.snapshot().position.z).toBe(gameplay.zRange.max);
  });

  it('tracks grab depth threshold for pickup', () => {
    const rig = new ClawRig(gameplay, { z: gameplay.zRange.max });
    expect(rig.isAtGrabDepth()).toBe(false);
    rig.setZ(gameplay.grabDepthZ);
    expect(rig.isAtGrabDepth()).toBe(true);
  });
});

describe('claw sway', () => {
  it('damps offsets and clamps large pivot jumps', () => {
    const sway = new ClawSway(0);
    const first = sway.update(40, 0.05);
    const second = sway.update(40, 0.05);
    expect(Math.abs(second)).toBeLessThan(Math.abs(first));
    sway.update(250, 0.1);
    const clamped = sway.update(250, 0.1);
    expect(Math.abs(clamped)).toBeLessThanOrEqual(18);
    sway.reset(250);
    expect(sway.update(250, 1 / 60)).toBe(0);
  });
});

describe('claw movement and animation', () => {
  it('accelerates with input, brakes on release, and respects canMove', () => {
    const rig = new ClawRig(gameplay);
    const { application } = createTickerHarness();
    const movement = new ClawMovement(rig, () => true, new AnimationRunner(application));
    movement.start();
    const origin = rig.snapshot().position.x;

    movement.setDirection({ x: 1, y: 0 });
    movement.update(0.016);
    const mid = rig.snapshot().position.x;
    movement.update(0.016);
    const fast = rig.snapshot().position.x;
    expect(fast - mid).toBeGreaterThan(mid - origin);

    movement.setDirection({ x: 0, y: 0 });
    const beforeBrake = rig.snapshot().position.x;
    movement.update(0.016);
    expect(rig.snapshot().position.x - beforeBrake).toBeLessThan(fast - mid);

    let allowed = true;
    const gated = new ClawMovement(rig, () => allowed, new AnimationRunner(application));
    gated.start();
    gated.setDirection({ x: 1, y: 0 });
    gated.update(0.05);
    const frozenAt = rig.snapshot().position.x;
    allowed = false;
    gated.update(0.05);
    expect(rig.snapshot().position.x).toBe(frozenAt);
  });

  it('lands on exact targets after animateTo completes', async () => {
    const rig = new ClawRig(gameplay, { x: 100, y: 100, z: 200 });
    const { application, tick } = createTickerHarness();
    const movement = new ClawMovement(rig, () => true, new AnimationRunner(application));
    const duration = 120;

    const done = movement.animateTo(
      { x: 220, y: 160, z: 40 },
      duration,
      new AbortController().signal,
      () => undefined,
    );
    tick(duration);
    await done;

    const pos = rig.snapshot().position;
    expect(pos.x).toBeCloseTo(220, 0);
    expect(pos.y).toBeCloseTo(160, 0);
    expect(pos.z).toBeCloseTo(40, 0);
  });

  it('stops animation and clears ticker callbacks when aborted', async () => {
    const rig = new ClawRig(gameplay);
    const { application, callbacks, tick } = createTickerHarness();
    const movement = new ClawMovement(rig, () => true, new AnimationRunner(application));
    const controller = new AbortController();
    const startX = rig.snapshot().position.x;

    const done = movement.animateTo({ x: startX + 200 }, 4000, controller.signal, () => undefined);
    tick(40);
    controller.abort();
    await done;
    expect(callbacks.size).toBe(0);
    expect(rig.snapshot().position.x).toBeLessThan(startX + 200);
  });
});

describe('claw grab carry and release', () => {
  it('carries a toy through attach and detaches on release', () => {
    const rig = new ClawRig(gameplay);
    expect(rig.attachToy('prize')).toBe(true);
    expect(rig.snapshot()).toMatchObject({ isOpen: false, carriedToyId: 'prize' });
    expect(() => rig.open()).toThrow(/carrying a toy/);
    expect(rig.detachCarriedToy()).toBe('prize');
    expect(rig.snapshot()).toMatchObject({ isOpen: true, carriedToyId: null });
  });

  it('succeeds and misses grabs through performGrab with deterministic random', () => {
    const winCtx = singleToyField(240, 200);
    const winRig = new ClawRig(gameplay, { x: 240, y: 200, z: gameplay.grabDepthZ });
    const win = performGrab(winRig, winCtx.field, gameplay, () => true, gameplay.grabDepthZ, {
      successChance: 0.5,
      random: () => 0.01,
    });
    expect(win.attached).toBe(true);
    expect(winCtx.field.getToy('solo')!.state).toBe('grabbed');

    const missCtx = singleToyField(240, 200);
    const missRig = new ClawRig(gameplay, { x: 240, y: 200, z: gameplay.grabDepthZ });
    const miss = performGrab(missRig, missCtx.field, gameplay, () => true, gameplay.grabDepthZ, {
      successChance: 0.5,
      random: () => 0.99,
    });
    expect(miss.attached).toBe(false);
    expect(missCtx.field.getToy('solo')!.state).toBe('onField');
  });

  it('wires grab service success, miss retry, and out-of-reach results', () => {
    const toy = fieldToy('svc', 240, 200);
    const field = new ToyField(gameplay, [toy]);
    const physics = new ToyPhysicsWorld(field);
    const rig = new ClawRig(gameplay, { x: toy.x, y: toy.y, z: 0 });
    rig.close();

    const lucky = new ClawGrabService(rig, field, physics, () => 0);
    lucky.prepareGrabDepth();
    const hit = lucky.tryGrab();
    expect(hit.attached).toBe(true);

    const missField = new ToyField(gameplay, [fieldToy('retry', 240, 200)]);
    const missRig = new ClawRig(gameplay, { x: 240, y: 200, z: 0 });
    missRig.close();
    const missPhysics = new ToyPhysicsWorld(missField);
    const miss = new ClawGrabService(missRig, missField, missPhysics, () => 0.99);
    miss.prepareGrabDepth();
    expect(miss.tryGrab().attached).toBe(false);
    expect(miss.tryGrab().attached).toBe(true);

    const farField = new ToyField(gameplay, [fieldToy('far', 50, 50)]);
    const farRig = new ClawRig(gameplay, { x: 400, y: 300, z: 0 });
    const farGrab = new ClawGrabService(farRig, farField, new ToyPhysicsWorld(farField), () => 0);
    expect(farGrab.tryGrab().attached).toBe(false);
  });
});

describe('claw controller lifecycle', () => {
  const running: ClawController[] = [];

  afterEach(() => {
    for (const controller of running) {
      controller.stop();
    }
    running.length = 0;
    vi.restoreAllMocks();
  });

  function createController(random: () => number = () => 0) {
    const harness = createTickerHarness();
    const toy = fieldToy('ctrl', 240, 200);
    const field = new ToyField(gameplay, [toy]);
    const scene = motionSceneStub() as ClawSceneMotionView;
    const controller = new ClawController(harness.application, scene, () => true, field, random);
    return { controller, ...harness, field, toy };
  }

  it('subscribes to ticker once and removes it on repeated stop', () => {
    const { controller, callbacks } = createController();
    running.push(controller);
    controller.start();
    controller.start();
    expect(callbacks.size).toBe(1);
    controller.stop();
    controller.stop();
    expect(callbacks.size).toBe(0);
  });

  it('runs grab at the toy position after moving to the exact target', async () => {
    const { controller, tick, toy, field, callbacks } = createController(() => 0);
    running.push(controller);
    controller.start();
    controller.closeClaw();
    await controller.animateTo({ x: toy.x, y: toy.y, z: 0 }, 0, new AbortController().signal);
    controller.prepareGrabDepth();
    const result = controller.tryGrab();
    expect(result.attached).toBe(true);
    expect(controller.snapshot().carriedToyId).toBe(toy.id);
    expect(field.getToy(toy.id)?.state).toBe('grabbed');
    tick(16);
    controller.stop();
    expect(callbacks.size).toBe(0);
  });
});
