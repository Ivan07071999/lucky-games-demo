import { Assets } from 'pixi.js';
import { ClawImageAssets } from './ClawImageAssets';

export const CLAW_IMAGE_BUNDLE = 'claw-machine-images';

let registered = false;

export function registerClawAssets(): void {
  if (registered) return;

  Assets.addBundle(
    CLAW_IMAGE_BUNDLE,
    Object.entries(ClawImageAssets).map(([alias, src]) => ({ alias, src })),
  );
  registered = true;
}
