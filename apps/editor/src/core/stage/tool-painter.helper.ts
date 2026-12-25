import type { TNullable } from "@eoussama/core";
import type { TAxis } from "@satd/snap";
import type { ICamera, IRect } from "@satd/viewport";

import type { IFrame } from "../types/frame.type.ts";
import type { IGuides } from "../types/move.type.ts";
import type { IStageTheme } from "../types/theme.type.ts";

import { PIXEL_CENTER } from "@satd/raster";
import { EAxis, getBounds } from "@satd/snap";
import { worldToDevicePixel, worldToDevicePixelRect } from "@satd/viewport";
import { MARQUEE_ALPHA, READOUT_TEXT } from "../consts/stage.const.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { formatNumber } from "../properties/number.helper.ts";
import { getResizeFrame } from "../resize/frame.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { getUnitSize } from "../view/units.helper.ts";
import { getShownRect } from "./handle.helper.ts";
import { getLineWidth, toDevicePixels } from "./pixel.helper.ts";



/**
 * @description
 * How far words stand from the edge of the label they are on, across and down, in CSS pixels
 */
const LABEL_PADDING = { x: 5, y: 3 };

/**
 * @description
 * How far a label stands from what it is about, in CSS pixels
 */
const LABEL_GAP = 8;

/**
 * @description
 * How long the ends of a gap are, across the gap, in CSS pixels
 */
const GAP_END = 7;

/**
 * @description
 * How many decimals the width of a gap is told with
 */
const GAP_DECIMALS = 2;

/**
 * @description
 * Draw a few words on a label, its middle at a place and its top at another, and no part of it off the canvas
 *
 * @param context - The context to draw on
 * @param text - The words
 * @param middle - Where the middle of the label is, across the canvas, in device pixels
 * @param top - Where its top is, in device pixels
 * @param frame - The frame being drawn, which has the size of the canvas
 * @param colors - The color of the label and the one of the words
 * @param font - The font of the interface
 */
function paintLabel(context: CanvasRenderingContext2D, text: string, middle: number, top: number, frame: IFrame, colors: readonly [label: string, words: string], font: string): void {
  const { ratio, pixels } = frame;
  const size = READOUT_TEXT * ratio;
  const [across, down] = [toDevicePixels(LABEL_PADDING.x, ratio), toDevicePixels(LABEL_PADDING.y, ratio)];

  context.font = `500 ${size}px ${font}`;

  const width = Math.ceil(context.measureText(text).width) + across * 2;
  const height = Math.ceil(size) + down * 2;
  const x = Math.round(Math.max(0, Math.min(pixels.width - width, middle - width / 2)));
  const y = Math.round(Math.max(0, Math.min(pixels.height - height, top)));

  context.fillStyle = colors[0];
  context.beginPath();
  context.roundRect(x, y, width, height, toDevicePixels(3, ratio));
  context.fill();
  context.fillStyle = colors[1];
  context.textAlign = "left";
  context.textBaseline = "middle";
  context.fillText(text, x + across, y + height / 2 + ratio / 2);
}

/**
 * @description
 * Draw the rectangle of a marquee: a light fill with an edge
 *
 * @param context - The context to draw on
 * @param rect - The rectangle, in whole device pixels
 * @param line - How thick its edge is, in device pixels
 * @param theme - The theme of the stage
 */
function paintMarquee(context: CanvasRenderingContext2D, rect: IRect, line: number, theme: IStageTheme): void {
  const { x, y, width, height } = rect;

  context.fillStyle = theme.select;
  context.globalAlpha = MARQUEE_ALPHA;
  context.fillRect(x, y, width, height);
  context.globalAlpha = 1;
  context.fillRect(x, y, width, line);
  context.fillRect(x, y + height, width + line, line);
  context.fillRect(x, y, line, height);
  context.fillRect(x + width, y, line, height);
}

/**
 * @description
 * Draw what a drag caught on: a line along each edge or middle something lies on, from the one to the other,
 * and each of the gaps that are as wide as another, with how wide it is in canvas units.
 * Lines at one place are drawn as one, however many TextDraws have an edge there. In the game view a line lies where the game
 * starts to fill the pixels of the edge, which is where the frames are.
 *
 * @param context - The context to draw on
 * @param guides - What the drag caught on, in world units
 * @param frame - The frame being drawn
 * @param camera - The camera the frame is drawn with
 * @param theme - The theme of the stage
 */
