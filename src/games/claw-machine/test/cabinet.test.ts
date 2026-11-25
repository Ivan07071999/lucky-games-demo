import { Container, Sprite } from 'pixi.js';
import { beforeEach, describe, expect, it } from 'vitest';

import { Claw } from '../src/components/claw';
import { Joystick } from '../src/components/joystick';
import { FrontGlass } from '../src/components/front-glass';
import { GlassMonolith } from '../src/components/glass-monolith';
import { MachineCabinet } from '../src/components/machine-cabinet';
import { PrizeHatch } from '../src/components/prize-hatch';
import { ToySprite } from '../src/components/toy';
import { TransparentSideGlass } from '../src/components/transparent-side-glass';
import type { ToyKind } from '../src/config';
import { projectClaw } from '../src/scene/clawProjection';
import { calculateMainSceneLayout } from '../src/scene/mainSceneLayout';
import { MainScene } from '../src/scene/MainScene';
import type { MainSceneTextures } from '../src/scene/MainSceneTextures';
import { makeClawState, makeToyState } from './scene/scene-fixtures';
import { createRealTexture, findDisplayInstance, findGraphicsIn } from './setup/pixi';

const TOY_KINDS: ToyKind[] = ['frankenstein', 'ghost', 'skeleton', 'vampire', 'zombie'];

function buildSceneTextures(): MainSceneTextures {
  const texture = createRealTexture(1920, 1080);
  const toys = TOY_KINDS.reduce<Record<ToyKind, ReturnType<typeof createRealTexture>>>(
    (acc, kind) => {
      acc[kind] = createRealTexture(120, 120);
      return acc;
    },
    {} as Record<ToyKind, ReturnType<typeof createRealTexture>>,
  );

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
  };
}

function getCabinet(scene: MainScene): MachineCabinet {
  const cabinet = scene.children.find((child) => child instanceof MachineCabinet);
  if (!cabinet) {
    throw new Error('Machine cabinet missing from MainScene');
  }
  return cabinet;
}

function toySortLayers(cabinet: MachineCabinet): Container[] {
  return cabinet.interior.children.filter(
    (child): child is Container => child instanceof Container && child.sortableChildren,
  );
}

describe('claw cabinet (MainScene integration)', () => {
  let scene: MainScene;
  let textures: MainSceneTextures;

  beforeEach(() => {
    textures = buildSceneTextures();
    scene = new MainScene(textures);
  });

  it('centers and scales the background plus cabinet when the viewport resizes', () => {
    const cabinet = getCabinet(scene);
    const background = scene.children[0];
    expect(background).toBeInstanceOf(Sprite);
    const viewport = { width: 1280, height: 720 };

    scene.resize(viewport.width, viewport.height);
    const layout = calculateMainSceneLayout(
      viewport.width,
      viewport.height,
      textures.background.width,
      textures.background.height,
    );

    const bg = background as Sprite;
    expect(bg.position.x).toBeCloseTo(layout.background.x);
    expect(bg.position.y).toBeCloseTo(layout.background.y);
    expect(bg.scale.x).toBeCloseTo(layout.background.scale);
    expect(bg.scale.y).toBeCloseTo(layout.background.scale);
    expect(cabinet.position.x).toBeCloseTo(layout.cabinet.x);
    expect(cabinet.position.y).toBeCloseTo(layout.cabinet.y);
    expect(cabinet.scale.x).toBeCloseTo(layout.cabinet.scale);
  });

  it('projects claw motion into the interior coordinate space', () => {
    const state = makeClawState({ x: 210, y: 160, z: 90, open: false, swayX: 6 });
    scene.updateClaw(state);

    const claw = findDisplayInstance(getCabinet(scene), Claw);
    expect(claw).toBeDefined();
    const projected = projectClaw(state);
    expect(claw!.position.x).toBeCloseTo(projected.x);
    expect(claw!.position.y).toBeCloseTo(projected.y);
  });

  it('keeps toys, claw, and glass layers in playable depth order', () => {
    const interior = getCabinet(scene).interior.children;

    const backLayer = interior[0];
    const clawIndex = interior.findIndex((child) => child instanceof Claw);
    const glassIndex = interior.findIndex((child) => child instanceof GlassMonolith);
    const sideGlassIndex = interior.findIndex((child) => child instanceof TransparentSideGlass);
    const frontGlassIndex = interior.findIndex((child) => child instanceof FrontGlass);
    const frontLayerIndex = interior.findIndex(
      (child, index) =>
        child instanceof Container &&
        child.sortableChildren &&
        index > frontGlassIndex &&
        index > 0,
    );
    const hatchIndex = interior.findIndex((child) => child instanceof PrizeHatch);

    expect(backLayer).toBeInstanceOf(Container);
    expect(clawIndex).toBeGreaterThan(0);
    expect(glassIndex).toBeGreaterThan(clawIndex);
    expect(sideGlassIndex).toBeGreaterThan(glassIndex);
    expect(frontGlassIndex).toBeGreaterThan(sideGlassIndex);
    expect(frontLayerIndex).toBeGreaterThan(frontGlassIndex);
    expect(hatchIndex).toBeGreaterThan(frontLayerIndex);
  });

  it('moves toys between back and front layers when depth relative to glass changes', () => {
    const cabinet = getCabinet(scene);
    const layers = toySortLayers(cabinet);
    const backLayer = layers[0]!;
    const frontLayer = layers[1]!;

    scene.updateToys([
      makeToyState({ id: 'behind', inFrontOfGlass: false }),
      makeToyState({ id: 'front', inFrontOfGlass: true }),
    ]);

    const behind = findDisplayInstance(backLayer, ToySprite);
    const inFront = findDisplayInstance(frontLayer, ToySprite);
    expect(behind?.visible).toBe(true);
    expect(inFront?.visible).toBe(true);

    scene.updateToys([makeToyState({ id: 'behind', inFrontOfGlass: true })]);
    expect(backLayer.children).not.toContain(behind);
    expect(frontLayer.children).toContain(behind);
  });

  it('drives hatch presentation and control affordances through scene APIs', () => {
    scene.updateHud({ directionsEnabled: true, dropEnabled: true });
    const cabinet = getCabinet(scene);
    const joystick = findDisplayInstance(cabinet, Joystick);
    expect(joystick).toBeDefined();

    const hatch = findDisplayInstance(cabinet, PrizeHatch);
    expect(hatch).toBeDefined();

    scene.showPrize('ghost');
    const prizeSprite = hatch!.children[1];
    expect(prizeSprite?.visible).toBe(true);
    expect(prizeSprite?.alpha).toBe(0);

    scene.setPrizeProgress(0.6);
    expect(prizeSprite?.alpha).toBe(1);

    scene.hidePrize();
    expect(prizeSprite?.visible).toBe(false);

    scene.updateHud({ directionsEnabled: false, dropEnabled: false });
    expect(findGraphicsIn(joystick!)?.eventMode).toBe('none');
    expect(joystick?.alpha).toBeCloseTo(0.72, 2);
  });
});
