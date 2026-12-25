import type { TNullable } from "@eoussama/core";
import type { ITextLayout } from "@satd/layout";
import type { ITextDraw } from "@satd/model";
import type { THandle } from "@satd/snap";
import type { IInsets, IRect } from "@satd/viewport";

import type { IScreenLayout } from "../types/layout.type.ts";
import type { IResizeFrame } from "../types/resize.type.ts";

import { BOX_LINE_COUNTS, BOX_PADDING, normalizeRectangle, toSpriteRectangle, toTextPosition } from "@satd/layout";
import { DEFAULT_TEXTDRAW, EAlignment, isTextFont } from "@satd/model";
import { EHandle } from "@satd/snap";
import { EResizeForm } from "../enums/resize-form.enum.ts";
import { toRect } from "../textdraw/bounds.helper.ts";
import { hasNothingToRead } from "../textdraw/kind.helper.ts";
import { isSameSize } from "../view/screen.helper.ts";
import { getUnitSize } from "../view/units.helper.ts";
import { getCopyMargin, layoutLetters, measureLetters } from "./letters.helper.ts";



/**
 * @description
 * Every handle a rectangle has, clockwise from the top left corner
 */
export const EVERY_HANDLE: ReadonlyArray<THandle> = [
  EHandle.TOP_LEFT,
  EHandle.TOP,
  EHandle.TOP_RIGHT,
  EHandle.RIGHT,
  EHandle.BOTTOM_RIGHT,
  EHandle.BOTTOM,
  EHandle.BOTTOM_LEFT,
  EHandle.LEFT,
];

/**
 * @description
 * The handles of a box that always starts at the left of the screen: all but the ones that would drag its left side
 */
const NOT_LEFT: ReadonlyArray<THandle> = [EHandle.TOP, EHandle.TOP_RIGHT, EHandle.RIGHT, EHandle.BOTTOM_RIGHT, EHandle.BOTTOM];

/**
 * @description
 * The handles of letters with nothing to wrap them: all but the ones on the sides, since the game wraps a text aligned to the right
 * at the left of the screen, wherever its text size says
 */
const NOT_SIDES: ReadonlyArray<THandle> = [EHandle.TOP_LEFT, EHandle.TOP, EHandle.TOP_RIGHT, EHandle.BOTTOM_RIGHT, EHandle.BOTTOM, EHandle.BOTTOM_LEFT];

/**
 * @description
 * The handles of a box of no lines, whose height no number of the TextDraw changes
 */
const SIDES: ReadonlyArray<THandle> = [EHandle.RIGHT, EHandle.LEFT];

/**
 * @description
 * The insets of a rectangle that nothing reaches past
 */
const NONE: IInsets = { left: 0, top: 0, right: 0, bottom: 0 };

/**
 * @description
 * Check if a text with no box has a limit of its own that its lines wrap at: one that was set, and that leaves it some room.
 * The one a TextDraw starts with is far beyond any screen, and one behind the start of the text, as scripts leave there
 * when they set none, puts each word on a line whatever it is.
 *
 * @param textdraw - The text
 * @returns True if the text has a room its lines are kept in, false otherwise
 */
export function hasRoom(textdraw: ITextDraw): boolean {
  const { alignment, position, textSize } = textdraw;

  if (alignment === EAlignment.LEFT) {
    return textSize.x !== DEFAULT_TEXTDRAW.textSize.x && textSize.x > position.x;
  }

  return alignment === EAlignment.CENTER && textSize.y !== DEFAULT_TEXTDRAW.textSize.y && textSize.y > 0;
}

/**
 * @description
 * Tell the places across the screen the room of a text goes from and to, as its numbers give them:
 * from its position to the limit its lines wrap at. Text aligned to the right has the room from the left of the screen
 * to its position. The first is right of the second for a text that is turned around.
 *
 * @param textdraw - The text
 * @param width - How many pixels a unit is wide
 * @returns The two places, in world units
 */
export function getRoom(textdraw: ITextDraw, width: number): readonly [near: number, far: number] {
  const { alignment, position, textSize } = textdraw;

  if (alignment === EAlignment.CENTER) {
    return [(position.x - textSize.y / 2) * width, (position.x + textSize.y / 2) * width];
  }

  return alignment === EAlignment.RIGHT ? [0, position.x * width] : [position.x * width, textSize.x * width];
}

/**
 * @description
 * Make the frame of a text that has a box
 *
 * @param textdraw - The text
 * @param text - Its layout, with its box
 * @param box - The rectangle of its box, by its four edges, whichever way the game was handed it
 * @param layout - The layout of the document, which has the screen
 * @returns The frame of the box
 */
