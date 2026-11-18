import { ClawAssetKey, type ClawAssetKey as ClawAssetKeyType } from './ClawAssetKey';

const root = `${import.meta.env.BASE_URL}claw-assets/`;

export const ClawImageAssets = {
  [ClawAssetKey.background]: `${root}background/background.png`,
  [ClawAssetKey.bronzePivot]: `${root}claw/claw_bronze_pivot-3.png`,
  [ClawAssetKey.bronzeRivet]: `${root}claw/claw_bronze_rivet-2.png`,
  [ClawAssetKey.prong]: `${root}claw/claw_prong.png`,
  [ClawAssetKey.connector]: `${root}claw/connector.png`,
  [ClawAssetKey.hub]: `${root}claw/hlaw_hub.png`,
  [ClawAssetKey.joystickGate]: `${root}controls/joystick_gate.png`,
  [ClawAssetKey.joystickLever]: `${root}controls/joystick_lever.png`,
  [ClawAssetKey.dropButtonBase]: `${root}controls/drop_button_base.png`,
  [ClawAssetKey.dropButtonCap]: `${root}controls/drop_button_cap.png`,
  [ClawAssetKey.cabinetBody]: `${root}machine/cabinet_body.png`,
  [ClawAssetKey.roof]: `${root}machine/roof.png`,
  [ClawAssetKey.rack1]: `${root}machine/rack_1.png`,
  [ClawAssetKey.rack2]: `${root}machine/rack_2.png`,
  [ClawAssetKey.rack3]: `${root}machine/rack_3.png`,
  [ClawAssetKey.rack4]: `${root}machine/rack_4.png`,
  [ClawAssetKey.frontGlass]: `${root}glass/front_glass.png`,
  [ClawAssetKey.sideGlass]: `${root}glass/side_glass_generated.png`,
  [ClawAssetKey.glassFront]: `${root}glass/glass_front_separate.png`,
  [ClawAssetKey.glassRight]: `${root}glass/glass_right_separate.png`,
  [ClawAssetKey.prizeChute]: `${root}shipment/frize_chute.png`,
  [ClawAssetKey.prizeHatchFrame]: `${root}shipment/prize_hatch_frame.png`,
  [ClawAssetKey.prizeHatchDoor]: `${root}shipment/prize_hatch_door.png`,
  [ClawAssetKey.toyFrankenstein]: `${root}toys/frankenstein.png`,
  [ClawAssetKey.toyGhost]: `${root}toys/ghost.png`,
  [ClawAssetKey.toySkeleton]: `${root}toys/skeleton.png`,
  [ClawAssetKey.toyVampire]: `${root}toys/vampire.png`,
  [ClawAssetKey.toyZombie]: `${root}toys/zombie.png`,
} satisfies Record<ClawAssetKeyType, string>;
