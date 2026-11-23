import './pixi-vitest-boundary';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MockSprite, childAt, createTexture, findGraphics, pointerEvent } from './pixi-test-utils';
import { Joystick } from '../../src/components/joystick';

describe('Joystick', () => {
  let joystick: Joystick;

  beforeEach(() => {
    joystick = new Joystick({
      gate: createTexture(115, 53),
      lever: createTexture(34, 84),
    });
  });

  it('lays out gate, lever, and round-rect hit area with presentation scale', () => {
    expect(joystick.children).toHaveLength(3);
    expect(joystick.scale.x).toBeCloseTo(1.2);
    expect(joystick.alpha).toBeCloseTo(0.72);
    const hit = findGraphics(joystick)!;
    expect(hit.roundRect).toHaveBeenCalledWith(-44, -80, 88, 95, 32);
  });

  it('setEnabled toggles hit target and alpha', () => {
    const hit = findGraphics(joystick)!;
    joystick.setEnabled(true);
    expect(joystick.alpha).toBe(1);
    expect(hit.eventMode).toBe('static');
    joystick.setEnabled(false);
    expect(joystick.alpha).toBeCloseTo(0.72);
    expect(hit.eventMode).toBe('none');
  });

  it('streams normalized direction while dragging and zeroes on release', () => {
    const handler = vi.fn();
    joystick.setDirectionHandler(handler);
    joystick.setEnabled(true);
    const hit = findGraphics(joystick)!;
    const lever = childAt<MockSprite>(joystick, 1);

    hit.emit('pointerdown', pointerEvent({ pointerId: 5, global: { x: 30, y: 10 } }));
    hit.emit('globalpointermove', pointerEvent({ pointerId: 5, global: { x: 80, y: 40 } }));
    expect(handler).toHaveBeenCalled();
    const lastActive = handler.mock.calls.at(-1)?.[0] as { x: number; y: number };
    expect(Math.hypot(lastActive.x, lastActive.y)).toBeLessThanOrEqual(1.01);
    expect(lever.rotation).not.toBe(0);

    hit.emit('pointerup', pointerEvent({ pointerId: 5 }));
    expect(handler).toHaveBeenLastCalledWith({ x: 0, y: 0 });
    expect(lever.rotation).toBe(0);
  });
});
