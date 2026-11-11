export const ClawPhaseName = {
  booting: 'booting',
  idle: 'idle',
  descending: 'descending',
  grabbing: 'grabbing',
  ascending: 'ascending',
  delivering: 'delivering',
  releasing: 'releasing',
  presenting: 'presenting',
  returning: 'returning',
} as const;

export type ClawPhaseName = (typeof ClawPhaseName)[keyof typeof ClawPhaseName];

export const clawPhaseTransitions = {
  [ClawPhaseName.booting]: [ClawPhaseName.idle],
  [ClawPhaseName.idle]: [ClawPhaseName.descending],
  [ClawPhaseName.descending]: [ClawPhaseName.grabbing],
  [ClawPhaseName.grabbing]: [ClawPhaseName.ascending],
  [ClawPhaseName.ascending]: [ClawPhaseName.delivering],
  [ClawPhaseName.delivering]: [ClawPhaseName.releasing],
  [ClawPhaseName.releasing]: [ClawPhaseName.presenting],
  [ClawPhaseName.presenting]: [ClawPhaseName.returning],
  [ClawPhaseName.returning]: [ClawPhaseName.idle],
} as const satisfies Record<ClawPhaseName, readonly ClawPhaseName[]>;

export type NextClawPhase<Name extends ClawPhaseName> = (typeof clawPhaseTransitions)[Name][number];

export const CLAW_PLAY_CYCLE_PHASES = [
  ClawPhaseName.descending,
  ClawPhaseName.grabbing,
  ClawPhaseName.ascending,
  ClawPhaseName.delivering,
  ClawPhaseName.releasing,
  ClawPhaseName.presenting,
  ClawPhaseName.returning,
] as const satisfies readonly ClawPhaseName[];

export function isAllowedClawTransition(from: ClawPhaseName, to: ClawPhaseName): boolean {
  return (clawPhaseTransitions[from] as readonly ClawPhaseName[]).includes(to);
}
