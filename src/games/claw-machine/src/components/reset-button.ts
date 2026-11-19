import { Container, Graphics, Rectangle, Text } from 'pixi.js';

export class ResetButton extends Container {
  private onReset: (() => void) | null = null;

  constructor() {
    super();

    const background = new Graphics()
      .roundRect(-45, -21, 90, 42, 9)
      .fill(0x351e2d)
      .stroke({ color: 0x9b696b, width: 2 });
    const label = new Text({
      text: 'RESET',
      style: {
        fontFamily: 'Arial',
        fontSize: 20,
        fontWeight: 'bold',
        letterSpacing: 1.5,
        fill: 0xf0d9ba,
      },
    });
    label.anchor.set(0.5);
    label.position.y = -1;

    this.addChild(background, label);
    this.eventMode = 'static';
    this.cursor = 'pointer';
    this.hitArea = new Rectangle(-48, -24, 96, 48);
    this.on('pointertap', () => this.onReset?.());
    this.on('pointerdown', () => this.scale.set(0.95));
    this.on('pointerup', this.release);
    this.on('pointerupoutside', this.release);
    this.on('pointercancel', this.release);
  }

  setResetHandler(handler: (() => void) | null): void {
    this.onReset = handler;
  }

  private readonly release = (): void => {
    this.scale.set(1);
  };
}
