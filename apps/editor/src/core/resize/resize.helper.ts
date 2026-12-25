import type { TNullable } from "@eoussama/core";
import type { ITextDraw, IVector2 } from "@satd/model";
import type { IRect } from "@satd/viewport";

import type { IResizeChange, IResizeContext, IResizeFrame } from "../types/resize.type.ts";

import { BOX_LINE_COUNTS, BOX_PADDING } from "@satd/layout";
import { DEFAULT_TEXTDRAW, EAlignment, isTextFont, toFloat32 } from "@satd/model";
import { HANDLE_SIDES, roundToStep, tidy } from "@satd/snap";
import { DRAG_TOLERANCE, LETTER_SIZE_HAIR, LETTER_SIZE_HAIRS, LETTER_SIZE_MIN, LETTER_SIZE_STEP, RESIZE_MIN } from "../consts/drag.const.ts";
import { EResizeForm } from "../enums/resize-form.enum.ts";
import { hasNothingToRead } from "../textdraw/kind.helper.ts";
import { holdNeat, toNeat } from "../textdraw/neat.helper.ts";
import { getUnitSize } from "../view/units.helper.ts";
import { countLines, measureLetters } from "./letters.helper.ts";



/*
 * From the rectangle a handle was dragged to, to the numbers of a TextDraw that have the game draw that rectangle.
 *
 * A TextDraw has no width and no height. What the game works its rectangle out from is in docs/rendering: a place and a size
 * for a picture, a place, a limit and a number of lines for a box, a place and a letter size for letters. So each axis is read
 * as two edges, the near one, which is the place of the TextDraw or goes with it, and the far one, which the other numbers decide.
 * The edge that is dragged is where the drag has it, up to what the rounding asks for. The other one does not move.
 */

/**
 * @description
 * How many canvas units a line of a box takes down the screen for a letter size of 1 (docs/rendering/box.md)
 */
const LINE_UNITS = 9;

/**
 * @description
 * The two edges of a rectangle on an axis, and which of them a handle moved
 */
interface IEdges {

  /**
   * @description
   * Where the edge at the place of the TextDraw is, in world units
   */
  readonly near: number;

  /**
   * @description
   * Where the edge across from it is, in world units
   */
  readonly far: number;

  /**
   * @description
   * Whether the near edge moved
   */
  readonly movesNear: boolean;

  /**
   * @description
   * Whether the far edge moved
   */
  readonly movesFar: boolean;
}

/**
 * @description
 * How a number a drag gives is brought to one that reads well: to the step of the settings while positions are rounded,
 * and otherwise to the fewest decimals that show no difference
 */
interface IRounding {

  /**
   * @description
   * Round a number
   *
   * @param value - The number, as the drag gives it
   * @returns The number to keep
   */
  readonly round: (value: number) => number;

  /**
   * @description
   * The smallest size it leaves something with
   */
  readonly least: number;

  /**
   * @description
   * How much is added to a number at the least for it to come out as the next one
   */
  readonly step: number;
}

/**
 * @description
 * How the numbers of each axis are rounded
 */
interface IRoundings {

  /**
   * @description
   * How a place and a size across the screen are, in canvas units
   */
  readonly x: IRounding;

  /**
   * @description
   * How a place and a size down the screen are, in canvas units
   */
  readonly y: IRounding;
}

/**
 * @description
 * Make the rounding of a number
 *
 * @param step - The step it is rounded to, or null for the fewest decimals that show no difference
 * @param pixels - How many pixels of the screen one of what the number counts makes
 * @returns The rounding
 */
function toRounding(step: TNullable<number>, pixels: number): IRounding {
  return step === null
    ? { round: value => toNeat(value, DRAG_TOLERANCE / pixels), least: toNeat(RESIZE_MIN / pixels, DRAG_TOLERANCE / pixels), step: DRAG_TOLERANCE * 4 / pixels }
    : { round: value => roundToStep(value, step), least: step, step };
}

/**
 * @description
 * Read the two edges of a rectangle on an axis
 *
 * @param start - Where the rectangle starts on the axis
 * @param size - How large it is there, below zero when its end was dragged past its start
 * @param side - The edge the handle drags: -1 for the start, 1 for the end, 0 for neither
 * @param isWhole - Whether both edges move whichever is dragged, as when the middle stays where it is
 * @param mirrored - Whether the place of the TextDraw is at the end of the rectangle
 * @returns The edges, as the TextDraw has them
 */
