import { beforeEach, describe, expect, it, vi } from 'vitest';

const controlsHarness = vi.hoisted(() => {
  const joystickInstances: Array<{
    position: { set: ReturnType<typeof vi.fn> };
    setDirectionHandler: ReturnType<typeof vi.fn>;
    setEnabled: ReturnType<typeof vi.fn>;
  }> = [];
  const dropInstances: Array<{
    position: { set: ReturnType<typeof vi.fn> };
    setPressHandler: ReturnType<typeof vi.fn>;
    setEnabled: ReturnType<typeof vi.fn>;
  }> = [];
  const resetInstances: Array<{
    position: { set: ReturnType<typeof vi.fn> };
    setResetHandler: ReturnType<typeof vi.fn>;
  }> = [];

  class MockJoystick {
    children: unknown[] = [];
    position = { set: vi.fn() };
    setDirectionHandler = vi.fn();
    setEnabled = vi.fn();
    constructor() {
      joystickInstances.push(this);
    }
  }

  class MockDropButton {
    children: unknown[] = [];
    position = { set: vi.fn() };
    setPressHandler = vi.fn();
    setEnabled = vi.fn();
    constructor() {
      dropInstances.push(this);
    }
  }

  class MockResetButton {
    children: unknown[] = [];
    position = { set: vi.fn() };
    setResetHandler = vi.fn();
    constructor() {
      resetInstances.push(this);
    }
  }

  return {
    joystickInstances,
    dropInstances,
    resetInstances,
    MockJoystick,
    MockDropButton,
    MockResetButton,
  };
});

vi.mock('../../src/components/joystick', () => ({
  Joystick: controlsHarness.MockJoystick,
}));

vi.mock('../../src/components/drop-button', () => ({
  DropButton: controlsHarness.MockDropButton,
}));

vi.mock('../../src/components/reset-button', () => ({
  ResetButton: controlsHarness.MockResetButton,
}));

vi.mock('pixi.js', async () => {
  const fakes = await import('./scene-pixi-fakes');
  return {
    Container: fakes.MockContainer,
    Sprite: fakes.MockSprite,
    Graphics: fakes.MockGraphics,
    Rectangle: fakes.MockRectangle,
    Texture: fakes.MockTexture,
    Text: fakes.MockText,
  };
});

import { MAIN_SCENE_POSITIONS } from '../../src/scene/mainSceneLayout';
import { MachineControlsView } from '../../src/scene/MachineControlsView';
import { createSceneTexture } from './scene-pixi-fakes';
import { makeHudHandlers, makeHudState } from './scene-fixtures';

describe('MachineControlsView', () => {
  let view: MachineControlsView;
  const joystickTextures = {
    gate: createSceneTexture(115, 53),
    lever: createSceneTexture(34, 84),
  };
  const dropTextures = {
    base: createSceneTexture(126, 62),
    cap: createSceneTexture(60, 40),
  };

  beforeEach(() => {
    controlsHarness.joystickInstances.length = 0;
    controlsHarness.dropInstances.length = 0;
    controlsHarness.resetInstances.length = 0;
    view = new MachineControlsView(joystickTextures, dropTextures);
  });

  it('positions controls and splits interior vs overlay layers', () => {
    const joystick = controlsHarness.joystickInstances[0]!;
    const drop = controlsHarness.dropInstances[0]!;
    const reset = controlsHarness.resetInstances[0]!;

    expect(joystick.position.set).toHaveBeenCalledWith(
      MAIN_SCENE_POSITIONS.joystick.x,
      MAIN_SCENE_POSITIONS.joystick.y,
    );
    expect(drop.position.set).toHaveBeenCalledWith(
      MAIN_SCENE_POSITIONS.dropButton.x,
      MAIN_SCENE_POSITIONS.dropButton.y,
    );
    expect(reset.position.set).toHaveBeenCalledWith(
      MAIN_SCENE_POSITIONS.resetButton.x,
      MAIN_SCENE_POSITIONS.resetButton.y,
    );
    expect(view.interiorLayer.children).toEqual([drop, joystick]);
    expect(view.overlayLayer.children).toEqual([reset]);
  });

  it('wires HUD handlers to control widgets', () => {
    const { handlers } = makeHudHandlers();
    view.setActionHandlers(handlers);

    const joystick = controlsHarness.joystickInstances[0]!;
    const drop = controlsHarness.dropInstances[0]!;
    const reset = controlsHarness.resetInstances[0]!;

    expect(joystick.setDirectionHandler).toHaveBeenCalledWith(handlers.onJoystickMove);
    expect(drop.setPressHandler).toHaveBeenCalledWith(handlers.onDrop);
    expect(reset.setResetHandler).toHaveBeenCalledWith(handlers.onReset);
  });

  it('updates enablement from hud state and disables on reset', () => {
    const joystick = controlsHarness.joystickInstances[0]!;
    const drop = controlsHarness.dropInstances[0]!;

    view.update(makeHudState({ directionsEnabled: false, dropEnabled: true }));
    expect(joystick.setEnabled).toHaveBeenLastCalledWith(false);
    expect(drop.setEnabled).toHaveBeenLastCalledWith(true);

    view.reset();
    expect(drop.setEnabled).toHaveBeenLastCalledWith(false);
    expect(joystick.setEnabled).toHaveBeenLastCalledWith(false);
  });
});