function paintGuides(context: CanvasRenderingContext2D, guides: IGuides, frame: IFrame, camera: ICamera, theme: IStageTheme): void {
  const { ratio, mode, screen } = frame;
  const line = getLineWidth(ratio);
  const unit = getUnitSize(screen);
  const toEdge = (place: number): number => mode === EViewMode.GAME ? Math.ceil(place - PIXEL_CENTER) : place;
  const spans = new Map<string, [axis: TAxis, position: number, start: number, end: number]>();

  for (const { axis, position, start, end } of guides.lines) {
    const key = `${axis}${position.toFixed(2)}`;
    const span = spans.get(key);

    spans.set(key, [axis, position, Math.min(span?.[2] ?? start, start), Math.max(span?.[3] ?? end, end)]);
  }

  context.fillStyle = theme.guide;

  for (const [axis, position, start, end] of spans.values()) {
    const isUpright = axis === EAxis.X;
    const from = worldToDevicePixel(camera, ratio, isUpright ? { x: toEdge(position), y: start } : { x: start, y: toEdge(position) });
    const to = worldToDevicePixel(camera, ratio, isUpright ? { x: toEdge(position), y: end } : { x: end, y: toEdge(position) });

    context.fillRect(from.x, from.y, isUpright ? line : to.x - from.x, isUpright ? to.y - from.y : line);
  }

  const cap = toDevicePixels(GAP_END, ratio);

  for (const { axis, start, end, position } of guides.gaps) {
    const isAcross = axis === EAxis.X;
    const from = worldToDevicePixel(camera, ratio, isAcross ? { x: toEdge(start), y: position } : { x: position, y: toEdge(start) });
    const to = worldToDevicePixel(camera, ratio, isAcross ? { x: toEdge(end), y: position } : { x: position, y: toEdge(end) });
    const half = Math.floor(cap / 2);
    const label = formatNumber(Number(((end - start) / unit[axis]).toFixed(GAP_DECIMALS)));

    context.fillStyle = theme.guide;

    if (isAcross) {
      context.fillRect(from.x, from.y, to.x - from.x, line);
      context.fillRect(from.x, from.y - half, line, cap);
      context.fillRect(to.x - line, from.y - half, line, cap);
    }
    else {
      context.fillRect(from.x, from.y, line, to.y - from.y);
      context.fillRect(from.x - half, from.y, cap, line);
      context.fillRect(from.x - half, to.y - line, cap, line);
    }

    paintLabel(context, label, (from.x + to.x) / 2, (from.y + to.y) / 2 + cap, frame, [theme.guide, theme.onGuide], theme.font);
  }
}

/**
 * @description
 * Find the rectangle a drag tells its numbers under: the one it draws, or the one around what it moves or resizes
 *
 * @param frame - The frame being drawn
 * @returns The rectangle, in world units, or null when nothing of it shows
 */
function getSubject(frame: IFrame): TNullable<IRect> {
  const { document, selection, hidden, layout, mode, drag } = frame;

  if (drag?.marquee != null) {
    return drag.marquee.rect;
  }

  const selected = new Set(selection);
  const shown = document.textdraws.filter(textdraw => selected.has(textdraw.id) && !hidden.has(textdraw.id));
  const [first] = shown;
  const resized = shown.length === 1 && first !== undefined ? getResizeFrame(first, layout) : null;

  return resized === null ? getBounds(shown.map(textdraw => getTextDrawBounds(textdraw, layout))) : getShownRect(resized, mode);
}

/**
 * @description
 * Draw what a drag shows while it goes on: the rectangle of a marquee, what a move or a resize caught on,
 * and under it all the numbers it changes, in a few words
 *
 * @param context - The context to draw on
 * @param frame - The frame being drawn
 * @param camera - The camera the frame is drawn with
 * @param theme - The theme of the stage
 */
export function paintDrag(context: CanvasRenderingContext2D, frame: IFrame, camera: ICamera, theme: IStageTheme): void {
  const { drag, ratio } = frame;

  if (drag === null) {
    return;
  }

  if (drag.marquee !== null) {
    paintMarquee(context, worldToDevicePixelRect(camera, ratio, drag.marquee.rect), getLineWidth(ratio), theme);
  }

  if (drag.guides !== null) {
    paintGuides(context, drag.guides, frame, camera, theme);
  }

  const subject = drag.readout === "" ? null : getSubject(frame);

  if (subject !== null) {
    const rect = worldToDevicePixelRect(camera, ratio, subject);

    paintLabel(context, drag.readout, rect.x + rect.width / 2, rect.y + rect.height + toDevicePixels(LABEL_GAP, ratio), frame, [theme.select, theme.onSelect], theme.font);
  }
}
