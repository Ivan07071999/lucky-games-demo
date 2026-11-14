import { ClawAssetKey, type ClawAssetKey as ClawAssetKeyType } from './ClawAssetKey';

const root = `${import.meta.env.BASE_URL}claw-assets/`;

export const ClawImageAssets = {
  [ClawAssetKey.background]: `${root}background/background.png`,
  [ClawAssetKey.bronzePivot]: `${root}claw/claw_bronze_pivot-3.png`,
  [ClawAssetKey.bronzeRivet]: `${root}claw/claw_bronze_rivet-2.png`,
  [ClawAssetKey.prong]: `${root}claw/claw_prong.png`,
  [ClawAssetKey.connector]: `${root}claw/connector.png`,
  [ClawAssetKey.hub]: `${root}claw/hlaw_hub.png`,
  [ClawAssetKey.machine]: `${root}machine/claw_machine.png`,
  [ClawAssetKey.frontGlass]: `${root}machine/front_glass.png`,
  [ClawAssetKey.sideGlass]: `${root}machine/side_glass.png`,
  [ClawAssetKey.prizeChute]: `${root}shipment/frize_chute.png`,
  [ClawAssetKey.glassChamber]: `${root}shipment/glass_chamber_perspective.png`,
} satisfies Record<ClawAssetKeyType, string>;
