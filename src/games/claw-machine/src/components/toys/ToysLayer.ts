import { Container, Graphics } from 'pixi.js';
import type { ToyKind, ToyViewState } from '../../scene/clawSceneTypes';
import type { ClawSceneLayout } from '../../scene/gameLayout';
import { mapToyToDesign } from '../../scene/logicDomainMapping';

const TOY_COLORS: Record<ToyKind, number> = {
  sphere: 0xbf616a,
  cube: 0xa3be8c,
  star: 0xebcb8b,
};

export class ToysLayer extends Container {
  private readonly graphics = new Graphics();
  private layout: ClawSceneLayout | null = null;
  private toys: ToyViewState[] = [];

  constructor() {
    super();
    this.addChild(this.graphics);
  }

  setLayout(layout: ClawSceneLayout): void {
    this.layout = layout;
    this.redraw();
  }

  updateToys(toys: readonly ToyViewState[]): void {
    this.toys = toys.map((toy) => ({ ...toy }));
    this.redraw();
  }

  private redraw(): void {
    const layout = this.layout;
    if (!layout) return;

    const g = this.graphics;
    g.clear();

    for (const toy of this.toys) {
      if (!toy.visible) continue;

      const local = mapToyToDesign(layout, toy);
      const color = TOY_COLORS[toy.kind];

      switch (toy.kind) {
        case 'sphere':
          g.circle(local.x, local.y, 12).fill(color);
          break;
        case 'cube':
          g.roundRect(local.x - 11, local.y - 11, 22, 22, 4).fill(color);
          break;
        case 'star':
          this.drawStar(g, local.x, local.y, 12, color);
          break;
        default:
          break;
      }
    }
  }

  private drawStar(g: Graphics, x: number, y: number, radius: number, color: number): void {
    const spikes = 5;
    const inner = radius * 0.45;
    let rot = -Math.PI / 2;

    g.moveTo(x + Math.cos(rot) * radius, y + Math.sin(rot) * radius);
    for (let i = 0; i < spikes; i += 1) {
      rot += Math.PI / spikes;
      g.lineTo(x + Math.cos(rot) * inner, y + Math.sin(rot) * inner);
      rot += Math.PI / spikes;
      g.lineTo(x + Math.cos(rot) * radius, y + Math.sin(rot) * radius);
    }
    g.closePath().fill(color);
  }
}
