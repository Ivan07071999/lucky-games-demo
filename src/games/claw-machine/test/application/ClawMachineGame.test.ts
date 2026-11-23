import { beforeEach, describe, expect, it, vi } from 'vitest';

const harness = vi.hoisted(() => {
  const mockTexture = { id: 'mock-texture' };

  const assets = {
    loadAll: vi.fn<() => Promise<void>>(),
    destroy: vi.fn(),
    getTexture: vi.fn(() => mockTexture),
  };

  const renderer = {
    on: vi.fn(),
    off: vi.fn(),
  };

  const stage = {
    addChild: vi.fn(),
    destroy: vi.fn(),
  };

  const applicationDestroy = vi.fn();
  const stageDestroy = vi.fn();

  const createPixiApplication = () => ({
    init: vi.fn<() => Promise<void>>(),
    destroy: applicationDestroy,
    stage: {
      addChild: stage.addChild,
      destroy: stageDestroy,
    },
    renderer,
    canvas: document.createElement('canvas'),
    screen: { width: 1024, height: 768 },
  });

  let pixiApp = createPixiApplication();

  const mainScene = {
    resize: vi.fn(),
    reset: vi.fn(),
    lastConfig: null as unknown,
  };

  type GameContextHandle = {
    start: ReturnType<typeof vi.fn>;
    stop: ReturnType<typeof vi.fn>;
    onReset: () => void;
  };

  const gameContexts: GameContextHandle[] = [];

  let applicationCalls = 0;

  class MockApplication {
    constructor() {
      applicationCalls += 1;
      Object.assign(this, pixiApp);
    }
  }

  return {
    mockTexture,
    assets,
    renderer,
    stage,
    get pixiApp() {
      return pixiApp;
    },
    get applicationCalls() {
      return applicationCalls;
    },
    createPixiApplication,
    applicationDestroy,
    stageDestroy,
    resetPixiApp() {
      pixiApp = createPixiApplication();
    },
    usePixiApp(next: ReturnType<typeof createPixiApplication>) {
      pixiApp = next;
    },
    resetApplicationCalls() {
      applicationCalls = 0;
    },
    mainScene,
    gameContexts,
    MockApplication,
  };
});

vi.mock('../../src/controllers/assets-controller/AssetsController', () => ({
  AssetsController: class MockAssetsController {
    loadAll = harness.assets.loadAll;
    destroy = harness.assets.destroy;
    getTexture = harness.assets.getTexture;
  },
}));

vi.mock('../../src/scene/MainScene', () => ({
  MainScene: class MockMainScene {
    constructor(config: unknown) {
      harness.mainScene.lastConfig = config;
    }

    resize = harness.mainScene.resize;
    reset = harness.mainScene.reset;
  },
}));

vi.mock('../../src/runtime/GameContext', () => ({
  GameContext: class MockGameContext {
    start = vi.fn();
    stop = vi.fn().mockResolvedValue(undefined);
    onReset: () => void;

    constructor(_application: unknown, _scene: unknown, onReset: () => void) {
      this.onReset = onReset;
      harness.gameContexts.push({
        start: this.start,
        stop: this.stop,
        onReset,
      });
    }
  },
}));

vi.mock('pixi.js', () => ({
  Application: harness.MockApplication,
}));

import { ClawAssetKey } from '../../src/assets/ClawAssetKey';
import { ClawMachineGame } from '../../src/application/ClawMachineGame';

const SCENE_TEXTURE_KEYS = [
  ClawAssetKey.connector,
  ClawAssetKey.hub,
  ClawAssetKey.bronzePivot,
  ClawAssetKey.bronzeRivet,
  ClawAssetKey.prong,
  ClawAssetKey.cabinetBody,
  ClawAssetKey.roof,
  ClawAssetKey.rack1,
  ClawAssetKey.rack2,
  ClawAssetKey.rack3,
  ClawAssetKey.rack4,
  ClawAssetKey.joystickGate,
  ClawAssetKey.joystickLever,
  ClawAssetKey.dropButtonBase,
  ClawAssetKey.dropButtonCap,
  ClawAssetKey.prizeHatchFrame,
  ClawAssetKey.prizeHatchDoor,
  ClawAssetKey.glassFront,
  ClawAssetKey.glassRight,
  ClawAssetKey.toyFrankenstein,
  ClawAssetKey.toyGhost,
  ClawAssetKey.toySkeleton,
  ClawAssetKey.toyVampire,
  ClawAssetKey.toyZombie,
  ClawAssetKey.background,
  ClawAssetKey.frontGlass,
  ClawAssetKey.sideGlass,
] as const;

