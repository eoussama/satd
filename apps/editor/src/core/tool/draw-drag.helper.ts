import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";
import type { ISnapLine, THandle } from "@satd/snap";
import type { IPoint, IRect } from "@satd/viewport";

import type { TTextDrawKind } from "../enums/textdraw-kind.enum.ts";
import type { ISnapping } from "../types/move.type.ts";
import type { IAxisFlags } from "../types/resize.type.ts";
import type { IDragKeys, IToolDrag } from "../types/tool.type.ts";

import { CANVAS_HEIGHT, CANVAS_WIDTH, isTextFont } from "@satd/model";
import { EAxis, EHandle, HANDLE_SIDES, roundToStep, snapMove } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { KINDS } from "../consts/kind.const.ts";
import { DRAG_SLOP } from "../consts/stage.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { forgetTraces } from "../document/trace.helper.ts";
import { EDragKind } from "../enums/drag-kind.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { readEntered } from "../group/entered.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { putTextDraw, stretchTextDraw } from "../resize/draw.helper.ts";
import { getFrameRect, getResizeFrame } from "../resize/frame.helper.ts";
import { createNewTextDraw } from "../textdraw/textdraw.helper.ts";
import { getUnitSize } from "../view/units.helper.ts";
import { dragRect, showLines } from "./edge.helper.ts";
import { dressPicked } from "./picked.helper.ts";
import { describeDrawn } from "./readout.helper.ts";
import { createSnapping, readStep } from "./subject.helper.ts";



/**
 * @description
 * Where a press began to draw, and what it caught on there
 */
