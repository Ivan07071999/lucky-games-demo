import './pixi-vitest-boundary';
import { describe, expect, it } from 'vitest';
import { MockContainer, MockSprite, childAt, createTexture } from './pixi-test-utils';
import { MachineCabinet } from '../../src/components/machine-cabinet';

describe('MachineCabinet', () => {
  it('stacks body, racks, roof, and exposes interior container', () => {
    const textures = {
      cabinetBody: createTexture(400, 400),
      roof: createTexture(200, 100),
      rack1: createTexture(80, 80),
      rack2: createTexture(80, 80),
      rack3: createTexture(80, 80),
      rack4: createTexture(80, 80),
    };

    const cabinet = new MachineCabinet(textures);

    expect(cabinet).toBeInstanceOf(MockContainer);
    expect(cabinet.interior).toBeInstanceOf(MockContainer);
    expect(cabinet.children).toHaveLength(7);
    expect(cabinet.children[3]).toBe(cabinet.interior);

    const body = childAt<MockSprite>(cabinet, 0);
    expect(body.texture).toBe(textures.cabinetBody);
    expect(body.position.y).toBe(380);

    const roof = childAt<MockSprite>(cabinet, 6);
    expect(roof.texture).toBe(textures.roof);
    expect(roof.position.y).toBe(-545);
  });
});
