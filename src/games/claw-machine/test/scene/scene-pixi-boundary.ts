import { vi } from 'vitest';

const scenePixiBoundary = vi.hoisted(() => ({
  moduleId: 'claw-machine-scene-pixi-mock',
}));

vi.mock('pixi.js', async () => {
  const fakes = await import('./scene-pixi-fakes');
  if (!scenePixiBoundary.moduleId) {
    throw new Error('scene pixi mock boundary was not initialized');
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
