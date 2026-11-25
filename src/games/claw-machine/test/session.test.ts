import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ClawAssetKey } from '../src/assets/ClawAssetKey';
import type { ClawHudActionHandlers } from '../src/scene/clawSceneTypes';
import type { GameContext } from '../src/runtime/GameContext';
import type { MainScene } from '../src/scene/MainScene';
import type { ClawMachineGame } from '../src/application/ClawMachineGame';
import { createRealTexture } from './setup/pixi';

const harness = vi.hoisted(() => {
  const pixiAssets = {
    addBundle: vi.fn(),
    loadBundle: vi.fn<() => Promise<unknown>>(),
    unloadBundle: vi.fn<() => Promise<void>>(),
    get: vi.fn(),
  };

  const tickerCallbacks = new Set<(ticker: { deltaMS: number }) => void>();

  const renderer = {
    on: vi.fn(),
    off: vi.fn(),
  };

  const applicationDestroy = vi.fn();
  const stageDestroy = vi.fn();

  const createStage = () => {
    const children: unknown[] = [];
    return {
      children,
      addChild: vi.fn((child: unknown) => {
        children.push(child);
      }),
      destroy: stageDestroy,
    };
  };

  const createPixiApplication = () => ({
    init: vi.fn<() => Promise<void>>(),
    destroy: applicationDestroy,
    stage: createStage(),
    renderer,
    canvas: document.createElement('canvas'),
    screen: { width: 1024, height: 768 },
    ticker: {
      add: (callback: (ticker: { deltaMS: number }) => void) => {
        tickerCallbacks.add(callback);
      },
      remove: (callback: (ticker: { deltaMS: number }) => void) => {
        tickerCallbacks.delete(callback);
      },
    },
  });

  let pixiApp = createPixiApplication();
  let applicationCalls = 0;

  class MockApplication {
    constructor() {
      applicationCalls += 1;
      Object.assign(this, pixiApp);
    }
  }

  return {
    pixiAssets,
    renderer,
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
      tickerCallbacks.clear();
    },
    usePixiApp(next: ReturnType<typeof createPixiApplication>) {
      pixiApp = next;
    },
    resetApplicationCalls() {
      applicationCalls = 0;
    },
    MockApplication,
  };
});

vi.mock('pixi.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('pixi.js')>();
  return {
    ...actual,
    Application: harness.MockApplication,
    Assets: harness.pixiAssets,
  };
});

type SessionModule = {
  ClawMachineGame: typeof ClawMachineGame;
  GameContext: typeof GameContext;
  MainScene: typeof MainScene;
};

const gameContexts: GameContext[] = [];
const hudHandlers: ClawHudActionHandlers[] = [];
let sessionModule: SessionModule;

function createContainer(): HTMLDivElement {
  return document.createElement('div');
}

function latestContext(): GameContext {
  const ctx = gameContexts.at(-1);
  if (!ctx) throw new Error('expected GameContext to be constructed');
  return ctx;
}

function latestResetHandler(): () => void {
  const handlers = hudHandlers.at(-1);
  if (!handlers?.onReset) throw new Error('expected scene reset handler');
  return handlers.onReset;
}

function getResizeHandler(): () => void {
  const call = harness.renderer.on.mock.calls.find(([event]) => event === 'resize');
  if (!call?.[1]) throw new Error('expected resize handler to be registered');
  return call[1] as () => void;
}

function stubTextures(): void {
  const texture = createRealTexture(64, 64);
  harness.pixiAssets.get.mockImplementation((key: string) => {
    void key;
    return texture;
  });
}

function installSessionTracking(): void {
  const realStart = sessionModule.GameContext.prototype.start;
  vi.spyOn(sessionModule.GameContext.prototype, 'start').mockImplementation(function (
    this: GameContext,
  ) {
    gameContexts.push(this);
    return realStart.call(this);
  });

  const realSetHud = sessionModule.MainScene.prototype.setHudActionHandlers;
  vi.spyOn(sessionModule.MainScene.prototype, 'setHudActionHandlers').mockImplementation(function (
    this: MainScene,
    handlers: ClawHudActionHandlers,
  ) {
    hudHandlers.push(handlers);
    return realSetHud.call(this, handlers);
  });
}

