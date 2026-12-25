import type { TNullable } from "@eoussama/core";
import type { ITextLayout } from "@satd/layout";
import type { ITextDraw } from "@satd/model";
import type { TAxis } from "@satd/snap";
import type { IInsets, IPoint, IRect } from "@satd/viewport";

import type { TResizeForm } from "../enums/resize-form.enum.ts";
import type { IScreenLayout } from "../types/layout.type.ts";
import type { IResizeChange, IResizeContext } from "../types/resize.type.ts";
import type { IAxisScale, IScale, IScaled, IScaledSpan } from "../types/scale.type.ts";

import { BOX_LINE_COUNTS, BOX_PADDING, getAdvance, toFontState, toTextPosition } from "@satd/layout";
import { DEFAULT_TEXTDRAW, EAlignment, isTextFont } from "@satd/model";
import { EAxis, HANDLE_SIDES, roundToStep, tidy } from "@satd/snap";
import { DRAG_TOLERANCE, LETTER_SIZE_HAIR, LETTER_SIZE_MIN, RESIZE_MIN } from "../consts/drag.const.ts";
import { EResizeForm } from "../enums/resize-form.enum.ts";
import { hasNothingToRead } from "../textdraw/kind.helper.ts";
import { holdNeat, toNeat } from "../textdraw/neat.helper.ts";
import { getUnitSize } from "../view/units.helper.ts";
import { getResizeFrame, getRoom, hasRoom } from "./frame.helper.ts";
import { getCopyMargin, layoutLetters, measureLetters } from "./letters.helper.ts";
import { findLetterWidth, toHeld } from "./resize.helper.ts";



/*
 * Several TextDraws scaled together, as if they were one picture that is made larger or smaller.
 *
 * What is seen of each has its edges scaled about one place, so that the frame around them all is what the pointer has it.
 * From where the edges are to be, the numbers of each follow: a place and a size for a picture, a place, a limit and a letter size
 * for a box, a place and a letter size for letters. Letters grow with whatever they are in, on each axis by itself.
 *
 * What the game cannot scale, and what is done about it:
 *
 * - The 4 pixels it adds around a box stay 4 pixels, and an outline or a shadow, which is a whole number, stays what it is.
 *   They are taken off the edges before the numbers are worked out, and so the edges that are seen are where they are to be.
 *   A box cannot come out thinner than those pixels around a letter, and stops there.
 * - Lines break where they did, since the letters and their room grow by as much. Where rounding alone would break a line,
 *   the letters are made a hair smaller.
 * - The box of a text aligned to the right starts at the left of the screen, wherever its text is. Its right side follows,
 *   and its left one cannot. Its letters never grow by more than its room does, since they would break into more lines.
 * - Letters aligned to the right with no box wrap where they reach the left of the screen. They stop growing there,
 *   and those that wrapped there already have another room once they are elsewhere, and may break into other lines.
 * - A button is as wide as the letters are high. The letters beside it make up for it, unless only their height is scaled.
 * - A box of no lines is as high as the pixels around it, whatever its letters are. Its place follows, and its height cannot.
 * - A picture is not turned around, and neither is anything else: letters cannot be.
 */

/**
 * @description
 * The byte of a space
 */
const SPACE_BYTE = 32;

/**
 * @description
 * How many of its last decimal the letter size of a text gives up, in turn, for the lines of the text to break where they did
 */
const HAIRS: ReadonlyArray<number> = [0, 1, 2, 3, 5, 8, 13, 21];

/**
 * @description
 * A TextDraw with nothing the game draws around its edges
 */
const NONE: IInsets = { left: 0, top: 0, right: 0, bottom: 0 };

/**
 * @description
 * Make the edges of a TextDraw on an axis
 *
 * @param near - Where the edge at its position is
 * @param far - Where the edge across is
 * @param before - How far what is seen reaches past the first, away from the other
 * @param after - How far it reaches past the second
 * @returns The edges
 */
function toSpan(near: number, far: number, before: number, after: number): IScaledSpan {
  return { near, far, nearMargin: 0 - before, farMargin: after };
}

