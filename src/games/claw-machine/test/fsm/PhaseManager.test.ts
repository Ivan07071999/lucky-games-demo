import { describe, expect, it, vi } from 'vitest';

import {
  PhaseManager,
  type Phase,
  type PhaseRegistry,
  type PhaseSink,
} from '../../src/fsm/PhaseManager';
import { ClawPhaseName, clawPhaseTransitions } from '../../src/fsm/transitions';

type Graph = typeof clawPhaseTransitions;

class StubPhase<Name extends ClawPhaseName> implements Phase<Name, Graph[Name][number]> {
  readonly name: Name;
  private readonly next: Graph[Name][number];
  readonly enter = vi.fn<(signal: AbortSignal) => Promise<Graph[Name][number]>>();
  readonly exit = vi.fn<() => void>();

  constructor(name: Name, next: Graph[Name][number]) {
    this.name = name;
    this.next = next;
    this.enter.mockImplementation(async (signal: AbortSignal) => {
      if (signal.aborted) throw signal.reason ?? new DOMException('Aborted', 'AbortError');
      return this.next;
    });
  }
}

class ChooserPhase<Name extends ClawPhaseName> implements Phase<Name, Graph[Name][number]> {
  readonly name: Name;
  private readonly pick: () => Graph[Name][number];

  constructor(name: Name, pick: () => Graph[Name][number]) {
    this.name = name;
    this.pick = pick;
  }

  async enter(signal: AbortSignal): Promise<Graph[Name][number]> {
    void signal;
    return this.pick();
  }
}

function buildLinearPhases(): PhaseRegistry<ClawPhaseName, Graph> {
  return Object.fromEntries(
    (Object.values(ClawPhaseName) as ClawPhaseName[]).map((name) => [
      name,
      new StubPhase(name, clawPhaseTransitions[name][0]),
    ]),
  ) as unknown as PhaseRegistry<ClawPhaseName, Graph>;
}

describe('PhaseManager (harness)', () => {
  it('re-enters idle after returning along valid transitions', async () => {
    const phases = buildLinearPhases();
    const idle = phases[ClawPhaseName.idle] as StubPhase<typeof ClawPhaseName.idle>;
    const returning = phases[ClawPhaseName.returning] as StubPhase<typeof ClawPhaseName.returning>;
    idle.enter.mockImplementation(async (signal) => {
      if (returning.enter.mock.calls.length > 0) {
        await new Promise<void>((_resolve, reject) => {
          const onAbort = (): void => {
            signal.removeEventListener('abort', onAbort);
            reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
          };
          signal.addEventListener('abort', onAbort);
        });
      }
      if (signal.aborted) throw signal.reason ?? new DOMException('Aborted', 'AbortError');
      return ClawPhaseName.descending;
    });
    const sink: PhaseSink<ClawPhaseName> = { setPhase: vi.fn() };
    const cleanup = vi.fn();
    const manager = new PhaseManager<ClawPhaseName, Graph>(
      ClawPhaseName.booting,
      phases,
      clawPhaseTransitions,
      cleanup,
      sink,
    );

    const run = manager.start();
    await vi.waitFor(() => expect(returning.enter).toHaveBeenCalledOnce());
    await vi.waitFor(() => expect(idle.enter).toHaveBeenCalledTimes(2));
    expect(sink.setPhase).toHaveBeenLastCalledWith(ClawPhaseName.idle);
    expect(manager.currentState).toBe(ClawPhaseName.idle);
    manager.stop();
    await run;
    expect(cleanup).toHaveBeenCalledOnce();
  });

  it('calls exit when leaving a phase and notifies the phase sink', async () => {
    const booting = new StubPhase(ClawPhaseName.booting, ClawPhaseName.idle);
    const idle = new StubPhase(ClawPhaseName.idle, ClawPhaseName.descending);
    idle.enter.mockImplementation(
      (signal) =>
        new Promise((_resolve, reject) => {
          const onAbort = (): void => {
            signal.removeEventListener('abort', onAbort);
            reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
          };
          signal.addEventListener('abort', onAbort);
        }),
    );
    const phases = {
      ...buildLinearPhases(),
      [ClawPhaseName.booting]: booting,
      [ClawPhaseName.idle]: idle,
    } as PhaseRegistry<ClawPhaseName, Graph>;
    const sink: PhaseSink<ClawPhaseName> = { setPhase: vi.fn() };
    const manager = new PhaseManager<ClawPhaseName, Graph>(
      ClawPhaseName.booting,
      phases,
      clawPhaseTransitions,
      vi.fn(),
      sink,
    );

    const run = manager.start();
    await vi.waitFor(() => expect(idle.enter).toHaveBeenCalled());
    manager.stop();
    await run;

    expect(booting.exit).toHaveBeenCalledOnce();
    expect(sink.setPhase).toHaveBeenCalledWith(ClawPhaseName.booting);
    expect(sink.setPhase).toHaveBeenCalledWith(ClawPhaseName.idle);
    expect(sink.setPhase).toHaveBeenLastCalledWith(null);
  });

  it('throws on invalid transition, stops, and runs cleanup', async () => {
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

  it('throws when a registry entry name does not match its key', async () => {
    const wrongKeyed = {
      name: ClawPhaseName.idle,
      enter: async () => ClawPhaseName.idle,
    } as unknown as Phase<typeof ClawPhaseName.booting, typeof ClawPhaseName.idle>;
    const phases = {
      ...buildLinearPhases(),
      [ClawPhaseName.booting]: wrongKeyed,
    } as PhaseRegistry<ClawPhaseName, Graph>;
    const cleanup = vi.fn();
    const manager = new PhaseManager<ClawPhaseName, Graph>(
      ClawPhaseName.booting,
      phases,
      clawPhaseTransitions,
      cleanup,
    );

    await expect(manager.start()).rejects.toThrow('Phase booting has the wrong name');
    expect(manager.isStopped).toBe(true);
    expect(cleanup).toHaveBeenCalledOnce();
  });

  it('stops on enter errors and swallows rejection if already stopped', async () => {
    const booting = new StubPhase(ClawPhaseName.booting, ClawPhaseName.idle);
    booting.enter.mockRejectedValueOnce(new Error('enter failed'));
    const phases = {
      ...buildLinearPhases(),
      [ClawPhaseName.booting]: booting,
    } as PhaseRegistry<ClawPhaseName, Graph>;
    const cleanup = vi.fn();
    const manager = new PhaseManager<ClawPhaseName, Graph>(
      ClawPhaseName.booting,
      phases,
      clawPhaseTransitions,
      cleanup,
    );

    await expect(manager.start()).rejects.toThrow('enter failed');
    expect(manager.isStopped).toBe(true);
    expect(cleanup).toHaveBeenCalledOnce();
  });

  it('ignores duplicate start and stop calls', async () => {
    const idle = new StubPhase(ClawPhaseName.idle, ClawPhaseName.descending);
    idle.enter.mockImplementation(
      (signal) =>
        new Promise((_resolve, reject) => {
          const onAbort = (): void => {
            signal.removeEventListener('abort', onAbort);
            reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
          };
          signal.addEventListener('abort', onAbort);
        }),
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

    const first = manager.start();
    await vi.waitFor(() => expect(manager.currentState).toBe(ClawPhaseName.idle));
    await manager.start();
    manager.stop();
    manager.stop();
    await first;

    expect(cleanup).toHaveBeenCalledOnce();
    expect(manager.isStopped).toBe(true);
  });
});
