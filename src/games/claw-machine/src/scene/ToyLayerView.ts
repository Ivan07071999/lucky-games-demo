import { Container, type Texture } from 'pixi.js';
import { ToySprite } from '../components/toy';
import type { ToyKind } from '../config';
import { projectToy } from './clawProjection';
import type { ToyViewState } from './clawSceneTypes';

export class ToyLayerView {
  readonly backLayer = new Container();
  readonly frontLayer = new Container();

  private readonly sprites = new Map<string, ToySprite>();
  private readonly textures: Readonly<Record<ToyKind, Texture>>;

  constructor(textures: Readonly<Record<ToyKind, Texture>>) {
    this.textures = textures;
    this.backLayer.sortableChildren = true;
    this.frontLayer.sortableChildren = true;
  }

  update(toys: readonly ToyViewState[], clawSwayX: number): boolean {
    const seen = new Set<string>();
    let hasCarriedToy = false;

    for (const state of toys) {
      seen.add(state.id);
      const sprite = this.getOrCreateSprite(state);
      this.moveToTargetLayer(sprite, state.inFrontOfGlass);

      sprite.visible = state.visible;
      if (!state.visible) continue;

      hasCarriedToy ||= state.carried;
      this.updateSprite(sprite, state, clawSwayX);
    }

    for (const [id, sprite] of this.sprites) {
      if (!seen.has(id)) sprite.visible = false;
    }

    return hasCarriedToy;
  }

  private getOrCreateSprite(state: ToyViewState): ToySprite {
    const existing = this.sprites.get(state.id);
    if (existing) return existing;

    const sprite = new ToySprite(this.textures[state.kind]);
    this.sprites.set(state.id, sprite);
    this.backLayer.addChild(sprite);
    return sprite;
  }

  private moveToTargetLayer(sprite: ToySprite, inFrontOfGlass: boolean): void {
    const target = inFrontOfGlass ? this.frontLayer : this.backLayer;
    if (sprite.parent !== target) target.addChild(sprite);
  }

  private updateSprite(sprite: ToySprite, state: ToyViewState, clawSwayX: number): void {
    sprite.setHighlighted(state.highlighted);
    sprite.rotation = state.rotation;

    const { x, y } = projectToy(state);
    const carriedAnchorOffset = state.carried ? sprite.height / 2 : 0;
    sprite.position.set(
      x + (state.carried ? clawSwayX : 0) + state.offsetX,
      y + carriedAnchorOffset + state.offsetY,
    );
    sprite.zIndex = state.y;
  }
}
