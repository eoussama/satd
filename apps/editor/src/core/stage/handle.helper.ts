import type { TNullable } from "@eoussama/core";
import type { THandle } from "@satd/snap";
import type { ICamera, IPoint, IRect } from "@satd/viewport";

import type { TViewMode } from "../enums/view-mode.enum.ts";
import type { IPlacedHandle } from "../types/tool.type.ts";

import { EHandle, HANDLE_SIDES } from "@satd/snap";
import { worldToScreenRect } from "@satd/viewport";
import { HANDLE_LINE_REACH, HANDLE_MIN_SIDE, HANDLE_ROOM } from "../consts/stage.const.ts";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { toPaintedRect } from "../textdraw/bounds.helper.ts";



/**
 * @description
 * The cursor each handle shows, which is the one of the way it is dragged
 */
export const HANDLE_CURSORS: Readonly<Record<THandle, string>> = {
  [EHandle.TOP_LEFT]: "nwse-resize",
  [EHandle.TOP]: "ns-resize",
  [EHandle.TOP_RIGHT]: "nesw-resize",
  [EHandle.RIGHT]: "ew-resize",
  [EHandle.BOTTOM_RIGHT]: "nwse-resize",
  [EHandle.BOTTOM]: "ns-resize",
  [EHandle.BOTTOM_LEFT]: "nesw-resize",
  [EHandle.LEFT]: "ew-resize",
};

/**
 * @description
 * Tell the rectangle of the world a frame is drawn around. In the game view it lies around the pixels the game fills
 * for what is framed, so that nothing of it sticks out of its frame.
 *
 * @param rect - The rectangle of what is framed, in world units
 * @param mode - The view the TextDraws are shown in
 * @returns The rectangle, in world units
 */
export function getShownRect(rect: IRect, mode: TViewMode): IRect {
  return mode === EViewMode.GAME ? toPaintedRect(rect) : rect;
}

/**
 * @description
 * Tell the rectangle the handles of a frame stand on: the one the frame is drawn around, or a larger one about the same middle
 * where the handles would lie on one another
 *
 * @param rect - The rectangle the frame is drawn around, on the stage, in CSS pixels
 * @returns The rectangle, with room for the handles on it
 */
function toRoomy(rect: IRect): IRect {
  const width = Math.max(rect.width, HANDLE_ROOM);
  const height = Math.max(rect.height, HANDLE_ROOM);

  return { x: rect.x - (width - rect.width) / 2, y: rect.y - (height - rect.height) / 2, width, height };
}

/**
 * @description
 * Place the handles of a frame on the stage: at the corners and in the middle of the sides of its rectangle.
 * On a side too short to have one between the handles of its corners it is crowded, and not drawn. It is still there to be taken:
 * a line of text is less tall than that at most zooms, and its sides move the edge it wraps at, which no corner does by itself.
 *
 * @param rect - The rectangle the frame is drawn around, on the stage, in CSS pixels
 * @param handles - The handles it has
 * @returns The middle of each handle
 */
export function placeHandles(rect: IRect, handles: ReadonlyArray<THandle>): Array<IPlacedHandle> {
  const { x, y, width, height } = toRoomy(rect);
  const has = (handle: THandle): boolean => handles.includes(handle);

  return handles.map((handle) => {
    const sides = HANDLE_SIDES[handle];
    const isShort = sides.x === 0 ? width < HANDLE_MIN_SIDE : sides.y === 0 && height < HANDLE_MIN_SIDE;

    // Where the corners beside it have no handles, nothing crowds it.
    const corners = sides.x === 0
      ? sides.y < 0 ? [EHandle.TOP_LEFT, EHandle.TOP_RIGHT] : [EHandle.BOTTOM_LEFT, EHandle.BOTTOM_RIGHT]
      : sides.x < 0 ? [EHandle.TOP_LEFT, EHandle.BOTTOM_LEFT] : [EHandle.TOP_RIGHT, EHandle.BOTTOM_RIGHT];

    return { handle, x: x + width * (sides.x + 1) / 2, y: y + height * (sides.y + 1) / 2, crowded: isShort && corners.some(has) };
  });
}

/**
 * @description
 * Tell how far from the middle of a handle a place is along an axis, as a part of how far it may be.
 * A handle reaches as far outside its rectangle as asked, and no further into it than a quarter of the way across,
 * so that a small TextDraw can still be taken by its middle and moved. One that is not drawn reaches no further into it than its line.
 *
 * @param offset - How far the place is from the middle of the handle, toward the end of the axis
 * @param side - The edge the handle is on: -1 for the start, 1 for the end, 0 for neither
 * @param size - How large the rectangle is on the axis
 * @param reach - How far the handle reaches
 * @param crowded - Whether the handle is not drawn
 * @returns The distance, where 1 is as far as the handle reaches
 */
function getDistance(offset: number, side: number, size: number, reach: number, crowded: boolean): number {
  const quarter = Math.min(reach, Math.max(1, size / 4));
  const isInward = offset * side < 0;
  const most = side === 0 ? quarter : !isInward ? reach : crowded ? Math.min(quarter, HANDLE_LINE_REACH) : quarter;

  return Math.abs(offset) / most;
}

/**
 * @description
 * Find the handle a place of the stage is on: of those that reach it, the one it is nearest to
 *
 * @param rect - The rectangle the frame is drawn around, on the stage, in CSS pixels
 * @param handles - The handles it has
 * @param point - The place, in CSS pixels from the corner of the stage
 * @param reach - How far from its middle a handle is grabbed, in CSS pixels
 * @returns The handle, or null when the place is on none
 */
export function findHandleAt(rect: IRect, handles: ReadonlyArray<THandle>, point: IPoint, reach: number): TNullable<THandle> {
  const { width, height } = toRoomy(rect);
  let found: TNullable<THandle> = null;
  let nearest = Infinity;

  for (const { handle, x, y, crowded } of placeHandles(rect, handles)) {
    const sides = HANDLE_SIDES[handle];
    const across = getDistance(point.x - x, sides.x, width, reach, crowded);
    const down = getDistance(point.y - y, sides.y, height, reach, crowded);
    const distance = Math.hypot(across, down);

    if (across <= 1 && down <= 1 && distance < nearest) {
      found = handle;
      nearest = distance;
    }
  }

  return found;
}

/**
 * @description
 * Tell where a frame shows on the stage
 *
 * @param rect - The rectangle of what is framed, in world units
 * @param mode - The view the TextDraws are shown in
 * @param camera - The camera the document is looked at from
 * @returns The rectangle, in CSS pixels from the corner of the stage
 */
export function toStageRect(rect: IRect, mode: TViewMode, camera: ICamera): IRect {
  return worldToScreenRect(camera, getShownRect(rect, mode));
}