interface ICorner {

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
interface IDrawing {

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
 * The cursor of the stage while a tool is taken up that draws, as CSS names it
 */
export const DRAW_CURSOR = "crosshair";

/**
 * @description
 * Caught on nothing, on either axis
 */
const FREE: IAxisFlags = { x: false, y: false };

/**
 * @description
 * Caught on something on both axes, or held where it is as if it were: no number is rounded for the sake of reading well
 */
const HELD: IAxisFlags = { x: true, y: true };

/**
 * @description
 * How wide a text has to be drawn for its lines to wrap there, as a part of how high its letters are.
 * In less than that not one letter has room, and each word would be put on a line of its own.
 */
const ROOM_SHARE = 0.5;

/**
 * @description
 * Make the TextDraw a tool draws, as one of its kind starts, with what was picked last for it, in the middle of the canvas until it is known where it goes
 *
 * @param kind - The kind
 * @returns The TextDraw, which the document does not hold yet
 */
function createDrawn(kind: TTextDrawKind): ITextDraw {
  const { scope } = useSettingsStore.getState().settings.editor;
  const { history } = useDocumentStore.getState();

  return dressPicked(kind)(createNewTextDraw(history.present.state, readScreenLayout(), kind, { x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 }, scope));
}

/**
 * @description
 * Tell what the step is called that draws a TextDraw of a kind
 *
 * @param kind - The kind
 * @returns The name of the step
 */
function toLabel(kind: TTextDrawKind): string {
  return `Add ${KINDS[kind].title.toLowerCase()}`;
}

/**
 * @description
 * Have the place a press begins to draw at catch on what is near, as the edges of what is drawn do
 *
 * @param point - Where the pointer pressed, in world units
 * @param snapping - What there is to catch on, or null while it catches on nothing
 * @returns Where the corner lies
 */
function catchCorner(point: IPoint, snapping: TNullable<ISnapping>): ICorner {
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
 * @param kind - The kind that is drawn
 * @returns The handle
 */
function findHandle(delta: IPoint, kind: TTextDrawKind): THandle {
  if (delta.y < 0) {
    return delta.x < 0 ? EHandle.TOP_LEFT : EHandle.TOP_RIGHT;
  }

  if (kind === ETextDrawKind.TEXT) {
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
 * @param kind - The kind that is drawn
 * @param keys - The keys that are held
 * @param snapping - What the dragged edges can catch on, or null while they catch on nothing
 * @returns The rectangle, with what its edges caught on
 */
function drawRect(from: ICorner, point: IPoint, kind: TTextDrawKind, keys: IDragKeys, snapping: TNullable<ISnapping>): IDrawing {
  // A text has no height to be as wide as.
  const isSquare = keys.shift && kind !== ETextDrawKind.TEXT;
  const gone = { x: point.x - from.point.x, y: point.y - from.point.y };
  const side = Math.max(Math.abs(gone.x), Math.abs(gone.y));
  const delta = isSquare ? { x: gone.x < 0 ? -side : side, y: gone.y < 0 ? -side : side } : gone;
  const handle = findHandle(delta, kind);
  const sides = HANDLE_SIDES[handle];
  const { rect, lines } = dragRect({ x: from.point.x, y: from.point.y, width: 0, height: 0 }, handle, delta, isSquare, keys.alt, snapping);
  const isOn = (axis: keyof IPoint): boolean => sides[axis] !== 0 && ((snapping?.options.grid?.size[axis] ?? 0) > 0 || lines.some(line => line.axis === axis));
  const moved = { x: isOn(EAxis.X), y: isOn(EAxis.Y) };
  // The edge that is not dragged is where the drag began, and with the middle held it goes as far as the one that is.
  const across = (axis: keyof IPoint): boolean => keys.alt ? moved[axis] : from.caught[axis];

  return {
    rect,
    near: { x: sides.x < 0 ? moved.x : across(EAxis.X), y: sides.y < 0 ? moved.y : across(EAxis.Y) },
    far: { x: sides.x > 0 ? moved.x : across(EAxis.X), y: sides.y > 0 ? moved.y : across(EAxis.Y) },
    lines,
  };
}

/**
 * @description
 * Make what a drag has drawn: the TextDraw of the rectangle, with numbers that read well where its edges caught on nothing.
 * A square is as wide as it is high on the target screen, where a unit is not. Its width is what is rounded, and its height follows.
 * One that caught on something is as large as that has it, and its place reads well on the axis it caught on nothing.
 *
 * @param created - The TextDraw, as one of its kind starts
 * @param drawing - The rectangle, with what its edges caught on
 * @param isSquare - Whether a square is drawn
 * @returns The TextDraw, where it is drawn and as large
 */
function fitDrawing(created: ITextDraw, drawing: IDrawing, isSquare: boolean): ITextDraw {
  const { rect, near, far } = drawing;
  const layout = readScreenLayout();
  const step = readStep();
  const isHeld = [near, far].some(caught => caught.x || caught.y);
  const put = putTextDraw(created, rect, isSquare ? { x: near.x || far.x, y: near.y || far.y } : near, layout, step);
  const frame = getResizeFrame(put, layout);

  if (frame === null || (isTextFont(put.font) && !put.useBox && rect.width < frame.rect.height * ROOM_SHARE)) {
    return put;
  }

  if (isSquare) {
    const unit = getUnitSize(layout.screen).x;
    const side = step === null || isHeld ? rect.width : roundToStep(rect.width / unit, step) * unit;
    const { x, y } = getFrameRect(frame);

    return stretchTextDraw(put, { x: x + side, y: y + side }, HELD, layout, step);
  }

  return stretchTextDraw(put, { x: rect.x + rect.width, y: rect.y + rect.height }, far, layout, step);
}

/**
 * @description
 * Begin to draw a new TextDraw with the pointer. It is one gesture, which becomes one step, and the TextDraw is what is selected.
 * It goes into the group that was gone into as the drag begins, over what is in there.
 * What is seen of it fills the rectangle from where the pointer went down to where it is: a box with the pixels the game adds around it,
 * and a text with its lines as wide as that and its letters as large as they start.
 *
 * - Where the drag begins and the edges it drags catch on what is near, as the settings have it. With Control or Command held they catch on nothing.
 * - With Shift held a box, a sprite and a model preview are square on the target screen, which is how a model and most textures are not stretched.
 * - With Alt held the drag began in the middle of what is drawn.
 * - For as long as the pointer is where it went down, it is one of the usual size that shows.
 *
 * @param start - Where the pointer went down, in world units
 * @param kind - The kind of TextDraw to draw
 * @returns The drag
 */
export function createDrawDrag(start: IPoint, kind: TTextDrawKind): IToolDrag {
  const created = createDrawn(kind);
  const read = createSnapping(new Set([created.id]));
  const free: ICorner = { point: start, caught: FREE, lines: [] };
  const caught = catchCorner(start, read());
  const group = readEntered();

  forgetTraces([created.id]);
  useDocumentStore.getState().beginGesture(toLabel(kind));

  return {
    cursor: () => DRAW_CURSOR,

    move(point: IPoint, keys: IDragKeys): void {
      const from = keys.mod ? free : caught;
      const isStill = Math.hypot(point.x - start.x, point.y - start.y) * useViewStore.getState().camera.zoom < DRAG_SLOP;
      const drawing = isStill ? null : drawRect(from, point, kind, keys, keys.mod ? null : read());
      const drawn = drawing === null
        ? putTextDraw(created, from.point, from.caught, readScreenLayout(), readStep())
        : fitDrawing(created, drawing, keys.shift && kind !== ETextDrawKind.TEXT);

      useDocumentStore.getState().updateGesture(document => addTextDraw(document, drawn, group), [drawn.id]);

      const frame = getResizeFrame(drawn, readScreenLayout());
      // In the middle of what is drawn where it began is no edge, and shows no line.
      const lines = drawing === null ? from.lines : keys.alt ? drawing.lines : [...from.lines, ...drawing.lines];

      useToolStore.getState().show({
        kind: EDragKind.DRAW,
        marquee: null,
        guides: lines.length === 0 || frame === null ? null : { lines: showLines(lines, { x: 0, y: 0 }, getFrameRect(frame)), gaps: [] },
        readout: describeDrawn(drawn, readScreenLayout()),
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

/**
 * @description
 * Put a new TextDraw of the usual size where the pointer clicked, as one step, and select it: the corner a drag would have begun with.
 * It goes into the group that was gone into.
 *
 * @param point - Where it clicked, in world units
 * @param kind - The kind of TextDraw
 * @param isFree - Whether it catches on nothing, as it does with Control or Command held
 */
export function placeTextDraw(point: IPoint, kind: TTextDrawKind, isFree: boolean): void {
  const created = createDrawn(kind);
  const from = catchCorner(point, isFree ? null : createSnapping(new Set())());
  const placed = putTextDraw(created, from.point, from.caught, readScreenLayout(), readStep());
  const group = readEntered();

  forgetTraces([placed.id]);
  useDocumentStore.getState().change(toLabel(kind), document => addTextDraw(document, placed, group), null, [placed.id]);
}
