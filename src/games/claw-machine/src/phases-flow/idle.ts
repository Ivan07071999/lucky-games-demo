import type { ClawGameEvents } from '../events/GameEvents';
import type { GameEmitter } from '../events/GameEmitter';
import { ClawPhaseName, type Phase } from '../fsm';
import type { GameStore } from '../stores/GameStore';

export function createIdlePhase(
  store: GameStore,
  events: GameEmitter<ClawGameEvents>,
  updateHud: () => void,
): Phase<typeof ClawPhaseName.idle, typeof ClawPhaseName.descending> {
  return {
    name: ClawPhaseName.idle,
    enter: async (signal) => {
      updateHud();
      while (!signal.aborted) {
        await events.waitFor('ui:dropRequested', { signal });
        if (store.tryBeginDropCycle()) return ClawPhaseName.descending;
      }
      return ClawPhaseName.descending;
    },
  };
}
