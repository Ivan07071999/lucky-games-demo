import { Rectangle } from 'pixi.js';
import type { ClawSceneLayout } from './gameLayout';

const MIN_HIT = 44;
const NARROW_VIEWPORT = 340;

export type HudContentLayout = {
  padBounds: Rectangle;
  infoBounds: Rectangle;
  dropBounds: Rectangle;
};

export function computeHudContentLayout(layout: ClawSceneLayout): HudContentLayout {
  const { hudBounds } = layout;
  const narrow = hudBounds.width < NARROW_VIEWPORT;

  const padSize = Math.min(narrow ? 104 : 132, hudBounds.height - 20);
  const padX = hudBounds.x + 8;
  const padY = hudBounds.y + (hudBounds.height - padSize) / 2;

  const dropWidth = Math.max(MIN_HIT, Math.min(narrow ? 96 : 120, hudBounds.width * 0.3));
  const dropHeight = Math.max(MIN_HIT, 48);
  const dropX = hudBounds.x + hudBounds.width - dropWidth - 8;
  const dropY = hudBounds.y + (hudBounds.height - dropHeight) / 2;

  const infoX = padX + padSize + (narrow ? 6 : 12);
  const infoRight = dropX - (narrow ? 6 : 10);
  const infoWidth = Math.max(0, infoRight - infoX);

  return {
    padBounds: new Rectangle(padX, padY, padSize, padSize),
    infoBounds: new Rectangle(infoX, hudBounds.y + 10, infoWidth, hudBounds.height - 20),
    dropBounds: new Rectangle(dropX, dropY, dropWidth, dropHeight),
  };
}