function getBoxFrame(textdraw: ITextDraw, text: ITextLayout, box: NonNullable<ITextLayout["box"]>, layout: IScreenLayout): IResizeFrame {
  const { rectangle } = box;
  const unit = getUnitSize(layout.screen);
  const isFlat = text.lines.length % BOX_LINE_COUNTS === 0;
  const isRight = textdraw.alignment === EAlignment.RIGHT;
  const [near, far] = getRoom(textdraw, unit.x);
  const handles = isFlat ? isRight ? [EHandle.RIGHT] : SIDES : isRight ? NOT_LEFT : EVERY_HANDLE;

  if (hasNothingToRead(textdraw)) {
    const mirrored = { x: rectangle.right < rectangle.left, y: rectangle.bottom < rectangle.top };

    return { form: isRight ? EResizeForm.REACH : EResizeForm.BLANK, rect: toRect(rectangle), margin: NONE, mirrored, handles };
  }

  // The pixels the game adds lie outside what the text takes, and inside it on an axis the box is turned around on.
  const [start, end] = [rectangle.top + BOX_PADDING, rectangle.bottom - BOX_PADDING];
  const mirrored = { x: far < near, y: end < start };
  const across = mirrored.x ? -BOX_PADDING : BOX_PADDING;
  const down = mirrored.y ? -BOX_PADDING : BOX_PADDING;

  return {
    form: isRight ? EResizeForm.REACH : EResizeForm.ROOM,
    rect: { x: Math.min(near, far), y: Math.min(start, end), width: Math.abs(far - near), height: Math.abs(end - start) },
    margin: { left: across, top: down, right: across, bottom: down },
    mirrored,
    handles,
  };
}

/**
 * @description
 * Work out the frame of a TextDraw, by the rules getResizeFrame tells
 *
 * @param textdraw - The TextDraw
 * @param layout - The layout of the document on the target screen
 * @returns The frame, or null when there is nothing to resize
 */
function findFrame(textdraw: ITextDraw, layout: IScreenLayout): TNullable<IResizeFrame> {
  const { data, screen } = layout;

  if (!isTextFont(textdraw.font)) {
    const rectangle = toSpriteRectangle(textdraw.position, textdraw.textSize, screen);
    const mirrored = { x: textdraw.textSize.x < 0, y: textdraw.textSize.y < 0 };

    return { form: EResizeForm.PICTURE, rect: toRect(rectangle), margin: NONE, mirrored, handles: EVERY_HANDLE };
  }

  const text = layoutLetters(textdraw, data, screen);

  if (text === null) {
    return null;
  }

  if (text.box !== null) {
    return getBoxFrame(textdraw, text, text.box, layout);
  }

  const extent = measureLetters(textdraw, data, screen);

  if (extent === null) {
    return null;
  }

  const anchor = toTextPosition(textdraw.position, screen);
  const copies = getCopyMargin(textdraw, data, screen);
  const rect = { ...extent.rect, x: anchor.x + extent.rect.x, y: anchor.y + extent.rect.y };
  const mirrored = { x: false, y: textdraw.letterSize.y < 0 };

  if (hasRoom(textdraw)) {
    const [near, far] = getRoom(textdraw, getUnitSize(screen).x);

    return { form: EResizeForm.ROOM, rect: { ...rect, x: near, width: far - near }, margin: copies, mirrored, handles: EVERY_HANDLE };
  }

  return { form: EResizeForm.LETTERS, rect, margin: copies, mirrored, handles: textdraw.alignment === EAlignment.RIGHT ? NOT_SIDES : EVERY_HANDLE };
}

/**
 * @description
 * A frame that was worked out, with what it was worked out from
 */
interface IKnownFrame extends Pick<IScreenLayout, "data" | "screen"> {

  /**
   * @description
   * The frame, or null for a TextDraw that has none
   */
  readonly frame: TNullable<IResizeFrame>;
}

/**
 * @description
 * The frame of each TextDraw that was asked for one, kept for as long as the TextDraw is. It is asked for with every move
 * of the pointer, and every frame that is drawn. A TextDraw that is edited is another one, and is worked out afresh.
 */
const frames = new WeakMap<ITextDraw, IKnownFrame>();

/**
 * @description
 * Tell the rectangle a TextDraw is resized by, and the handles it has, from where the game puts it on the target screen.
 *
 * - A sprite and a model preview are their rectangle, with every handle.
 * - A text with a box is its box. Every handle is there but where the game leaves nothing to change: the left side of a box
 *   aligned to the right is always the left of the screen, and a box of no lines is as high as the pixels the game adds.
 * - A text without a box is its letters with their shadow or outline. When its lines wrap at a limit of its own it is as wide
 *   as the room that leaves its letters, so that the limit is seen and can be dragged. Text aligned to the right has no handle
 *   on its sides: it wraps at the left of the screen, whatever its text size is.
 *
 * A TextDraw the game draws nothing of has no frame.
 *
 * @param textdraw - The TextDraw
 * @param layout - The layout of the document on the target screen
 * @returns The frame, or null when there is nothing to resize
 */
export function getResizeFrame(textdraw: ITextDraw, layout: IScreenLayout): TNullable<IResizeFrame> {
  const { data, screen } = layout;
  const known = frames.get(textdraw);

  if (known !== undefined && known.data === data && isSameSize(known.screen, screen)) {
    return known.frame;
  }

  const frame = findFrame(textdraw, layout);

  frames.set(textdraw, { data, screen, frame });

  return frame;
}

/**
 * @description
 * Tell the rectangle a frame is drawn at, with its handles on its edges: what is resized, and what the game draws around it
 *
 * @param frame - The frame
 * @returns The rectangle, in world units
 */
export function getFrameRect(frame: IResizeFrame): IRect {
  const { rect, margin } = frame;
  const { left, top, right, bottom } = normalizeRectangle({
    left: rect.x - margin.left,
    top: rect.y - margin.top,
    right: rect.x + rect.width + margin.right,
    bottom: rect.y + rect.height + margin.bottom,
  });

  return { x: left, y: top, width: right - left, height: bottom - top };
}
