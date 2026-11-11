import { describe, expect, it, vi } from 'vitest';
import { ClawPhaseName, clawPhaseTransitions } from './transitions';
import { PhaseManager, type Phase, type PhaseRegistry } from './PhaseManager';

type Graph = typeof clawPhaseTransitions;

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

class ImmediatePhase<Name extends ClawPhaseName> implements Phase<Name, Graph[Name][number]> {
  readonly name: Name;
  private readonly next: Graph[Name][number];
  readonly entered = vi.fn<(signal: AbortSignal) => Promise<Graph[Name][number]>>();

  constructor(name: Name, next: Graph[Name][number]) {
    this.name = name;
    this.next = next;
    this.entered.mockImplementation(async (signal: AbortSignal) => {
      if (signal.aborted) throw signal.reason ?? new DOMException('Aborted', 'AbortError');
      return this.next;
    });
  }

  enter(signal: AbortSignal): Promise<Graph[Name][number]> {
    return this.entered(signal);
  }
}

class WaitingPhase implements Phase<typeof ClawPhaseName.idle, typeof ClawPhaseName.descending> {
  readonly name = ClawPhaseName.idle;
  private readonly gate = deferred<typeof ClawPhaseName.descending>();

  enter(signal: AbortSignal): Promise<typeof ClawPhaseName.descending> {
    return new Promise((resolve, reject) => {
      const onAbort = (): void => {
        signal.removeEventListener('abort', onAbort);
        reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
      };
      signal.addEventListener('abort', onAbort);
      void this.gate.promise.then((next) => {
        signal.removeEventListener('abort', onAbort);
        resolve(next);
      }, reject);
    });
  }

  resume(): void {
    this.gate.resolve(ClawPhaseName.descending);
  }
}

function buildPhases(): PhaseRegistry<ClawPhaseName, Graph> {
  return {
    [ClawPhaseName.booting]: new ImmediatePhase(ClawPhaseName.booting, ClawPhaseName.idle),
    [ClawPhaseName.idle]: new ImmediatePhase(ClawPhaseName.idle, ClawPhaseName.descending),
    [ClawPhaseName.descending]: new ImmediatePhase(
      ClawPhaseName.descending,
      ClawPhaseName.grabbing,
    ),
    [ClawPhaseName.grabbing]: new ImmediatePhase(ClawPhaseName.grabbing, ClawPhaseName.ascending),
    [ClawPhaseName.ascending]: new ImmediatePhase(
      ClawPhaseName.ascending,
      ClawPhaseName.delivering,
    ),
    [ClawPhaseName.delivering]: new ImmediatePhase(
      ClawPhaseName.delivering,
      ClawPhaseName.releasing,
    ),
    [ClawPhaseName.releasing]: new ImmediatePhase(
      ClawPhaseName.releasing,
      ClawPhaseName.presenting,
    ),
    [ClawPhaseName.presenting]: new ImmediatePhase(
      ClawPhaseName.presenting,
      ClawPhaseName.returning,
    ),
    [ClawPhaseName.returning]: new ImmediatePhase(ClawPhaseName.returning, ClawPhaseName.idle),
  };
}

describe('PhaseManager', () => {
  it('walks booting then idle along explicit transitions', async () => {
    const booting = new ImmediatePhase(ClawPhaseName.booting, ClawPhaseName.idle);
    const idle = new WaitingPhase();
    const phases = {
      ...buildPhases(),
      [ClawPhaseName.booting]: booting,
      [ClawPhaseName.idle]: idle,
    } as PhaseRegistry<ClawPhaseName, Graph>;
    const cleanup = vi.fn();
    const manager = new PhaseManager<ClawPhaseName, Graph>(
      ClawPhaseName.booting,
      phases,
      clawPhaseTransitions,
      cleanup,
    );

    const run = manager.start();
    await vi.waitFor(() => expect(booting.entered).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(manager.currentState).toBe(ClawPhaseName.idle));

    manager.stop();
    await run;
    expect(cleanup).toHaveBeenCalledOnce();
    expect(manager.isStopped).toBe(true);
    expect(manager.currentState).toBeNull();
  });

  it('aborts an in-flight phase on stop and does not advance', async () => {
    const idle = new WaitingPhase();
    const phases = {
      ...buildPhases(),
      [ClawPhaseName.idle]: idle,
    } as PhaseRegistry<ClawPhaseName, Graph>;
    const cleanup = vi.fn();
    const manager = new PhaseManager<ClawPhaseName, Graph>(
      ClawPhaseName.booting,
      phases,
      clawPhaseTransitions,
      cleanup,
    );

    const run = manager.start();
    await vi.waitFor(() => expect(manager.currentState).toBe(ClawPhaseName.idle));

    manager.stop();
    idle.resume();
    await run;

    expect(manager.isStopped).toBe(true);
    const descending = phases[ClawPhaseName.descending] as ImmediatePhase<
      typeof ClawPhaseName.descending
    >;
    expect(descending.entered).not.toHaveBeenCalled();
  });
});