function toEdges(start: number, size: number, side: number, isWhole: boolean, mirrored: boolean): IEdges {
  const movesStart = isWhole || side < 0;
  const movesEnd = isWhole || side > 0;

  return mirrored
    ? { near: start + size, far: start, movesNear: movesEnd, movesFar: movesStart }
    : { near: start, far: start + size, movesNear: movesStart, movesFar: movesEnd };
}

/**
 * @description
 * Keep the two edges of letters apart, and the way around they were: dragged through one another they would leave
 * letters turned around, which reads as nothing. The edge that moves stops short of the other.
 *
 * @param edges - The edges, as the drag left them
 * @param mirrored - Whether the near edge is at the end of the rectangle, as it was before the drag
 * @returns The edges, with room between them
 */
function keepApart(edges: IEdges, mirrored: boolean): IEdges {
  const { near, far, movesNear, movesFar } = edges;
  const way = mirrored ? -1 : 1;

  if ((far - near) * way >= RESIZE_MIN) {
    return edges;
  }

  if (movesNear && movesFar) {
    const middle = (near + far) / 2;

    return { ...edges, near: middle - way * RESIZE_MIN / 2, far: middle + way * RESIZE_MIN / 2 };
  }

  return movesNear ? { ...edges, near: far - way * RESIZE_MIN } : { ...edges, far: near + way * RESIZE_MIN };
}

/**
 * @description
 * Work out the place and the size of a picture on an axis from its edges.
 * The one that is dragged is rounded and the other makes up for it, so that the edge across stays where it is.
 * A picture never comes out with no size at all, which would leave nothing to grab.
 *
 * @param edges - The edges, in world units
 * @param place - The place the picture has
 * @param size - The size the picture has
 * @param unit - How many pixels a canvas unit takes on the axis
 * @param rounding - How what is dragged is rounded
 * @returns The place and the size, in canvas units
 */
function solvePicture(edges: IEdges, place: number, size: number, unit: number, rounding: IRounding): readonly [place: number, size: number] {
  const { movesNear, movesFar } = edges;
  const tolerance = DRAG_TOLERANCE / unit;
  const near = edges.near / unit;
  const far = edges.far / unit;
  const least = (Math.sign(far - near) || Math.sign(size) || 1) * rounding.least;

  if (!movesNear && !movesFar) {
    return [place, size];
  }

  if (movesNear && !movesFar) {
    const moved = rounding.round(near);
    const left = toNeat(place + size - moved, tolerance);

    return left === 0 ? [toNeat(place + size - least, tolerance), least] : [moved, left];
  }

  const next = rounding.round(far - near) || least;

  return [movesNear ? holdNeat((near + far - next) / 2, place, tolerance) : place, next];
}

/**
 * @description
 * Work out the numbers that give a text its room across the screen from the edges of the room, and leave its letters alone.
 * The room of text aligned to the left goes from its position to the x of its text size. Centered text has a width around its position,
 * the y of its text size. The box of text aligned to the right ends at its position, and takes the edge a click lands within along.
 *
 * @param textdraw - The text
 * @param edges - The edges of the room, in world units
 * @param unit - How many pixels a canvas unit is wide
 * @param rounding - How what is dragged is rounded
 * @returns The text, with its new room
 */
function solveRoom(textdraw: ITextDraw, edges: IEdges, unit: number, rounding: IRounding): ITextDraw {
  const { alignment, position, textSize } = textdraw;
  const { round } = rounding;
  const { movesNear, movesFar } = edges;
  const tolerance = DRAG_TOLERANCE / unit;
  const near = edges.near / unit;
  const far = edges.far / unit;

  if (!movesNear && !movesFar) {
    return textdraw;
  }

  if (alignment === EAlignment.RIGHT) {
    const x = round(far);
    const isSet = textSize.x !== DEFAULT_TEXTDRAW.textSize.x;

    return { ...textdraw, position: { x, y: position.y }, textSize: isSet ? { x: textSize.x + x - position.x, y: textSize.y } : textSize };
  }

  if (alignment === EAlignment.CENTER) {
    const width = round(far - near);
    const middle = movesNear && movesFar ? (near + far) / 2 : movesNear ? far - width / 2 : near + width / 2;

    return { ...textdraw, position: { x: holdNeat(middle, position.x, tolerance), y: position.y }, textSize: { x: textSize.x, y: width } };
  }

  if (movesNear && movesFar) {
    const width = round(far - near);
    const x = holdNeat((near + far - width) / 2, position.x, tolerance);

    return { ...textdraw, position: { x, y: position.y }, textSize: { x: x + width, y: textSize.y } };
  }

  return {
    ...textdraw,
    position: { x: movesNear ? round(near) : position.x, y: position.y },
    textSize: { x: movesFar ? round(far) : holdNeat(far, textSize.x, tolerance), y: textSize.y },
  };
}

