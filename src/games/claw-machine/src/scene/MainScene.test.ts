import { beforeAll, describe, expect, it } from 'vitest';
import { MainScene } from './MainScene';

beforeAll(() => {
  const stubContext = {
    font: '16px Arial',
    measureText: (text: string) => ({ width: text.length * 8 }),
    fillText: () => undefined,
    clearRect: () => undefined,
  } as unknown as CanvasRenderingContext2D;

  HTMLCanvasElement.prototype.getContext = ((contextId: string): RenderingContext | null =>
    contextId === '2d' ? stubContext : null) as unknown as HTMLCanvasElement['getContext'];
});

describe('MainScene', () => {
  it('создаётся без аргументов и обновляет layout при resize', () => {
    const scene = new MainScene();
    scene.resize(720, 480);

    const layout = scene.getLayout();
    expect(layout?.viewportWidth).toBe(720);
    expect(layout?.viewportHeight).toBe(480);
    expect(layout?.scale).toBeGreaterThan(0);

    scene.destroy({ children: true });
    expect(scene.destroyed).toBe(true);
  });

  it('принимает снимки состояния без ошибок', () => {
    const scene = new MainScene();
    scene.updateClaw({ x: 100, y: 180, z: 12, open: false });
    scene.updateToys([{ id: 'a', kind: 'star', x: 120, y: 220, z: 0, visible: true }]);
    scene.updateHud({
      score: 3,
      resultText: 'Промах',
      dropEnabled: false,
      directionsEnabled: true,
      activeDirection: null,
    });

    scene.destroy({ children: true });
    expect(scene.destroyed).toBe(true);
  });

  it('повторный destroy безопасен', () => {
    const scene = new MainScene();
    scene.destroy({ children: true });
    expect(() => scene.destroy({ children: true })).not.toThrow();
    expect(scene.destroyed).toBe(true);
  });
});
