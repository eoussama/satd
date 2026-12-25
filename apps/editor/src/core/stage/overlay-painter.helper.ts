import type { TNullable } from "@eoussama/core";

import type { IFrame } from "../types/frame.type.ts";
import type { IProjection } from "../types/projection.type.ts";
import type { IStageTheme } from "../types/theme.type.ts";

import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@satd/model";
import { GRID_MAJOR_ALPHA, GRID_MINOR_ALPHA, RULER_TICK_ALPHA, RULER_TICK_LENGTH, STAGE_SMALL_TEXT } from "../consts/stage.const.ts";
import { RULER_SIZE } from "../consts/view.const.ts";
import { ERulerUnit } from "../enums/ruler-unit.enum.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { canvasToWorldRect, getScreenRect, getUnitSize } from "../view/units.helper.ts";
import { getGridSteps } from "./grid.helper.ts";
import { getLineWidth, getProjection, projectRect, projectX, projectY, toDevicePixels } from "./projection.helper.ts";
import { formatRulerValue, getRulerScale } from "./ruler.helper.ts";



/**
 * @description
 * How far the number of a tick stands from the tick, in CSS pixels
 */
const RULER_NUMBER_GAP = 3;

/**
 * @description
 * Draw the lines of the grid that cross one axis of the game's screen, from one of its edges to the other.
 * The lines on the edges themselves are left to the frame of the screen.
 *
 * @param count - How many canvas units the screen is along the axis
 * @param step - How far apart the lines are, in canvas units
 * @param keeps - Tells whether a line is drawn in this pass, from its place in the row of lines
 * @param draw - Draws the line that is so many canvas units along the axis
 */
function paintLines(count: number, step: number, keeps: (index: number) => boolean, draw: (units: number) => void): void {
  for (let index = 1; index * step < count; index++) {
    if (keeps(index)) {
      draw(index * step);
    }
  }
}

/**
 * @description
 * Draw the grid over the game's screen, in canvas units from its top left corner: faint lines as far apart as the grid is large,
 * and stronger major lines. The lines are spaced by the zoom, and are sharp at any of them.
 *
 * @param context - The context to draw on
 * @param frame - The frame being drawn
 * @param projection - The projection of the frame
 * @param theme - The theme of the stage
 */
function paintGrid(context: CanvasRenderingContext2D, frame: IFrame, projection: IProjection, theme: IStageTheme): void {
  const { camera, screen, options, ratio } = frame;
  const unit = getUnitSize(screen);
  const board = projectRect(projection, getScreenRect(screen));
  const line = getLineWidth(ratio);
  const { minor, major } = getGridSteps(options.gridSize, Math.min(unit.x, unit.y) * camera.zoom);
  const step = minor ?? major;
  const every = Math.round(major / step);

  /**
   * @description
   * Draw the lines of one pass, across both axes
   *
   * @param keeps - Tells whether a line is drawn in this pass, from its place in the row of lines
   */
  const pass = (keeps: (index: number) => boolean): void => {
    paintLines(CANVAS_WIDTH, step, keeps, units => context.fillRect(projectX(projection, units * unit.x), board.y, line, board.height));
    paintLines(CANVAS_HEIGHT, step, keeps, units => context.fillRect(board.x, projectY(projection, units * unit.y), board.width, line));
  };

  context.fillStyle = theme.grid;

  if (minor !== null) {
    context.globalAlpha = GRID_MINOR_ALPHA;
    pass(index => index % every !== 0);
  }

  context.globalAlpha = GRID_MAJOR_ALPHA;
  pass(index => index % every === 0);
  context.globalAlpha = 1;
}

/**
 * @description
 * Draw a frame around the TextDraws that are selected, and a thicker one around the TextDraw the pointer is over.
 * A frame lies on the edges of its TextDraw's rectangle, which comes from the one place the editor takes it from,
 * getTextDrawBounds, and is sharp at any zoom. The frame of the one pointed at grows outward, so that it shows
 * around the frame of a selected one. A hidden TextDraw is framed only while it is pointed at, in the list of layers:
 * that is how to see where it would be.
 *
 * @param context - The context to draw on
 * @param frame - The frame being drawn
 * @param projection - The projection of the frame
 * @param theme - The theme of the stage
 */
function paintFrames(context: CanvasRenderingContext2D, frame: IFrame, projection: IProjection, theme: IStageTheme): void {
  const { document, selection, hovered, hidden, screen, ratio } = frame;

  if (selection.length === 0 && hovered === null) {
    return;
  }

  const selected = new Set(selection);
  const line = getLineWidth(ratio);

  context.fillStyle = theme.select;

  for (const textdraw of document.textdraws) {
    const pointed = textdraw.id === hovered;

    if (!pointed && (!selected.has(textdraw.id) || hidden.has(textdraw.id))) {
      continue;
    }

    const rect = projectRect(projection, canvasToWorldRect(getTextDrawBounds(textdraw), screen));
    const grown = pointed ? line : 0;
    const thick = line + grown;
    const x = rect.x - grown;
    const y = rect.y - grown;
    const width = Math.max(rect.width, line) + grown * 2;
    const height = Math.max(rect.height, line) + grown * 2;

    context.fillRect(x, y, width, thick);
    context.fillRect(x, y + height - thick, width, thick);
    context.fillRect(x, y, thick, height);
    context.fillRect(x + width - thick, y, thick, height);
  }
}