/**
 * @description
 * Tell how wide the room of a text is, as its numbers give it
 *
 * @param textdraw - The text, which is not aligned to the right
 * @param unit - How many pixels a canvas unit is wide
 * @returns The width, in world units, below zero for a text that is turned around
 */
function getRoomWidth(textdraw: ITextDraw, unit: number): number {
  const { alignment, position, textSize } = textdraw;

  return (alignment === EAlignment.CENTER ? textSize.y : textSize.x - position.x) * unit;
}

/**
 * @description
 * Tell how far below its position a text starts and ends, in pixels for each unit of its letter size down.
 * A box starts at the position and is nine units high for each line, and letters start and end where the layout has them.
 *
 * @param textdraw - The text, with the room and the letters it has across the screen
 * @param context - The screen and the widths
 * @returns Where it starts and where it ends, for a letter size of 1 down
 */
function getReach(textdraw: ITextDraw, context: IResizeContext): readonly [start: number, end: number] {
  const { data, screen } = context;
  const tall = textdraw.letterSize.y === 0 ? { ...textdraw, letterSize: { x: textdraw.letterSize.x, y: 1 } } : textdraw;
  const size = tall.letterSize.y;

  if (textdraw.useBox) {
    return [0, LINE_UNITS * getUnitSize(screen).y * (countLines(tall, data, screen) % BOX_LINE_COUNTS)];
  }

  const { rect } = measureLetters(tall, data, screen) ?? { rect: { x: 0, y: 0, width: 0, height: 0 } };
  const ends = [rect.y / size, (rect.y + rect.height) / size] as const;

  return size < 0 ? [ends[1], ends[0]] : ends;
}

/**
 * @description
 * Work out the position and the letter size of a text down the screen from its edges.
 * Where the top is dragged the position goes with it, and the letters make up for what is left down to the bottom.
 * Elsewhere the letters go with the edge, and the position holds what is not dragged.
 *
 * @param textdraw - The text, with the room and the letters it has across the screen
 * @param edges - The edges, in world units
 * @param context - The screen and the widths
 * @param rounding - How the position is rounded when it is dragged
 * @param letters - How the letter size is rounded when an edge it alone decides is dragged
 * @param isFree - Whether the letter size can be anything, as for a box with nothing in it to read
 * @returns The text, as high as asked
 */
function solveHeight(textdraw: ITextDraw, edges: IEdges, context: IResizeContext, rounding: IRounding, letters: IRounding, isFree: boolean = false): ITextDraw {
  const { position, letterSize } = textdraw;
  const { near, far, movesNear, movesFar } = edges;

  if (!movesNear && !movesFar) {
    return textdraw;
  }

  const unit = getUnitSize(context.screen).y;
  const [start, end] = getReach(textdraw, context);
  const reach = end - start;
  const way = letterSize.y < 0 ? -1 : 1;
  const least = (size: number): number => isFree ? size : way * Math.max(LETTER_SIZE_MIN, size * way);

  if (reach === 0) {
    return textdraw;
  }

  if (movesNear && !movesFar) {
    const y = rounding.round((near - start * (far - near) / reach) / unit);
    const size = least(toNeat((far - y * unit) / end, DRAG_TOLERANCE / Math.abs(end)));

    return { ...textdraw, position: { x: position.x, y }, letterSize: { x: letterSize.x, y: size } };
  }

  const size = least(letters.round((far - near) / reach));
  const place = movesNear ? (near + far - (start + end) * size) / 2 : near - start * size;

  return { ...textdraw, position: { x: position.x, y: holdNeat(place / unit, position.y, DRAG_TOLERANCE / unit) }, letterSize: { x: letterSize.x, y: size } };
}

/**
 * @description
 * Find the letter size across the screen that makes the letters of a text as wide as asked.
 * Letters are as wide as their size says. Buttons are not, so a text that has some is measured at two sizes.
 *
 * @param textdraw - The text, with the letter size it has down the screen
 * @param width - How wide its letters are to be, in world units
 * @param context - The screen and the widths
 * @returns The letter size, turned the way the one of the text is
 */
