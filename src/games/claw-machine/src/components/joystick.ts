import { Container, Graphics, Sprite, type FederatedPointerEvent, type Texture } from 'pixi.js';

export type JoystickTextures = {
  gate: Texture;
  lever: Texture;
};

export type JoystickDirection = {
  x: number;
  y: number;
};

type DirectionHandler = (direction: JoystickDirection) => void;

const PIVOT_Y = 2;
const TRAVEL_X = 21;
const TRAVEL_Y = 12;
const DEAD_ZONE = 0.12;
const LEVER_TILT = 0.12;

export class Joystick extends Container {
  private readonly handle = new Container();
  private readonly hitTarget = new Graphics();
  private directionHandler: DirectionHandler | null = null;
  private activePointerId: number | null = null;
  private dragOffset = { x: 0, y: 0 };

  constructor(textures: JoystickTextures) {
    super();

    const gate = new Sprite(textures.gate);
    gate.anchor.set(0.5);
    gate.width = 115;
    gate.height = 52.5;

    const lever = new Sprite(textures.lever);
    lever.anchor.set(0.5, 1);
    lever.width = 30;
    lever.height = 75;

    this.hitTarget.roundRect(-44, -80, 88, 95, 32).fill({ color: 0xffffff, alpha: 0.001 });
    this.hitTarget.eventMode = 'none';
    this.hitTarget.cursor = 'grab';
    this.hitTarget.on('pointerdown', this.beginDrag);
    this.hitTarget.on('globalpointermove', this.moveDrag);
    this.hitTarget.on('pointerup', this.endDrag);
    this.hitTarget.on('pointerupoutside', this.endDrag);
    this.hitTarget.on('pointercancel', this.endDrag);

    this.handle.position.set(0, PIVOT_Y);
    this.handle.addChild(lever, this.hitTarget);
    this.addChild(gate, this.handle);
    this.alpha = 0.72;
  }

  setDirectionHandler(handler: DirectionHandler | null): void {
    this.directionHandler = handler;
  }

  setEnabled(enabled: boolean): void {
    this.hitTarget.eventMode = enabled ? 'static' : 'none';
    this.hitTarget.cursor = enabled ? 'grab' : 'default';
    this.alpha = enabled ? 1 : 0.72;
    if (!enabled) this.resetHandle();
  }

  private readonly beginDrag = (event: FederatedPointerEvent): void => {
    if (this.activePointerId !== null || event.button !== 0) return;

    const pointer = this.toLocal(event.global);
    this.activePointerId = event.pointerId;
    this.dragOffset = {
      x: pointer.x - this.handle.x,
      y: pointer.y - this.handle.y,
    };
    this.hitTarget.cursor = 'grabbing';
    event.stopPropagation();
  };

  private readonly moveDrag = (event: FederatedPointerEvent): void => {
    if (event.pointerId !== this.activePointerId) return;

    const pointer = this.toLocal(event.global);
    const x = (pointer.x - this.dragOffset.x) / TRAVEL_X;
    const y = (pointer.y - this.dragOffset.y - PIVOT_Y) / TRAVEL_Y;
    const length = Math.hypot(x, y);
    const scale = length > 1 ? 1 / length : 1;
    const normalizedX = x * scale;
    const normalizedY = y * scale;
    const active = Math.hypot(normalizedX, normalizedY) >= DEAD_ZONE;
    const direction = active ? { x: normalizedX, y: normalizedY } : { x: 0, y: 0 };

    this.handle.position.set(direction.x * TRAVEL_X, PIVOT_Y + direction.y * TRAVEL_Y);
    this.handle.rotation = direction.x * LEVER_TILT;
    this.directionHandler?.(direction);
  };

  private readonly endDrag = (event: FederatedPointerEvent): void => {
    if (event.pointerId !== this.activePointerId) return;
    this.activePointerId = null;
    this.hitTarget.cursor = 'grab';
    this.resetHandle();
  };

  private resetHandle(): void {
    this.activePointerId = null;
    this.handle.position.set(0, PIVOT_Y);
    this.handle.rotation = 0;
    this.directionHandler?.({ x: 0, y: 0 });
  }
}
