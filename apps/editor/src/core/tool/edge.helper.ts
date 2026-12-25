import type { TNullable } from "@eoussama/core";
import type { ISnapLine, ISnapResult, THandle } from "@satd/snap";
import type { IPoint, IRect } from "@satd/viewport";

import type { ISnapping } from "../types/move.type.ts";

import { EAxis, HANDLE_SIDES, resizeRect, snapResize } from "@satd/snap";



/**
 * @description
 * Bring the lines the dragged edges caught on back to where the edges are seen, each long enough to reach along all of the TextDraw
 * as it is now: a text that is given less room breaks into more lines, and is taller than the rectangle that was dragged.
 *
 * @param lines - The lines, where the numbers of the TextDraw have the edges
 * @param reach - How far what is seen is from the edge that is resized
 * @param around - The rectangle the resized TextDraw is seen in
 * @returns The lines to draw
 */
export function showLines(lines: ReadonlyArray<ISnapLine>, reach: IPoint, around: IRect): Array<ISnapLine> {
  return lines.map((line) => {
    const [start, size] = line.axis === EAxis.X ? [around.y, around.height] : [around.x, around.width];

    return { ...line, position: line.position + reach[line.axis], start: Math.min(line.start, start), end: Math.max(line.end, start + size) };
  });
}

/**
 * @description
 * Resize the rectangle of a frame as far as the pointer dragged its handle, and have the dragged edges catch on what is near.
 * Around the middle, it is the half of the rectangle the handle is on that is resized, from the middle on, and the other half
 * is made to match it.
 *
 * @param rect - The rectangle, as it was when the pointer took the handle
 * @param handle - The handle
 * @param delta - How far the pointer went since, in world units
 * @param keepRatio - Whether the rectangle keeps the ratio of its sides
 * @param fromCenter - Whether its middle stays where it is
 * @param snapping - What the edges can catch on, or null while they catch on nothing
 * @returns The rectangle, and the lines it caught on
 */
export function dragRect(rect: IRect, handle: THandle, delta: IPoint, keepRatio: boolean, fromCenter: boolean, snapping: TNullable<ISnapping>): Pick<ISnapResult, "rect" | "lines"> {
  const sides = HANDLE_SIDES[handle];
  const middle = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  const [halvesX, halvesY] = [fromCenter && sides.x !== 0, fromCenter && sides.y !== 0];

  const part = {
    x: halvesX && sides.x > 0 ? middle.x : rect.x,
    y: halvesY && sides.y > 0 ? middle.y : rect.y,
    width: halvesX ? rect.width / 2 : rect.width,
    height: halvesY ? rect.height / 2 : rect.height,
  };

  const resized = resizeRect(part, handle, delta, { keepRatio });
  const { rect: snapped, lines } = snapping === null ? { rect: resized, lines: [] } : snapResize(resized, handle, snapping.targets, { ...snapping.options, keepRatio });

  return {
    rect: {
      x: halvesX ? middle.x - snapped.width : snapped.x,
      y: halvesY ? middle.y - snapped.height : snapped.y,
      width: halvesX ? snapped.width * 2 : snapped.width,
      height: halvesY ? snapped.height * 2 : snapped.height,
    },
    lines,
  };
}