export function findLetterWidth(textdraw: ITextDraw, width: number, context: IResizeContext): number {
  const { data, screen } = context;
  const size = textdraw.letterSize.x === 0 ? 1 : textdraw.letterSize.x;
  const measure = (x: number): ReturnType<typeof measureLetters> => measureLetters({ ...textdraw, letterSize: { x, y: textdraw.letterSize.y } }, data, screen);
  const whole = measure(size);

  if (whole === null || whole.rect.width === 0) {
    return textdraw.letterSize.x;
  }

  const slope = whole.hasButtons ? (whole.rect.width - (measure(size / 2)?.rect.width ?? 0)) * 2 : whole.rect.width;
  const next = slope === 0 ? 1 : 1 + (width - whole.rect.width) / slope;

  return size * Math.max(LETTER_SIZE_MIN / Math.abs(size), next);
}

/**
 * @description
 * Work out the position and the letter size of letters across the screen from their edges.
 * Letters start or end at the position of the text, by the side it is aligned to, or lie around it. Where the edge at the position
 * is dragged the position goes with it, and the letters make up for what is left. Elsewhere the letters go with the edge,
 * and the position holds the edge across.
 *
 * @param textdraw - The text, with the letter size it has down the screen
 * @param edges - The edges, in world units
 * @param context - The screen and the widths
 * @param rounding - How the position is rounded when it is dragged
 * @param letters - How the letter size is rounded when an edge it alone decides is dragged
 * @returns The text, as wide as asked
 */
function solveLetters(textdraw: ITextDraw, edges: IEdges, context: IResizeContext, rounding: IRounding, letters: IRounding): ITextDraw {
  const { data, screen } = context;
  const { position, letterSize, alignment } = textdraw;
  const { near, far, movesNear, movesFar } = edges;
  const unit = getUnitSize(screen).x;
  const extent = measureLetters(textdraw, data, screen);

  if ((!movesNear && !movesFar) || extent === null) {
    return textdraw;
  }

  const isAt = (place: number): boolean => Math.abs(place) < RESIZE_MIN / 2;
  const isPlace = movesNear !== movesFar && isAt(movesNear ? extent.rect.x : extent.rect.x + extent.rect.width);
  const letterTolerance = DRAG_TOLERANCE * Math.abs(letterSize.x === 0 ? 1 : letterSize.x) / Math.max(RESIZE_MIN, extent.rect.width);
  const withSize = (x: number): ITextDraw => ({ ...textdraw, letterSize: { x, y: letterSize.y } });

  // How far from the position the letters start and end once they are as wide as asked. Text aligned to the right ends a little before it:
  // its outline goes into the width of the last letter too.
  const growth = (far - near) / Math.max(RESIZE_MIN, extent.rect.width);
  const [starts, ends] = [extent.rect.x * growth, (extent.rect.x + extent.rect.width) * growth];

  if (isPlace) {
    const x = rounding.round((movesNear ? near - starts : far - ends) / unit);
    const width = Math.max(RESIZE_MIN, movesNear ? far - x * unit - starts : x * unit + ends - near);

    return { ...withSize(toNeat(findLetterWidth(textdraw, width, context), letterTolerance)), position: { x, y: position.y } };
  }

  const sized = withSize(letters.round(findLetterWidth(textdraw, far - near, context)));

  // Text aligned to the right wraps where it reaches the left of the screen, so it has to be measured where it goes:
  // larger letters may have the room there that they do not have where the text was.
  const moved = alignment === EAlignment.RIGHT && movesFar ? { ...sized, position: { x: (far - ends) / unit, y: position.y } } : sized;
  const { rect } = measureLetters(moved, data, screen) ?? extent;
  const place = movesNear && movesFar ? (near + far) / 2 - rect.x - rect.width / 2 : movesNear ? far - rect.x - rect.width : near - rect.x;

  return { ...sized, position: { x: holdNeat(place / unit, position.x, DRAG_TOLERANCE / unit), y: position.y } };
}

/**
 * @description
 * Give a text a room for its lines from the handle on one of its sides, where it had none: the limit its lines wrap at.
 * Centered text gets its room around the place it is at, so that nothing of it moves as it is given one.
 *
 * @param textdraw - The text
 * @param edges - The edges of its letters, in world units
 * @param unit - How many pixels a canvas unit is wide
 * @param rounding - How what is dragged is rounded
 * @returns The text, with a room
 */
