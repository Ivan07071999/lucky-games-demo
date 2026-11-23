import type { Texture } from 'pixi.js';
import { vi } from 'vitest';

export {
  MockContainer,
  MockGraphics,
  MockObservablePoint,
  MockPoint,
  MockRectangle,
  MockSprite,
  MockText,
  MockTexture,
} from './pixi-fakes';

import {
  MockContainer,
  MockGraphics,
  MockSprite,
  MockTexture,
  type MockTextureOptions,
} from './pixi-fakes';

export type TestDisplayNode = {
  readonly children: readonly unknown[];
};

export const EMPTY_TEXTURE: Texture = MockTexture.EMPTY as unknown as Texture;

export function createTexture(
  width = 1000,
  height = 1000,
  overrides: Partial<MockTextureOptions> = {},
): Texture {
  return new MockTexture({ width, height, ...overrides }) as unknown as Texture;
}

export function childAt<T>(parent: TestDisplayNode, index: number): T {
  return parent.children[index] as T;
}

export function asMockTexture(texture: unknown): MockTexture {
  return texture as MockTexture;
}

export function emitTestEvent(
  target: { emit: (...args: never) => unknown },
  event: string,
  ...args: unknown[]
): void {
  (target as unknown as MockContainer).emit(event, ...args);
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
