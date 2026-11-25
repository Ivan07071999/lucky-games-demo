import type { ClawViewState, ToyViewState } from '../../src/scene/clawSceneTypes';
import type { Container, FederatedPointerEvent, Texture } from 'pixi.js';
import {
  Container as PixiContainer,
  Graphics as PixiGraphics,
  Rectangle as PixiRectangle,
  Sprite as PixiSprite,
  Texture as PixiTexture,
} from 'pixi.js';
import { vi } from 'vitest';

export type MockTextureOptions = {
  width?: number;
  height?: number;
  frame?: { x: number; y: number; width: number; height: number };
  source?: unknown;
};

export type TestDisplayNode = {
  readonly children: readonly unknown[];
};

/** Prefer real Pixi display objects in jsdom once the canvas boundary is installed. */
export const realPixi = {
  Container: PixiContainer,
  Graphics: PixiGraphics,
  Sprite: PixiSprite,
  Texture: PixiTexture,
  Rectangle: PixiRectangle,
} as const;

export function createRealContainer(): PixiContainer {
  return new PixiContainer();
}

export function createRealGraphics(): PixiGraphics {
  return new PixiGraphics();
}

export function createRealTexture(width = 1000, height = 1000): PixiTexture {
  return new PixiTexture({
    source: {
      width,
      height,
      resolution: 1,
      resource: { width, height },
    } as never,
    frame: new PixiRectangle(0, 0, width, height),
  });
}

export const EMPTY_TEXTURE: Texture = PixiTexture.EMPTY;

type Listener = (...args: unknown[]) => void;

export class MockObservablePoint {
  x = 1;
  y = 1;

  set(x: number, y?: number): this {
    this.x = x;
    this.y = y ?? x;
    return this;
  }

  copyFrom(other: MockObservablePoint): this {
    this.x = other.x;
    this.y = other.y;
    return this;
  }
}

export class MockPoint {
  x = 0;
  y = 0;

  set(x: number, y?: number): this {
    this.x = x;
    this.y = y ?? x;
    return this;
  }

  copyFrom(other: MockPoint): this {
    this.x = other.x;
    this.y = other.y;
    return this;
  }
}

export class MockContainer {
  children: MockContainer[] = [];
  position = new MockPoint();
  scale = Object.assign(new MockObservablePoint(), {
    set(x: number, y?: number) {
      MockObservablePoint.prototype.set.call(this, x, y);
      return this;
    },
    copyFrom(other: MockObservablePoint) {
      MockObservablePoint.prototype.copyFrom.call(this, other);
      return this;
    },
  });
  rotation = 0;
  alpha = 1;
  visible = true;
  eventMode?: string;
  cursor?: string;
  hitArea: unknown;
  parent: MockContainer | null = null;
  sortableChildren = false;
  zIndex = 0;

  readonly listeners = new Map<string, Listener[]>();

  get x(): number {
    return this.position.x;
  }

  set x(value: number) {
    this.position.x = value;
  }

  get y(): number {
    return this.position.y;
  }

  set y(value: number) {
    this.position.y = value;
  }

  addChild(...children: MockContainer[]): MockContainer[] {
    for (const child of children) {
      if (child.parent && child.parent !== this) {
        child.parent.children = child.parent.children.filter((c) => c !== child);
      }
      child.parent = this;
      if (!this.children.includes(child)) {
        this.children.push(child);
      }
    }
    return children;
  }

  removeChildren(): MockContainer[] {
    const removed = [...this.children];
    this.children = [];
    for (const child of removed) {
      child.parent = null;
    }
    return removed;
  }

  on(event: string, listener: Listener): this {
    const list = this.listeners.get(event) ?? [];
    list.push(listener);
    this.listeners.set(event, list);
    return this;
  }

  emit(event: string, ...args: unknown[]): void {
    for (const listener of this.listeners.get(event) ?? []) {
      listener(...args);
    }
  }