function openRoom(textdraw: ITextDraw, edges: IEdges, unit: number, rounding: IRounding): ITextDraw {
  const { alignment, position, textSize } = textdraw;

  if (alignment !== EAlignment.CENTER) {
    return solveRoom(textdraw, edges, unit, rounding);
  }

  const middle = position.x * unit;
  const half = edges.movesFar ? edges.far - middle : middle - edges.near;

  return { ...textdraw, textSize: { x: textSize.x, y: Math.max(rounding.least, rounding.round(half * 2 / unit)) } };
}

/**
 * @description
 * Give a text another room for its lines from the handle on one of its sides, and leave none of its words out of it for a hair.
 * A line can end right at its limit, and its last word would wrap once a number that reads well leaves the room that much smaller.
 * Where the room was made no narrower and there are more lines all the same, it is rounded to the next larger one.
 *
 * @param textdraw - The text
 * @param frame - Its frame
 * @param edges - The edges of the room, in world units
 * @param context - The screen and the widths
 * @param rounding - How what is dragged is rounded
 * @returns The text, with its new room
 */
function solveSide(textdraw: ITextDraw, frame: IResizeFrame, edges: IEdges, context: IResizeContext, rounding: IRounding): ITextDraw {
  const { data, screen } = context;
  const unit = getUnitSize(screen).x;
  const lines = countLines(textdraw, data, screen);
  const isWhole = (text: ITextDraw): boolean => countLines(text, data, screen) <= lines;
  const isOpened = frame.form === EResizeForm.LETTERS;
  const solve = (within: IEdges, by: number): ITextDraw => (isOpened ? openRoom : solveRoom)(textdraw, within, unit, { ...rounding, round: value => rounding.round(value + by * rounding.step / 2) });
  const solved = solve(edges, 0);

  if (isWhole(solved) || Math.abs(edges.far - edges.near) < frame.rect.width - DRAG_TOLERANCE) {
    return solved;
  }

  // Where the position alone is dragged it goes further out, and the limit that is given then stands a hair past the last letter.
  const isPosition = textdraw.alignment === EAlignment.LEFT && !edges.movesFar;
  const limited = isOpened ? { ...edges, far: edges.far + DRAG_TOLERANCE * 2 } : edges;
  const wider = isPosition ? [solve(limited, 0), solve(limited, -1)] : [solve(edges, 1)];

  return wider.find(isWhole) ?? solved;
}

/**
 * @description
 * Scale the letters of a text across the screen as much as something else of it grew: the room they are in,
 * so that its lines break where they did, or their size down.
 * They come out a hair smaller rather than larger: a line that filled its room would wrap otherwise.
 *
 * @param textdraw - The text
 * @param width - How large that was
 * @param next - How large it is now
 * @returns The text, with its letters scaled across the screen
 */
function scaleLetters(textdraw: ITextDraw, width: number, next: number): ITextDraw {
  const { letterSize } = textdraw;

  if (width === 0 || letterSize.x === 0 || !Number.isFinite(next)) {
    return textdraw;
  }

  const tolerance = DRAG_TOLERANCE * Math.abs(letterSize.x) / width;
  const size = letterSize.x * Math.abs(next) / width;

  return { ...textdraw, letterSize: { x: toNeat(size - Math.sign(size) * tolerance, tolerance), y: letterSize.y } };
}

/**
 * @description
 * Take from the letters of a text that were scaled with their room the last decimals that have a line of it wrap which did not:
 * one that filled its room is as wide as the room still, give or take what the numbers were rounded by.
 *
 * @param textdraw - The text, with its room and its letters scaled
 * @param lines - How many lines it had
 * @param context - The screen and the widths
 * @returns The text with as many lines as it had, or as it was given where a hair less does not do that
 */
function keepLines(textdraw: ITextDraw, lines: number, context: IResizeContext): ITextDraw {
  const { x, y } = textdraw.letterSize;

  for (let hairs = 0; hairs <= LETTER_SIZE_HAIRS; hairs++) {
    const kept = hairs === 0 ? textdraw : { ...textdraw, letterSize: { x: tidy(x - Math.sign(x) * hairs * LETTER_SIZE_HAIR), y } };

    if (countLines(kept, context.data, context.screen) <= lines) {
      return kept;
    }
  }

  return textdraw;
}

