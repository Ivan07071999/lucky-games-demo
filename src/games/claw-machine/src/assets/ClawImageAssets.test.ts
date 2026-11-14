import { describe, expect, it } from 'vitest';
import { ClawImageAssets } from './ClawImageAssets';

const imageFiles = [
  'background/background.png',
  'claw/claw_bronze_pivot-3.png',
  'claw/claw_bronze_rivet-2.png',
  'claw/claw_prong.png',
  'claw/connector.png',
  'claw/hlaw_hub.png',
  'machine/claw_machine.png',
  'machine/front_glass.png',
  'machine/side_glass.png',
  'shipment/frize_chute.png',
  'shipment/glass_chamber_perspective.png',
];

describe('claw image manifest', () => {
  it('registers the 11 provided PNG files', () => {
    const registered = Object.values(ClawImageAssets)
      .map((url) => url.split('claw-assets/')[1])
      .sort();

    expect(registered).toEqual(imageFiles.sort());
  });
});