function createContainer(): HTMLDivElement {
  return document.createElement('div');
}

function latestContext(): (typeof harness.gameContexts)[number] {
  const ctx = harness.gameContexts.at(-1);
  if (!ctx) throw new Error('expected GameContext to be constructed');
  return ctx;
}

function getResizeHandler(): () => void {
  const call = harness.renderer.on.mock.calls.find(([event]) => event === 'resize');
  if (!call?.[1]) throw new Error('expected resize handler to be registered');
  return call[1] as () => void;
}

beforeEach(() => {
  vi.clearAllMocks();
  harness.applicationDestroy.mockClear();
  harness.stageDestroy.mockClear();
  harness.resetPixiApp();
  harness.resetApplicationCalls();
  harness.gameContexts.length = 0;
  harness.mainScene.lastConfig = null;
  harness.assets.loadAll.mockResolvedValue(undefined);
  harness.pixiApp.init.mockResolvedValue(undefined);
});

describe('ClawMachineGame.start', () => {
  it('loads assets, boots Pixi, mounts the scene, and starts GameContext', async () => {
    const game = new ClawMachineGame();
    const container = createContainer();

    await game.start(container);

    expect(harness.assets.loadAll).toHaveBeenCalledOnce();
    expect(harness.applicationCalls).toBe(1);
    expect(harness.pixiApp.init).toHaveBeenCalledWith({
      resizeTo: window,
      background: 0x1b1621,
      antialias: true,
    });
    expect(harness.stage.addChild).toHaveBeenCalledOnce();
    expect(container.contains(harness.pixiApp.canvas)).toBe(true);
    expect(harness.mainScene.lastConfig).toBeTruthy();
    expect(harness.renderer.on).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(harness.mainScene.resize).toHaveBeenCalledWith(1024, 768);

    const ctx = latestContext();
    expect(ctx.start).toHaveBeenCalledOnce();

    for (const key of SCENE_TEXTURE_KEYS) {
      expect(harness.assets.getTexture).toHaveBeenCalledWith(key);
    }
  });

  it('destroys assets and rethrows when asset loading fails', async () => {
    const loadError = new Error('asset bundle failed');
    harness.assets.loadAll.mockRejectedValue(loadError);
    const game = new ClawMachineGame();

    await expect(game.start(createContainer())).rejects.toThrow(loadError);

    expect(harness.assets.destroy).toHaveBeenCalledOnce();
    expect(harness.applicationCalls).toBe(0);
  });

  it('cleans up Pixi and assets when application.init fails with a renderer', async () => {
    const initError = new Error('init failed');
    harness.pixiApp.init.mockRejectedValue(initError);
    const game = new ClawMachineGame();

    await expect(game.start(createContainer())).rejects.toThrow(initError);

    expect(harness.applicationDestroy).toHaveBeenCalledOnce();
    expect(harness.stageDestroy).not.toHaveBeenCalled();
    expect(harness.assets.destroy).toHaveBeenCalledOnce();
  });

  it('destroys the stage when application.init fails before a renderer exists', async () => {
    const initError = new Error('init failed');
    const applicationWithoutRenderer = harness.createPixiApplication();
    applicationWithoutRenderer.init.mockRejectedValue(initError);
    applicationWithoutRenderer.renderer = undefined as unknown as typeof harness.renderer;
    harness.usePixiApp(applicationWithoutRenderer);
    const game = new ClawMachineGame();

    await expect(game.start(createContainer())).rejects.toThrow(initError);

    expect(harness.stageDestroy).toHaveBeenCalledWith({ children: true });
    expect(harness.applicationDestroy).not.toHaveBeenCalled();
    expect(harness.assets.destroy).toHaveBeenCalledOnce();
  });

  it('aborts after assets load when stop was called during loading', async () => {
    let resolveLoad: () => void = () => undefined;
    harness.assets.loadAll.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveLoad = resolve;
        }),
    );

    const game = new ClawMachineGame();
    const startPromise = game.start(createContainer());
    game.stop();
    resolveLoad();
    await startPromise;

    expect(harness.applicationCalls).toBe(0);
    expect(harness.gameContexts).toHaveLength(0);
  });

  it('destroys Pixi and exits when stop was called during application.init', async () => {
    let resolveInit: () => void = () => undefined;
    harness.pixiApp.init.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveInit = resolve;
        }),
    );

    const game = new ClawMachineGame();
    const startPromise = game.start(createContainer());
    await vi.waitFor(() => expect(harness.pixiApp.init).toHaveBeenCalled());
    game.stop();
    resolveInit();
    await startPromise;

    expect(harness.applicationDestroy).toHaveBeenCalledOnce();
    expect(harness.gameContexts).toHaveLength(0);
    expect(harness.renderer.on).not.toHaveBeenCalled();
  });
});