/**
 * @description
 * Tell how wide the widest line of a text aligned to the right is as the game measures it. The game gives such a line the width
 * of a space back before it draws it, also where it counted none (docs/rendering/layout.md), so that is put back on.
 *
 * @param textdraw - The text
 * @param text - Its layout, or null when the client creates nothing for it
 * @param layout - The layout of the document on the target screen
 * @returns The width, in pixels, and 0 for a text with no lines
 */
function getWidest(textdraw: ITextDraw, text: TNullable<ITextLayout>, layout: IScreenLayout): number {
  const state = toFontState(textdraw, layout.data, layout.screen);

  return state === null || text === null ? 0 : Math.max(0, ...text.lines.map(line => line.width)) + Math.max(0, getAdvance(state, SPACE_BYTE));
}

/**
 * @description
 * Read a TextDraw before it is scaled with others: its edges, by the numbers that give them, and what the game draws around those.
 * One the game draws nothing of is a point.
 *
 * @param textdraw - The TextDraw
 * @param layout - The layout of the document on the target screen
 * @returns The TextDraw, ready to be scaled
 */
export function readScaled(textdraw: ITextDraw, layout: IScreenLayout): IScaled {
  const { data, screen } = layout;
  const { position, textSize } = textdraw;
  const unit = getUnitSize(screen);

  if (!isTextFont(textdraw.font)) {
    return {
      textdraw,
      form: EResizeForm.PICTURE,
      x: toSpan(position.x * unit.x, (position.x + textSize.x) * unit.x, 0, 0),
      y: toSpan(position.y * unit.y, (position.y + textSize.y) * unit.y, 0, 0),
      lines: [],
      widest: 0,
      hasButtons: false,
    };
  }

  const text = layoutLetters(textdraw, data, screen);
  const lines = toBreaks(text);

  if (text !== null && text.box !== null) {
    const [near, far] = getRoom(textdraw, unit.x);
    const top = position.y * unit.y;
    const { rectangle } = text.box;

    return {
      textdraw,
      form: getResizeFrame(textdraw, layout)?.form ?? EResizeForm.ROOM,
      x: toSpan(near, far, BOX_PADDING, BOX_PADDING),
      y: toSpan(top, top + rectangle.bottom - rectangle.top - BOX_PADDING * 2, BOX_PADDING, BOX_PADDING),
      lines,
      widest: 0,
      hasButtons: false,
    };
  }

  const extent = text === null ? null : measureLetters(textdraw, data, screen);
  const rect: IRect = extent?.rect ?? { x: 0, y: 0, width: 0, height: 0 };
  const margin = extent === null ? NONE : getCopyMargin(textdraw, data, screen);
  const anchor = toTextPosition(position, screen);

  return {
    textdraw,
    form: EResizeForm.LETTERS,
    x: toSpan(anchor.x + rect.x, anchor.x + rect.x + rect.width, margin.left, margin.right),
    y: toSpan(anchor.y + rect.y, anchor.y + rect.y + rect.height, margin.top, margin.bottom),
    lines,
    widest: textdraw.alignment === EAlignment.RIGHT ? getWidest(textdraw, text, layout) : 0,
    hasButtons: extent?.hasButtons ?? false,
  };
}

/**
 * @description
 * Tell how far what is seen at an edge of a group is from the number that gives it: the pixels around a box, the outline of letters.
 * It is told by the TextDraw that reaches the furthest that way.
 *
 * @param group - The TextDraws that are scaled together
 * @param axis - The axis the edge is on
 * @param side - The edge: -1 for the start of the axis, 1 for its end
 * @returns The distance, toward the end of the axis, in world units
 */
export function getGroupMargin(group: ReadonlyArray<IScaled>, axis: TAxis, side: number): number {
  let furthest = -Infinity;
  let margin = 0;

  for (const { near, far, nearMargin, farMargin } of group.map(scaled => scaled[axis])) {
    for (const [edge, reach] of [[near, nearMargin], [far, farMargin]] as const) {
      if ((edge + reach) * side > furthest) {
        furthest = (edge + reach) * side;
        margin = reach;
      }
    }
  }

  return margin;
}

