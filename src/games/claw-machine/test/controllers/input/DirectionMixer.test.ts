import { describe, expect, it } from 'vitest';

import { DirectionMixer } from '../../../src/controllers/input/DirectionMixer';
import { HUD_DIRECTION_TO_AXIS } from '../../../src/controllers/input/inputBindings';

describe('DirectionMixer', () => {
  it('returns zero when no input is active', () => {
    const mixer = new DirectionMixer();
    expect(mixer.getDirection()).toEqual({ x: 0, y: 0 });
  });

  it('sums keyboard bindings on each axis', () => {
    const mixer = new DirectionMixer();
    mixer.pressKey('KeyA', { axis: 'x', value: -1 });
    mixer.pressKey('KeyD', { axis: 'x', value: 1 });
    expect(mixer.getDirection()).toEqual({ x: 0, y: 0 });

    mixer.releaseKey('KeyD');
    expect(mixer.getDirection()).toEqual({ x: -1, y: 0 });

    mixer.pressKey('KeyW', { axis: 'y', value: -1 });
    expect(mixer.getDirection()).toEqual({ x: -1, y: -1 });
  });

  it('maps HUD directions through HUD_DIRECTION_TO_AXIS', () => {
    const mixer = new DirectionMixer();
    mixer.pressHudDirection('right');
    expect(mixer.getDirection()).toEqual({ x: HUD_DIRECTION_TO_AXIS.right.value, y: 0 });

    mixer.pressHudDirection('down');
    expect(mixer.getDirection()).toEqual({ x: 1, y: 1 });
  });

  it('clamps joystick and combined axes to [-1, 1]', () => {
    const mixer = new DirectionMixer();
    mixer.setJoystickDirection({ x: 3, y: -2 });
    expect(mixer.getDirection()).toEqual({ x: 1, y: -1 });

    mixer.pressKey('KeyD', { axis: 'x', value: 1 });
    expect(mixer.getDirection()).toEqual({ x: 1, y: -1 });
  });

  it('combines keyboard, HUD, and joystick contributions', () => {
    const mixer = new DirectionMixer();
    mixer.pressKey('ArrowLeft', { axis: 'x', value: -1 });
    mixer.pressHudDirection('up');
    mixer.setJoystickDirection({ x: 0.5, y: 0.25 });

    expect(mixer.getDirection()).toEqual({ x: -0.5, y: -0.75 });
  });

  it('reset clears all input sources', () => {
    const mixer = new DirectionMixer();
    mixer.pressKey('KeyS', { axis: 'y', value: 1 });
    mixer.pressHudDirection('left');
    mixer.setJoystickDirection({ x: 1, y: 0 });
    mixer.reset();

    expect(mixer.getDirection()).toEqual({ x: 0, y: 0 });
  });
});
