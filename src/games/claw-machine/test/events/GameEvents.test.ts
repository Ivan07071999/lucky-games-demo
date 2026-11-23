import { describe, expect, it } from 'vitest';

import type { ClawGameEvents } from '../../src/events/GameEvents';
import { GameEmitter } from '../../src/events/GameEmitter';
import { ClawPhaseName } from '../../src/fsm';

describe('ClawGameEvents', () => {
  it('allows void and object payloads at runtime through GameEmitter', () => {
    const emitter = new GameEmitter<ClawGameEvents>();
    const voidEvents: Array<keyof ClawGameEvents> = [
      'ui:dropRequested',
      'ui:resetFieldRequested',
      'game:bootComplete',
    ];
    const seen: string[] = [];

    for (const name of voidEvents) {
      emitter.on(name, () => {
        seen.push(name);
      });
    }

    for (const name of voidEvents) {
      emitter.emit(name);
    }

    expect(seen).toEqual(voidEvents);

    const delivery = { prize: { id: 'x', toyType: 'ball' } };
    emitter.emit('prize:deliveryCommitted', delivery);
    emitter.emit('game:bootFailed', { message: 'init error' });
    emitter.emit('game:phaseChanged', { phase: ClawPhaseName.booting });
    emitter.emit('round:presented', { outcome: 'miss', prize: null });

    expect(delivery.prize.id).toBe('x');
  });
});
