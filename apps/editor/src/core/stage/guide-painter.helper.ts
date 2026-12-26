import type { IGuide } from "@satd/snap";
import type { ICamera } from "@satd/viewport";

import type { IFrame } from "../types/frame.type.ts";
import type { IMovedGuide } from "../types/guide.type.ts";
import type { IStageTheme } from "../types/theme.type.ts";

import { EAxis } from "@satd/snap";
import { worldToDevicePixel } from "@satd/viewport";
import { GUIDE_BAND_ALPHA, GUIDE_LABEL_OFFSET, GUIDE_LOST } from "../consts/guide.const.ts";
import { findGuide } from "../guide/guide.helper.ts";
import { getShownPlace } from "../guide/place.helper.ts";
import { formatNumber } from "../properties/number.helper.ts";
import { getRulerInsets } from "../view/camera.helper.ts";
import { getLabelSize, paintLabel } from "./label-painter.helper.ts";
import { getLineWidth, toDevicePixels } from "./pixel.helper.ts";



/**
 * @description
 * How far the number of the guide that is selected stands from the ruler, in CSS pixels
 */
const LABEL_GAP = 4;

/**
 * @description
 * Find where the line of a guide is on the canvas
 *
 * @param guide - The guide
 * @param frame - The frame being drawn
 * @param camera - The camera the frame is drawn with
 * @returns The device pixel it is drawn in, on its own axis
 */
function getLine(guide: Pick<IGuide, "axis" | "position">, frame: IFrame, camera: ICamera): number {
  const place = getShownPlace(guide, frame.screen, frame.mode);

  return worldToDevicePixel(camera, frame.ratio, { x: place, y: place })[guide.axis];
}

/**
 * @description
 * Fill a band along an axis, from one end of the canvas to the other
 *
 * @param context - The context to draw on
 * @param axis - The axis the band is across
 * @param start - Where it starts there, in device pixels
 * @param width - How wide it is, in device pixels
 * @param frame - The frame being drawn
 */
function fillBand(context: CanvasRenderingContext2D, axis: IGuide["axis"], start: number, width: number, frame: IFrame): void {
  if (axis === EAxis.X) {
    context.fillRect(start, 0, width, frame.pixels.height);
  }
  else {
    context.fillRect(0, start, frame.pixels.width, width);
  }
}

/**
 * @description
 * Draw a line across the whole canvas that stands out from any other: as thick as a frame, with a dark one on each side
 *
 * @param context - The context to draw on
 * @param guide - The guide the line is of
 * @param color - Its color
 * @param frame - The frame being drawn
 * @param camera - The camera the frame is drawn with
 * @param theme - The theme of the stage
 */
function paintStrong(context: CanvasRenderingContext2D, guide: Pick<IGuide, "axis" | "position">, color: string, frame: IFrame, camera: ICamera, theme: IStageTheme): void {
  const place = getLine(guide, frame, camera);
  const line = getLineWidth(frame.ratio);

  context.fillStyle = theme.casing;
  fillBand(context, guide.axis, place - line, line * 3, frame);
  context.fillStyle = color;
  fillBand(context, guide.axis, place, line, frame);
}

/**
 * @description
 * Draw the guides that show, under the frames of what is selected. Each is a line of one device pixel at every zoom, from one end of the canvas to the other,
 * in a color of its own. The one a press would take has a band along it, and the one that is selected or moved has the color of the frames,
 * is as thick as they are and has their dark line beside it. One that would be gone where the pointer is does not show.
 *
 * @param context - The context to draw on
 * @param frame - The frame being drawn
 * @param camera - The camera the frame is drawn with
 * @param theme - The theme of the stage
 */
export function paintGuideLines(context: CanvasRenderingContext2D, frame: IFrame, camera: ICamera, theme: IStageTheme): void {
  const { guides, ratio } = frame;
  const { hovered, moved, selected } = frame.guiding;
  const strong = moved === null ? findGuide(guides, selected) : moved.isLost ? null : moved;

  context.fillStyle = theme.guideline;

  for (const guide of guides) {
    if (guide.id === moved?.id || guide === strong) {
      continue;
    }

    const place = getLine(guide, frame, camera);

    if (guide.id === hovered && moved === null) {
      const side = toDevicePixels(1, ratio);

      context.globalAlpha = GUIDE_BAND_ALPHA;
      fillBand(context, guide.axis, place - side, side * 2 + 1, frame);
      context.globalAlpha = 1;
    }

    fillBand(context, guide.axis, place, 1, frame);
  }

  if (strong !== null) {
    paintStrong(context, strong, theme.select, frame, camera, theme);
  }
}