/**
 * @description
 * Bring the rectangle around several TextDraws to one they can be scaled to, from the one a handle was dragged to.
 *
 * - The edge that is dragged comes out where the number behind it is on the step of the settings, unless it caught on something.
 *   What lies between the edges is scaled along, and its numbers come out as they do.
 * - It is never turned around: dragged past the edge across, it stops a pixel short of it.
 * - On an axis the drag does nothing on, it stays what it was, on a round place or not.
 *
 * @param from - The rectangle, as it was before the drag
 * @param change - The drag, with the rectangle it leaves
 * @param margin - How far what is seen of the dragged edges is from the numbers that give them, in world units
 * @param context - The screen, and the step numbers are rounded to
 * @returns The rectangle, the right way around
 */
export function settleGroup(from: IRect, change: IResizeChange, margin: IPoint, context: IResizeContext): IRect {
  const { handle, rect, keepRatio, fromCenter, caught } = change;
  const { step } = context;
  const sides = HANDLE_SIDES[handle];
  const unit = getUnitSize(context.screen);
  const sizes = { x: from.width, y: from.height };
  const asked = { x: rect.width, y: rect.height };
  const hold = (axis: TAxis): number => fromCenter ? 0.5 : (1 - sides[axis]) / 2;

  /**
   * @description
   * Tell how many times larger the rectangle becomes on an axis, with the dragged edge brought to the step
   *
   * @param axis - The axis
   * @returns The factor
   */
  const getFactor = (axis: TAxis): number => {
    const factor = sizes[axis] === 0 ? 1 : asked[axis] / sizes[axis];

    if (factor === 1 || step === null || sides[axis] === 0 || caught.x || caught.y) {
      return factor;
    }

    const still = from[axis] + sizes[axis] * hold(axis);
    const edge = from[axis] + sizes[axis] * (1 + sides[axis]) / 2;
    const place = roundToStep((still + (edge - still) * factor - margin[axis]) / unit[axis], step) * unit[axis] + margin[axis];

    return (place - still) / (edge - still);
  };

  const least = (axis: TAxis): number => sizes[axis] === 0 ? 0 : Math.min(1, RESIZE_MIN / sizes[axis]);
  const shared = keepRatio ? Math.max(least(EAxis.X), least(EAxis.Y), getFactor(sides.x === 0 || sizes.x === 0 ? EAxis.Y : EAxis.X)) : null;
  const [width, height] = [EAxis.X, EAxis.Y].map(axis => sizes[axis] * (shared ?? Math.max(least(axis), getFactor(axis)))) as [number, number];

  return { x: from.x + (from.width - width) * hold(EAxis.X), y: from.y + (from.height - height) * hold(EAxis.Y), width, height };
}

/**
 * @description
 * Tell how places are scaled for a rectangle to become another. An axis it is the same on is not scaled.
 *
 * @param from - The rectangle, as it was
 * @param to - What it becomes, the right way around
 * @returns The scale
 */
export function toScale(from: IRect, to: IRect): IScale {
  const isSame = (first: number, second: number): boolean => Math.abs(first - second) < DRAG_TOLERANCE / 10;

  return {
    x: isSame(from.x, to.x) && isSame(from.width, to.width) ? null : { from: from.x, to: to.x, factor: from.width > 0 ? to.width / from.width : 1 },
    y: isSame(from.y, to.y) && isSame(from.height, to.height) ? null : { from: from.y, to: to.y, factor: from.height > 0 ? to.height / from.height : 1 },
  };
}

/**
 * @description
 * Tell where an edge goes: what is seen of it is scaled, and what the game draws around it is not
 *
 * @param scale - The scale of the axis
 * @param edge - Where the edge is, as the numbers of the TextDraw give it
 * @param margin - How far what is seen of it is from there
 * @returns Where the numbers are to give it, in world units
 */
function carry(scale: IAxisScale, edge: number, margin: number): number {
  return scale.to + (edge + margin - scale.from) * scale.factor - margin;
}

/**
 * @description
 * Scale the edges of a TextDraw on an axis, and keep them apart: what the game draws around them can leave less than nothing between them.
 *
 * @param scale - The scale of the axis
 * @param span - The edges
 * @param least - The least there is to be left between them, or null when they may be through one another
 * @returns Where the numbers are to give the two edges
 */
