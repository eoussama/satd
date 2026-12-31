import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";
import type { THandle } from "@satd/snap";
import type { ICamera, IRect } from "@satd/viewport";

import type { IFrame } from "../types/frame.type.ts";
import type { ISelected } from "../types/selected.type.ts";
import type { IStageTheme } from "../types/theme.type.ts";
import type { IMarquee } from "../types/tool.type.ts";

import { worldToDevicePixelRect } from "@satd/viewport";
import { GROUP_ALPHA, HANDLE_SIZE } from "../consts/stage.const.ts";
import { EDragKind } from "../enums/drag-kind.enum.ts";
import { findHeld } from "../group/unit.helper.ts";
import { getFrameRect, getResizeFrame } from "../resize/frame.helper.ts";
import { getHandled } from "../resize/handled.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { getJointBounds } from "../textdraw/joint.helper.ts";
import { isSameRect } from "../view/rect.helper.ts";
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
export function strokeFrame(context: CanvasRenderingContext2D, rect: IRect, thick: number): void {
  const { x, y, width, height } = rect;

  context.fillRect(x, y, width, thick);
  context.fillRect(x, y + height - thick, width, thick);
  context.fillRect(x, y, thick, height);
  context.fillRect(x + width - thick, y, thick, height);
}

/**
 * @description
 * Grow a rectangle on every side
 *
 * @param rect - The rectangle, in whole device pixels
 * @param by - How far each side moves out
 * @returns The rectangle around it
 */
export function grow(rect: IRect, by: number): IRect {
  return { x: rect.x - by, y: rect.y - by, width: rect.width + by * 2, height: rect.height + by * 2 };
}

/**
 * @description
 * Draw the handles of a frame, each a light square with an edge of the color of the frame and a dark line around it, over the line of the frame.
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

    context.fillStyle = theme.casing;
    context.fillRect(x - line, y - line, size + line * 2, size + line * 2);
    context.fillStyle = theme.select;
    context.fillRect(x, y, size, size);
    context.fillStyle = theme.onSelect;
    context.fillRect(x + line, y + line, size - line * 2, size - line * 2);
  }
}

/**
 * @description
 * Find the rectangle that is drawn to select something. The one that is drawn to zoom selects nothing, and leaves the frames of what is selected as they are.
 *
 * @param frame - The frame being drawn
 * @returns The rectangle with what it would select, or null while none is drawn
 */
function getMarquee(frame: IFrame): TNullable<IMarquee> {
  return frame.drag?.kind === EDragKind.MARQUEE ? frame.drag.marquee : null;
}

/**
 * @description
 * Tell what is framed as selected: what is, or what a marquee would select while one is drawn
 *
 * @param frame - The frame being drawn
 * @returns The TextDraws, and the groups that have one frame
 */
function getFramed(frame: IFrame): ISelected {
  const marquee = getMarquee(frame);

  return marquee === null ? { selection: frame.selection, selectedGroups: frame.selectedGroups } : { selection: marquee.ids, selectedGroups: marquee.groups };
}

