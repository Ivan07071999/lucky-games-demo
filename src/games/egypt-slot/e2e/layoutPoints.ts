import {
  calculateBetPanelPositions,
  SPIN_DIAMETER,
  UTILITY_ICON_SPACING,
  type BetPanelLayout,
  type BetPanelPositions,
} from '../src/components/ui/panel/bet-panel-layout';
import {
  BET_PANEL_COMPACT_WIDTH,
  PANEL_MIN_SCALE,
  PANEL_SCALE_START_WIDTH,
} from '../src/scene/layoutConfig';
import { calculateGameLayout, type LayoutBounds } from '../src/scene/gameLayout';
import { getReelsBoardLayout, REELS_FRAME_LAYOUT } from '../src/reelsMachine/reelsMachineLayout';

const REEL_SOURCE = { width: 2000, height: 1350 } as const;
const PANEL_TEXTURE_ASPECT = 2172 / 724;
const BUTTON_GAP = 8;
const WIDE_UTILITY_ROW_Y_ADJUST = 46;

function getResponsivePanelScale(width: number): number {
  const progress = Math.max(
    0,
    Math.min(
      1,
      (width - BET_PANEL_COMPACT_WIDTH) / (PANEL_SCALE_START_WIDTH - BET_PANEL_COMPACT_WIDTH),
    ),
  );
  return PANEL_MIN_SCALE + (1 - PANEL_MIN_SCALE) * progress;
}

function getReelsLayoutBounds(): LayoutBounds {
  const board = getReelsBoardLayout(REEL_SOURCE);
  const baseFrameWidth =
    REEL_SOURCE.width - REELS_FRAME_LAYOUT.transparentLeft - REELS_FRAME_LAYOUT.transparentRight;
  const baseFrameHeight = REEL_SOURCE.height;
  const scale = REELS_FRAME_LAYOUT.scale;
  const minX = Math.min(0, board.x);
  const minY = Math.min(0, board.y);
  const width = Math.max(baseFrameWidth * scale, board.x + board.width) - minX;
  const height = Math.max(baseFrameHeight * scale, board.y + board.height) - minY;
  return { x: minX, y: minY, width, height };
}

function getPanelDimensions(
  reelsWidth: number,
  reelsHeight: number,
  viewportWidth: number,
  layout: BetPanelLayout,
): {
  leftWidth: number;
  leftHeight: number;
  rightWidth: number;
  rightHeight: number;
  actionWidth: number;
  bounds: LayoutBounds;
  controlsHeight: number;
} {
  const leftHeight = reelsHeight * 0.15;
  const leftWidth = leftHeight * PANEL_TEXTURE_ASPECT;
  const compact = layout === 'compact';
  const responsiveScale = compact ? 1 : getResponsivePanelScale(viewportWidth);
  const scaledLeftWidth = leftWidth * responsiveScale;
  const scaledLeftHeight = leftHeight * responsiveScale;

  const actionWidth = reelsWidth * 0.1;
  const sideButtonOffset = SPIN_DIAMETER / 2 + actionWidth / 2 + BUTTON_GAP;
  const backgroundInnerEdge = sideButtonOffset + actionWidth / 2 + BUTTON_GAP;

  let bounds: LayoutBounds;
  let controlsHeight: number;

  if (compact) {
    const rightHeight = scaledLeftHeight;
    const compactPanelGap = -32;
    const compactActionGap = 32;
    const compactUtilitiesGap = 36;
    const toolIconSize = 28;
    const actionY = rightHeight / 2 + compactActionGap + SPIN_DIAMETER / 2;
    const totalHeight =
      scaledLeftHeight +
      compactPanelGap +
      rightHeight / 2 +
      compactActionGap +
      SPIN_DIAMETER +
      compactUtilitiesGap +
      toolIconSize;
    const width = Math.max(scaledLeftWidth, reelsWidth);
    bounds = { x: -width / 2, y: 0, width, height: totalHeight };
    controlsHeight = actionY + SPIN_DIAMETER / 2 + compactUtilitiesGap;
  } else {
    const width = backgroundInnerEdge * 2 + scaledLeftWidth;
    bounds = { x: -width / 2, y: -20, width, height: scaledLeftHeight + 40 };
    controlsHeight = scaledLeftHeight + 40;
  }

  return {
    leftWidth: scaledLeftWidth,
    leftHeight: scaledLeftHeight,
    rightWidth: scaledLeftWidth,
    rightHeight: scaledLeftHeight,
    actionWidth,
    bounds,
    controlsHeight,
  };
}

