import { Container, Graphics, Rectangle, Text } from 'pixi.js';
import type {
  ClawHudActionHandlers,
  ClawHudViewState,
  ClawMoveDirection,
} from '../../scene/clawSceneTypes';
import { computeHudContentLayout } from '../../scene/hudContentLayout';
import type { ClawSceneLayout } from '../../scene/gameLayout';

const PAD = 0x4c566a;
const PAD_ACTIVE = 0x81a1c1;
const DROP = 0xbf616a;
const DROP_DISABLED = 0x3b4252;
const LABEL = 0xeceff4;

const DIRECTIONS: ClawMoveDirection[] = ['up', 'left', 'down', 'right'];

const MIN_HIT = 44;

export class ClawHud extends Container {
  private readonly dropGraphics = new Graphics();
  private readonly scoreText: Text;
  private readonly resultText: Text;
  private readonly dropLabel: Text;
  private readonly padRoot = new Container();
  private readonly dropButton = new Container();
  private readonly directionButtons = new Map<ClawMoveDirection, Container>();

  private layout: ClawSceneLayout | null = null;
  private handlers: ClawHudActionHandlers = {};
  private view: ClawHudViewState = {
    score: 0,
    resultText: '',
    dropEnabled: true,
    directionsEnabled: true,
    activeDirection: null,
  };

  constructor() {
    super();
    this.scoreText = new Text({
      text: 'Счёт: 0',
      style: { fontFamily: 'Arial, sans-serif', fontSize: 16, fill: LABEL },
    });
    this.resultText = new Text({
      text: '',
      style: { fontFamily: 'Arial, sans-serif', fontSize: 14, fill: 0xa3be8c },
    });
    this.dropLabel = new Text({
      text: 'Сброс',
      style: { fontFamily: 'Arial, sans-serif', fontSize: 15, fill: LABEL },
    });

    this.dropButton.addChild(this.dropGraphics, this.dropLabel);
    this.dropButton.eventMode = 'static';
    this.dropButton.cursor = 'pointer';
    this.dropButton.on('pointertap', () => {
      if (this.view.dropEnabled) this.handlers.onDrop?.();
    });

    this.addChild(this.scoreText, this.resultText, this.padRoot, this.dropButton);
    this.bindDirectionButtons();
  }

  setActionHandlers(handlers: ClawHudActionHandlers): void {
    this.handlers = { ...handlers };
  }

  applyLayout(layout: ClawSceneLayout): void {
    this.layout = layout;
    this.redraw();
    this.syncHitAreas();
  }

  updateHud(view: ClawHudViewState): void {
    this.view = { ...view };
    this.scoreText.text = `Счёт: ${view.score}`;
    this.resultText.text = view.resultText;
    this.redraw();
    this.syncHitAreas();
  }

  private bindDirectionButtons(): void {
    for (const direction of DIRECTIONS) {
      const button = new Container();
      button.eventMode = 'static';
      button.cursor = 'pointer';
      const shape = new Graphics();
      button.addChild(shape);
      button.on('pointerdown', () => this.onDirectionDown(direction));
      button.on('pointerup', () => this.onDirectionUp(direction));
      button.on('pointerupoutside', () => this.onDirectionUp(direction));
      button.on('pointercancel', () => this.onDirectionUp(direction));
      this.padRoot.addChild(button);
      this.directionButtons.set(direction, button);
    }
  }

  private onDirectionDown(direction: ClawMoveDirection): void {
    if (!this.view.directionsEnabled) return;
    this.view = { ...this.view, activeDirection: direction };
    this.handlers.onDirectionPress?.(direction);
    this.redraw();
  }

  private onDirectionUp(direction: ClawMoveDirection): void {
    if (this.view.activeDirection !== direction) return;
    this.view = { ...this.view, activeDirection: null };
    this.handlers.onDirectionRelease?.(direction);
    this.redraw();
  }

