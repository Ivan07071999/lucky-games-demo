import '@testing-library/jest-dom/vitest';

import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

type Canvas2DStub = {
  canvas: HTMLCanvasElement;
  fillRect: () => void;
  clearRect: () => void;
  getImageData: () => ImageData;
  putImageData: () => void;
  createImageData: () => ImageData;
  setTransform: () => void;
  drawImage: () => void;
  save: () => void;
  restore: () => void;
  beginPath: () => void;
  moveTo: () => void;
  lineTo: () => void;
  closePath: () => void;
  stroke: () => void;
  fill: () => void;
  measureText: () => TextMetrics;
  transform: () => void;
  translate: () => void;
  scale: () => void;
  rotate: () => void;
  arc: () => void;
  fillText: () => void;
  strokeText: () => void;
};

export function installCanvasJSDOMBoundary(): void {
  const canvas2d = {
    canvas: document.createElement('canvas'),
    fillRect: () => undefined,
    clearRect: () => undefined,
    getImageData: () => ({ data: new Uint8ClampedArray(4) }) as ImageData,
    putImageData: () => undefined,
    createImageData: () => ({ data: new Uint8ClampedArray(4) }) as ImageData,
    setTransform: () => undefined,
    drawImage: () => undefined,
    save: () => undefined,
    restore: () => undefined,
    beginPath: () => undefined,
    moveTo: () => undefined,
    lineTo: () => undefined,
    closePath: () => undefined,
    stroke: () => undefined,
    fill: () => undefined,
    measureText: () => ({ width: 0 }) as TextMetrics,
    transform: () => undefined,
    translate: () => undefined,
    scale: () => undefined,
    rotate: () => undefined,
    arc: () => undefined,
    fillText: () => undefined,
    strokeText: () => undefined,
  } satisfies Canvas2DStub as unknown as CanvasRenderingContext2D;

  const webgl = {
    canvas: document.createElement('canvas'),
    getContextAttributes: () => ({ stencil: true }),
    getExtension: () => null,
    getParameter: () => 0,
  } as unknown as WebGLRenderingContext;

  const patchedGetContext = function (
    this: HTMLCanvasElement,
    contextId: string,
  ): CanvasRenderingContext2D | WebGLRenderingContext | null {
    if (contextId === '2d') return canvas2d;
    if (contextId === 'webgl' || contextId === 'experimental-webgl' || contextId === 'webgl2') {
      return webgl;
    }
    return null;
  };

  HTMLCanvasElement.prototype.getContext =
    patchedGetContext as typeof HTMLCanvasElement.prototype.getContext;
}

installCanvasJSDOMBoundary();

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.clearAllTimers();
});
