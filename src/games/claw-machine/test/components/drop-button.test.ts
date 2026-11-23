import './pixi-vitest-boundary';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MockContainer,
  MockSprite,
  childAt,
  createTexture,
  findGraphics,
  pointerEvent,
} from './pixi-test-utils';
import { DropButton } from '../../src/components/drop-button';

describe('DropButton', () => {
  let button: DropButton;

  beforeEach(() => {
    button = new DropButton({
      base: createTexture(126, 62),
      cap: createTexture(60, 40),
    });
  });

  it('composes base, cap, and circular hit target with default dimmed alpha', () => {
    expect(button).toBeInstanceOf(MockContainer);
    expect(button.children).toHaveLength(3);
    expect(button.alpha).toBeCloseTo(0.68);
    const hit = findGraphics(button);
    expect(hit).toBeDefined();
    expect(hit!.circle).toHaveBeenCalledWith(0, -10, 42);
    expect(hit!.eventMode).toBe('none');
  });

  it('setEnabled toggles interaction, cursor, and alpha', () => {
    const hit = findGraphics(button)!;
    button.setEnabled(true);
    expect(button.alpha).toBe(1);
    expect(hit.eventMode).toBe('static');
    expect(hit.cursor).toBe('pointer');

    button.setEnabled(false);
    expect(button.alpha).toBeCloseTo(0.68);
    expect(hit.eventMode).toBe('none');
    expect(hit.cursor).toBe('default');
  });

  it('fires press handler on pointer up after enabled press', () => {
    const handler = vi.fn();
    button.setPressHandler(handler);
    button.setEnabled(true);
    const hit = findGraphics(button)!;
    const cap = childAt<MockSprite>(button, 1);

    hit.emit('pointerdown', pointerEvent({ pointerId: 3 }));
    expect(cap.position.y).toBe(-1);
    hit.emit('pointerup', pointerEvent({ pointerId: 3 }));
    expect(cap.position.y).toBe(-5);
    expect(handler).toHaveBeenCalledOnce();
  });

  it('ignores press when disabled or wrong pointer id', () => {
    const handler = vi.fn();
    button.setPressHandler(handler);
    const hit = findGraphics(button)!;
    hit.emit('pointerdown', pointerEvent({ pointerId: 1 }));
    hit.emit('pointerup', pointerEvent({ pointerId: 2 }));
    expect(handler).not.toHaveBeenCalled();
  });
});