beforeEach(async () => {
  vi.resetModules();
  vi.clearAllMocks();
  gameContexts.length = 0;
  hudHandlers.length = 0;
  harness.applicationDestroy.mockClear();
  harness.stageDestroy.mockClear();
  harness.resetPixiApp();
  harness.resetApplicationCalls();
  harness.pixiAssets.loadBundle.mockResolvedValue({});
  harness.pixiAssets.unloadBundle.mockResolvedValue(undefined);
  harness.pixiAssets.addBundle.mockReset();
  stubTextures();
  harness.pixiApp.init.mockResolvedValue(undefined);

  const [application, runtime, scene] = await Promise.all([
    import('../src/application/ClawMachineGame'),
    import('../src/runtime/GameContext'),
    import('../src/scene/MainScene'),
  ]);
  sessionModule = {
    ClawMachineGame: application.ClawMachineGame,
    GameContext: runtime.GameContext,
    MainScene: scene.MainScene,
  };
  installSessionTracking();
});

describe('ClawMachineGame session lifecycle', () => {
  it('loads assets, boots Pixi, mounts the canvas, and starts GameContext', async () => {
    const game = new sessionModule.ClawMachineGame();
    const container = createContainer();

    await game.start(container);

    expect(harness.pixiAssets.loadBundle).toHaveBeenCalledOnce();
    expect(harness.applicationCalls).toBe(1);
    expect(harness.pixiApp.init).toHaveBeenCalledWith({
      resizeTo: window,
      background: 0x1b1621,
      antialias: true,
    });
    expect(harness.pixiApp.stage.addChild).toHaveBeenCalledOnce();
    expect(container.contains(harness.pixiApp.canvas)).toBe(true);
    expect(harness.renderer.on).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(gameContexts).toHaveLength(1);
  });

  it('forwards renderer resize events to the scene', async () => {
    const resizeSpy = vi.spyOn(sessionModule.MainScene.prototype, 'resize');
    const game = new sessionModule.ClawMachineGame();
    await game.start(createContainer());

    resizeSpy.mockClear();
    harness.pixiApp.screen.width = 640;
    harness.pixiApp.screen.height = 480;
    getResizeHandler()();

    expect(resizeSpy).toHaveBeenCalledWith(640, 480);
  });

  it('stops GameContext, unhooks resize, destroys Pixi, and releases assets', async () => {
    const stopSpy = vi.spyOn(sessionModule.GameContext.prototype, 'stop');
    const game = new sessionModule.ClawMachineGame();
    await game.start(createContainer());
    const ctx = latestContext();

    game.stop();

    expect(stopSpy).toHaveBeenCalled();
    expect(ctx).toBe(latestContext());
    expect(harness.renderer.off).toHaveBeenCalledWith('resize', expect.any(Function));
    expect(harness.applicationDestroy).toHaveBeenCalledWith(true, { children: true });
    await vi.waitFor(() => expect(harness.pixiAssets.unloadBundle).toHaveBeenCalled());
  });

  it('can be stopped twice without throwing', async () => {
    const game = new sessionModule.ClawMachineGame();
    await game.start(createContainer());

    expect(() => {
      game.stop();
      game.stop();
    }).not.toThrow();

    await vi.waitFor(() => expect(harness.pixiAssets.unloadBundle).toHaveBeenCalled());
  });
});