function placeContainer(
  bounds: LayoutBounds,
  pivotX: number,
  pivotY: number,
  placement: { left: number; top: number; scale: number },
): { x: number; y: number; scale: number } {
  return {
    x: placement.left + (pivotX - bounds.x) * placement.scale,
    y: placement.top + (pivotY - bounds.y) * placement.scale,
    scale: placement.scale,
  };
}

type Point = { x: number; y: number };

export function panelActionCenterInViewport(
  viewportWidth: number,
  viewportHeight: number,
  action: keyof BetPanelPositions,
): Point {
  const reelsBounds = getReelsLayoutBounds();
  const compactPanel = viewportWidth <= BET_PANEL_COMPACT_WIDTH;
  const panelLayout: BetPanelLayout = compactPanel ? 'compact' : 'wide';
  const panelDims = getPanelDimensions(
    reelsBounds.width,
    reelsBounds.height,
    viewportWidth,
    panelLayout,
  );
  const panelHeightForReels = compactPanel ? panelDims.controlsHeight : panelDims.bounds.height;
  const layout = calculateGameLayout(viewportWidth, viewportHeight, reelsBounds, panelDims.bounds, {
    compactPanel,
    panelHeightForReels,
  });
  const positions = calculateBetPanelPositions(panelLayout, {
    leftWidth: panelDims.leftWidth,
    leftHeight: panelDims.leftHeight,
    rightWidth: panelDims.rightWidth,
    rightHeight: panelDims.rightHeight,
    actionWidth: panelDims.actionWidth,
  });
  const panelPlacement = placeContainer(panelDims.bounds, 0, 0, layout.panel);
  const target = positions[action];
  return {
    x: panelPlacement.x + target.x * panelPlacement.scale,
    y: panelPlacement.y + target.y * panelPlacement.scale,
  };
}

export function spinCenterInViewport(viewportWidth: number, viewportHeight: number): Point {
  return panelActionCenterInViewport(viewportWidth, viewportHeight, 'spin');
}

export function settingsButtonCenterInViewport(
  viewportWidth: number,
  viewportHeight: number,
): Point {
  const reelsBounds = getReelsLayoutBounds();
  const compactPanel = viewportWidth <= BET_PANEL_COMPACT_WIDTH;
  const panelLayout: BetPanelLayout = compactPanel ? 'compact' : 'wide';
  const panelDims = getPanelDimensions(
    reelsBounds.width,
    reelsBounds.height,
    viewportWidth,
    panelLayout,
  );
  const panelHeightForReels = compactPanel ? panelDims.controlsHeight : panelDims.bounds.height;
  const layout = calculateGameLayout(viewportWidth, viewportHeight, reelsBounds, panelDims.bounds, {
    compactPanel,
    panelHeightForReels,
  });
  const positions = calculateBetPanelPositions(panelLayout, {
    leftWidth: panelDims.leftWidth,
    leftHeight: panelDims.leftHeight,
    rightWidth: panelDims.rightWidth,
    rightHeight: panelDims.rightHeight,
    actionWidth: panelDims.actionWidth,
  });
  const panelPlacement = placeContainer(panelDims.bounds, 0, 0, layout.panel);
  const scale = panelPlacement.scale;
  const localX = positions.utilities.x + UTILITY_ICON_SPACING;
  const localY = positions.utilities.y;
  return {
    x: panelPlacement.x + localX * scale,
    y:
      panelPlacement.y +
      localY * scale +
      (panelLayout === 'wide' ? WIDE_UTILITY_ROW_Y_ADJUST * scale : 0),
  };
}
