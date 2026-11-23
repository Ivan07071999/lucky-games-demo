import { describe, expect, it, vi } from 'vitest';

import { AnimationRunner } from '../../../src/controllers/claw-controller/AnimationRunner';
import { createTickerHarness } from './ticker-harness';

describe('AnimationRunner (harness)', () => {
  it('resolves immediately when the signal is already aborted', async () => {
    const { application } = createTickerHarness();
    const runner = new AnimationRunner(application);
    const progress = vi.fn();
    const controller = new AbortController();
    controller.abort();

    await runner.run(500, controller.signal, progress);

    expect(progress).not.toHaveBeenCalled();
  });

  it('sets progress to 1 and resolves when duration is zero or negative', async () => {
    const { application } = createTickerHarness();
    const runner = new AnimationRunner(application);
    const progress = vi.fn();
    const signal = new AbortController().signal;

    await runner.run(0, signal, progress);
    expect(progress).toHaveBeenCalledWith(1);

    progress.mockClear();
    await runner.run(-10, signal, progress);
    expect(progress).toHaveBeenCalledWith(1);
  });

  it('drives progress through the application ticker until completion', async () => {
    const { application, tick } = createTickerHarness();
    const runner = new AnimationRunner(application);
    const progress = vi.fn();
    const signal = new AbortController().signal;

    const done = runner.run(100, signal, progress);
    expect(progress).not.toHaveBeenCalled();

    tick(40);
    expect(progress).toHaveBeenLastCalledWith(0.4);

    tick(80);
    expect(progress).toHaveBeenLastCalledWith(1);

    await done;
  });

  it('stops the ticker and resolves when the signal is aborted mid-run', async () => {
    const { application, callbacks, tick } = createTickerHarness();
    const runner = new AnimationRunner(application);
    const progress = vi.fn();
    const controller = new AbortController();

    const done = runner.run(1000, controller.signal, progress);
    tick(30);
    controller.abort();
    await done;

    expect(progress.mock.calls.length).toBeGreaterThan(0);
    expect(callbacks.size).toBe(0);
  });
});
