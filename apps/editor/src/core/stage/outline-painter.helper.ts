import type { ITextDraw } from "@satd/model";
import type { IRect } from "@satd/viewport";

import type { IContentFrame } from "../types/frame.type.ts";
import type { IContentPainter } from "../types/painter.type.ts";
import type { IProjection } from "../types/projection.type.ts";
import type { IStageTheme } from "../types/theme.type.ts";

import { invariant } from "@eoussama/core";
import { EAlignment, isTextFont } from "@satd/model";
import { OUTLINE_MIN_NAME_ROOM, OUTLINE_MIN_TEXT, OUTLINE_TEXT_FILL, STAGE_LABEL_GAP, STAGE_LABEL_TEXT, STAGE_SMALL_TEXT } from "../consts/stage.const.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { formatScreen, getScreenShape } from "../view/screen.helper.ts";
import { canvasToWorldRect, getScreenRect } from "../view/units.helper.ts";
import { getLineWidth, getProjection, projectRect, toDevicePixels } from "./projection.helper.ts";



/**
 * @description
 * The token at which the game always breaks a line of text
 */
const LINE_BREAK = "~n~";

/**
 * @description
 * Draw the four sides of a rectangle as sharp lines inside its edges. One with no width or no height is a single line.
 *
 * @param context - The context to draw on
 * @param rect - The rectangle, in device pixels
 * @param line - How thick the lines are, in device pixels
 */
function strokeFrame(context: CanvasRenderingContext2D, rect: IRect, line: number): void {
  const width = Math.max(rect.width, line);
  const height = Math.max(rect.height, line);

  context.fillRect(rect.x, rect.y, width, line);
  context.fillRect(rect.x, rect.y + height - line, width, line);
  context.fillRect(rect.x, rect.y, line, height);
  context.fillRect(rect.x + width - line, rect.y, line, height);
}

/**
 * @description
 * Draw the text of a TextDraw inside its rectangle, in the interface font: one row for each line the text breaks into,
 * each as tall as its share of the rectangle, on the side the TextDraw is aligned to. The text is the one a script passes,
 * tokens and all. Nothing is drawn once the letters would be specks.
 *
 * @param context - The context to draw on
 * @param textdraw - The TextDraw whose text it is
 * @param rect - The rectangle of the TextDraw, in device pixels
 * @param theme - The theme of the stage
 * @param ratio - How many device pixels a CSS pixel takes
 */
function paintText(context: CanvasRenderingContext2D, textdraw: ITextDraw, rect: IRect, theme: IStageTheme, ratio: number): void {
  const lines = textdraw.text.split(LINE_BREAK);
  const row = rect.height / lines.length;
  const size = row * OUTLINE_TEXT_FILL;

  if (size < OUTLINE_MIN_TEXT * ratio) {
    return;
  }

  const margin = size / 4;
  const anchors = {
    [EAlignment.LEFT]: ["left", rect.x + margin],
    [EAlignment.CENTER]: ["center", rect.x + rect.width / 2],
    [EAlignment.RIGHT]: ["right", rect.x + rect.width - margin],
  } as const;
  const [align, x] = anchors[textdraw.alignment];

  context.save();
  context.beginPath();
  context.rect(rect.x, rect.y, rect.width, rect.height);
  context.clip();
  context.font = `${size}px ${theme.font}`;
  context.textAlign = align;
  context.textBaseline = "middle";
  context.fillStyle = theme.text;
  lines.forEach((line, index) => context.fillText(line, x, rect.y + row * (index + 0.5)));
  context.restore();
}

/**
 * @description
 * Draw the two diagonals of a rectangle, the mark of a picture in a wireframe: a sprite or a model preview
 *
 * @param context - The context to draw on
 * @param rect - The rectangle, in device pixels
 * @param theme - The theme of the stage
 * @param line - How thick the lines are, in device pixels
 */
function paintCross(context: CanvasRenderingContext2D, rect: IRect, theme: IStageTheme, line: number): void {
  context.save();
  context.globalAlpha = 0.5;
  context.strokeStyle = theme.outline;
  context.lineWidth = line;
  context.beginPath();
  context.moveTo(rect.x, rect.y);
  context.lineTo(rect.x + rect.width, rect.y + rect.height);
  context.moveTo(rect.x + rect.width, rect.y);
  context.lineTo(rect.x, rect.y + rect.height);
  context.stroke();
  context.restore();
}