  toLocal(global: { x: number; y: number }): MockPoint {
    const local = new MockPoint();
    local.set(global.x - this.position.x, global.y - this.position.y);
    return local;
  }

  destroy(..._args: unknown[]): void {
    for (const child of this.children) {
      child.destroy(..._args);
    }
  }
}

export class MockSprite extends MockContainer {
  texture: MockTexture;
  anchor = new MockObservablePoint();
  mask: MockContainer | null = null;
  tint = 0xffffff;
  private _width = 100;
  private _height = 100;

  constructor(texture?: MockTexture) {
    super();
    this.texture = texture ?? new MockTexture({ width: 100, height: 100 });
    this._width = this.texture.width;
    this._height = this.texture.height;
  }

  get width(): number {
    return this._width;
  }

  set width(value: number) {
    this._width = value;
  }

  get height(): number {
    return this._height;
  }

  set height(value: number) {
    this._height = value;
  }

  copyFrom(other: MockSprite): void {
    this.texture = other.texture;
    this.anchor.copyFrom(other.anchor);
    this.position.copyFrom(other.position);
    this.scale.copyFrom(other.scale);
    this.rotation = other.rotation;
    this.alpha = other.alpha;
    this.visible = other.visible;
    this._width = other._width;
    this._height = other._height;
  }
}

export class MockGraphics extends MockContainer {
  circle = vi.fn(function (this: MockGraphics) {
    return this;
  });
  rect = vi.fn(function (this: MockGraphics) {
    return this;
  });
  roundRect = vi.fn(function (this: MockGraphics) {
    return this;
  });
  poly = vi.fn(function (this: MockGraphics) {
    return this;
  });
  fill = vi.fn(function (this: MockGraphics) {
    return this;
  });
  stroke = vi.fn(function (this: MockGraphics) {
    return this;
  });
}

export class MockRectangle {
  x: number;
  y: number;
  width: number;
  height: number;

  constructor(x: number, y: number, width: number, height: number) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
  }
}

export class MockTexture {
  width: number;
  height: number;
  frame: { x: number; y: number; width: number; height: number };
  source: unknown;
  destroy = vi.fn();

  static EMPTY = new MockTexture({ width: 1, height: 1 });

  constructor(
    options?: MockTextureOptions & {
      frame?: MockRectangle | { x: number; y: number; width: number; height: number };
    },
  ) {
    this.width = options?.width ?? 100;
    this.height = options?.height ?? 100;
    const frame = options?.frame;
    this.frame = frame
      ? {
          x: frame.x,
          y: frame.y,
          width: frame.width,
          height: frame.height,
        }
      : { x: 0, y: 0, width: this.width, height: this.height };
    this.source = options?.source ?? { id: 'claw-test-mock-source' };
    if (frame && !options?.width) {
      this.width = frame.width;
      this.height = frame.height;
    }
  }
}

export class MockText extends MockContainer {
  readonly label: string;
  anchor = new MockObservablePoint();
  position = new MockPoint();

  constructor(options: { text: string; style?: Record<string, unknown> }) {
    super();
    this.label = options.text;
  }
}

export const clawPixiMockModule = {
  Container: MockContainer,
  Sprite: MockSprite,
  Graphics: MockGraphics,
  Rectangle: MockRectangle,
  Texture: MockTexture,
  Text: MockText,
} as const;

export function createMockTexture(
  width = 1000,
  height = 1000,
  overrides: Partial<MockTextureOptions> = {},
): MockTexture {
  return new MockTexture({ width, height, ...overrides });
}

export function bridgeMockTexture(mock: MockTexture): Texture {
  return mock as unknown as Texture;
}

export function createTestTexture(
  width = 1000,
  height = 1000,
  overrides: Partial<MockTextureOptions> = {},
): Texture {
  return bridgeMockTexture(createMockTexture(width, height, overrides));
}

export function unwrapMockTexture(texture: Texture): MockTexture {
  if (!(texture instanceof MockTexture)) {
    throw new Error('Expected a shared MockTexture instance behind the pixi Texture mock.');
  }
  return texture;
}

