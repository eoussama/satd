import type { TNullable } from "@eoussama/core";
import type { IGrid, ISnapCandidate, ISnapLine, ISnapResult, ISnapTargets, THandle } from "@satd/snap";
import type { IPoint, IRect } from "@satd/viewport";

import type { ISnapping } from "../types/move.type.ts";
import type { IResizeFrame } from "../types/resize.type.ts";
import type { IDragKeys, IToolDrag } from "../types/tool.type.ts";

import { EAxis, HANDLE_SIDES, resizeRect, snapResize } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { EDragKind } from "../enums/drag-kind.enum.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { editTextDraws } from "../properties/edit.helper.ts";
import { getFrameRect, getResizeFrame } from "../resize/frame.helper.ts";
import { locksRatio, resizeTextDraw } from "../resize/resize.helper.ts";
import { HANDLE_CURSORS } from "../stage/handle.helper.ts";
import { describeResize } from "./readout.helper.ts";
import { createSnapping, readResizable, readStep } from "./subject.helper.ts";



/**
 * @description
 * How far the edge a handle drags is from what is seen of it, on each axis: what the game draws around the rectangle
 * that is resized, counted toward the end of the axis
 *
 * @param frame - The frame of the TextDraw
 * @param handle - The handle
 * @returns The distances, in world units
 */
function getReach(frame: IResizeFrame, handle: THandle): IPoint {
  const sides = HANDLE_SIDES[handle];
  const { left, top, right, bottom } = frame.margin;

  return {
    x: sides.x < 0 ? -left : sides.x > 0 ? right : 0,
    y: sides.y < 0 ? -top : sides.y > 0 ? bottom : 0,
  };
}

/**
 * @description
 * Bring what a drag can catch on from where the edge is seen to where the numbers of the TextDraw have it.
 * What catches on a line is what is seen: the edge of a box, with the pixels the game adds.
 *
 * @param snapping - What there is to catch on
 * @param reach - How far what is seen is from the edge that is resized
 * @returns The same, for the edge that is resized
 */
function toInner(snapping: ISnapping, reach: IPoint): ISnapping {
  const { targets, options } = snapping;
  const shift = (candidates: ReadonlyArray<ISnapCandidate>, by: number): Array<ISnapCandidate> => candidates.map(candidate => ({ ...candidate, position: candidate.position - by }));
  const inner: ISnapTargets = { candidates: { x: shift(targets.candidates.x, reach.x), y: shift(targets.candidates.y, reach.y) }, neighbors: targets.neighbors };
  const { grid } = options;
  const lines: IGrid | undefined = grid === undefined ? undefined : { size: grid.size, origin: { x: grid.origin.x - reach.x, y: grid.origin.y - reach.y } };

  return { targets: inner, options: { ...options, grid: lines } };
}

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
function toShown(lines: ReadonlyArray<ISnapLine>, reach: IPoint, around: IRect): Array<ISnapLine> {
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
function drag(rect: IRect, handle: THandle, delta: IPoint, keepRatio: boolean, fromCenter: boolean, snapping: TNullable<ISnapping>): Pick<ISnapResult, "rect" | "lines"> {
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

/**
 * @description
 * Begin to resize the selected TextDraw by one of its handles. It is one gesture, which becomes one step.
 * What the handle changes of the TextDraw is what makes the game draw the rectangle that is dragged.
 *
 * - The dragged edges catch on what is near, as the settings have it. With Control or Command held they catch on nothing.
 * - With Shift held a picture keeps its shape, and a text the ratio of its letters, with its room growing along.
 * - With Alt held the middle stays where it is, and both edges move.
 *
 * @param start - Where the pointer took the handle, in world units
 * @param handle - The handle
 * @returns The drag, or null when nothing has handles
 */
export function createResizeDrag(start: IPoint, handle: THandle): TNullable<IToolDrag> {
  const textdraw = readResizable();
  const frame = textdraw === null ? null : getResizeFrame(textdraw, readScreenLayout());

  if (textdraw === null || frame === null) {
    return null;
  }

  const { id } = textdraw;
  const reach = getReach(frame, handle);
  const sides = HANDLE_SIDES[handle];
  const read = createSnapping(new Set([id]));

  useDocumentStore.getState().beginGesture("Resize");

  return {
    cursor: () => HANDLE_CURSORS[handle],

    move(point: IPoint, keys: IDragKeys): void {
      const { data, screen } = readScreenLayout();
      const delta = { x: point.x - start.x, y: point.y - start.y };

      // Back where the pointer took the handle nothing is changed, whether the numbers there are round or not.
      const isBack = delta.x === 0 && delta.y === 0;
      const outer = keys.mod || isBack ? null : read();
      const snapping = outer === null ? null : toInner(outer, reach);
      const { rect, lines } = drag(frame.rect, handle, delta, locksRatio(frame, keys.shift), keys.alt, snapping);
      const isOn = (axis: keyof IPoint): boolean => sides[axis] !== 0 && ((snapping?.options.grid?.size[axis] ?? 0) > 0 || lines.some(line => line.axis === axis));
      const change = { handle, rect, keepRatio: keys.shift, fromCenter: keys.alt, caught: { x: isOn(EAxis.X), y: isOn(EAxis.Y) } };
      const resized = isBack ? textdraw : resizeTextDraw(textdraw, frame, change, { data, screen, step: readStep() });

      useDocumentStore.getState().updateGesture(document => editTextDraws(document, [id], () => resized));

      const shown = toShown(lines, reach, getFrameRect(getResizeFrame(resized, readScreenLayout()) ?? frame));

      useToolStore.getState().show({
        kind: EDragKind.RESIZE,
        marquee: null,
        guides: shown.length === 0 ? null : { lines: shown, gaps: [] },
        readout: describeResize(textdraw, resized),
      });
    },

    end(): void {
      useDocumentStore.getState().commitGesture();
      useToolStore.getState().show(null);
    },

    cancel(): void {
      useDocumentStore.getState().cancelGesture();
      useToolStore.getState().show(null);
    },
  };
}
