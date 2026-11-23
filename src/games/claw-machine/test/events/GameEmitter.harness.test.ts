import { describe, expect, it, vi } from 'vitest';

import type { ClawGameEvents } from '../../src/events/GameEvents';
import { GameEmitter } from '../../src/events/GameEmitter';
import { ClawPhaseName } from '../../src/fsm';

const samplePrize = { id: 'p-1', toyType: 'plush' } as const;

describe('GameEmitter (harness)', () => {
  it('delivers typed payloads to on() listeners', () => {
    const emitter = new GameEmitter<ClawGameEvents>();
    const bootFailed = vi.fn();
    const phaseChanged = vi.fn();
    const roundPresented = vi.fn();

    emitter.on('game:bootFailed', bootFailed);
    emitter.on('game:phaseChanged', phaseChanged);
    emitter.on('round:presented', roundPresented);

    emitter.emit('game:bootFailed', { message: 'disk full' });
    emitter.emit('game:phaseChanged', { phase: ClawPhaseName.idle });
    emitter.emit('round:presented', { outcome: 'success', prize: samplePrize });

    expect(bootFailed).toHaveBeenCalledWith({ message: 'disk full' });
    expect(phaseChanged).toHaveBeenCalledWith({ phase: ClawPhaseName.idle });
    expect(roundPresented).toHaveBeenCalledWith({
      outcome: 'success',
      prize: samplePrize,
    });
  });

  it('supports repeated emits and independent off() via unsubscribe', () => {
    const emitter = new GameEmitter<ClawGameEvents>();
    const persistent = vi.fn();
    const onceLike = vi.fn();

    emitter.on('ui:resetFieldRequested', persistent);
    const off = emitter.on('ui:resetFieldRequested', onceLike);

    emitter.emit('ui:resetFieldRequested');
    emitter.emit('ui:resetFieldRequested');
    expect(persistent).toHaveBeenCalledTimes(2);
    expect(onceLike).toHaveBeenCalledTimes(2);

    off();
    emitter.emit('ui:resetFieldRequested');
    expect(persistent).toHaveBeenCalledTimes(3);
    expect(onceLike).toHaveBeenCalledTimes(2);
  });

  it('invokes every listener and isolates failures in other listeners', () => {
    const emitter = new GameEmitter<ClawGameEvents>();
    const ok = vi.fn();
    const throws = vi.fn(() => {
      throw new Error('listener boom');
    });

    emitter.on('prize:deliveryCommitted', ok);
    emitter.on('prize:deliveryCommitted', throws);
    const payload = { prize: samplePrize };

    expect(() => emitter.emit('prize:deliveryCommitted', payload)).toThrow(/listener boom/);
    expect(ok).toHaveBeenCalledWith(payload);
    expect(throws).toHaveBeenCalledWith(payload);
  });

  it('throws AggregateError when multiple listeners fail', () => {
    const emitter = new GameEmitter<ClawGameEvents>();
    emitter.on('prize:deliveryCommitted', () => {
      throw new Error('one');
    });
    emitter.on('prize:deliveryCommitted', () => {
      throw new Error('two');
    });

    try {
      emitter.emit('prize:deliveryCommitted', { prize: samplePrize });
      expect.fail('expected emit to throw');
    } catch (error) {
      expect(error).toBeInstanceOf(AggregateError);
      const aggregate = error as AggregateError;
      expect(aggregate.errors).toHaveLength(2);
      expect(aggregate.message).toMatch(/prize:deliveryCommitted/);
    }
  });

  it('ignores emit after destroy and exposes isDestroyed', () => {
    const emitter = new GameEmitter<ClawGameEvents>();
    const listener = vi.fn();
    emitter.on('ui:dropRequested', listener);

    emitter.destroy();
    expect(emitter.isDestroyed).toBe(true);
    emitter.destroy();
    expect(emitter.isDestroyed).toBe(true);

    emitter.emit('ui:dropRequested');
    expect(listener).not.toHaveBeenCalled();
  });

  it('waitFor honors filter and rejects invalid timeoutMs', async () => {
    const emitter = new GameEmitter<ClawGameEvents>();

    const wait = emitter.waitFor('game:phaseChanged', {
      filter: (e) => e.phase === ClawPhaseName.presenting,
    });
    emitter.emit('game:phaseChanged', { phase: ClawPhaseName.idle });
    emitter.emit('game:phaseChanged', { phase: ClawPhaseName.presenting });
    await expect(wait).resolves.toEqual({ phase: ClawPhaseName.presenting });

    await expect(emitter.waitFor('game:bootComplete', { timeoutMs: -1 })).rejects.toBeInstanceOf(
      RangeError,
    );
    await expect(
      emitter.waitFor('game:bootComplete', { timeoutMs: Number.NaN }),
    ).rejects.toBeInstanceOf(RangeError);
    await expect(
      emitter.waitFor('game:bootComplete', { timeoutMs: Infinity }),
    ).rejects.toBeInstanceOf(RangeError);
  });

  it('waitFor rejects immediately when signal is already aborted', async () => {
    const emitter = new GameEmitter<ClawGameEvents>();
    const controller = new AbortController();
    controller.abort(new Error('already'));

    await expect(
      emitter.waitFor('game:bootComplete', { signal: controller.signal }),
    ).rejects.toEqual(new Error('already'));
  });

  it('returns a no-op unsubscribe when on() is called with an aborted signal', () => {
    const emitter = new GameEmitter<ClawGameEvents>();
    const controller = new AbortController();
    controller.abort();
    const listener = vi.fn();

    const unsubscribe = emitter.on('ui:dropRequested', listener, { signal: controller.signal });
    emitter.emit('ui:dropRequested');
    expect(listener).not.toHaveBeenCalled();
    expect(() => unsubscribe()).not.toThrow();
  });

  it('no-ops emit when there are no listeners for the event name', () => {
    const emitter = new GameEmitter<ClawGameEvents>();
    expect(() => emitter.emit('game:bootComplete')).not.toThrow();
  });
});