/**
 * @description
 * Tell how much larger everything becomes when a rectangle is resized with its ratio kept.
 * It is brought to where the number a script would show for it is round: the size of a picture, the room of a text, or its letters.
 *
 * @param textdraw - The TextDraw, as it was before the drag
 * @param frame - Its frame then
 * @param change - The drag
 * @param context - The screen, and the step numbers are rounded to
 * @returns The factor, below zero for a picture dragged through itself
 */
function getFactor(textdraw: ITextDraw, frame: IResizeFrame, change: IResizeChange, context: IResizeContext): number {
  const { rect, form } = frame;
  const isLetters = form === EResizeForm.LETTERS;
  const factor = rect.width > 0 ? change.rect.width / rect.width : rect.height > 0 ? change.rect.height / rect.height : 1;
  const size = form === EResizeForm.PICTURE ? textdraw.textSize.x : isLetters ? textdraw.letterSize.y : rect.width / getUnitSize(context.screen).x;
  const isRounded = context.step !== null && !change.caught.x && !change.caught.y && size !== 0;
  const rounded = isRounded ? roundToStep(size * factor, isLetters ? LETTER_SIZE_STEP : context.step) / size : factor;

  return form === EResizeForm.PICTURE ? (rounded === 0 ? factor : rounded) : Math.max(LETTER_SIZE_MIN, rounded);
}

/**
 * @description
 * Scale the rectangle of a frame, from the edge across from the one that is dragged or from its middle
 *
 * @param rect - The rectangle
 * @param factor - How much larger it becomes
 * @param change - The drag, which says which edges stay
 * @returns The scaled rectangle
 */
function scaleRect(rect: IRect, factor: number, change: IResizeChange): IRect {
  const sides = HANDLE_SIDES[change.handle];
  const width = rect.width * factor;
  const height = rect.height * factor;
  const hold = (side: number): number => change.fromCenter ? 0.5 : (1 - side) / 2;

  return { x: rect.x + (rect.width - width) * hold(sides.x), y: rect.y + (rect.height - height) * hold(sides.y), width, height };
}

/**
 * @description
 * Hold the rectangle letters are dragged to at the left of the screen, a pixel short of it, where they were dragged past it.
 * The one across stays where the drag holds it: the other side, the middle, or whatever keeps the ratio.
 *
 * @param rect - The rectangle of the letters, as it was before the drag
 * @param change - The drag
 * @returns The drag, held at the left of the screen, or the very drag it was when it does not go past that
 */
function holdOnScreen(rect: IRect, change: IResizeChange): IResizeChange {
  const { rect: asked, keepRatio, fromCenter, caught } = change;
  const past = RESIZE_MIN - asked.x;

  if (past <= DRAG_TOLERANCE || rect.x <= RESIZE_MIN || rect.width === 0) {
    return change;
  }

  // How far the left side goes for each pixel the letters grow: all of it from the other side, and half from the middle.
  const share = (rect.x - asked.x) / (asked.width - rect.width);
  const held = keepRatio
    ? scaleRect(rect, 1 + (rect.x - RESIZE_MIN) / (rect.width * share), change)
    : { ...asked, x: RESIZE_MIN, width: asked.width - past * (fromCenter ? 2 : 1) };

  return { ...change, rect: held, caught: { x: true, y: caught.y } };
}

/**
 * @description
 * Resize a sprite or a model preview: its position and its text size
 *
 * @param textdraw - The TextDraw
 * @param x - Its edges across the screen
 * @param y - Its edges down the screen
 * @param unit - How many pixels a canvas unit takes on each axis
 * @param roundings - How what is dragged is rounded
 * @returns The resized TextDraw
 */
function resizePicture(textdraw: ITextDraw, x: IEdges, y: IEdges, unit: IVector2, roundings: IRoundings): ITextDraw {
  const { position, textSize } = textdraw;
  const [left, width] = solvePicture(x, position.x, textSize.x, unit.x, roundings.x);
  const [top, height] = solvePicture(y, position.y, textSize.y, unit.y, roundings.y);

  return { ...textdraw, position: { x: left, y: top }, textSize: { x: width, y: height } };
}

/**
 * @description
 * Resize a box with nothing in it to read. Its edges lie the pixels the game adds away from the numbers that give them,
 * on the same side of them whichever way the box is turned.
 *
 * @param textdraw - The box
 * @param x - Its edges across the screen
 * @param y - Its edges down the screen
 * @param context - The screen and the widths
 * @param roundings - How what is dragged is rounded
 * @param letters - How the letter size is rounded
 * @returns The resized box
 */
