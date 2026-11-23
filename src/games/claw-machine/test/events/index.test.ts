import { describe, expect, it } from 'vitest';

import {
  GameEmitter,
  type ClawGameEvents,
  type EventSubscriptionOptions,
  type WaitForEventOptions,
} from '../../src/events';

describe('events index', () => {
  it('re-exports GameEmitter and option types', () => {
    const emitter = new GameEmitter<ClawGameEvents>();
    const subscription: EventSubscriptionOptions = {};
    const waitOptions: WaitForEventOptions<void> = { timeoutMs: 1 };

    expect(emitter).toBeInstanceOf(GameEmitter);
    expect(subscription).toEqual({});
    expect(waitOptions.timeoutMs).toBe(1);
  });
});
