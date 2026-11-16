export const ClawAssetKey = {
  background: 'claw.background',
  bronzePivot: 'claw.bronzePivot',
  bronzeRivet: 'claw.bronzeRivet',
  prong: 'claw.prong',
  connector: 'claw.connector',
  hub: 'claw.hub',
  cabinetBody: 'claw.cabinetBody',
  roof: 'claw.roof',
  rack1: 'claw.rack1',
  rack2: 'claw.rack2',
  rack3: 'claw.rack3',
  rack4: 'claw.rack4',
  frontGlass: 'claw.frontGlass',
  sideGlass: 'claw.sideGlass',
  glassFront: 'claw.glassFront',
  glassRight: 'claw.glassRight',
  angledGlassPanel: 'claw.angledGlassPanel',
  gothicGlassOverlay: 'claw.gothicGlassOverlay',
  prizeChute: 'claw.prizeChute',
  toyGhost: 'claw.toyGhost',
} as const;

export type ClawAssetKey = (typeof ClawAssetKey)[keyof typeof ClawAssetKey];
