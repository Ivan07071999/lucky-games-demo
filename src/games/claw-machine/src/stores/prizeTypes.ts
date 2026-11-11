export type ClawPrize = {
  readonly id: string;
  readonly toyType: string;
};

export type DropRoundOutcome = 'success' | 'miss';

export type DropRoundResult = {
  readonly outcome: DropRoundOutcome;
  readonly prize: ClawPrize | null;
};
