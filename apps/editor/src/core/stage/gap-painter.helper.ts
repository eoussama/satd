import type { ISnapGap } from "@satd/snap";
import type { ICamera, IPoint, IRect } from "@satd/viewport";

import type { TViewMode } from "../enums/view-mode.enum.ts";
import type { IFrame } from "../types/frame.type.ts";
import type { IStageTheme } from "../types/theme.type.ts";

import { PIXEL_CENTER } from "@satd/raster";
import { EAxis } from "@satd/snap";
import { worldToDevicePixel } from "@satd/viewport";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { formatDistance } from "../view/distance.helper.ts";
import { getUnitSize } from "../view/units.helper.ts";
import { getLabelSize, paintLabel } from "./label-painter.helper.ts";
import { getLineWidth, toDevicePixels } from "./pixel.helper.ts";



/*
 * How a gap is drawn with how wide it is, whether a drag made it as wide as another or it is measured while Alt is held.
 */

/**
 * @description
 * How long the ends of a gap are, across the gap, in CSS pixels
 */
const GAP_END = 7;

/**
 * @description
 * How far the number of a line is from it where it stands beside it, in CSS pixels
 */
const LABEL_GAP = 8;

/**
 * @description
 * Tell where a line lies that marks an edge. In the game view it lies where the game starts to fill the pixels of the edge, which is where the frames are.
 *
 * @param place - Where the edge is along its axis, in world units
 * @param mode - The view the TextDraws are shown in
 * @returns Where the line is
 */
export function toEdge(place: number, mode: TViewMode): number {
  return mode === EViewMode.GAME ? Math.ceil(place - PIXEL_CENTER) : place;
}

/**
 * @description
 * Fill a line in the color of what is caught on and measured, with a dark one around it
 *
 * @param context - The context to draw on
 * @param rect - The line, in whole device pixels
 * @param edge - How thick the dark line is, in device pixels
 * @param theme - The theme of the stage
 */
export function paintCased(context: CanvasRenderingContext2D, rect: IRect, edge: number, theme: IStageTheme): void {
  const { x, y, width, height } = rect;

  context.fillStyle = theme.casing;
  context.fillRect(x - edge, y - edge, width + edge * 2, height + edge * 2);
  context.fillStyle = theme.guide;
  context.fillRect(x, y, width, height);
}

/**
 * @description
 * Find where a gap starts and ends on the canvas
 *
 * @param gap - The gap, in world units
 * @param frame - The frame being drawn
 * @param camera - The camera the frame is drawn with
 * @returns Its two ends, in device pixels
 */
export function placeGap(gap: ISnapGap, frame: IFrame, camera: ICamera): readonly [from: IPoint, to: IPoint] {
  const { axis, start, end, position } = gap;
  const place = (edge: number): IPoint => {
    const along = toEdge(edge, frame.mode);

    return worldToDevicePixel(camera, frame.ratio, axis === EAxis.X ? { x: along, y: position } : { x: position, y: along });
  };

  return [place(start), place(end)];
}

/**
 * @description
 * Draw a gap: a line from the one side to the other, with a short one across each end
 *
 * @param context - The context to draw on
 * @param gap - The gap
 * @param ends - Where it starts and ends, in device pixels
 * @param ratio - How many device pixels a CSS pixel takes
 * @param theme - The theme of the stage
 */
export function paintGap(context: CanvasRenderingContext2D, gap: ISnapGap, ends: readonly [from: IPoint, to: IPoint], ratio: number, theme: IStageTheme): void {
  const [from, to] = ends;
  const line = getLineWidth(ratio);
  const cap = toDevicePixels(GAP_END, ratio);
  const half = Math.floor(cap / 2);
  const isAcross = gap.axis === EAxis.X;
  const parts: ReadonlyArray<IRect> = isAcross
    ? [
        { x: from.x, y: from.y, width: to.x - from.x, height: line },
        { x: from.x, y: from.y - half, width: line, height: cap },
        { x: to.x - line, y: from.y - half, width: line, height: cap },
      ]
    : [
        { x: from.x, y: from.y, width: line, height: to.y - from.y },
        { x: from.x - half, y: from.y, width: cap, height: line },
        { x: from.x - half, y: to.y - line, width: cap, height: line },
      ];

  parts.forEach(part => paintCased(context, part, line, theme));
}

/**
 * @description
 * Draw how wide a gap is, in canvas units, on a label under a place of its line, or at the right of it
 *
 * @param context - The context to draw on
 * @param gap - The gap, in world units
 * @param place - The place, in device pixels
 * @param frame - The frame being drawn
 * @param theme - The theme of the stage
 * @param isBeside - Whether the label is at the right of the place, where it does not cover a line that goes down. It is under it unless given.
 */
export function paintDistance(context: CanvasRenderingContext2D, gap: ISnapGap, place: IPoint, frame: IFrame, theme: IStageTheme, isBeside: boolean = false): void {
  const { ratio, screen } = frame;
  const label = formatDistance(gap.end - gap.start, getUnitSize(screen)[gap.axis]);
  const { width, height } = getLabelSize(context, label, ratio, theme.font);
  const middle = isBeside ? place.x + toDevicePixels(LABEL_GAP, ratio) + width / 2 : place.x;
  const top = isBeside ? place.y - height / 2 : place.y + toDevicePixels(GAP_END, ratio);

  paintLabel(context, label, middle, top, frame, [theme.guide, theme.onGuide], theme.font);
}
