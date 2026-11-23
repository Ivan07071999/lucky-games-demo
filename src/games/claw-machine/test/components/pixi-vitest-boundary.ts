import { vi } from 'vitest';

const pixiBoundary = vi.hoisted(() => ({
  moduleId: 'claw-machine-components-pixi-mock',
}));

vi.mock('pixi.js', async () => {
  const fakes = await import('./pixi-fakes');
  if (!pixiBoundary.moduleId) {
    throw new Error('pixi mock boundary was not initialized');
  }
  return {
    Container: fakes.MockContainer,
    Sprite: fakes.MockSprite,
    Graphics: fakes.MockGraphics,
    Rectangle: fakes.MockRectangle,
    Texture: fakes.MockTexture,
    Text: fakes.MockText,
  };
});
