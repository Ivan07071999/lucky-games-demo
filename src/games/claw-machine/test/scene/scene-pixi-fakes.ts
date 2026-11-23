import type { Texture } from 'pixi.js';
import { vi } from 'vitest';

export type MockTextureOptions = {
  width?: number;
  height?: number;
  frame?: { x: number; y: number; width: number; height: number };
  source?: unknown;
};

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
  eventMode: string | undefined;
  cursor: string | undefined;
  hitArea: unknown;
  parent: MockContainer | null = null;
  sortableChildren = false;
  zIndex = 0;

  private readonly listeners = new Map<string, Listener[]>();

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

  constructor(options?: MockTextureOptions) {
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
    this.source = options?.source ?? { id: 'scene-mock-source' };
    if (frame && !options?.width) {
      this.width = frame.width;
      this.height = frame.height;
    }
  }
}

export class MockText extends MockContainer {
  readonly label: string;
  anchor = new MockObservablePoint();

  constructor(options: { text: string; style?: Record<string, unknown> }) {
    super();
    this.label = options.text;
  }
}

export function bridgeMockTexture(mock: MockTexture): Texture {
  return mock as unknown as Texture;
}

export function createSceneTexture(width = 1000, height = 1000): Texture {
  return bridgeMockTexture(new MockTexture({ width, height }));
}

export function unwrapMockTexture(texture: Texture): MockTexture {
  if (!(texture instanceof MockTexture)) {
    throw new Error('Expected a scene MockTexture instance behind the pixi Texture mock.');
  }
  return texture;
}

export function isMockSprite(child: unknown): child is MockSprite {
  return child instanceof MockSprite;
}

export function findMockSprite(children: readonly unknown[]): MockSprite | undefined {
  return children.find(isMockSprite);
}
