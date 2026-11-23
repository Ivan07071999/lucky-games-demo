import { describe, expect, it } from 'vitest';

import { ClawAssetKey } from '../../src/assets/ClawAssetKey';
import { ClawImageAssets } from '../../src/assets/ClawImageAssets';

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

const assetRoot = `${import.meta.env.BASE_URL}claw-assets/`;

describe('ClawImageAssets manifest', () => {
  it('registers the provided PNG files under claw-assets/', () => {
    const registered = Object.values(ClawImageAssets)
      .map((url) => url.split('claw-assets/')[1])
      .sort();

    expect(registered).toEqual(imageFiles.sort());
  });

  it('maps every ClawAssetKey alias to a unique URL under BASE_URL', () => {
    const urls = Object.values(ClawImageAssets);

    expect(Object.keys(ClawImageAssets)).toHaveLength(27);
    expect(new Set(urls).size).toBe(27);
    for (const url of urls) {
      expect(url.startsWith(assetRoot)).toBe(true);
    }
  });

  it('preserves the on-disk hub filename spelling in the URL', () => {
    expect(ClawImageAssets[ClawAssetKey.hub]).toBe(`${assetRoot}claw/hlaw_hub.png`);
  });
});
