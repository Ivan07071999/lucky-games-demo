import { describe, expect, it } from 'vitest';

import type { ToyKind } from '../../src/config';
import type { MainSceneTextures } from '../../src/scene/MainSceneTextures';
import { buildMainSceneTextures } from './scene-fixtures';

const TOY_KINDS: ToyKind[] = ['frankenstein', 'ghost', 'skeleton', 'vampire', 'zombie'];

describe('MainSceneTextures bundle', () => {
  it('includes every toy kind texture required by ToyLayerView', () => {
    const textures = buildMainSceneTextures();
    for (const kind of TOY_KINDS) {
      expect(textures.toys[kind].width).toBeGreaterThan(0);
    }
  });

  it('retains structural keys for scene assembly', () => {
    const textures: MainSceneTextures = buildMainSceneTextures();
    expect(textures.background.source).toBeDefined();
    expect(textures.machine.cabinetBody).toBe(textures.background);
    expect(textures.claw.prong).toBeDefined();
    expect(textures.glass.front).toBeDefined();
    expect(textures.prizeHatch.door).toBeDefined();
    expect(textures.joystick.lever).toBeDefined();
    expect(textures.dropButton.cap).toBeDefined();
  });
});