function carrySpan(scale: IAxisScale, span: IScaledSpan, least: TNullable<number>): readonly [near: number, far: number] {
  const near = carry(scale, span.near, span.nearMargin);
  const far = carry(scale, span.far, span.farMargin);
  const way = span.far < span.near ? -1 : 1;

  if (least === null || span.far === span.near || (far - near) * way >= least) {
    return [near, far];
  }

  const middle = (near + far) / 2;

  return [middle - way * least / 2, middle + way * least / 2];
}

/**
 * @description
 * Bring a letter size to one that reads well
 *
 * @param size - The letter size it was, on an axis
 * @param factor - How many times larger it becomes
 * @param room - How large what it makes is, in pixels, which says how much of it shows
 * @returns The new letter size, the way around it was, and not so small that nothing is left to grab
 */
function scaleSize(size: number, factor: number, room: number): number {
  const next = size * factor;
  const least = Math.min(LETTER_SIZE_MIN, Math.abs(size));
  const neat = toNeat(next, DRAG_TOLERANCE * Math.abs(size) / Math.max(RESIZE_MIN, Math.abs(room)));

  return Math.abs(neat) < least ? Math.sign(size) * least : neat;
}

/**
 * @description
 * Scale a number that goes with the letters of a text and is not seen, where it was set: how far across a click lands, or down
 *
 * @param value - The number
 * @param initial - The number a TextDraw starts with, which nobody set
 * @param factor - How many times larger it becomes
 * @returns The new number
 */
function scaleUnseen(value: number, initial: number, factor: number): number {
  return value === initial ? value : toNeat(value * factor, DRAG_TOLERANCE);
}

/**
 * @description
 * Tell where the lines of a text break: how many bytes each of them has
 *
 * @param text - The layout of the text, or null for what is no text
 * @returns The number of bytes of each line, from the top one down
 */
function toBreaks(text: TNullable<ITextLayout>): ReadonlyArray<number> {
  return text?.lines.map(line => line.bytes.length) ?? [];
}

/**
 * @description
 * Have the lines of a scaled text break where they did. Its letters and its room are each rounded by themselves,
 * and a line that filled the room can come out a hair wider than it: the letters are made a hair smaller then.
 *
 * @param textdraw - The text, with its room and its letters scaled
 * @param lines - Where its lines broke
 * @param context - The screen and the widths
 * @returns The text with its lines as they were, or as it was given where a hair does not do that
 */
function settleLines(textdraw: ITextDraw, lines: ReadonlyArray<number>, context: IResizeContext): ITextDraw {
  const { data, screen } = context;
  const { x, y } = textdraw.letterSize;

  for (const hairs of HAIRS) {
    const kept = hairs === 0 ? textdraw : { ...textdraw, letterSize: { x: tidy(x - Math.sign(x) * hairs * LETTER_SIZE_HAIR), y } };
    const breaks = toBreaks(layoutLetters(kept, data, screen));

    if (breaks.length === lines.length && breaks.every((bytes, index) => bytes === lines[index])) {
      return kept;
    }
  }

  return textdraw;
}

/**
 * @description
 * Scale a sprite or a model preview on both axes. Each of its edges is rounded by itself, so that two pictures
 * that have an edge in common still do.
 *
 * @param scaled - The picture, as it was
 * @param scale - The scale
 * @param context - The screen and the widths
 * @returns The scaled picture
 */
function scalePicture(scaled: IScaled, scale: IScale, context: IResizeContext): ITextDraw {
  const { textdraw } = scaled;
  const unit = getUnitSize(context.screen);

  const solve = (axis: TAxis): readonly [place: number, size: number] => {
    const along = scale[axis];
    const place = textdraw.position[axis];
    const size = textdraw.textSize[axis];
    const tolerance = DRAG_TOLERANCE / unit[axis];

    if (along === null) {
      return [place, size];
    }

    const [near, far] = carrySpan(along, scaled[axis], RESIZE_MIN).map(edge => edge / unit[axis]) as [number, number];
    const next = holdNeat(near, place, tolerance);
    const end = holdNeat(far, tidy(place + size), tolerance);

    return [next, next === place && Math.abs(end - place - size) <= tolerance ? size : tidy(end - next)];
  };

  const [x, width] = solve(EAxis.X);
  const [y, height] = solve(EAxis.Y);

  return { ...textdraw, position: { x, y }, textSize: { x: width, y: height } };
}

