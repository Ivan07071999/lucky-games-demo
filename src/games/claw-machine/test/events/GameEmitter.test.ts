import { describe, expect, it, vi } from 'vitest';

import type { ClawGameEvents } from '../../src/events/GameEvents';
import { GameEmitter } from '../../src/events/GameEmitter';

describe('GameEmitter', () => {
  it('unsubscribes listeners and supports AbortSignal on on()', () => {
    const emitter = new GameEmitter<ClawGameEvents>();
    const listener = vi.fn();
    const controller = new AbortController();

    const unsubscribe = emitter.on('ui:dropRequested', listener, { signal: controller.signal });
    emitter.emit('ui:dropRequested');
    expect(listener).toHaveBeenCalledOnce();

    unsubscribe();
    emitter.emit('ui:dropRequested');
    expect(listener).toHaveBeenCalledOnce();

    const abortedListener = vi.fn();
    emitter.on('ui:dropRequested', abortedListener, { signal: controller.signal });
    controller.abort();
    emitter.emit('ui:dropRequested');
    expect(abortedListener).not.toHaveBeenCalled();
  });

  it('waitFor resolves when the event is emitted', async () => {
    const emitter = new GameEmitter<ClawGameEvents>();
    const wait = emitter.waitFor('game:bootComplete');
    emitter.emit('game:bootComplete');
    await expect(wait).resolves.toBeUndefined();
  });

  it('waitFor rejects when AbortSignal aborts before the event', async () => {
    const emitter = new GameEmitter<ClawGameEvents>();
    const controller = new AbortController();
    const wait = emitter.waitFor('game:bootComplete', { signal: controller.signal });

    controller.abort(new DOMException('stopped', 'AbortError'));
    await expect(wait).rejects.toBeInstanceOf(DOMException);

    emitter.emit('game:bootComplete');
  });

  it('waitFor rejects after timeoutMs and tears down the subscription', async () => {
    vi.useFakeTimers();
    const emitter = new GameEmitter<ClawGameEvents>();

    const wait = emitter.waitFor('game:bootComplete', { timeoutMs: 50 });
    const rejection = expect(wait).rejects.toThrow(/did not arrive within 50 ms/);

    await vi.advanceTimersByTimeAsync(50);
    await rejection;

    const waitAgain = emitter.waitFor('game:bootComplete');
    emitter.emit('game:bootComplete');
    await expect(waitAgain).resolves.toBeUndefined();
    vi.useRealTimers();
  });

  it('destroy during waitFor rejects, removes listeners and ignores later emits', async () => {
    const emitter = new GameEmitter<ClawGameEvents>();
    const sideListener = vi.fn();
    emitter.on('ui:dropRequested', sideListener);

    const wait = emitter.waitFor('ui:dropRequested');
    emitter.destroy();

    await expect(wait).rejects.toThrow(/destroyed/);
    await expect(emitter.waitFor('ui:dropRequested')).rejects.toThrow(/destroyed/);
    expect(() => emitter.on('ui:dropRequested', () => undefined)).toThrow(/destroyed/);

    emitter.emit('ui:dropRequested');
    expect(sideListener).not.toHaveBeenCalled();
  });
});
