import type { TNullable } from "@eoussama/core";
import type { ISnapGap } from "@satd/snap";
import type { ICamera, IPoint } from "@satd/viewport";

import type { IFrame } from "../types/frame.type.ts";
import type { IStageTheme } from "../types/theme.type.ts";

import { EAxis, measureRects } from "@satd/snap";
import { worldToDevicePixelRect } from "@satd/viewport";
import { getRulerInsets } from "../view/camera.helper.ts";
import { grow, strokeFrame } from "./frame-painter.helper.ts";
import { paintCased, paintDistance, paintGap, placeGap } from "./gap-painter.helper.ts";
import { getShownRect } from "./handle.helper.ts";
import { getLineWidth, toDevicePixels } from "./pixel.helper.ts";



/**
 * @description
 * How long a dash is of the line that leads to a corner, and how much is left out after it, in CSS pixels
 */
const DASH = { on: 4, off: 4 };

/**
 * @description
 * Find the middle of what is in view of a line, so that its number is read however far the line goes on
 *
 * @param ends - Where the line starts and ends, in device pixels
 * @param frame - The frame being drawn
 * @returns The place, in device pixels, or null when nothing of the line is in view
 */
function findMiddle(ends: readonly [from: IPoint, to: IPoint], frame: IFrame): TNullable<IPoint> {
  const [from, to] = ends;
  const insets = getRulerInsets(frame.options);
  const start = { x: Math.max(from.x, insets.x * frame.ratio), y: Math.max(from.y, insets.y * frame.ratio) };
  const end = { x: Math.min(to.x, frame.pixels.width), y: Math.min(to.y, frame.pixels.height) };

  return start.x > end.x || start.y > end.y ? null : { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };
}

/**
 * @description
 * Draw the dashes that lead from the end of a distance to the corner it is measured to, as many as are in view
 *
 * @param context - The context to draw on
 * @param lead - The line they lie on, in world units
 * @param frame - The frame being drawn
 * @param camera - The camera the frame is drawn with
 * @param theme - The theme of the stage
 */
function paintLead(context: CanvasRenderingContext2D, lead: ISnapGap, frame: IFrame, camera: ICamera, theme: IStageTheme): void {
  const { pixels, ratio } = frame;
  const [from, to] = placeGap(lead, frame, camera);
  const line = getLineWidth(ratio);
  const [on, off] = [toDevicePixels(DASH.on, ratio), toDevicePixels(DASH.off, ratio)];
  const isAcross = lead.axis === EAxis.X;
  const [start, end, limit] = isAcross ? [from.x, to.x, pixels.width] : [from.y, to.y, pixels.height];
  const first = start + Math.max(0, Math.floor(-start / (on + off))) * (on + off);

  for (let place = first; place < Math.min(end, limit); place += on + off) {
    const length = Math.min(on, end - place);

    paintCased(context, isAcross ? { x: place, y: from.y, width: length, height: line } : { x: from.x, y: place, width: line, height: length }, line, theme);
  }
}

/**
 * @description
 * Draw how far what is selected is from what is pointed at, while Alt is held: a line for each distance, with its number in canvas units
 * by the middle of what of it is in view, under one that goes across and beside one that goes down, and dashes where one leads on to a corner. A distance of nothing is a number alone.
 * What is pointed at has a frame of one line in their color, and the game's screen has the one it always has.
 *
 * @param context - The context to draw on
 * @param frame - The frame being drawn
 * @param camera - The camera the frame is drawn with
 * @param theme - The theme of the stage
 */
export function paintDistances(context: CanvasRenderingContext2D, frame: IFrame, camera: ICamera, theme: IStageTheme): void {
  const { distances, mode, ratio } = frame;

  if (distances === null) {
    return;
  }

  const line = getLineWidth(ratio);
  const { gaps, leads } = measureRects(distances.from, distances.to);

  if (!distances.isToScreen) {
    const rect = worldToDevicePixelRect(camera, ratio, getShownRect(distances.to, mode));

    context.fillStyle = theme.casing;
    strokeFrame(context, grow(rect, line), line);
    context.fillStyle = theme.guide;
    strokeFrame(context, rect, line);
  }

  leads.forEach(lead => paintLead(context, lead, frame, camera, theme));

  const placed = gaps.map(gap => ({ gap, ends: placeGap(gap, frame, camera) }));

  placed.filter(({ gap }) => gap.end > gap.start).forEach(({ gap, ends }) => paintGap(context, gap, ends, ratio, theme));

  for (const { gap, ends } of placed) {
    const middle = findMiddle(ends, frame);

    if (middle !== null) {
      paintDistance(context, gap, middle, frame, theme, gap.axis === EAxis.Y);
    }
  }
}