export function isMockSprite(child: unknown): child is MockSprite {
  return child instanceof MockSprite;
}

export function findMockSprite(children: readonly unknown[]): MockSprite | undefined {
  return children.find(isMockSprite);
}

export function childAt<T>(parent: TestDisplayNode, index: number): T {
  return parent.children[index] as T;
}

export function findChild<T>(
  root: TestDisplayNode,
  predicate: (child: unknown) => boolean,
): T | undefined {
  for (const child of root.children) {
    if (predicate(child)) return child as T;
    const nested = findChild(child as TestDisplayNode, predicate);
    if (nested) return nested as T;
  }
  return undefined;
}

export function findGraphics(root: TestDisplayNode): MockGraphics | undefined {
  return findChild<MockGraphics>(root, (c) => c instanceof MockGraphics);
}

export function countSprites(root: TestDisplayNode): number {
  let count = root instanceof MockSprite ? 1 : 0;
  for (const child of root.children) {
    count += countSprites(child as TestDisplayNode);
  }
  return count;
}

export function emitTestEvent(
  target: { emit: (...args: never) => unknown },
  event: string,
  ...args: unknown[]
): void {
  (target as unknown as MockContainer).emit(event, ...args);
}

export function pointerEvent(partial: {
  pointerId?: number;
  button?: number;
  global?: { x: number; y: number };
}): {
  pointerId: number;
  button: number;
  global: { x: number; y: number };
  stopPropagation: ReturnType<typeof vi.fn>;
} {
  return {
    pointerId: partial.pointerId ?? 1,
    button: partial.button ?? 0,
    global: partial.global ?? { x: 0, y: 0 },
    stopPropagation: vi.fn(),
  };
}

export function findDisplayInstance<T>(
  root: Container,
  type: abstract new (...args: never[]) => T,
): T | undefined {
  if (root instanceof type) {
    return root;
  }

  for (const child of root.children) {
    if (child instanceof PixiContainer) {
      const found = findDisplayInstance(child, type);
      if (found) {
        return found;
      }
    }
  }

  return undefined;
}

export function findGraphicsIn(root: Container): PixiGraphics | undefined {
  return findDisplayInstance(root, PixiGraphics);
}

export function texturesMatch(a: Texture, b: Texture): boolean {
  return a === b || (a.source === b.source && a.width === b.width && a.height === b.height);
}

export function findSpriteWithTexture(root: Container, texture: Texture): PixiSprite | undefined {
  if (root instanceof PixiSprite && texturesMatch(root.texture, texture)) {
    return root;
  }

  for (const child of root.children) {
    if (child instanceof PixiContainer) {
      const found = findSpriteWithTexture(child, texture);
      if (found) {
        return found;
      }
    }
  }

  return undefined;
}

export function interiorChildIndex(parent: Container, child: Container): number {
  return parent.getChildIndex(child);
}

export function federatedPointerEvent(partial: {
  pointerId?: number;
  button?: number;
  global?: { x: number; y: number };
}): FederatedPointerEvent {
  return {
    pointerId: partial.pointerId ?? 1,
    button: partial.button ?? 0,
    global: partial.global ?? { x: 0, y: 0 },
    stopPropagation: vi.fn(),
  } as unknown as FederatedPointerEvent;
}

export function makeToyState(overrides: Partial<ToyViewState> = {}): ToyViewState {
  return {
    id: 'toy-1',
    kind: 'ghost',
    x: 240,
    y: 180,
    z: 0,
    height: 22,
    rotation: 0,
    offsetX: 0,
    offsetY: 0,
    visible: true,
    carried: false,
    highlighted: false,
    inFrontOfGlass: false,
    ...overrides,
  };
}

export function makeClawState(overrides: Partial<ClawViewState> = {}): ClawViewState {
  return {
    x: 240,
    y: 240,
    z: 220,
    open: true,
    ...overrides,
  };
}