  private redraw(): void {
    const layout = this.layout;
    if (!layout) return;

    const hudContent = computeHudContentLayout(layout);
    const { padBounds, infoBounds, dropBounds } = hudContent;

    this.scoreText.position.set(infoBounds.x, infoBounds.y);
    this.resultText.position.set(infoBounds.x, infoBounds.y + 26);
    this.resultText.style.wordWrap = true;
    this.resultText.style.wordWrapWidth = Math.max(40, infoBounds.width);

    this.dropButton.position.set(dropBounds.x, dropBounds.y);

    this.dropGraphics.clear();
    const dropFill = this.view.dropEnabled ? DROP : DROP_DISABLED;
    this.dropGraphics.roundRect(0, 0, dropBounds.width, dropBounds.height, 10).fill(dropFill);
    this.dropLabel.position.set(22, dropBounds.height / 2 - 8);

    const cells = this.getPadCellLayout(padBounds.x, padBounds.y, padBounds.width);
    for (let index = 0; index < DIRECTIONS.length; index += 1) {
      const direction = DIRECTIONS[index];
      const cell = cells[index];
      const active = this.view.activeDirection === direction;
      const enabled = this.view.directionsEnabled;
      const fill = !enabled ? 0x2e3440 : active ? PAD_ACTIVE : PAD;

      const button = this.directionButtons.get(direction);
      if (!button) continue;

      button.position.set(cell.x, cell.y);
      const shape = button.children[0] as Graphics;
      shape.clear();
      shape.roundRect(0, 0, cell.size, cell.size, 8).fill(fill);
      this.drawArrow(shape, direction, cell.size / 2, cell.size / 2, enabled ? LABEL : 0x636a78);
    }
  }

  private syncHitAreas(): void {
    const layout = this.layout;
    if (!layout) return;

    const { dropBounds } = computeHudContentLayout(layout);
    this.dropButton.hitArea = new Rectangle(
      0,
      0,
      Math.max(MIN_HIT, dropBounds.width),
      Math.max(MIN_HIT, dropBounds.height),
    );

    for (const button of this.directionButtons.values()) {
      const bounds = button.getLocalBounds();
      const size = Math.max(MIN_HIT, Math.max(bounds.width, bounds.height));
      button.hitArea = new Rectangle(0, 0, size, size);
    }
  }

  private getPadCellLayout(padX: number, padY: number, padSize: number) {
    const gap = 6;
    const cell = (padSize - gap * 2) / 3;
    const cx = padX + cell + gap;
    const middleRowY = padY + cell + gap;
    const bottomRowY = padY + 2 * (cell + gap);
    const positions: Record<ClawMoveDirection, { x: number; y: number; size: number }> = {
      up: { x: cx, y: padY, size: cell },
      left: { x: padX, y: middleRowY, size: cell },
      down: { x: cx, y: bottomRowY, size: cell },
      right: { x: padX + 2 * (cell + gap), y: middleRowY, size: cell },
    };
    return DIRECTIONS.map((d) => positions[d]);
  }

  private drawArrow(
    g: Graphics,
    direction: ClawMoveDirection,
    cx: number,
    cy: number,
    color: number,
  ): void {
    const s = 8;
    switch (direction) {
      case 'up':
        g.moveTo(cx, cy - s)
          .lineTo(cx - s, cy + s)
          .lineTo(cx + s, cy + s)
          .closePath()
          .fill(color);
        break;
      case 'down':
        g.moveTo(cx, cy + s)
          .lineTo(cx - s, cy - s)
          .lineTo(cx + s, cy - s)
          .closePath()
          .fill(color);
        break;
      case 'left':
        g.moveTo(cx - s, cy)
          .lineTo(cx + s, cy - s)
          .lineTo(cx + s, cy + s)
          .closePath()
          .fill(color);
        break;
      case 'right':
        g.moveTo(cx + s, cy)
          .lineTo(cx - s, cy - s)
          .lineTo(cx - s, cy + s)
          .closePath()
          .fill(color);
        break;
      default:
        break;
    }
  }

  override destroy(options?: Parameters<Container['destroy']>[0]): void {
    this.dropButton.removeAllListeners();
    for (const button of this.directionButtons.values()) button.removeAllListeners();
    super.destroy(options);
  }
}
