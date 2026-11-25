import { Container } from 'pixi.js';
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
import {
  createRealTexture,
  findDisplayInstance,
  findGraphicsIn,
  findSpriteWithTexture,
  interiorChildIndex,
  texturesMatch,
} from './setup/pixi';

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
  return findDisplayInstance(scene, MachineCabinet)!;
}

function findToySpriteForKind(
  root: Container,
  textures: MainSceneTextures,
  kind: ToyKind,
  options: { visibleOnly?: boolean } = {},
): ToySprite {
  const target = textures.toys[kind];
  const matches = collectToySprites(root).filter((toy) => texturesMatch(toy.texture, target));
  const match = matches.find((toy) => (options.visibleOnly ? toy.visible : true));
  if (!match) {
    throw new Error(`Toy sprite for kind ${kind} not found under display root`);
  }
  return match;
}

function collectToySprites(root: Container): ToySprite[] {
  const found: ToySprite[] = [];
  const walk = (node: Container): void => {
    if (node instanceof ToySprite) {
      found.push(node);
    }
    for (const child of node.children) {
      if (child instanceof Container) {
        walk(child);
      }
    }
  };
  walk(root);
  return found;
}

function toyLayerForKind(
  scene: MainScene,
  textures: MainSceneTextures,
  kind: ToyKind,
  inFrontOfGlass: boolean,
): Container {
  scene.updateToys([makeToyState({ id: `anchor-${kind}`, kind, inFrontOfGlass })]);
  const toy = findToySpriteForKind(getCabinet(scene), textures, kind);
  const layer = toy.parent;
  if (!(layer instanceof Container)) {
    throw new Error('Toy layer parent expected to be a Container');
  }
  return layer;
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
    const background = findSpriteWithTexture(scene, textures.background);
    expect(background).toBeDefined();

    const viewport = { width: 1280, height: 720 };
    scene.resize(viewport.width, viewport.height);
    const layout = calculateMainSceneLayout(
      viewport.width,
      viewport.height,
      textures.background.width,
      textures.background.height,
    );

    expect(background!.position.x).toBeCloseTo(layout.background.x);
    expect(background!.position.y).toBeCloseTo(layout.background.y);
    expect(background!.scale.x).toBeCloseTo(layout.background.scale);
    expect(background!.scale.y).toBeCloseTo(layout.background.scale);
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
    const cabinet = getCabinet(scene);
    const interior = cabinet.interior;

    const backLayer = toyLayerForKind(scene, textures, 'zombie', false);
    const frontLayer = toyLayerForKind(scene, textures, 'ghost', true);

    const claw = findDisplayInstance(interior, Claw)!;
    const glassMonolith = findDisplayInstance(interior, GlassMonolith)!;
    const sideGlass = findDisplayInstance(interior, TransparentSideGlass)!;
    const frontGlass = findDisplayInstance(interior, FrontGlass)!;
    const prizeHatch = findDisplayInstance(interior, PrizeHatch)!;
    const joystick = findDisplayInstance(interior, Joystick)!;
    const controlsLayer = joystick.parent as Container;
    const glassOverlay = glassMonolith.sideOverlay;

    const order = (node: Container) => interiorChildIndex(interior, node);
    expect(order(claw)).toBeGreaterThan(order(backLayer));
    expect(order(glassMonolith)).toBeGreaterThan(order(claw));
    expect(order(sideGlass)).toBeGreaterThan(order(glassMonolith));
    expect(order(frontGlass)).toBeGreaterThan(order(sideGlass));
    expect(order(frontLayer)).toBeGreaterThan(order(frontGlass));
    expect(order(glassOverlay)).toBeGreaterThan(order(frontLayer));
    expect(order(prizeHatch)).toBeGreaterThan(order(glassOverlay));
    expect(order(controlsLayer)).toBeGreaterThan(order(prizeHatch));
  });

  it('moves toys between back and front layers when depth relative to glass changes', () => {
    const cabinet = getCabinet(scene);

    scene.updateToys([
      makeToyState({ id: 'behind', kind: 'frankenstein', inFrontOfGlass: false }),
      makeToyState({ id: 'front', kind: 'vampire', inFrontOfGlass: true }),
    ]);

    const behind = findToySpriteForKind(cabinet, textures, 'frankenstein', { visibleOnly: true });
    const inFront = findToySpriteForKind(cabinet, textures, 'vampire', { visibleOnly: true });
    const backLayer = behind.parent as Container;
    const frontLayer = inFront.parent as Container;
    expect(behind.visible).toBe(true);
    expect(inFront.visible).toBe(true);
    expect(behind.parent).toBe(backLayer);
    expect(inFront.parent).toBe(frontLayer);

    scene.updateToys([makeToyState({ id: 'behind', kind: 'frankenstein', inFrontOfGlass: true })]);
    expect(backLayer.children).not.toContain(behind);
    expect(frontLayer.children).toContain(behind);
  });

  it('drives hatch presentation and control affordances through scene APIs', () => {
    scene.updateHud({ directionsEnabled: true, dropEnabled: true });
    const cabinet = getCabinet(scene);
    const joystick = findDisplayInstance(cabinet, Joystick);
    expect(joystick).toBeDefined();

    const hatch = findDisplayInstance(cabinet, PrizeHatch)!;
    const prizeKind: ToyKind = 'ghost';

    scene.showPrize(prizeKind);
    const prizeSprite = findSpriteWithTexture(hatch, textures.toys[prizeKind]);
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