/**
 * @description
 * Draw the guides a drag caught on over everything it is drawn over: from one end of the canvas to the other, where whatever else it caught on
 * is marked only as far as that reaches, and in the color of all of that, which no guide has otherwise
 *
 * @param context - The context to draw on
 * @param ids - The ids of the guides it caught on
 * @param frame - The frame being drawn
 * @param camera - The camera the frame is drawn with
 * @param theme - The theme of the stage
 */
export function paintCaughtGuides(context: CanvasRenderingContext2D, ids: ReadonlySet<string>, frame: IFrame, camera: ICamera, theme: IStageTheme): void {
  for (const guide of frame.guides) {
    if (ids.has(guide.id)) {
      paintStrong(context, guide, theme.guide, frame, camera, theme);
    }
  }
}

/**
 * @description
 * Write where a guide is, as a drag and the properties say it: by the name of its axis
 *
 * @param guide - The guide
 * @returns The words, such as "X 320"
 */
function toReadout(guide: Pick<IGuide, "axis" | "position">): string {
  return `${guide.axis.toUpperCase()} ${formatNumber(guide.position)}`;
}

/**
 * @description
 * Say where the guide is that is moved, beside the pointer that moves it, or what becomes of it there.
 * One that has not come out of its ruler yet is nothing to speak of.
 *
 * @param context - The context to draw on
 * @param moved - The guide that is moved, by a pointer
 * @param frame - The frame being drawn
 * @param theme - The theme of the stage
 */
function paintMoved(context: CanvasRenderingContext2D, moved: IMovedGuide, frame: IFrame, theme: IStageTheme): void {
  const { ratio } = frame;
  const { id, isLost, pointer } = moved;

  if (pointer === null || (isLost && id === null)) {
    return;
  }

  const text = isLost ? GUIDE_LOST : toReadout(moved);
  const { width } = getLabelSize(context, text, ratio, theme.font);
  const x = pointer.x * ratio + toDevicePixels(GUIDE_LABEL_OFFSET.x, ratio);

  paintLabel(context, text, x + width / 2, pointer.y * ratio + toDevicePixels(GUIDE_LABEL_OFFSET.y, ratio), frame, [theme.readout, theme.onSelect], theme.font);
}

/**
 * @description
 * Say in numbers where the guide is that is worked with: the one that is moved, beside the pointer, or else the one that is selected,
 * at the end of its line where the ruler is. It says so whatever lies there, and gives way to nothing but the rulers.
 *
 * @param context - The context to draw on
 * @param frame - The frame being drawn
 * @param camera - The camera the frame is drawn with
 * @param theme - The theme of the stage
 */
export function paintGuideNumber(context: CanvasRenderingContext2D, frame: IFrame, camera: ICamera, theme: IStageTheme): void {
  const { guides, guiding, options, pixels, ratio } = frame;

  if (guiding.moved !== null && guiding.moved.pointer !== null) {
    paintMoved(context, guiding.moved, frame, theme);

    return;
  }

  const guide = guiding.moved ?? findGuide(guides, guiding.selected);

  if (guide === null) {
    return;
  }

  const place = getLine(guide, frame, camera);
  const insets = getRulerInsets(options);
  const text = toReadout(guide);
  const { width, height } = getLabelSize(context, text, ratio, theme.font);
  const gap = toDevicePixels(LABEL_GAP, ratio);
  const isUpright = guide.axis === EAxis.X;

  // The number of a guide out of view would stand at the edge of the canvas, beside no line.
  if (place < insets[guide.axis] * ratio || place > (isUpright ? pixels.width : pixels.height)) {
    return;
  }

  if (isUpright) {
    paintLabel(context, text, place, insets.y * ratio + gap, frame, [theme.readout, theme.onSelect], theme.font);
  }
  else {
    paintLabel(context, text, insets.x * ratio + gap + width / 2, place - height / 2, frame, [theme.readout, theme.onSelect], theme.font);
  }
}