describe('ClawMachineGame session failures and races', () => {
  it('destroys assets and rethrows when asset loading fails', async () => {
    const loadError = new Error('asset bundle failed');
    harness.pixiAssets.loadBundle.mockRejectedValue(loadError);
    const game = new sessionModule.ClawMachineGame();

    await expect(game.start(createContainer())).rejects.toThrow(loadError);

    expect(harness.applicationCalls).toBe(0);
    await vi.waitFor(() => expect(harness.pixiAssets.unloadBundle).toHaveBeenCalled());
  });

  it('cleans up Pixi and assets when application.init fails with a renderer', async () => {
    const initError = new Error('init failed');
    harness.pixiApp.init.mockRejectedValue(initError);
    const game = new sessionModule.ClawMachineGame();

    await expect(game.start(createContainer())).rejects.toThrow(initError);

    expect(harness.applicationDestroy).toHaveBeenCalledOnce();
    expect(harness.stageDestroy).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(harness.pixiAssets.unloadBundle).toHaveBeenCalled());
  });

  it('destroys the stage when application.init fails before a renderer exists', async () => {
    const initError = new Error('init failed');
    const applicationWithoutRenderer = harness.createPixiApplication();
    applicationWithoutRenderer.init.mockRejectedValue(initError);
    applicationWithoutRenderer.renderer = undefined as unknown as typeof harness.renderer;
    harness.usePixiApp(applicationWithoutRenderer);
    const game = new sessionModule.ClawMachineGame();

    await expect(game.start(createContainer())).rejects.toThrow(initError);

    expect(harness.stageDestroy).toHaveBeenCalledWith({ children: true });
    expect(harness.applicationDestroy).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(harness.pixiAssets.unloadBundle).toHaveBeenCalled());
  });

  it('aborts after assets load when stop was called during loading', async () => {
    let resolveLoad: () => void = () => undefined;
    harness.pixiAssets.loadBundle.mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveLoad = () => resolve({});
        }),
    );

    const game = new sessionModule.ClawMachineGame();
    const startPromise = game.start(createContainer());
    game.stop();
    resolveLoad();

    await expect(startPromise).rejects.toThrow('Claw asset loader has been destroyed');

    expect(harness.applicationCalls).toBe(0);
    expect(gameContexts).toHaveLength(0);
    expect(harness.pixiAssets.loadBundle).toHaveBeenCalled();
    await vi.waitFor(() => expect(harness.pixiAssets.unloadBundle).toHaveBeenCalled());
  });

  it('destroys Pixi and exits when stop was called during application.init', async () => {
    let resolveInit: () => void = () => undefined;
    harness.pixiApp.init.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveInit = resolve;
        }),
    );

    const game = new sessionModule.ClawMachineGame();
    const startPromise = game.start(createContainer());
    await vi.waitFor(() => expect(harness.pixiApp.init).toHaveBeenCalled());
    game.stop();
    resolveInit();
    await startPromise;

    expect(harness.applicationDestroy).toHaveBeenCalledOnce();
    expect(gameContexts).toHaveLength(0);
    expect(harness.renderer.on).not.toHaveBeenCalled();
  });
});

describe('ClawMachineGame guarded reset and restart', () => {
  it('restarts GameContext after scene reset when onReset is invoked', async () => {
    const game = new sessionModule.ClawMachineGame();
    await game.start(createContainer());
    const first = latestContext();
    const stopSpy = vi.spyOn(first, 'stop');
    const resetSpy = vi.spyOn(sessionModule.MainScene.prototype, 'reset');

    latestResetHandler()();
    await vi.waitFor(() => expect(gameContexts.length).toBeGreaterThanOrEqual(2));
    await vi.waitFor(() => expect(resetSpy).toHaveBeenCalled());

    expect(stopSpy).toHaveBeenCalledOnce();
    expect(gameContexts.at(-1)).not.toBe(first);
  });

  it('ignores reset requests while a reset is already in progress', async () => {
    let resolveStop: () => void = () => undefined;
    const game = new sessionModule.ClawMachineGame();
    await game.start(createContainer());
    const first = latestContext();
    vi.spyOn(first, 'stop').mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveStop = resolve;
        }),
    );

    latestResetHandler()();
    latestResetHandler()();

    resolveStop();
    await vi.waitFor(() => expect(gameContexts.length).toBeGreaterThanOrEqual(2));

    expect(first.stop).toHaveBeenCalledOnce();
  });

  it('does not reset after the game has been stopped', async () => {
    const resetSpy = vi.spyOn(sessionModule.MainScene.prototype, 'reset');
    const game = new sessionModule.ClawMachineGame();
    await game.start(createContainer());

    game.stop();
    latestResetHandler()();
    await Promise.resolve();

    expect(gameContexts).toHaveLength(1);
    expect(resetSpy).not.toHaveBeenCalled();
  });

  it('swallows reset failures without throwing', async () => {
    const game = new sessionModule.ClawMachineGame();
    await game.start(createContainer());
    const ctx = latestContext();
    vi.spyOn(ctx, 'stop').mockRejectedValueOnce(new Error('stop failed'));
    const resetSpy = vi.spyOn(sessionModule.MainScene.prototype, 'reset');

    expect(() => latestResetHandler()()).not.toThrow();
    await vi.waitFor(() => expect(resetSpy).not.toHaveBeenCalled());
  });

  it('requests every scene texture key while starting', async () => {
    const game = new sessionModule.ClawMachineGame();
    await game.start(createContainer());

    for (const key of Object.values(ClawAssetKey)) {
      expect(harness.pixiAssets.get).toHaveBeenCalledWith(key);
    }
  });
});