/**
 * @description
 * Scale the room a box gives its text across the screen, with the letters in it
 *
 * @param scaled - The text or the box, as it was
 * @param along - The scale across the screen
 * @param context - The screen and the widths
 * @returns The text, scaled across the screen
 */
function scaleRoom(scaled: IScaled, along: IAxisScale, context: IResizeContext): ITextDraw {
  const { textdraw, x: span } = scaled;
  const { alignment, position, textSize, letterSize } = textdraw;
  const unit = getUnitSize(context.screen).x;
  const tolerance = DRAG_TOLERANCE / unit;

  // How wide the letters are matters where there are some to read.
  const isBlank = hasNothingToRead(textdraw);
  const toLetters = (factor: number, width: number): ITextDraw["letterSize"] => isBlank ? letterSize : { x: scaleSize(letterSize.x, factor, width), y: letterSize.y };
  const [near, far] = carrySpan(along, span, isBlank ? null : RESIZE_MIN).map(edge => edge / unit) as [number, number];

  if (alignment === EAlignment.RIGHT) {
    const x = holdNeat(Math.max(far, tolerance), position.x, tolerance);
    const grown = Math.min(along.factor, position.x > 0 ? x / position.x : along.factor);
    const edge = textSize.x === DEFAULT_TEXTDRAW.textSize.x ? textSize.x : toNeat(x + (textSize.x - position.x) * grown, tolerance);

    return { ...textdraw, position: { x, y: position.y }, textSize: { x: edge, y: textSize.y }, letterSize: toLetters(grown, span.far) };
  }

  const [start, end] = [span.near / unit, span.far / unit];
  const [left, right] = [holdNeat(near, start, tolerance), holdNeat(far, end, tolerance)];
  const letters = toLetters(start === end ? along.factor : (right - left) / (end - start), span.far - span.near);

  return alignment === EAlignment.CENTER
    ? { ...textdraw, position: { x: holdNeat((left + right) / 2, position.x, tolerance / 2), y: position.y }, textSize: { x: textSize.x, y: tidy(right - left) }, letterSize: letters }
    : { ...textdraw, position: { x: left, y: position.y }, textSize: { x: right, y: textSize.y }, letterSize: letters };
}

/**
 * @description
 * Scale letters with no box across the screen, with the room their lines wrap in where they have one
 *
 * @param scaled - The text, as it was
 * @param along - The scale across the screen
 * @param context - The screen and the widths
 * @param tall - The text, scaled down the screen already
 * @returns The text, scaled on both axes
 */
function scaleLetters(scaled: IScaled, along: IAxisScale, context: IResizeContext, tall: ITextDraw): ITextDraw {
  const { textdraw, x: span, widest, hasButtons } = scaled;
  const { alignment, position, textSize, letterSize } = textdraw;
  const unit = getUnitSize(context.screen).x;
  const tolerance = DRAG_TOLERANCE / unit;
  const width = span.far - span.near;
  const [near, far] = carrySpan(along, span, RESIZE_MIN);

  // How far past its position the text ends goes with the size of its letters, and so does how far before it the text starts.
  const anchor = position.x * unit;
  const past = span.far - anchor;

  // Aligned to the right their room ends at the left of the screen, and they stop growing where a line fills it.
  const most = widest > 0 && widest <= anchor && widest + past > 0 ? Math.max(RESIZE_MIN, width * far / (widest + past)) : Infinity;
  const wanted = Math.min(far - near, most);
  const size = width === 0
    ? scaleSize(letterSize.x, along.factor, 1)
    : hasButtons
      ? toNeat(findLetterWidth(tall, wanted, context), DRAG_TOLERANCE * Math.abs(letterSize.x) / width)
      : scaleSize(letterSize.x, wanted / width, width);
  const grown = letterSize.x === 0 ? along.factor : size / letterSize.x;

  // The game does not count a button when it centers a line, so a text with one is held by where it starts.
  const held = hasButtons || alignment === EAlignment.LEFT
    ? near - (span.near - anchor) * grown
    : alignment === EAlignment.RIGHT ? far - past * grown : (near + far) / 2 - ((span.near + span.far) / 2 - anchor) * grown;
  const x = holdNeat(held / unit, position.x, tolerance);

  const room = alignment === EAlignment.CENTER
    ? { x: textSize.x, y: scaleUnseen(textSize.y, DEFAULT_TEXTDRAW.textSize.y, grown) }
    : { x: textSize.x === DEFAULT_TEXTDRAW.textSize.x ? textSize.x : toNeat(x + (textSize.x - position.x) * grown, tolerance), y: textSize.y };

  return { ...tall, position: { x, y: tall.position.y }, letterSize: { x: size, y: tall.letterSize.y }, textSize: room };
}