/**
 * @description
 * Draw the ticks and the numbers of one ruler, in the units it counts in along its axis
 *
 * @param pixelsPerUnit - How many CSS pixels a unit of the ruler takes along it
 * @param start - The units at the start of the ruler, where its corner ends
 * @param end - The units at the end of the ruler
 * @param draw - Draws the tick that is so many units along the axis, with its number when it has one, or null
 */
function paintTicks(pixelsPerUnit: number, start: number, end: number, draw: (units: number, label: TNullable<string>) => void): void {
  const { step, divisions, decimals } = getRulerScale(pixelsPerUnit);

  for (let index = Math.floor(start / step); index * step <= end; index++) {
    draw(index * step, formatRulerValue(index * step, decimals));

    for (let part = 1; part < divisions; part++) {
      draw((index + part / divisions) * step, null);
    }
  }
}

/**
 * @description
 * Draw the rulers along the top and the left of the stage, with the marks of the cursor.
 * They count in canvas units, or in the pixels of the target screen, which a unit of the world is one of.
 * A numbered tick crosses the ruler and has its number after it, the ticks between are short, and all are sharp.
 * The numbers of the left ruler are turned to read from the bottom up.
 *
 * @param context - The context to draw on
 * @param frame - The frame being drawn
 * @param projection - The projection of the frame
 * @param theme - The theme of the stage
 */
function paintRulers(context: CanvasRenderingContext2D, frame: IFrame, projection: IProjection, theme: IStageTheme): void {
  const { camera, screen, pixels, ratio, cursor, rulerUnit } = frame;
  const unit = rulerUnit === ERulerUnit.PIXELS ? { x: 1, y: 1 } : getUnitSize(screen);
  const size = toDevicePixels(RULER_SIZE, ratio);
  const line = getLineWidth(ratio);
  const short = toDevicePixels(RULER_TICK_LENGTH, ratio);
  const gap = toDevicePixels(RULER_NUMBER_GAP, ratio);
  const baseline = toDevicePixels(STAGE_SMALL_TEXT, ratio);

  context.fillStyle = theme.ruler;
  context.fillRect(0, 0, pixels.width, size);
  context.fillRect(0, size, size, pixels.height - size);

  context.font = `${STAGE_SMALL_TEXT * ratio}px ${theme.font}`;
  context.textBaseline = "alphabetic";
  context.fillStyle = theme.label;

  context.textAlign = "left";
  paintTicks(unit.x * camera.zoom, (size / projection.scale + projection.x) / unit.x, (pixels.width / projection.scale + projection.x) / unit.x, (units, label) => {
    const x = projectX(projection, units * unit.x);

    context.globalAlpha = RULER_TICK_ALPHA;
    context.fillRect(x, label === null ? size - short : 0, line, label === null ? short : size);
    context.globalAlpha = 1;

    if (label !== null) {
      context.fillText(label, x + gap, baseline);
    }
  });

  context.textAlign = "right";
  paintTicks(unit.y * camera.zoom, (size / projection.scale + projection.y) / unit.y, (pixels.height / projection.scale + projection.y) / unit.y, (units, label) => {
    const y = projectY(projection, units * unit.y);

    context.globalAlpha = RULER_TICK_ALPHA;
    context.fillRect(label === null ? size - short : 0, y, label === null ? short : size, line);
    context.globalAlpha = 1;

    if (label !== null) {
      context.save();
      context.translate(baseline, y + gap);
      context.rotate(-Math.PI / 2);
      context.fillText(label, 0, 0);
      context.restore();
    }
  });

  // The corner where the rulers meet covers what the ticks before the first of each left there.
  context.fillStyle = theme.ruler;
  context.fillRect(0, 0, size, size);
  context.fillStyle = theme.edge;
  context.fillRect(0, size - line, pixels.width, line);
  context.fillRect(size - line, 0, line, pixels.height);

  if (cursor !== null) {
    const x = Math.round(cursor.x * ratio);
    const y = Math.round(cursor.y * ratio);

    context.fillStyle = theme.mark;

    if (x >= size) {
      context.fillRect(x, 0, line, size);
    }

    if (y >= size) {
      context.fillRect(0, y, size, line);
    }
  }
}

/**
 * @description
 * Paint the overlay of the stage, over the content and clear where it draws nothing:
 * the grid while it is shown, the frames of the TextDraws that are selected or pointed at,
 * then the rulers with the marks of the cursor while they are shown, which cover what runs under them.
 *
 * @param context - The context to draw on
 * @param frame - The document, the camera, the target screen, the view options, the cursor, what is selected and pointed at, and the size of the canvas
 * @param theme - The theme of the stage
 */
export function paintOverlay(context: CanvasRenderingContext2D, frame: IFrame, theme: IStageTheme): void {
  const projection = getProjection(frame);

  context.globalAlpha = 1;
  context.clearRect(0, 0, frame.pixels.width, frame.pixels.height);

  if (frame.options.grid) {
    paintGrid(context, frame, projection, theme);
  }

  paintFrames(context, frame, projection, theme);

  if (frame.options.rulers) {
    paintRulers(context, frame, projection, theme);
  }
}
