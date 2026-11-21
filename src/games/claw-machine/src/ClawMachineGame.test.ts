import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClawMachineGame } from './application/ClawMachineGame';

const calls = vi.hoisted(() => ({
  loadAll: vi.fn(),
  getTexture: vi.fn(),
  destroyAssets: vi.fn(),
  init: vi.fn(),
  destroyApplication: vi.fn(),
  appendChild: vi.fn(),
  sceneTexture: vi.fn(),
}));

vi.mock('pixi.js', () => ({
  Application: class {
    stage = { addChild: vi.fn(), destroy: vi.fn() };
    renderer = { on: vi.fn(), off: vi.fn() };
    screen = { width: 390, height: 844 };
    canvas = {};
    init = calls.init;
    destroy = calls.destroyApplication;
  },
}));

vi.mock('./controllers/assets-controller/AssetsController', () => ({
  AssetsController: class {
    loadAll = calls.loadAll;
    getTexture = calls.getTexture;
    destroy = calls.destroyAssets;
  },
}));

vi.mock('./scene/MainScene', () => ({
  MainScene: class {
    constructor(background: unknown, machine: unknown, glassChamber: unknown) {
      calls.sceneTexture(background, machine, glassChamber);
    }
    resize = vi.fn();
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  calls.loadAll.mockReset().mockResolvedValue(undefined);
  calls.getTexture.mockReset().mockImplementation((key: string) => ({ name: key }));
  calls.init.mockReset().mockResolvedValue(undefined);
  vi.stubGlobal('window', {});
});

afterEach(() => vi.unstubAllGlobals());

describe('ClawMachineGame asset loading', () => {
  it('waits for images before creating the Pixi application', async () => {
    let finishLoading!: () => void;
    calls.loadAll.mockReturnValue(new Promise<void>((resolve) => (finishLoading = resolve)));
    const game = new ClawMachineGame();
    const start = game.start({ appendChild: calls.appendChild } as unknown as HTMLElement);

    expect(calls.loadAll).toHaveBeenCalledOnce();
    expect(calls.init).not.toHaveBeenCalled();

    finishLoading();
    await start;
    expect(calls.init).toHaveBeenCalledOnce();
    expect(calls.appendChild).toHaveBeenCalledOnce();
    expect(calls.getTexture).toHaveBeenCalledWith('claw.background');
    expect(calls.getTexture).toHaveBeenCalledWith('claw.machine');
    expect(calls.getTexture).toHaveBeenCalledWith('claw.glassChamber');
    expect(calls.sceneTexture).toHaveBeenCalledWith(
      { name: 'claw.background' },
      { name: 'claw.machine' },
      { name: 'claw.glassChamber' },
    );

    game.stop();
    expect(calls.destroyAssets).toHaveBeenCalledOnce();
  });

  it('does not create an application when stopped during image loading', async () => {
    let finishLoading!: () => void;
    calls.loadAll.mockReturnValue(new Promise<void>((resolve) => (finishLoading = resolve)));
    const game = new ClawMachineGame();
    const start = game.start({ appendChild: calls.appendChild } as unknown as HTMLElement);

    game.stop();
    finishLoading();
    await start;

    expect(calls.init).not.toHaveBeenCalled();
    expect(calls.appendChild).not.toHaveBeenCalled();
    expect(calls.destroyAssets).toHaveBeenCalledOnce();
  });
});