/**
 * @description
 * Scale a text down the screen: its place, the height of its letters, and how far down a click on it lands
 *
 * @param scaled - The text, as it was
 * @param down - The scale down the screen
 * @param context - The screen and the widths
 * @returns The text, scaled down the screen
 */
function scaleHeight(scaled: IScaled, down: IAxisScale, context: IResizeContext): ITextDraw {
  const { textdraw, form, y: span, lines } = scaled;
  const isBlank = form !== EResizeForm.LETTERS && hasNothingToRead(textdraw);
  const { position, letterSize, textSize, alignment, selectable } = textdraw;
  const unit = getUnitSize(context.screen).y;
  const height = span.far - span.near;
  const [near, far] = carrySpan(down, span, isBlank ? null : RESIZE_MIN);
  const isFlat = height === 0 || (form !== EResizeForm.LETTERS && lines.length % BOX_LINE_COUNTS === 0);
  const factor = isFlat ? down.factor : (far - near) / height;

  // Nothing is left to read in a box that is thinner than the pixels around it, and its letters may be turned around.
  const size = isBlank && !isFlat ? toNeat(letterSize.y * factor, DRAG_TOLERANCE * Math.abs(letterSize.y / height)) : scaleSize(letterSize.y, factor, height);
  const grown = letterSize.y === 0 ? factor : size / letterSize.y;
  const place = near - (span.near - position.y * unit) * grown;

  // A click lands as far down as the text size says, by the number its alignment has no other use for.
  const deep = selectable
    ? alignment === EAlignment.CENTER
      ? { x: scaleUnseen(textSize.x, DEFAULT_TEXTDRAW.textSize.x, factor), y: textSize.y }
      : { x: textSize.x, y: scaleUnseen(textSize.y, DEFAULT_TEXTDRAW.textSize.y, factor) }
    : textSize;

  return { ...textdraw, position: { x: position.x, y: holdNeat(place / unit, position.y, DRAG_TOLERANCE / unit) }, letterSize: { x: letterSize.x, y: size }, textSize: deep };
}

/**
 * @description
 * Check if the lines of a text can break elsewhere once it is scaled: not where there is nothing to read,
 * and not where its lines have all the room there is
 *
 * @param textdraw - The text
 * @param form - What its rectangle is made of
 * @returns True if its lines have to be counted, false otherwise
 */
function canBreak(textdraw: ITextDraw, form: TResizeForm): boolean {
  return !hasNothingToRead(textdraw) && (form !== EResizeForm.LETTERS || textdraw.alignment === EAlignment.RIGHT || hasRoom(textdraw));
}

/**
 * @description
 * Scale a TextDraw with others: its place, its letters and its text size, so that what is seen of it has its edges
 * where the scale takes them. On an axis nothing is scaled on, none of its numbers changes.
 *
 * @param scaled - The TextDraw, as it was when the drag began
 * @param scale - How everything is scaled
 * @param context - The screen and the widths
 * @returns The scaled TextDraw, or the very TextDraw it was when nothing of it changes
 */
export function scaleTextDraw(scaled: IScaled, scale: IScale, context: IResizeContext): ITextDraw {
  const { textdraw, form, lines } = scaled;

  if (form === EResizeForm.PICTURE) {
    return toHeld(textdraw, scalePicture(scaled, scale, context));
  }

  const tall = scale.y === null ? textdraw : scaleHeight(scaled, scale.y, context);

  if (scale.x === null) {
    return toHeld(textdraw, tall);
  }

  const wide = form === EResizeForm.LETTERS ? scaleLetters(scaled, scale.x, context, tall) : scaleRoom({ ...scaled, textdraw: tall }, scale.x, context);

  return toHeld(textdraw, canBreak(textdraw, form) ? settleLines(wide, lines, context) : wide);
}
