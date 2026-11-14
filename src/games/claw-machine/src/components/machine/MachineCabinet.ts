import { Container, Graphics } from 'pixi.js';
import type { ClawSceneLayout } from '../../scene/gameLayout';

const BODY = 0x5e6a7a;
const BODY_DARK = 0x434c58;
const GLASS = 0xaad4e8;
const CHUTE = 0x6b4c3b;
const TRIM = 0xc0cad6;

export type MachineCabinetLayer = 'back' | 'front';

export class MachineCabinet extends Container {
  private readonly graphics = new Graphics();
  private readonly layer: MachineCabinetLayer;

  constructor(layer: MachineCabinetLayer) {
    super();
    this.layer = layer;
    this.addChild(this.graphics);
  }

  redraw(layout: ClawSceneLayout): void {
    const { machineBounds, playAreaBounds, chuteBounds, geometry } = layout;
    const g = this.graphics;
    g.clear();

    if (this.layer === 'back') {
      g.roundRect(
        machineBounds.x,
        machineBounds.y,
        machineBounds.width,
        machineBounds.height,
        14,
      ).fill(BODY_DARK);
      g.roundRect(
        machineBounds.x + 6,
        machineBounds.y + 6,
        machineBounds.width - 12,
        machineBounds.height - 12,
        10,
      ).fill(BODY);

      g.rect(playAreaBounds.x, playAreaBounds.y, playAreaBounds.width, playAreaBounds.height).fill(
        0x15121c,
      );

      g.roundRect(chuteBounds.x, chuteBounds.y, chuteBounds.width, chuteBounds.height, 4).fill(
        CHUTE,
      );

      const railY = geometry.railY;
      g.moveTo(machineBounds.x + 10, railY)
        .lineTo(machineBounds.x + machineBounds.width - 10, railY)
        .stroke({ width: 4, color: TRIM });
      return;
    }

    g.roundRect(
      playAreaBounds.x - 4,
      playAreaBounds.y - 4,
      playAreaBounds.width + 8,
      playAreaBounds.height + 8,
      6,
    ).stroke({ width: 3, color: TRIM });

    g.rect(playAreaBounds.x, playAreaBounds.y, playAreaBounds.width, playAreaBounds.height).fill({
      color: GLASS,
      alpha: 0.14,
    });

    g.roundRect(chuteBounds.x, chuteBounds.y, chuteBounds.width, chuteBounds.height, 4).stroke({
      width: 2,
      color: TRIM,
      alpha: 0.9,
    });

    const wallRise = 28 * geometry.objectScale;
    const wallX = chuteBounds.x + chuteBounds.width;
    const wallY = chuteBounds.y - wallRise;
    g.roundRect(
      wallX,
      wallY,
      10 * geometry.objectScale,
      chuteBounds.height + wallRise,
      2 * geometry.objectScale,
    )
      .fill(BODY_DARK)
      .stroke({ width: 1.5, color: TRIM });
  }
}
