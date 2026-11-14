import { Container, Graphics } from 'pixi.js';
import type { ClawViewState } from '../../scene/clawSceneTypes';
import type { ClawSceneLayout } from '../../scene/gameLayout';
import { mapClawToDesign } from '../../scene/logicDomainMapping';

const CABLE = 0xb8c0cc;
const METAL = 0xd8dee9;
const GRIP = 0xebcb8b;

export class ClawVisual extends Container {
  private readonly graphics = new Graphics();
  private layout: ClawSceneLayout | null = null;
  private state: ClawViewState = { x: 240, y: 240, z: 220, open: true };

  constructor() {
    super();
    this.addChild(this.graphics);
  }

  setLayout(layout: ClawSceneLayout): void {
    this.layout = layout;
    this.redraw();
  }

  updateView(state: ClawViewState): void {
    this.state = state;
    this.redraw();
  }

  private redraw(): void {
    const layout = this.layout;
    if (!layout) return;

    const g = this.graphics;
    g.clear();

    const head = mapClawToDesign(layout, this.state);
    const railLocalY = layout.geometry.railY;
    const size = layout.geometry.objectScale;
    const headX = head.x;
    const headY = head.y;

    g.moveTo(headX, railLocalY)
      .lineTo(headX, headY - 14 * size)
      .stroke({ width: 2 * size, color: CABLE });

    g.circle(headX, headY - 8 * size, 7 * size).fill(METAL);

    const spread = (this.state.open ? 14 : 5) * size;
    const prongLength = 18 * size;

    for (const side of [-1, 1] as const) {
      const tipX = headX + side * spread;
      const tipY = headY + prongLength;
      g.moveTo(headX, headY)
        .lineTo(tipX, tipY)
        .stroke({ width: 3 * size, color: GRIP });
      g.circle(tipX, tipY, 3 * size).fill(GRIP);
    }

    g.moveTo(headX - 6 * size, headY + 2 * size)
      .lineTo(headX + 6 * size, headY + 2 * size)
      .stroke({ width: 2 * size, color: METAL });
  }
}
