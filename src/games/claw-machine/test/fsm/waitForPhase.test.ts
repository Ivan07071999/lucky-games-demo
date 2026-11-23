import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { waitForPhase } from '../../src/fsm/waitForPhase';

describe('waitForPhase', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('resolves after the requested duration when the signal stays active', async () => {
    const controller = new AbortController();
    let resolved = false;
    const done = waitForPhase(500, controller.signal).then(() => {
      resolved = true;
    });

    await vi.advanceTimersByTimeAsync(499);
    expect(resolved).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    await done;
    expect(resolved).toBe(true);
  });

  it('resolves immediately when the signal is already aborted', async () => {
    await expect(waitForPhase(10_000, AbortSignal.abort())).resolves.toBeUndefined();
  });

  it('resolves early on abort and does not wait for the timer', async () => {
    const controller = new AbortController();
    const done = waitForPhase(5_000, controller.signal);

    controller.abort();
    await expect(done).resolves.toBeUndefined();

    await vi.advanceTimersByTimeAsync(5_000);
  });

  it('removes the abort listener after the timer fires', async () => {
    const controller = new AbortController();
    const addSpy = vi.spyOn(controller.signal, 'addEventListener');
    const removeSpy = vi.spyOn(controller.signal, 'removeEventListener');

    const done = waitForPhase(100, controller.signal);
    await vi.advanceTimersByTimeAsync(100);
    await done;

    expect(addSpy).toHaveBeenCalledWith('abort', expect.any(Function), { once: true });
    expect(removeSpy).toHaveBeenCalledWith('abort', expect.any(Function));
    addSpy.mockRestore();
    removeSpy.mockRestore();
  });
});