function resizeBox(textdraw: ITextDraw, x: IEdges, y: IEdges, context: IResizeContext, roundings: IRoundings, letters: IRounding): ITextDraw {
  const inside = (edges: IEdges): IEdges => ({ ...edges, near: edges.near + BOX_PADDING, far: edges.far - BOX_PADDING });
  const wide = solveRoom(textdraw, inside(x), getUnitSize(context.screen).x, roundings.x);

  return solveHeight(wide, inside(y), context, roundings.y, letters, true);
}

/**
 * @description
 * Resize a text, with its box when it has one: the room its lines have, its letters, or both
 *
 * @param textdraw - The text
 * @param frame - Its frame
 * @param x - Its edges across the screen
 * @param y - Its edges down the screen
 * @param change - The drag
 * @param context - The screen and the widths
 * @param roundings - How a place and a size are rounded
 * @param letters - How the letter size is rounded on each axis
 * @returns The resized text
 */
function resizeText(textdraw: ITextDraw, frame: IResizeFrame, x: IEdges, y: IEdges, change: IResizeChange, context: IResizeContext, roundings: IRoundings, letters: IRoundings): ITextDraw {
  const { form, mirrored, rect } = frame;
  const unit = getUnitSize(context.screen).x;
  const sides = HANDLE_SIDES[change.handle];
  const across = keepApart(x, mirrored.x);
  const down = keepApart(y, mirrored.y);
  const isScaled = change.keepRatio || (sides.x !== 0 && sides.y !== 0);

  if (form === EResizeForm.LETTERS) {
    if (sides.y === 0 && !isScaled) {
      return solveSide(textdraw, frame, across, context, roundings.x);
    }

    const tall = solveHeight(textdraw, down, context, roundings.y, letters.y);

    // Larger letters can have a text aligned to the right wrap, which makes it higher than it was found to be.
    return isScaled ? solveHeight(solveLetters(tall, across, context, roundings.x, letters.x), down, context, roundings.y, letters.y) : tall;
  }

  if (form === EResizeForm.ROOM && !isScaled) {
    return solveHeight(sides.y === 0 ? solveSide(textdraw, frame, across, context, roundings.x) : textdraw, down, context, roundings.y, letters.y);
  }

  const roomy = solveRoom(textdraw, across, unit, roundings.x);

  if (form === EResizeForm.ROOM) {
    const scaled = scaleLetters(roomy, rect.width, getRoomWidth(roomy, unit));

    return solveHeight(keepLines(scaled, countLines(textdraw, context.data, context.screen), context), down, context, roundings.y, letters.y);
  }

  const tall = solveHeight(roomy, down, context, roundings.y, letters.y);

  // The box of a text aligned to the right reaches from the left of the screen, and how wide it is says nothing of its letters.
  // What is kept of them is the ratio of their own two sizes.
  return change.keepRatio && tall.letterSize.y !== textdraw.letterSize.y ? scaleLetters(tall, rect.height, rect.height * tall.letterSize.y / textdraw.letterSize.y) : tall;
}

/**
 * @description
 * Bring the numbers a resize gave to the 32 bits the game holds them in
 *
 * @param previous - The TextDraw, as it was before the drag
 * @param next - The resized TextDraw
 * @returns The resized TextDraw as the game holds it, or the very TextDraw it was when nothing of it changed
 */
export function toHeld(previous: ITextDraw, next: ITextDraw): ITextDraw {
  const fields = ["position", "letterSize", "textSize"] as const;
  const [position, letterSize, textSize] = fields.map(field => ({ x: toFloat32(next[field].x), y: toFloat32(next[field].y) }));
  const held = { ...previous, position, letterSize, textSize } as ITextDraw;

  return fields.every(field => held[field].x === previous[field].x && held[field].y === previous[field].y) ? previous : held;
}

/**
 * @description
 * Check if the rectangle of a frame keeps the ratio of its sides as it is resized, when it is asked to.
 * The box of a text aligned to the right does not: it reaches from the left of the screen to the text, and a few pixels more down
 * would take its other side halfway across. There only the letters keep their ratio.
 *
 * @param frame - The frame
 * @param keepRatio - Whether the ratio is to be kept
 * @returns True if one side of the rectangle follows the other, false otherwise
 */
