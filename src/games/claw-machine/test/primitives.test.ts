import { describe, expect, it, vi } from 'vitest';

import { EventWaiter } from '../src/events/EventWaiter';
import type { WaitForEventOptions } from '../src/events/GameEmitter';
import type { ClawGameEvents } from '../src/events/GameEvents';
import { GameEmitter } from '../src/events/GameEmitter';
import { PhaseManager, type Phase, type PhaseRegistry } from '../src/fsm/PhaseManager';
import { ClawPhaseName, clawPhaseTransitions } from '../src/fsm/transitions';

type Graph = typeof clawPhaseTransitions;

class ChooserPhase<Name extends ClawPhaseName> implements Phase<Name, Graph[Name][number]> {
  readonly name: Name;
  private readonly pick: () => Graph[Name][number];

  constructor(name: Name, pick: () => Graph[Name][number]) {
    this.name = name;
    this.pick = pick;
  }

  async enter(): Promise<Graph[Name][number]> {
    return this.pick();
  }
}

class StubPhase<Name extends ClawPhaseName> implements Phase<Name, Graph[Name][number]> {
  readonly name: Name;
  readonly enter: Phase<Name, Graph[Name][number]>['enter'];
  readonly exit = vi.fn();

  constructor(phaseName: Name) {
    this.name = phaseName;
    this.enter = vi.fn(async () => clawPhaseTransitions[phaseName][0] as Graph[Name][number]);
  }
}

function buildLinearPhases(): PhaseRegistry<ClawPhaseName, Graph> {
  return Object.fromEntries(
    (Object.values(ClawPhaseName) as ClawPhaseName[]).map((name) => [name, new StubPhase(name)]),
  ) as unknown as PhaseRegistry<ClawPhaseName, Graph>;
}

type Payload = { value: number };

function createWaiterHarness(options: WaitForEventOptions<Payload> = {}) {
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

describe('claw generic primitives (behavior)', () => {
  it('rejects invalid FSM transitions and runs cleanup', async () => {
    const idle = new ChooserPhase(
      ClawPhaseName.idle,
      () => ClawPhaseName.ascending as Graph[typeof ClawPhaseName.idle][number],
    );
    const phases = {
      ...buildLinearPhases(),
      [ClawPhaseName.idle]: idle,
    } as PhaseRegistry<ClawPhaseName, Graph>;
    const cleanup = vi.fn();
    const manager = new PhaseManager<ClawPhaseName, Graph>(
      ClawPhaseName.booting,
      phases,
      clawPhaseTransitions,
      cleanup,
    );

    await expect(manager.start()).rejects.toThrow('Invalid phase transition: idle -> ascending');
    expect(manager.isStopped).toBe(true);
    expect(cleanup).toHaveBeenCalledOnce();
    expect(manager.currentState).toBeNull();
  });

  describe('EventWaiter', () => {
    it('cancels on abort and unsubscribes', async () => {
      const controller = new AbortController();
      const { waiter, unsubscribe } = createWaiterHarness({ signal: controller.signal });

      waiter.start();
      controller.abort(new DOMException('nope', 'AbortError'));
      await expect(waiter.promise).rejects.toBeInstanceOf(DOMException);
      expect(unsubscribe).toHaveBeenCalledOnce();
    });

    it('rejects after timeout and clears listeners', async () => {
      vi.useFakeTimers();
      const { waiter, unsubscribe } = createWaiterHarness({ timeoutMs: 40 });

      waiter.start();
      const rejection = expect(waiter.promise).rejects.toThrow(/did not arrive within 40 ms/);
      await vi.advanceTimersByTimeAsync(40);
      await rejection;
      expect(unsubscribe).toHaveBeenCalledOnce();
      vi.useRealTimers();
    });

    it('removes abort listener after resolving', async () => {
      const { waiter, emit, unsubscribe } = createWaiterHarness();
      waiter.start();
      emit({ value: 7 });
      await expect(waiter.promise).resolves.toEqual({ value: 7 });
      expect(unsubscribe).toHaveBeenCalledOnce();
    });
  });

  describe('GameEmitter edge contracts', () => {
    it('unsubscribes via off() and honors AbortSignal on on()', () => {
      const emitter = new GameEmitter<ClawGameEvents>();
      const listener = vi.fn();
      const controller = new AbortController();

      const off = emitter.on('ui:dropRequested', listener, { signal: controller.signal });
      emitter.emit('ui:dropRequested');
      expect(listener).toHaveBeenCalledOnce();

      off();
      emitter.emit('ui:dropRequested');
      expect(listener).toHaveBeenCalledOnce();

      const abortedListener = vi.fn();
      emitter.on('ui:dropRequested', abortedListener, { signal: controller.signal });
      controller.abort();
      emitter.emit('ui:dropRequested');
      expect(abortedListener).not.toHaveBeenCalled();
    });

    it('propagates listener errors without silencing other listeners', () => {
      const emitter = new GameEmitter<ClawGameEvents>();
      const ok = vi.fn();
      emitter.on('prize:deliveryCommitted', ok);
      emitter.on('prize:deliveryCommitted', () => {
        throw new Error('listener boom');
      });
      const payload = { prize: { id: 'p', toyType: 'ghost' as const } };

      expect(() => emitter.emit('prize:deliveryCommitted', payload)).toThrow(/listener boom/);
      expect(ok).toHaveBeenCalledWith(payload);
    });
  });
});
