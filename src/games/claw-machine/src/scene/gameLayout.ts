import { Point, Rectangle } from 'pixi.js';
import { CLAW_SCENE_GEOMETRY, type ClawSceneGeometry } from './clawSceneGeometry';

export {
  createClawSceneGeometry,
  DEFAULT_LOGIC_DOMAIN,
  type LogicDomainSize,
} from './clawSceneGeometry';

export type ClawSceneLayout = {
  viewportWidth: number;
  viewportHeight: number;
  scale: number;
  /** Смещение корня сцены, чтобы машина была по центру. */
  rootOffset: Point;
  /** Прямоугольник HUD в координатах viewport (не масштабируется с машиной). */
  hudBounds: Rectangle;
  /** Прямоугольник автомата в координатах дизайна (до scale). */
  machineBounds: Rectangle;
  playAreaBounds: Rectangle;
  chuteBounds: Rectangle;
  geometry: ClawSceneGeometry;
};

export type ClawSceneLayoutInput = {
  viewportWidth: number;
  viewportHeight: number;
  geometry?: ClawSceneGeometry;
};

export function computeClawSceneLayout(input: ClawSceneLayoutInput): ClawSceneLayout {
  const geometry = input.geometry ?? CLAW_SCENE_GEOMETRY;
  const { viewportWidth, viewportHeight } = input;
  const padding = geometry.minViewportPadding;

  const hudHeight = geometry.hudBandHeight + padding;
  const machineStackHeight = geometry.machine.y + geometry.machine.height;
  const contentHeight = Math.max(
    machineStackHeight,
    geometry.designHeight - geometry.hudBandHeight,
  );

  const availableWidth = Math.max(1, viewportWidth - padding * 2);
  const availableHeight = Math.max(1, viewportHeight - hudHeight - padding);

  const scale = Math.min(availableWidth / geometry.designWidth, availableHeight / contentHeight);

  const scaledWidth = geometry.designWidth * scale;
  const scaledContentHeight = contentHeight * scale;

  const rootOffset = new Point(
    (viewportWidth - scaledWidth) / 2,
    padding + Math.max(0, (availableHeight - scaledContentHeight) / 2),
  );

  const hudBounds = new Rectangle(
    padding,
    viewportHeight - geometry.hudBandHeight - padding / 2,
    viewportWidth - padding * 2,
    geometry.hudBandHeight,
  );

  const machineBounds = new Rectangle(
    geometry.machine.x,
    geometry.machine.y,
    geometry.machine.width,
    geometry.machine.height,
  );

  const playAreaBounds = new Rectangle(
    geometry.playArea.x,
    geometry.playArea.y,
    geometry.playArea.width,
    geometry.playArea.height,
  );

  const chuteBounds = new Rectangle(
    geometry.chute.x,
    geometry.chute.y,
    geometry.chute.width,
    geometry.chute.height,
  );

  return {
    viewportWidth,
    viewportHeight,
    scale,
    rootOffset,
    hudBounds,
    machineBounds,
    playAreaBounds,
    chuteBounds,
    geometry,
  };
}