/**
 * @description
 * Draw one TextDraw in outline: its rectangle, its name over the corner of it, and what tells its kind inside.
 * One that is nowhere on the canvas is not drawn, and one too narrow for its name to say anything is not named.
 *
 * @param context - The context to draw on
 * @param textdraw - The TextDraw to draw
 * @param frame - The frame being painted
 * @param projection - The projection of the frame
 * @param theme - The theme of the stage
 */
function paintTextDraw(context: CanvasRenderingContext2D, textdraw: ITextDraw, frame: IContentFrame, projection: IProjection, theme: IStageTheme): void {
  const { pixels, ratio, screen } = frame;
  const rect = projectRect(projection, canvasToWorldRect(getTextDrawBounds(textdraw), screen));
  const line = getLineWidth(ratio);
  const label = toDevicePixels(STAGE_SMALL_TEXT + STAGE_LABEL_GAP, ratio);

  if (rect.x >= pixels.width || rect.x + Math.max(rect.width, line) <= 0 || rect.y - label >= pixels.height || rect.y + Math.max(rect.height, line) <= 0) {
    return;
  }

  context.fillStyle = theme.outline;
  strokeFrame(context, rect, line);

  if (isTextFont(textdraw.font)) {
    paintText(context, textdraw, rect, theme, ratio);
  }
  else {
    paintCross(context, rect, theme, line);
  }

  if (rect.width < OUTLINE_MIN_NAME_ROOM * ratio) {
    return;
  }

  // The name is cut where the rectangle ends, so that the names of neighbors never run into each other.
  context.save();
  context.beginPath();
  context.rect(rect.x, rect.y - label, rect.width, label);
  context.clip();
  context.font = `500 ${STAGE_SMALL_TEXT * ratio}px ${theme.font}`;
  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  context.fillStyle = theme.label;
  context.fillText(textdraw.name, rect.x, rect.y - toDevicePixels(STAGE_LABEL_GAP - 2, ratio));
  context.restore();
}

/**
 * @description
 * Paint the content of the stage in outline: what surrounds the game's screen, the screen itself as the black rectangle
 * it is, with a thin frame and a label that says its resolution and its shape, and every TextDraw of the document
 * as a labeled wireframe, in the order the game draws them.
 *
 * A TextDraw's rectangle comes from the one place the editor takes it from, getTextDrawBounds, and is as exact as that is.
 *
 * @param context - The context to draw on
 * @param frame - The document, the camera, the target screen and the size of the canvas
 * @param theme - The theme of the stage
 */
export function paintOutline(context: CanvasRenderingContext2D, frame: IContentFrame, theme: IStageTheme): void {
  const { pixels, ratio, screen, document } = frame;
  const projection = getProjection(frame);
  const board = projectRect(projection, getScreenRect(screen));
  const line = getLineWidth(ratio);

  context.globalAlpha = 1;
  context.fillStyle = theme.surround;
  context.fillRect(0, 0, pixels.width, pixels.height);

  // The frame lies around the screen and covers none of its pixels.
  context.fillStyle = theme.frame;
  context.fillRect(board.x - line, board.y - line, board.width + line * 2, board.height + line * 2);
  context.fillStyle = theme.screen;
  context.fillRect(board.x, board.y, board.width, board.height);

  context.font = `500 ${STAGE_LABEL_TEXT * ratio}px ${theme.font}`;
  context.textAlign = "left";
  context.textBaseline = "alphabetic";
  context.fillStyle = theme.label;
  context.fillText(`${formatScreen(screen)} · ${getScreenShape(screen)}`, board.x, board.y - toDevicePixels(STAGE_LABEL_GAP, ratio));

  for (const textdraw of document.textdraws) {
    paintTextDraw(context, textdraw, frame, projection, theme);
  }
}

/**
 * @description
 * Create the painter of the outline view, which draws the document without the game's fonts or textures:
 * the view the editor shows while it has none of them.
 *
 * @param canvas - The canvas to paint on, which no other painter draws on
 * @param theme - The theme of the stage
 * @returns The painter
 */
export function createOutlinePainter(canvas: HTMLCanvasElement, theme: IStageTheme): IContentPainter {
  // The content covers the whole canvas, so the canvas needs no transparency of its own.
  const context = canvas.getContext("2d", { alpha: false });

  invariant(context, "The browser gave the stage no 2D context to paint the content on");

  return { paint: frame => paintOutline(context, frame, theme) };
}
