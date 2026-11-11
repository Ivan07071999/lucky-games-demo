import { Container, Graphics } from 'pixi.js';
import type { ClawSceneLayout } from '../../scene/gameLayout';

const FLOOR = 0x1e1a24;
const WALL = 0x2f2938;
const ACCENT = 0x3d3550;

export class RoomBackground extends Container {
  private readonly graphics = new Graphics();

  constructor() {
    super();
    this.addChild(this.graphics);
  }

  applyLayout(layout: ClawSceneLayout): void {
    const { viewportWidth, viewportHeight } = layout;
    const g = this.graphics;
    g.clear();

    g.rect(0, 0, viewportWidth, viewportHeight).fill(WALL);

    const floorHeight = viewportHeight * 0.22;
    g.rect(0, viewportHeight - floorHeight, viewportWidth, floorHeight).fill(FLOOR);

    const stripeStep = 48;
    for (let x = -stripeStep; x < viewportWidth + stripeStep; x += stripeStep) {
      g.moveTo(x, viewportHeight - floorHeight)
        .lineTo(x + stripeStep * 0.6, viewportHeight)
        .stroke({ width: 1, color: ACCENT, alpha: 0.35 });
    }
  }
}
