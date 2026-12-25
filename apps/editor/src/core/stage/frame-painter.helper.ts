import type { THandle } from "@satd/snap";
import type { ICamera, IRect } from "@satd/viewport";

import type { IFrame } from "../types/frame.type.ts";
import type { IStageTheme } from "../types/theme.type.ts";

import { worldToDevicePixelRect } from "@satd/viewport";
import { GROUP_ALPHA, HANDLE_SIZE } from "../consts/stage.const.ts";
import { getFrameRect, getResizeFrame } from "../resize/frame.helper.ts";
import { getHandled } from "../resize/handled.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { getShownRect, placeHandles } from "./handle.helper.ts";
import { getLineWidth, toDevicePixels } from "./pixel.helper.ts";



/**
 * @description
 * Draw the four sides of a frame, inside the edges of its rectangle
 *
 * @param context - The context to draw on, with the color of the frame set
 * @param rect - The rectangle, in whole device pixels
 * @param thick - How thick the sides are, in device pixels
 */
function strokeFrame(context: CanvasRenderingContext2D, rect: IRect, thick: number): void {
  const { x, y, width, height } = rect;

  context.fillRect(x, y, width, thick);
  context.fillRect(x, y + height - thick, width, thick);
  context.fillRect(x, y, thick, height);
  context.fillRect(x + width - thick, y, thick, height);
}

/**
 * @description
 * Draw the handles of a frame, each a light square with an edge of the color of the frame, over the line of the frame.
 * One that has no room between those of the corners is not drawn, and is taken by the line.
 *
 * @param context - The context to draw on
 * @param rect - The rectangle of the frame, in whole device pixels
 * @param handles - The handles there are
 * @param ratio - How many device pixels a CSS pixel takes
 * @param theme - The theme of the stage
 */
function paintHandles(context: CanvasRenderingContext2D, rect: IRect, handles: ReadonlyArray<THandle>, ratio: number, theme: IStageTheme): void {
  const line = getLineWidth(ratio);
  const size = toDevicePixels(HANDLE_SIZE, ratio);

  // The handles lie on the middle of the line, which is drawn inside the edges of the rectangle.
  const inner = { x: (rect.x + line / 2) / ratio, y: (rect.y + line / 2) / ratio, width: (rect.width - line) / ratio, height: (rect.height - line) / ratio };

  for (const handle of placeHandles(inner, handles).filter(placed => !placed.crowded)) {
    const x = Math.round(handle.x * ratio - size / 2);
    const y = Math.round(handle.y * ratio - size / 2);

    context.fillStyle = theme.select;
    context.fillRect(x, y, size, size);
    context.fillStyle = theme.onSelect;
    context.fillRect(x + line, y + line, size - line * 2, size - line * 2);
  }
}

/**
 * @description
 * Tell which TextDraws are framed as selected: the selected ones, or those a marquee would select while one is drawn
 *
 * @param frame - The frame being drawn
 * @returns The ids of the TextDraws
 */
function getFramed(frame: IFrame): ReadonlyArray<string> {
  return frame.drag?.marquee?.ids ?? frame.selection;
}

/**
 * @description
 * Draw a frame around the TextDraws that are selected, and a thicker one around the TextDraw the pointer is over.
 *
 * - A frame lies on the edges of its TextDraw's rectangle, which comes from the one place the editor takes it from,
 *   getTextDrawBounds, where the layout of the frame puts it, and is sharp at any zoom. In the game view it lies around the pixels
 *   the game fills for that rectangle, so that nothing of what is framed sticks out of the frame however far the view is zoomed in.
 * - The one TextDraw that is selected alone is framed by what its handles resize, and has the handles that change something of it.
 *   It has none while it is locked, and while a drag goes on they are out of the way.
 * - Several that are selected have a quieter frame around them all, which is what catches on things as they are moved,
 *   and the handles that scale them together. What is locked or hidden is not in it: it is not moved with the others.
 * - The frame of the one pointed at grows outward, so that it shows around the frame of a selected one. There is none while
 *   a drag goes on, which has its own say of what is under the pointer.
 *
 * A hidden TextDraw is framed only while it is pointed at, in the list of layers: that is how to see where it would be.
 *
 * @param context - The context to draw on
 * @param frame - The frame being drawn
 * @param camera - The camera the frame is drawn with
 * @param theme - The theme of the stage
 */
export function paintFrames(context: CanvasRenderingContext2D, frame: IFrame, camera: ICamera, theme: IStageTheme): void {
  const { document, hidden, layout, mode, ratio, drag } = frame;
  const framed = getFramed(frame);
  const hovered = drag === null ? frame.hovered : null;

  if (framed.length === 0 && hovered === null) {
    return;
  }

  const selected = new Set(framed);
  const line = getLineWidth(ratio);
  const handled = drag?.marquee == null ? getHandled(document.textdraws, frame, layout) : null;
  const sole = drag?.marquee != null ? null : framed.length === 1 ? framed[0] : handled?.textdraws.length === 1 ? handled.textdraws[0]?.id : null;
  const locate = (rect: IRect): IRect => worldToDevicePixelRect(camera, ratio, getShownRect(rect, mode));

  context.fillStyle = theme.select;

  for (const textdraw of document.textdraws) {
    const isPointed = textdraw.id === hovered;
    const isShown = selected.has(textdraw.id) && !hidden.has(textdraw.id);

    if (!isPointed && !isShown) {
      continue;
    }

    const resized = isShown && textdraw.id === sole ? getResizeFrame(textdraw, layout) : null;
    const rect = locate(resized === null ? getTextDrawBounds(textdraw, layout) : getFrameRect(resized));
    const grown = isPointed ? line : 0;

    strokeFrame(context, { x: rect.x - grown, y: rect.y - grown, width: Math.max(rect.width, line) + grown * 2, height: Math.max(rect.height, line) + grown * 2 }, line + grown);
  }

  if (handled === null) {
    return;
  }

  const around = locate(handled.rect);

  if (handled.textdraws.length > 1) {
    context.globalAlpha = GROUP_ALPHA;
    strokeFrame(context, around, line);
    context.globalAlpha = 1;
  }

  if (drag === null) {
    paintHandles(context, around, handled.handles, ratio, theme);
  }
}
