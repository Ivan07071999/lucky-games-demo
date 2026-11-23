import { describe, expect, it, vi } from 'vitest';

import { EventWaiter } from '../../src/events/EventWaiter';
import type { WaitForEventOptions } from '../../src/events/GameEmitter';

type Payload = { value: number };

function createHarness(options: WaitForEventOptions<Payload> = {}) {
  let listener: ((payload: Payload) => void) | undefined;
  const unsubscribe = vi.fn();
  const subscribe = vi.fn((onEvent: (payload: Payload) => void) => {
    listener = onEvent;
    return unsubscribe;
  });
  const onSettled = vi.fn();
  const waiter = new EventWaiter<Payload>('demo:event', subscribe, options, onSettled);

  return {
    waiter,
    subscribe,
    unsubscribe,
    onSettled,
    emit: (payload: Payload) => listener?.(payload),
  };
}

describe('EventWaiter', () => {
  it('resolves with the first matching payload and tears down', async () => {
    const { waiter, subscribe, unsubscribe, onSettled, emit } = createHarness();

    waiter.start();
    expect(subscribe).toHaveBeenCalledOnce();

    emit({ value: 1 });
    emit({ value: 2 });
    await expect(waiter.promise).resolves.toEqual({ value: 1 });
    expect(unsubscribe).toHaveBeenCalledOnce();
    expect(onSettled).toHaveBeenCalledOnce();
  });

  it('ignores payloads that fail filter until one passes', async () => {
    const { waiter, emit } = createHarness({ filter: (p) => p.value > 1 });

    waiter.start();
    emit({ value: 1 });
    emit({ value: 2 });
    await expect(waiter.promise).resolves.toEqual({ value: 2 });
  });

  it('rejects when filter throws', async () => {
    const boom = new Error('filter failed');
    const { waiter, emit } = createHarness({
      filter: () => {
        throw boom;
      },
    });

    waiter.start();
    emit({ value: 1 });
    await expect(waiter.promise).rejects.toBe(boom);
  });

  it('rejects when subscribe throws before listening', async () => {
    const boom = new Error('subscribe failed');
    const onSettled = vi.fn();
    const waiter = new EventWaiter<Payload>(
      'demo:event',
      () => {
        throw boom;
      },
      {},
      onSettled,
    );

    waiter.start();
    await expect(waiter.promise).rejects.toBe(boom);
    expect(onSettled).toHaveBeenCalledOnce();
  });

  it('cancel rejects and is a no-op after settle', async () => {
    const { waiter, onSettled } = createHarness();
    const reason = new Error('manual cancel');

    waiter.start();
    waiter.cancel(reason);
    await expect(waiter.promise).rejects.toBe(reason);
    expect(onSettled).toHaveBeenCalledOnce();

    waiter.cancel(new Error('late'));
    await expect(waiter.promise).rejects.toBe(reason);
  });

  it('rejects when AbortSignal aborts and clears abort listener', async () => {
    const controller = new AbortController();
    const { waiter, unsubscribe } = createHarness({ signal: controller.signal });

    waiter.start();
    controller.abort(new DOMException('nope', 'AbortError'));
    await expect(waiter.promise).rejects.toBeInstanceOf(DOMException);
    expect(unsubscribe).toHaveBeenCalledOnce();
  });

  it('rejects after timeoutMs', async () => {
    vi.useFakeTimers();
    const { waiter } = createHarness({ timeoutMs: 25 });

    waiter.start();
    const rejection = expect(waiter.promise).rejects.toThrow(/did not arrive within 25 ms/);
    await vi.advanceTimersByTimeAsync(25);
    await rejection;
    vi.useRealTimers();
  });

  it('start is idempotent while pending and after settle', async () => {
    const { waiter, subscribe, emit } = createHarness();

    waiter.start();
    waiter.start();
    expect(subscribe).toHaveBeenCalledOnce();

    emit({ value: 0 });
    await waiter.promise;
    subscribe.mockClear();
    waiter.start();
    expect(subscribe).not.toHaveBeenCalled();
  });

  it('resolves when the event arrives synchronously during start', async () => {
    const onSettled = vi.fn();
    const waiter = new EventWaiter<Payload>(
      'sync:event',
      (listener) => {
        listener({ value: 42 });
        return () => undefined;
      },
      {},
      onSettled,
    );

    waiter.start();
    await expect(waiter.promise).resolves.toEqual({ value: 42 });
    expect(onSettled).toHaveBeenCalledOnce();
  });
});