describe('ClawMachineGame.stop', () => {
  it('stops GameContext, unhooks resize, destroys Pixi, and releases assets', async () => {
    const game = new ClawMachineGame();
    await game.start(createContainer());
    const ctx = latestContext();

    game.stop();

    expect(ctx.stop).toHaveBeenCalledOnce();
    expect(harness.renderer.off).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(harness.applicationDestroy).toHaveBeenCalledWith(true, { children: true });
    expect(harness.assets.destroy).toHaveBeenCalled();
  });

  it('can be called again without throwing after a full stop', async () => {
    const game = new ClawMachineGame();
    await game.start(createContainer());

    expect(() => {
      game.stop();
      game.stop();
    }).not.toThrow();

    expect(harness.assets.destroy).toHaveBeenCalledTimes(2);
  });
});

describe('ClawMachineGame resize wiring', () => {
  it('forwards renderer resize events to the scene', async () => {
    const game = new ClawMachineGame();
    await game.start(createContainer());

    harness.mainScene.resize.mockClear();
    harness.pixiApp.screen.width = 640;
    harness.pixiApp.screen.height = 480;
    getResizeHandler()();

    expect(harness.mainScene.resize).toHaveBeenCalledWith(640, 480);
  });
});

describe('ClawMachineGame session reset', () => {
  it('restarts GameContext after scene reset when onReset is invoked', async () => {
    const game = new ClawMachineGame();
    await game.start(createContainer());
    const first = latestContext();

    first.onReset();
    await vi.waitFor(() => expect(harness.gameContexts).toHaveLength(2));

    expect(first.stop).toHaveBeenCalledOnce();
    expect(harness.mainScene.reset).toHaveBeenCalledOnce();

    const second = harness.gameContexts[1]!;
    expect(second.start).toHaveBeenCalledOnce();
    expect(second).not.toBe(first);
  });

  it('ignores reset requests while a reset is already in progress', async () => {
    let resolveStop: () => void = () => undefined;
    const game = new ClawMachineGame();
    await game.start(createContainer());
    const first = latestContext();
    first.stop.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveStop = resolve;
        }),
    );

    first.onReset();
    first.onReset();

    resolveStop();
    await vi.waitFor(() => expect(harness.gameContexts).toHaveLength(2));

    expect(first.stop).toHaveBeenCalledOnce();
  });

  it('does not reset after the game has been stopped', async () => {
    const game = new ClawMachineGame();
    await game.start(createContainer());
    const ctx = latestContext();

    game.stop();
    ctx.onReset();
    await Promise.resolve();

    expect(harness.gameContexts).toHaveLength(1);
    expect(harness.mainScene.reset).not.toHaveBeenCalled();
  });

  it('swallows reset failures without throwing', async () => {
    const game = new ClawMachineGame();
    await game.start(createContainer());
    const ctx = latestContext();
    ctx.stop.mockRejectedValueOnce(new Error('stop failed'));

    ctx.onReset();
    await vi.waitFor(() => expect(harness.mainScene.reset).not.toHaveBeenCalled());
  });
});
