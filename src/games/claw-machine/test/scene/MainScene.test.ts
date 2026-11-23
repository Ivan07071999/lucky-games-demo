import { beforeEach, describe, expect, it, vi } from 'vitest';

const mainSceneHarness = vi.hoisted(() => {
  const clawInstances: Array<{
    position: { set: ReturnType<typeof vi.fn> };
    setSway: ReturnType<typeof vi.fn>;
    connectToCeiling: ReturnType<typeof vi.fn>;
    setOpen: ReturnType<typeof vi.fn>;
    setCarrying: ReturnType<typeof vi.fn>;
  }> = [];
  const cabinetInstances: Array<{
    interior: { children: unknown[]; addChild: ReturnType<typeof vi.fn> };
    scale: { set: ReturnType<typeof vi.fn> };
    position: { set: ReturnType<typeof vi.fn> };
    children: unknown[];
    addChild: ReturnType<typeof vi.fn>;
  }> = [];
  const prizeHatchInstances: Array<{
    position: { set: ReturnType<typeof vi.fn> };
    reset: ReturnType<typeof vi.fn>;
    showPrize: ReturnType<typeof vi.fn>;
    setProgress: ReturnType<typeof vi.fn>;
    hidePrize: ReturnType<typeof vi.fn>;
  }> = [];
  const glassMonolithInstances: Array<{
    position: { set: ReturnType<typeof vi.fn> };
    sideOverlay: { position: { copyFrom: ReturnType<typeof vi.fn> } };
  }> = [];

  class MockClaw {
    children: unknown[] = [];
    position = { set: vi.fn() };
    setSway = vi.fn();
    connectToCeiling = vi.fn();
    setOpen = vi.fn();
    setCarrying = vi.fn();
    constructor() {
      clawInstances.push(this);
    }
  }

  class MockCabinet {
    interior = {
      children: [] as unknown[],
      addChild: vi.fn((...kids: unknown[]) => {
        this.interior.children.push(...kids);
        return kids;
      }),
    };
    children: unknown[] = [];
    scale = { set: vi.fn() };
    position = { set: vi.fn() };
    addChild = vi.fn((...kids: unknown[]) => {
      this.children.push(...kids);
      return kids;
    });
    constructor() {
      cabinetInstances.push(this);
    }
  }

  class MockPrizeHatch {
    children: unknown[] = [];
    position = { set: vi.fn() };
    reset = vi.fn();
    showPrize = vi.fn();
    setProgress = vi.fn();
    hidePrize = vi.fn();
    constructor() {
      prizeHatchInstances.push(this);
    }
  }

  class MockGlassMonolith {
    children: unknown[] = [];
    position = { set: vi.fn() };
    sideOverlay = { position: { copyFrom: vi.fn() } };
    constructor() {
      glassMonolithInstances.push(this);
    }
  }

  class MockFrontGlass {
    children: unknown[] = [];
  }
  class MockSideGlass {
    children: unknown[] = [];
  }

  return {
    clawInstances,
    cabinetInstances,
    prizeHatchInstances,
    glassMonolithInstances,
    MockClaw,
    MockCabinet,
    MockPrizeHatch,
    MockGlassMonolith,
    MockFrontGlass,
    MockSideGlass,
  };
});

const toyLayerHarness = vi.hoisted(() => {
  let nextCarried = false;
  class MockToyLayerView {
    readonly backLayer = { children: [] as unknown[], sortableChildren: false };
    readonly frontLayer = { children: [] as unknown[], sortableChildren: false };
    update = vi.fn(() => nextCarried);
  }
  const instances: MockToyLayerView[] = [];
  class Factory extends MockToyLayerView {
    constructor() {
      super();
      instances.push(this);
    }
  }
  return {
    instances,
    Factory,
    setNextCarried(value: boolean) {
      nextCarried = value;
    },
  };
});

const controlsHarness = vi.hoisted(() => {
  const instances: Array<{
    setActionHandlers: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    reset: ReturnType<typeof vi.fn>;
    interiorLayer: { children: unknown[] };
    overlayLayer: { children: unknown[] };
  }> = [];
  class MockControls {
    interiorLayer = { children: [] as unknown[] };
    overlayLayer = { children: [] as unknown[] };
    setActionHandlers = vi.fn();
    update = vi.fn();
    reset = vi.fn();
    constructor() {
      instances.push(this);
    }
  }
  return { instances, MockControls };
});

