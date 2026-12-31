import type { TNullable } from "@eoussama/core";
import type { ISnapLine, THandle } from "@satd/snap";
import type { IPoint, IRect } from "@satd/viewport";

import type { ISnapping } from "../types/move.type.ts";
import type { IAxisFlags } from "../types/resize.type.ts";
import type { IDragKeys, IToolDrag } from "../types/tool.type.ts";

import { EAxis, EHandle, HANDLE_SIDES, snapMove } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { DRAG_SLOP } from "../consts/stage.const.ts";
import { DRAW_CURSOR } from "../consts/tool.const.ts";
import { EDragKind } from "../enums/drag-kind.enum.ts";
import { dragRect, showLines } from "./edge.helper.ts";



/*
 * What drawing with the pointer is, whatever is drawn: where it begins and the edges it drags catch on what is near, and what it leaves is one step.
 */

/**
 * @description
 * Where a press began to draw, and what it caught on there
 */
export interface ICorner {

  /**
   * @description
   * The place, in world units
   */
  readonly point: IPoint;

  /**
   * @description
   * On which axes it caught on something
   */
  readonly caught: IAxisFlags;

  /**
   * @description
   * The lines it caught on
   */
  readonly lines: ReadonlyArray<ISnapLine>;
}

/**
 * @description
 * What a drag has drawn: the rectangle, and which of its edges caught on something
 */
export interface IDrawing {

  /**
   * @description
   * The rectangle, in world units, the right way around
   */
  readonly rect: IRect;

  /**
   * @description
   * On which axes its left and its top edge caught on something
   */
  readonly near: IAxisFlags;

  /**
   * @description
   * On which axes its right and its bottom edge did
   */
  readonly far: IAxisFlags;

  /**
   * @description
   * The lines the edges that are dragged caught on
   */
  readonly lines: ReadonlyArray<ISnapLine>;
}

/**
 * @description
 * Caught on nothing, on either axis
 */
const FREE: IAxisFlags = { x: false, y: false };

/**
 * @description
 * Have the place a press begins to draw at catch on what is near, as the edges of what is drawn do
 *
 * @param point - Where the pointer pressed, in world units
 * @param snapping - What there is to catch on, or null while it catches on nothing
 * @returns Where the corner lies
 */
export function catchCorner(point: IPoint, snapping: TNullable<ISnapping>): ICorner {
  if (snapping === null) {
    return { point, caught: FREE, lines: [] };
  }

  const { targets, options } = snapping;
  // It has no size to be evenly spaced with anything.
  const { rect, lines } = snapMove({ x: point.x, y: point.y, width: 0, height: 0 }, { candidates: targets.candidates, neighbors: { x: [], y: [] } }, options);
  const isCaught = (axis: keyof IPoint): boolean => (options.grid?.size[axis] ?? 0) > 0 || lines.some(line => line.axis === axis);

  return { point: { x: rect.x, y: rect.y }, caught: { x: isCaught(EAxis.X), y: isCaught(EAxis.Y) }, lines };
}

/**
 * @description
 * Tell which handle a drag takes what it draws by: the corner on the side of where it began that the pointer is on.
 * A text is as high as its lines are, so the pointer has nothing to drag below where it began.
 *
 * @param delta - How far the pointer is from where the drag began
 * @param isText - Whether it is a text that is drawn
 * @returns The handle
 */
function findHandle(delta: IPoint, isText: boolean): THandle {
  if (delta.y < 0) {
    return delta.x < 0 ? EHandle.TOP_LEFT : EHandle.TOP_RIGHT;
  }

  if (isText) {
    return delta.x < 0 ? EHandle.LEFT : EHandle.RIGHT;
  }

  return delta.x < 0 ? EHandle.BOTTOM_LEFT : EHandle.BOTTOM_RIGHT;
}

/**
 * @description
 * Work out the rectangle a drag draws
 *
 * @param from - Where it began
 * @param point - Where the pointer is, in world units
 * @param isText - Whether it is a text that is drawn
 * @param isSquare - Whether it is as wide as it is high on the target screen
 * @param isCentered - Whether it began in the middle of what is drawn
 * @param snapping - What the dragged edges can catch on, or null while they catch on nothing
 * @returns The rectangle, with what its edges caught on
 */
