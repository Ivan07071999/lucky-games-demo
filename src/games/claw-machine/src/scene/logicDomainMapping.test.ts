import { describe, expect, it } from 'vitest';
import { createClawSceneGeometry } from './clawSceneGeometry';
import { computeClawSceneLayout } from './gameLayout';
import {
  LOGIC_DOMAIN_EXAMPLES,
  mapClawToDesign,
  mapLogicFloorToDesign,
  mapLogicZToDesignY,
  mapToyToDesign,
} from './logicDomainMapping';

function layoutForTests() {
  return computeClawSceneLayout({
    viewportWidth: 400,
    viewportHeight: 700,
    geometry: createClawSceneGeometry(),
  });
}

describe('logicDomainMapping', () => {
  const layout = layoutForTests();
  const play = layout.playAreaBounds;

  it('кладёт углы логического поля внутрь playArea', () => {
    const min = mapLogicFloorToDesign(layout, 0, 0);
    const max = mapLogicFloorToDesign(layout, 480, 360);

    expect(min.x).toBeCloseTo(play.x, 5);
    expect(min.y).toBeCloseTo(play.y, 5);
    expect(max.x).toBeCloseTo(play.x + play.width, 5);
    expect(max.y).toBeCloseTo(play.y + play.height, 5);
  });

  it('держит x=360 в пределах playArea', () => {
    const point = mapLogicFloorToDesign(layout, 360, 200);
    expect(point.x).toBeGreaterThan(play.x);
    expect(point.x).toBeLessThanOrEqual(play.x + play.width);
  });

  it('home (z=220) выше grab (z=0) при той же позиции', () => {
    const homeY = mapLogicZToDesignY(layout, 180, LOGIC_DOMAIN_EXAMPLES.home.z);
    const grabY = mapLogicZToDesignY(layout, 180, LOGIC_DOMAIN_EXAMPLES.grabCenter.z);
    expect(homeY).toBeLessThan(grabY);
  });

  it('клешня при спуске движется вниз на экране', () => {
    const raised = mapClawToDesign(layout, { x: 240, y: 180, z: 220, open: true });
    const lowered = mapClawToDesign(layout, { x: 240, y: 180, z: 0, open: false });
    expect(lowered.y).toBeGreaterThan(raised.y);
  });

  it('при z=0 экранный Y меняется с logicalY', () => {
    const shallow = mapLogicZToDesignY(layout, 80, 0);
    const deep = mapLogicZToDesignY(layout, 300, 0);
    expect(deep).toBeGreaterThan(shallow);
  });

  it('при z=0 голова клешни совпадает с точкой игрушки по x/y', () => {
    const logical = { x: 220, y: 260 };
    const head = mapClawToDesign(layout, { ...logical, z: 0, open: false });
    const toy = mapToyToDesign(layout, {
      id: 't',
      kind: 'sphere',
      ...logical,
      z: 0,
      visible: true,
    });

    expect(head.x).toBeCloseTo(toy.x, 5);
    expect(head.y).toBeCloseTo(toy.y, 5);
  });

  it('при z=220 клешня выше точки захвата для разных logicalY', () => {
    for (const logicalY of [40, 180, 320]) {
      const grabY = mapLogicZToDesignY(layout, logicalY, 0);
      const homeY = mapLogicZToDesignY(layout, logicalY, LOGIC_DOMAIN_EXAMPLES.home.z);
      expect(homeY).toBeLessThan(grabY);
    }
  });

  it('в поднятом положении свободно ходит по глубине, оставаясь внутри автомата', () => {
    const near = mapClawToDesign(layout, { x: 240, y: 40, z: 220, open: true });
    const far = mapClawToDesign(layout, { x: 240, y: 320, z: 220, open: true });
    const initial = mapClawToDesign(layout, { x: 240, y: 240, z: 220, open: true });

    expect(far.y - near.y).toBeGreaterThan(play.height * 0.35);
    expect(initial.y - play.y).toBeLessThan(20);
    expect(near.y).toBeGreaterThan(play.y);
    expect(far.y).toBeLessThan(play.y + play.height);
  });
});
