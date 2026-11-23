import type {
  ClawHudActionHandlers,
  ClawHudViewState,
  ClawViewState,
  ToyViewState,
} from '../../src/scene/clawSceneTypes';
import type { Texture } from 'pixi.js';

import type { ToyKind } from '../../src/config';
import type { MainSceneTextures } from '../../src/scene/MainSceneTextures';
import { createSceneTexture } from './scene-pixi-fakes';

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

export function makeHudState(overrides: Partial<ClawHudViewState> = {}): ClawHudViewState {
  return {
    dropEnabled: true,
    directionsEnabled: true,
    ...overrides,
  };
}

export function makeHudHandlers(): {
  handlers: Required<ClawHudActionHandlers>;
  calls: { drop: number; reset: number; joystick: Array<{ x: number; y: number }> };
} {
  const calls = { drop: 0, reset: 0, joystick: [] as Array<{ x: number; y: number }> };
  return {
    calls,
    handlers: {
      onDrop: () => {
        calls.drop += 1;
      },
      onReset: () => {
        calls.reset += 1;
      },
      onJoystickMove: (direction) => {
        calls.joystick.push({ ...direction });
      },
    },
  };
}

const TOY_KINDS: ToyKind[] = ['frankenstein', 'ghost', 'skeleton', 'vampire', 'zombie'];

export function buildMainSceneTextures(
  overrides: Partial<MainSceneTextures> = {},
): MainSceneTextures {
  const toys = TOY_KINDS.reduce<Record<ToyKind, Texture>>(
    (acc, kind) => {
      acc[kind] = createSceneTexture(120, 120);
      return acc;
    },
    {} as Record<ToyKind, Texture>,
  );

  const texture = createSceneTexture(1920, 1080);
  return {
    background: texture,
    machine: {
      cabinetBody: texture,
      roof: texture,
      rack1: texture,
      rack2: texture,
      rack3: texture,
      rack4: texture,
    },
    frontGlass: texture,
    sideGlass: texture,
    glass: { front: texture, right: texture },
    claw: {
      connector: texture,
      hub: texture,
      bronzePivot: texture,
      bronzeRivet: texture,
      prong: texture,
    },
    joystick: { gate: texture, lever: texture },
    dropButton: { base: texture, cap: texture },
    prizeHatch: { frame: texture, door: texture },
    toys,
    ...overrides,
  };
}
