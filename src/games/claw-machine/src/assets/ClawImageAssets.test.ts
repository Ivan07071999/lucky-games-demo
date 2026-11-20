import { describe, expect, it } from 'vitest';
import { ClawImageAssets } from './ClawImageAssets';

const imageFiles = [
  'background/background.png',
  'claw/claw_bronze_pivot-3.png',
  'claw/claw_bronze_rivet-2.png',
  'claw/claw_prong.png',
  'claw/connector.png',
  'claw/hlaw_hub.png',
  'controls/drop_button_base.png',
  'controls/drop_button_cap.png',
  'controls/joystick_gate.png',
  'controls/joystick_lever.png',
  'glass/front_glass.png',
  'glass/glass_front_separate.png',
  'glass/glass_right_separate.png',
  'glass/side_glass_generated.png',
  'machine/cabinet_body.png',
  'machine/rack_1.png',
  'machine/rack_2.png',
  'machine/rack_3.png',
  'machine/rack_4.png',
  'machine/roof.png',
  'shipment/prize_hatch_door.png',
  'shipment/prize_hatch_frame.png',
  'toys/frankenstein.png',
  'toys/ghost.png',
  'toys/skeleton.png',
  'toys/vampire.png',
  'toys/zombie.png',
];

describe('claw image manifest', () => {
  it('registers the provided PNG files', () => {
    const registered = Object.values(ClawImageAssets)
      .map((url) => url.split('claw-assets/')[1])
      .sort();

    expect(registered).toEqual(imageFiles.sort());
  });
});