export function locksRatio(frame: IResizeFrame, keepRatio: boolean): boolean {
  return keepRatio && frame.form !== EResizeForm.REACH;
}

/**
 * @description
 * Resize a TextDraw to the rectangle one of its handles was dragged to, by changing the numbers that make the game draw
 * that rectangle. What a handle changes depends on what the rectangle is made of:
 *
 * - A sprite or a model preview: the position and the text size. Dragged through itself it is mirrored, as the game mirrors it.
 * - A plain box: across, the position and the limit its text size sets, and down, the position and the letter size,
 *   since a box is nine units high for each line at a letter size of 1. The pixels the game adds around it are counted in.
 * - A text in a room, with a box or without: a side changes the room, which is where its lines wrap and its box ends,
 *   and leaves the letters alone. The top and the bottom change the height of the letters. A corner scales the text
 *   with its room, so that its lines break where they did.
 * - The box of a text aligned to the right: its right side is the position, and its height is the letter size. Its left side
 *   is the left of the screen.
 * - Letters alone: a side gives them a room to wrap in, the top and the bottom change their height, and a corner their size.
 *   Those that are aligned to the right stop at the left of the screen, where the game would break them into more lines.
 *
 * With the ratio kept everything grows by one factor: both sides of a picture, both letter sizes and the room of a text.
 * With the middle kept both edges of an axis move. An edge that is not dragged stays where it is.
 * While numbers are rounded, the place or the size that is dragged comes out on the step of the settings and a letter size
 * on a hundredth, so the edge lands near the pointer. An edge that caught on something lands right on it.
 *
 * @param textdraw - The TextDraw, as it was before the drag
 * @param frame - Its frame then
 * @param change - The handle, the rectangle it was dragged to and what was held to
 * @param context - The screen, the widths and the step numbers are rounded to
 * @returns The resized TextDraw, or the very TextDraw it was when nothing of it changes
 */
export function resizeTextDraw(textdraw: ITextDraw, frame: IResizeFrame, change: IResizeChange, context: IResizeContext): ITextDraw {
  const { form, mirrored } = frame;
  const { keepRatio, fromCenter, caught } = change;
  const sides = HANDLE_SIDES[change.handle];
  const unit = getUnitSize(context.screen);
  const isBlank = isTextFont(textdraw.font) && textdraw.useBox && hasNothingToRead(textdraw);

  // Where everything grows by one factor, it is the factor that is rounded, and what follows from it is not rounded again.
  const isScaled = locksRatio(frame, keepRatio) && !isBlank;
  const rect = isScaled ? scaleRect(frame.rect, getFactor(textdraw, frame, change, context), change) : change.rect;
  const step = isScaled ? null : context.step;
  const letterStep = step === null ? null : LETTER_SIZE_STEP;
  const roundings = { x: toRounding(caught.x ? null : step, unit.x), y: toRounding(caught.y ? null : step, unit.y) };
  const letters = {
    x: toRounding(caught.x ? null : letterStep, Math.max(RESIZE_MIN, frame.rect.width) / Math.max(LETTER_SIZE_MIN, Math.abs(textdraw.letterSize.x))),
    y: toRounding(caught.y ? null : letterStep, Math.max(LINE_UNITS * unit.y, frame.rect.height / Math.max(LETTER_SIZE_MIN, Math.abs(textdraw.letterSize.y)))),
  };

  const movesX = sides.x !== 0 || locksRatio(frame, keepRatio);
  const movesY = sides.y !== 0 || locksRatio(frame, keepRatio);
  const x = toEdges(rect.x, rect.width, sides.x, movesX && (fromCenter || sides.x === 0), mirrored.x);
  const y = toEdges(rect.y, rect.height, sides.y, movesY && (fromCenter || sides.y === 0), mirrored.y);

  if (form === EResizeForm.PICTURE) {
    return toHeld(textdraw, resizePicture(textdraw, x, y, unit, roundings));
  }

  const resized = toHeld(textdraw, isBlank
    ? resizeBox(textdraw, x, y, context, roundings, letters.y)
    : resizeText(textdraw, frame, x, y, change, context, roundings, letters));
  const held = form === EResizeForm.LETTERS && textdraw.alignment === EAlignment.RIGHT ? holdOnScreen(frame.rect, change) : change;
  const isWrapped = held !== change && countLines(resized, context.data, context.screen) > countLines(textdraw, context.data, context.screen);

  return isWrapped ? resizeTextDraw(textdraw, frame, held, context) : resized;
}
