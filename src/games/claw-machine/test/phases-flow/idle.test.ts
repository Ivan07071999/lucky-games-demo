import { describe, expect, it, vi } from 'vitest';

import type { ClawGameEvents } from '../../src/events/GameEvents';
import { GameEmitter } from '../../src/events/GameEmitter';
import { ClawPhaseName } from '../../src/fsm';
import { createIdlePhase } from '../../src/phases-flow/idle';
import { GameStore } from '../../src/stores/GameStore';

describe('createIdlePhase (harness)', () => {
  it('updates HUD on enter before accepting a drop request', async () => {
    const store = new GameStore();
    const events = new GameEmitter<ClawGameEvents>();
    const updateHud = vi.fn();
    const phase = createIdlePhase(store, events, updateHud);

    expect(phase.name).toBe(ClawPhaseName.idle);

    store.setPhase(ClawPhaseName.idle);
    const pending = phase.enter(new AbortController().signal);
    expect(updateHud).toHaveBeenCalledOnce();

    events.emit('ui:dropRequested');
    await expect(pending).resolves.toBe(ClawPhaseName.descending);
  });

  it('transitions to descending when drop cycle begins after ui:dropRequested', async () => {
    const store = new GameStore();
    const events = new GameEmitter<ClawGameEvents>();
    const updateHud = vi.fn();
    const phase = createIdlePhase(store, events, updateHud);
    store.setPhase(ClawPhaseName.idle);

    const pending = phase.enter(new AbortController().signal);
    events.emit('ui:dropRequested');

    await expect(pending).resolves.toBe(ClawPhaseName.descending);
    expect(store.dropCycleActive).toBe(true);
    expect(updateHud).toHaveBeenCalledOnce();
  });

  it('keeps waiting when tryBeginDropCycle rejects the drop', async () => {
    const store = new GameStore();
    const events = new GameEmitter<ClawGameEvents>();
    const phase = createIdlePhase(store, events, vi.fn());
    store.setPhase(ClawPhaseName.idle);
    store.tryBeginDropCycle();

    const pending = phase.enter(new AbortController().signal);
    events.emit('ui:dropRequested');
    await Promise.resolve();

    events.emit('ui:dropRequested');
    store.setPhase(ClawPhaseName.idle);
    events.emit('ui:dropRequested');

    await expect(pending).resolves.toBe(ClawPhaseName.descending);
  });

  it('rejects when aborted while waiting for ui:dropRequested', async () => {
    const store = new GameStore();
    const events = new GameEmitter<ClawGameEvents>();
    const phase = createIdlePhase(store, events, vi.fn());
    store.setPhase(ClawPhaseName.idle);

    const controller = new AbortController();
    const pending = phase.enter(controller.signal);
    controller.abort();

    await expect(pending).rejects.toMatchObject({ name: 'AbortError' });
    expect(store.dropCycleActive).toBe(false);
  });
});
