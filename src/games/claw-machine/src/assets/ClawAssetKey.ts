export const ClawAssetKey = {
  background: 'claw.background',
  bronzePivot: 'claw.bronzePivot',
  bronzeRivet: 'claw.bronzeRivet',
  prong: 'claw.prong',
  connector: 'claw.connector',
  hub: 'claw.hub',
  machine: 'claw.machine',
  frontGlass: 'claw.frontGlass',
  sideGlass: 'claw.sideGlass',
  prizeChute: 'claw.prizeChute',
  glassChamber: 'claw.glassChamber',
} as const;

export type ClawAssetKey = (typeof ClawAssetKey)[keyof typeof ClawAssetKey];
