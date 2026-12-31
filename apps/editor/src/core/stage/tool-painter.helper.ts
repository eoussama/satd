import type { TNullable } from "@eoussama/core";
import type { TAxis } from "@satd/snap";
import type { ICamera, IRect } from "@satd/viewport";

import type { IFrame } from "../types/frame.type.ts";
import type { IGuides } from "../types/move.type.ts";
import type { IStageTheme } from "../types/theme.type.ts";

import { EAxis, ESnapSource } from "@satd/snap";
import { worldToDevicePixel, worldToDevicePixelRect } from "@satd/viewport";
import { MARQUEE_ALPHA } from "../consts/stage.const.ts";
import { getHandled } from "../resize/handled.helper.ts";
import { paintCased, paintDistance, paintGap, placeGap, toEdge } from "./gap-painter.helper.ts";
import { paintCaughtGuides } from "./guide-painter.helper.ts";
import { getShownRect } from "./handle.helper.ts";
import { paintLabel } from "./label-painter.helper.ts";
import { getLineWidth, toDevicePixels } from "./pixel.helper.ts";



/**
 * @description
 * How far a label stands from what it is about, in CSS pixels
 */
const LABEL_GAP = 8;

/**
 * @description
 * Draw the rectangle of a marquee: a light fill with an edge, and a dark line around it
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
  context.fillStyle = theme.casing;
  context.fillRect(x - line, y - line, width + line * 3, line);
  context.fillRect(x - line, y + height + line, width + line * 3, line);
  context.fillRect(x - line, y, line, height + line);
  context.fillRect(x + width + line, y, line, height + line);
  context.fillStyle = theme.select;
  context.fillRect(x, y, width, line);
  context.fillRect(x, y + height, width + line, line);
  context.fillRect(x, y, line, height);
  context.fillRect(x + width, y, line, height);
}

/**
 * @description
 * Draw what a drag caught on: a line along each edge or middle something lies on, from the one to the other,
 * and each of the gaps that are as wide as another, with how wide it is in canvas units. Each line has a dark one around it.
 * Lines at one place are drawn as one, however many TextDraws have an edge there. A guide is marked along all of it. In the game view a line lies where the game
 * starts to fill the pixels of the edge, which is where the frames are.
 *
 * @param context - The context to draw on
 * @param guides - What the drag caught on, in world units
 * @param frame - The frame being drawn
 * @param camera - The camera the frame is drawn with
 * @param theme - The theme of the stage
 */
function paintGuides(context: CanvasRenderingContext2D, guides: IGuides, frame: IFrame, camera: ICamera, theme: IStageTheme): void {
  const { ratio, mode } = frame;
  const line = getLineWidth(ratio);
  const spans = new Map<string, [axis: TAxis, position: number, start: number, end: number]>();

  paintCaughtGuides(context, new Set(guides.lines.flatMap(({ id, source }) => source === ESnapSource.GUIDE && id !== null ? [id] : [])), frame, camera, theme);

  for (const { axis, position, start, end } of guides.lines.filter(({ source }) => source !== ESnapSource.GUIDE)) {
    const key = `${axis}${position.toFixed(2)}`;
    const span = spans.get(key);

    spans.set(key, [axis, position, Math.min(span?.[2] ?? start, start), Math.max(span?.[3] ?? end, end)]);
  }

  for (const [axis, position, start, end] of spans.values()) {
    const isUpright = axis === EAxis.X;
    const from = worldToDevicePixel(camera, ratio, isUpright ? { x: toEdge(position, mode), y: start } : { x: start, y: toEdge(position, mode) });
    const to = worldToDevicePixel(camera, ratio, isUpright ? { x: toEdge(position, mode), y: end } : { x: end, y: toEdge(position, mode) });

    paintCased(context, { x: from.x, y: from.y, width: isUpright ? line : to.x - from.x, height: isUpright ? to.y - from.y : line }, line, theme);
  }

  for (const gap of guides.gaps) {
    const [from, to] = placeGap(gap, frame, camera);

    paintGap(context, gap, [from, to], ratio, theme);
    paintDistance(context, gap, { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 }, frame, theme);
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
  const { document, layout, mode, drag } = frame;

  if (drag?.marquee != null) {
    return drag.marquee.rect;
  }

  const handled = getHandled(document.textdraws, frame, layout);

  return handled === null ? null : getShownRect(handled.rect, mode);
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

    paintLabel(context, drag.readout, rect.x + rect.width / 2, rect.y + rect.height + toDevicePixels(LABEL_GAP, ratio), frame, [theme.readout, theme.onSelect], theme.font);
  }
}