/**
 * @description
 * Draw a frame around the TextDraws that are selected, and a thicker one around the TextDraw the pointer is over.
 *
 * - A frame is a light line with a dark one around it, so that it is seen over a TextDraw of any color, one of its own color included.
 *   The dark lines are drawn first, and none lies over the frame of a neighbor.
 * - A frame lies on the edges of its TextDraw's rectangle, which comes from the one place the editor takes it from,
 *   getTextDrawBounds, where the layout of the frame puts it, and is sharp at any zoom. In the game view it lies around the pixels
 *   the game fills for that rectangle, so that nothing of what is framed sticks out of the frame however far the view is zoomed in.
 * - The one TextDraw that is selected alone is framed by what its handles resize, and has the handles that change something of it.
 *   It has none while it is locked, and while a drag goes on they are out of the way, as they are while a tool is taken up that draws nothing.
 * - A group that is selected as one has one frame, around all that shows of it, and so has one that is pointed at as one. What is in it has none of its own.
 * - Several that are selected have a quieter frame around them all, which is what catches on things as they are moved,
 *   and the handles that scale them together. What is locked or hidden is not in it: it is not moved with the others.
 *   Where that is the frame of the one group that is selected, it is not drawn over it.
 * - While distances show, what is framed is what they are measured from, with nothing to hold: each by all the game draws of it, and all of it together.
 *   What is pointed at has the frame the distances give it.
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
  const { distances, document, hidden, layout, mode, ratio, drag } = frame;
  const { selectedGroups, selection } = getFramed(frame);
  const isPointing = drag === null && distances === null;
  const hovered = isPointing ? frame.hovered : null;
  const hoveredGroup = isPointing ? frame.hoveredGroup : null;

  if (selection.length === 0 && hovered === null && hoveredGroup === null) {
    return;
  }

  const selected = new Set(selection);
  const held = findHeld(document, selectedGroups);
  const pointed = findHeld(document, hoveredGroup === null ? [] : [hoveredGroup]);
  const line = getLineWidth(ratio);
  const isSelecting = getMarquee(frame) !== null;
  const handled = isSelecting || distances !== null ? null : getHandled(document, frame, layout);
  const sole = isSelecting || distances !== null ? null : selection.length === 1 && handled?.isScaled !== true ? selection[0] : handled?.isScaled === false ? handled.textdraws[0]?.id : null;
  const locate = (rect: IRect): IRect => worldToDevicePixelRect(camera, ratio, getShownRect(rect, mode));

  const frames: Array<readonly [rect: IRect, thick: number]> = [];
  const wholes = new Map<string, Array<ITextDraw>>(selectedGroups.map(id => [id, []]));
  const shownOfPointed: Array<ITextDraw> = [];
  const allOfPointed: Array<ITextDraw> = [];

  /**
   * @description
   * Add a frame around a rectangle, no thinner than its line
   *
   * @param bounds - The rectangle, in world units
   * @param isPointed - Whether it is what the pointer is over, whose frame grows outward
   */
  const add = (bounds: IRect, isPointed: boolean): void => {
    const rect = locate(bounds);
    const grown = isPointed ? line : 0;

    frames.push([grow({ ...rect, width: Math.max(rect.width, line), height: Math.max(rect.height, line) }, grown), line + grown]);
  };

  for (const textdraw of document.textdraws) {
    const { id } = textdraw;
    const isPointed = id === hovered;
    const isShown = selected.has(id) && !hidden.has(id);
    const isOfPointed = pointed.has(id);

    if (!isPointed && !isShown && !isOfPointed) {
      continue;
    }

    const resized = isShown && id === sole ? getResizeFrame(textdraw, layout) : null;
    const bounds = resized === null ? getTextDrawBounds(textdraw, layout) : getFrameRect(resized);

    if (isOfPointed) {
      (hidden.has(id) ? allOfPointed : shownOfPointed).push(textdraw);
    }

    const holder = held.get(id);

    if (isPointed || (isShown && holder === undefined)) {
      add(bounds, isPointed);
    }

    if (isShown && holder !== undefined) {
      wholes.get(holder)?.push(textdraw);
    }
  }

  const rects = [...wholes].filter(([id]) => id !== hoveredGroup).flatMap(([, list]) => getJointBounds(list, layout, document.groups) ?? []);
  const over = getJointBounds(shownOfPointed.length === 0 ? allOfPointed : shownOfPointed, layout, document.groups);

  rects.forEach(rect => add(rect, false));

  if (over !== null) {
    add(over, true);
  }

  const all = distances?.from ?? handled?.rect ?? null;
  const around = all === null ? null : locate(all);
  const isFramed = around !== null && selectedGroups.length === 1 && [...rects, ...over === null ? [] : [over]].some(rect => isSameRect(locate(rect), around));
  const isSeveral = distances === null ? handled !== null && handled.isScaled : frames.length > 1;
  const group = isSeveral && !isFramed ? around : null;

  context.fillStyle = theme.casing;
  frames.forEach(([rect]) => strokeFrame(context, grow(rect, line), line));

  if (group !== null) {
    context.globalAlpha = GROUP_ALPHA;
    strokeFrame(context, grow(group, line), line);
    context.globalAlpha = 1;
  }

  context.fillStyle = theme.select;
  frames.forEach(([rect, thick]) => strokeFrame(context, rect, thick));

  if (group !== null) {
    context.globalAlpha = GROUP_ALPHA;
    strokeFrame(context, group, line);
    context.globalAlpha = 1;
  }

  if (drag === null && frame.hasHandles && handled !== null && around !== null) {
    paintHandles(context, around, handled.handles, ratio, theme);
  }
}
