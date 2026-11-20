import type { ClawController } from '../controllers/claw-controller/ClawController';
import type { PrizeController } from '../controllers/PrizeController';
import type { ClawGameEvents } from '../events/GameEvents';
import type { GameEmitter } from '../events/GameEmitter';
import { ClawPhaseName, clawPhaseTransitions, type PhaseRegistry } from '../fsm';
import type { GameStore } from '../stores/GameStore';
import { createAscendingPhase } from './ascending';
import { createBootingPhase } from './booting';
import { createDeliveringPhase } from './delivering';
import { createDescendingPhase } from './descending';
import { createGrabbingPhase } from './grabbing';
import { createIdlePhase } from './idle';
import { createPresentingPhase } from './presenting';
import { createReleasingPhase } from './releasing';
import { createReturningPhase } from './returning';

type ClawPhases = PhaseRegistry<ClawPhaseName, typeof clawPhaseTransitions>;

export function createClawPhases(
  claw: ClawController,
  prizeOutput: PrizeController,
  store: GameStore,
  events: GameEmitter<ClawGameEvents>,
  updateHud: () => void,
): ClawPhases {
  return {
    booting: createBootingPhase(claw),
    idle: createIdlePhase(store, events, updateHud),
    descending: createDescendingPhase(claw, updateHud),
    grabbing: createGrabbingPhase(claw, store),
    ascending: createAscendingPhase(claw),
    delivering: createDeliveringPhase(claw, store),
    releasing: createReleasingPhase(claw, store, updateHud),
    presenting: createPresentingPhase(claw, prizeOutput, store, events, updateHud),
    returning: createReturningPhase(claw),
  };
}
