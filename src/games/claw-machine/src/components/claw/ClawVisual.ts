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
  private state: ClawViewState = { x: 240, y: 180, z: 220, open: true };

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
    const headX = head.x;
    const headY = head.y;

    g.moveTo(headX, railLocalY)
      .lineTo(headX, headY - 14)
      .stroke({ width: 2, color: CABLE });

    g.circle(headX, headY - 8, 7).fill(METAL);

    const spread = this.state.open ? 14 : 5;
    const prongLength = 18;

    for (const side of [-1, 1] as const) {
      const tipX = headX + side * spread;
      const tipY = headY + prongLength;
      g.moveTo(headX, headY).lineTo(tipX, tipY).stroke({ width: 3, color: GRIP });
      g.circle(tipX, tipY, 3).fill(GRIP);
    }

    g.moveTo(headX - 6, headY + 2)
      .lineTo(headX + 6, headY + 2)
      .stroke({ width: 2, color: METAL });
  }
}