function drawRect(from: ICorner, point: IPoint, isText: boolean, isSquare: boolean, isCentered: boolean, snapping: TNullable<ISnapping>): IDrawing {
  const gone = { x: point.x - from.point.x, y: point.y - from.point.y };
  const side = Math.max(Math.abs(gone.x), Math.abs(gone.y));
  const delta = isSquare ? { x: gone.x < 0 ? -side : side, y: gone.y < 0 ? -side : side } : gone;
  const handle = findHandle(delta, isText);
  const sides = HANDLE_SIDES[handle];
  const { rect, lines } = dragRect({ x: from.point.x, y: from.point.y, width: 0, height: 0 }, handle, delta, isSquare, isCentered, snapping);
  const isOn = (axis: keyof IPoint): boolean => sides[axis] !== 0 && ((snapping?.options.grid?.size[axis] ?? 0) > 0 || lines.some(line => line.axis === axis));
  const moved = { x: isOn(EAxis.X), y: isOn(EAxis.Y) };
  // The edge that is not dragged is where the drag began, and with the middle held it goes as far as the one that is.
  const across = (axis: keyof IPoint): boolean => isCentered ? moved[axis] : from.caught[axis];

  return {
    rect,
    near: { x: sides.x < 0 ? moved.x : across(EAxis.X), y: sides.y < 0 ? moved.y : across(EAxis.Y) },
    far: { x: sides.x > 0 ? moved.x : across(EAxis.X), y: sides.y > 0 ? moved.y : across(EAxis.Y) },
    lines,
  };
}

/**
 * @description
 * What of a drag that draws is up to what is drawn
 */
export interface IDrawnKind {

  /**
   * @description
   * What the step is called
   */
  readonly label: string;

  /**
   * @description
   * Whether it is a text, whose lines say how high it is
   */
  readonly isText: boolean;

  /**
   * @description
   * Whether it is as wide as it is high on the target screen though Shift is not held
   */
  readonly isRound: boolean;

  /**
   * @description
   * What there is to catch on is read with this, or null while there is nothing to
   */
  readonly read: () => TNullable<ISnapping>;

  /**
   * @description
   * Put it into the document as it is drawn now
   *
   * @param from - Where the drag began
   * @param drawing - What is drawn, or null for as long as the pointer is where it went down
   * @param isSquare - Whether it is as wide as it is high on the target screen
   * @returns What is seen of it, in world units, and how large it is in a few words
   */
  readonly put: (from: ICorner, drawing: TNullable<IDrawing>, isSquare: boolean) => IDrawnView;
}

/**
 * @description
 * What a drag says of what it draws
 */
export interface IDrawnView {

  /**
   * @description
   * The rectangle that is seen of it, in world units, or null when nothing is
   */
  readonly rect: TNullable<IRect>;

  /**
   * @description
   * How large it is, in a few words
   */
  readonly readout: string;
}

/**
 * @description
 * Begin to draw something with the pointer. It is one gesture, which becomes one step.
 *
 * - Where the drag begins and the edges it drags catch on what is near, as the settings have it. With Control or Command held they catch on nothing.
 * - With Shift held it is square on the target screen, unless it is a text.
 * - With Alt held the drag began in the middle of what is drawn.
 * - For as long as the pointer is where it went down, it is one of the usual size that shows.
 *
 * @param start - Where the pointer went down, in world units
 * @param drawn - What is drawn
 * @returns The drag
 */
export function createDrawing(start: IPoint, drawn: IDrawnKind): IToolDrag {
  const { isRound, isText, label, put, read } = drawn;
  const free: ICorner = { point: start, caught: FREE, lines: [] };
  const caught = catchCorner(start, read());

  useDocumentStore.getState().beginGesture(label);

  return {
    cursor: () => DRAW_CURSOR,

    move(point: IPoint, keys: IDragKeys): void {
      const from = keys.mod ? free : caught;
      // A text has no height to be as wide as.
      const isSquare = !isText && (isRound || keys.shift);
      const isStill = Math.hypot(point.x - start.x, point.y - start.y) * useViewStore.getState().camera.zoom < DRAG_SLOP;
      const drawing = isStill ? null : drawRect(from, point, isText, isSquare, keys.alt, keys.mod ? null : read());
      const { readout, rect } = put(from, drawing, isSquare);
      // In the middle of what is drawn where it began is no edge, and shows no line.
      const lines = drawing === null ? from.lines : keys.alt ? drawing.lines : [...from.lines, ...drawing.lines];

      useToolStore.getState().show({
        kind: EDragKind.DRAW,
        marquee: null,
        guides: lines.length === 0 || rect === null ? null : { lines: showLines(lines, { x: 0, y: 0 }, rect), gaps: [] },
        readout,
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