vi.mock('../../src/components/claw', () => ({ Claw: mainSceneHarness.MockClaw }));
vi.mock('../../src/components/machine-cabinet', () => ({
  MachineCabinet: mainSceneHarness.MockCabinet,
}));
vi.mock('../../src/components/prize-hatch', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/components/prize-hatch')>();
  return {
    ...actual,
    PrizeHatch: mainSceneHarness.MockPrizeHatch,
  };
});
vi.mock('../../src/components/glass-monolith', () => ({
  GlassMonolith: mainSceneHarness.MockGlassMonolith,
}));
vi.mock('../../src/components/front-glass', () => ({
  FrontGlass: mainSceneHarness.MockFrontGlass,
}));
vi.mock('../../src/components/transparent-side-glass', () => ({
  TransparentSideGlass: mainSceneHarness.MockSideGlass,
}));
vi.mock('../../src/scene/ToyLayerView', () => ({
  ToyLayerView: toyLayerHarness.Factory,
}));
vi.mock('../../src/scene/MachineControlsView', () => ({
  MachineControlsView: controlsHarness.MockControls,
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

import { CLAW_MACHINE_CONFIG } from '../../src/config';
import { projectClaw, projectSwayX } from '../../src/scene/clawProjection';
import { MAIN_SCENE_POSITIONS } from '../../src/scene/mainSceneLayout';
import { MainScene } from '../../src/scene/MainScene';
import {
  buildMainSceneTextures,
  makeClawState,
  makeHudState,
  makeToyState,
} from './scene-fixtures';
import { findMockSprite, MockSprite } from './scene-pixi-fakes';

describe('MainScene', () => {
  let scene: MainScene;

  beforeEach(() => {
    mainSceneHarness.clawInstances.length = 0;
    mainSceneHarness.cabinetInstances.length = 0;
    mainSceneHarness.prizeHatchInstances.length = 0;
    mainSceneHarness.glassMonolithInstances.length = 0;
    toyLayerHarness.instances.length = 0;
    controlsHarness.instances.length = 0;

    scene = new MainScene(buildMainSceneTextures());
  });

  it('wires background sprite and initial claw pose from gameplay home', () => {
    const claw = mainSceneHarness.clawInstances[0]!;
    const { clawHome, zRange } = CLAW_MACHINE_CONFIG.gameplay;
    const initial = projectClaw({ ...clawHome, z: zRange.max });

    expect(scene.children.some((child) => child instanceof MockSprite)).toBe(true);
    expect(claw.position.set).toHaveBeenCalledWith(initial.x, initial.y);
    expect(claw.setOpen).toHaveBeenCalledWith(true);
    expect(claw.connectToCeiling).toHaveBeenCalledWith(MAIN_SCENE_POSITIONS.connectorCeilingY);
  });

  it('assembles machine interior children in play order', () => {
    const cabinet = mainSceneHarness.cabinetInstances[0]!;
    const toys = toyLayerHarness.instances[0]!;
    const claw = mainSceneHarness.clawInstances[0]!;
    const prize = mainSceneHarness.prizeHatchInstances[0]!;
    const controls = controlsHarness.instances[0]!;

    expect(cabinet.interior.children[0]).toBe(toys.backLayer);
    expect(cabinet.interior.children).toContain(claw);
    expect(cabinet.interior.children).toContain(toys.frontLayer);
    expect(cabinet.interior.children).toContain(prize);
    expect(cabinet.interior.children).toContain(controls.interiorLayer);
    expect(cabinet.children).toContain(controls.overlayLayer);
    expect(prize.position.set).toHaveBeenCalledWith(
      MAIN_SCENE_POSITIONS.prizeHatch.x,
      MAIN_SCENE_POSITIONS.prizeHatch.y,
    );
  });

  it('updateClaw projects pose, sway, ceiling link, and open state', () => {
    const claw = mainSceneHarness.clawInstances[0]!;
    const state = makeClawState({ swayX: 8, open: false, z: 40 });
    scene.updateClaw(state);

    const projected = projectClaw(state);
    expect(claw.position.set).toHaveBeenLastCalledWith(projected.x, projected.y);
    expect(claw.setSway).toHaveBeenLastCalledWith(projectSwayX(8));
    expect(claw.setOpen).toHaveBeenLastCalledWith(false);
    expect(claw.connectToCeiling).toHaveBeenLastCalledWith(MAIN_SCENE_POSITIONS.connectorCeilingY);
  });

  it('updateToys forwards sway to toy layer and sets claw carrying flag', () => {
    const claw = mainSceneHarness.clawInstances[0]!;
    const toys = toyLayerHarness.instances[0]!;
    toyLayerHarness.setNextCarried(true);

    scene.updateClaw(makeClawState({ swayX: 5 }));
    const toyStates = [makeToyState()];
    scene.updateToys(toyStates);

    expect(toys.update).toHaveBeenCalledWith(toyStates, projectSwayX(5));
    expect(claw.setCarrying).toHaveBeenLastCalledWith(true);
  });

  it('delegates HUD handlers and prize hatch presentation', () => {
    const controls = controlsHarness.instances[0]!;
    const prize = mainSceneHarness.prizeHatchInstances[0]!;
    const handlers = { onDrop: vi.fn() };

    scene.setHudActionHandlers(handlers);
    scene.updateHud(makeHudState({ dropEnabled: true, directionsEnabled: false }));
    scene.showPrize('zombie');
    scene.setPrizeProgress(0.8);
    scene.hidePrize();

    expect(controls.setActionHandlers).toHaveBeenCalledWith(handlers);
    expect(controls.update).toHaveBeenCalledWith({
      dropEnabled: true,
      directionsEnabled: false,
    });
    expect(prize.showPrize).toHaveBeenCalledWith('zombie');
    expect(prize.setProgress).toHaveBeenCalledWith(0.8);
    expect(prize.hidePrize).toHaveBeenCalled();
  });

  it('reset clears prize hatch and control widgets', () => {
    const prize = mainSceneHarness.prizeHatchInstances[0]!;
    const controls = controlsHarness.instances[0]!;

    scene.reset();
    expect(prize.reset).toHaveBeenCalled();
    expect(controls.reset).toHaveBeenCalled();
  });

  it('resize applies calculated layout to background and cabinet', () => {
    const cabinet = mainSceneHarness.cabinetInstances[0]!;
    const background = findMockSprite(scene.children);
    if (background === undefined) {
      expect.fail('background sprite missing');
      return;
    }

    scene.resize(900, 1400);

    expect(background.position.x).toBe(450);
    expect(background.position.y).toBe(700);
    expect(background.scale.x).toBeGreaterThan(0);
    expect(cabinet.scale.set).toHaveBeenCalled();
    expect(cabinet.position.set).toHaveBeenCalled();
  });
});
