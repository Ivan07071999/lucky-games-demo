import type { ClawPhaseName } from '../fsm';
import type { ClawPrize, DropRoundResult } from '../stores/prizeTypes';

export type ClawGameEvents = {
  'ui:dropRequested': void;
  'ui:resetFieldRequested': void;
  'game:bootComplete': void;
  'game:bootFailed': { readonly message: string };
  'game:phaseChanged': { readonly phase: ClawPhaseName };
  'prize:deliveryCommitted': { readonly prize: ClawPrize };
  'round:presented': DropRoundResult;
};
