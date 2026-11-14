import { Container, Graphics } from 'pixi.js';
import type { ToyKind } from '../../scene/clawSceneTypes';
import type { ClawSceneLayout } from '../../scene/gameLayout';
import { TOY_COLORS } from '../toys/toyColors';

export class PrizeOutput extends Container {
  private readonly graphics = new Graphics();
  private layout: ClawSceneLayout | null = null;
  private kind: ToyKind | null = null;
  private progress = 0;

  constructor() {
    super();
    this.addChild(this.graphics);
  }

  setLayout(layout: ClawSceneLayout): void {
    this.layout = layout;
    this.redraw();
  }

  show(kind: ToyKind): void {
    this.kind = kind;
    this.progress = 0;
    this.redraw();
  }

  setProgress(progress: number): void {
    this.progress = Math.max(0, Math.min(1, progress));
    this.redraw();
  }

  hide(): void {
    this.kind = null;
    this.graphics.clear();
  }

  private redraw(): void {
    const { layout, kind } = this;
    const g = this.graphics;
    g.clear();
    if (!layout || !kind) return;

    const chute = layout.chuteBounds;
    const radius = 10 * layout.geometry.objectScale;
    const x = chute.x + chute.width / 2;
    const y = chute.y + radius + (chute.height - radius * 2) * this.progress;
    const color = TOY_COLORS[kind];

    if (kind === 'sphere') g.circle(x, y, radius).fill(color);
    if (kind === 'cube') g.roundRect(x - radius, y - radius, radius * 2, radius * 2, 3).fill(color);
    if (kind === 'star') {
      g.moveTo(x, y - radius)
        .lineTo(x + radius, y)
        .lineTo(x, y + radius)
        .lineTo(x - radius, y)
        .closePath()
        .fill(color);
    }
  }
}
