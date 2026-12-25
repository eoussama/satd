import type { TNullable } from "@eoussama/core";
import type { ITextLayout } from "@satd/layout";
import type { ITextDraw } from "@satd/model";
import type { TAxis } from "@satd/snap";
import type { IInsets, IPoint, IRect } from "@satd/viewport";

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
import { toHeld } from "./resize.helper.ts";



/*
 * Several TextDraws scaled together, as if they were one picture that is made larger or smaller, on each axis by itself.
 *
 * - The edges that are seen of a picture and of a box go where a picture of them all would have them, so that two that lie
 *   side by side still do. From there the numbers follow: a place and a size, or a place, a limit and a height for a box.
 * - Letters with no box have their place, their size and the room of their lines scaled alike. Texts that had one letter size
 *   still have one, whatever each says, and so have the letters in a box, across the screen.
 *
 * What the game cannot scale, and what is done about it:
 *
 * - The 4 pixels it adds around a box stay 4 pixels, and an outline or a shadow, which is a whole number, stays what it is.
 *   They are taken off the edges of a box before its numbers are worked out, and off the edge of the frame around everything
 *   where letters reach the furthest, so that the frame is where the pointer has it.
 *   A box cannot come out thinner than those pixels around a letter, and stops there.
 * - Lines break where they did. The room in a box grows a little more than its letters, or shrinks a little more, for those 4 pixels:
 *   where a line would break elsewhere for it, the letters go with the room, and are made a hair smaller or larger where rounding alone does it.
 * - The box of a text aligned to the right starts at the left of the screen, wherever its text is. Its right side follows,
 *   and its left one cannot. Its letters never grow by more than its room does, since they would break into more lines.
 * - Letters aligned to the right with no box wrap where they reach the left of the screen. They stop growing there,
 *   and those that wrapped there already have another room once they are elsewhere, and may break into other lines.
 * - A button in a text is as wide as the letters are high, so a text with one is a little off where the two axes are not scaled alike.
 * - A box of no lines is as high as the pixels around it, whatever its letters are. Its place follows, and its height cannot.
 * - Nothing is turned around: a picture could be, and letters could not.
 */

/**
 * @description
 * The byte of a space
 */
const SPACE_BYTE = 32;

/**
 * @description
 * How many decimals a scaled letter size is written with. They are the same for every text, so that two that were alike still are.
 */
const LETTER_DECIMALS = 4;

/**
 * @description
 * How many of its last decimal the letter size of a text gives up, in turn, for the lines of the text to break where they did.
 * Below zero it takes them on instead: a word that was a hair too wide for the end of a line may have come to fit there.
 */
const HAIRS: ReadonlyArray<number> = [0, 1, -1, 2, -2, 3, -3, 5, -5, 8, -8, 13, -13, 21, -21];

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
  };
}

/**
 * @description
 * Find what of a group reaches the furthest one way
 *
 * @param group - The TextDraws that are scaled together
 * @param axis - The axis
 * @param side - The way: -1 for the start of the axis, 1 for its end
 * @returns The TextDraw that does, and how far what is seen of its edge there is from the number that gives it, toward the end of the axis
 */
function findFurthest(group: ReadonlyArray<IScaled>, axis: TAxis, side: number): readonly [scaled: TNullable<IScaled>, margin: number] {
  let found: readonly [TNullable<IScaled>, number] = [null, 0];
  let furthest = -Infinity;

  for (const scaled of group) {
    const { near, far, nearMargin, farMargin } = scaled[axis];

    for (const [edge, margin] of [[near, nearMargin], [far, farMargin]] as const) {
      if ((edge + margin) * side > furthest) {
        furthest = (edge + margin) * side;
        found = [scaled, margin];
      }
    }
  }

  return found;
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
  return findFurthest(group, axis, side)[1];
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
 * Tell how places are scaled for the rectangle around a group to become another. An axis it is the same on is not scaled.
 * Where letters reach the furthest, the outline that reaches past them is left out of what is scaled: it stays as thick as it is.
 *
 * @param group - The TextDraws that are scaled together
 * @param from - The rectangle around them, as it was
 * @param to - What it becomes, the right way around
 * @returns The scale
 */
export function toScale(group: ReadonlyArray<IScaled>, from: IRect, to: IRect): IScale {
  const solve = (axis: TAxis, before: number, after: number): TNullable<IAxisScale> => {
    const [start, end] = [-1, 1].map((side) => {
      const [scaled, margin] = findFurthest(group, axis, side);

      return scaled?.form === EResizeForm.LETTERS ? margin : 0;
    }) as [number, number];

    if (Math.abs(from[axis] - to[axis]) < DRAG_TOLERANCE / 10 && Math.abs(before - after) < DRAG_TOLERANCE / 10) {
      return null;
    }

    const [size, next] = [before + start - end, after + start - end];

    return { from: from[axis] - start, to: to[axis] - start, factor: size > 0 ? Math.max(0, next) / size : 1 };
  };

  return { x: solve(EAxis.X, from.width, to.width), y: solve(EAxis.Y, from.height, to.height) };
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
 * Scale a letter size
 *
 * @param size - The letter size it was, on an axis
 * @param factor - How many times larger it becomes
 * @returns The new letter size, the way around it was, and not so small that nothing is left to grab
 */
function scaleSize(size: number, factor: number): number {
  const next = Number((size * factor).toFixed(LETTER_DECIMALS));
  const least = Math.min(LETTER_SIZE_MIN, Math.abs(size));

  return Math.abs(next) < least ? Math.sign(size) * least : next;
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
 * Check if the lines of a text break where they did
 *
 * @param textdraw - The text, scaled
 * @param lines - Where its lines broke before
 * @param context - The screen and the widths
 * @returns True if every line has as many bytes as it had, false otherwise
 */
function hasLines(textdraw: ITextDraw, lines: ReadonlyArray<number>, context: IResizeContext): boolean {
  const breaks = toBreaks(layoutLetters(textdraw, context.data, context.screen));

  return breaks.length === lines.length && breaks.every((bytes, index) => bytes === lines[index]);
}

/**
 * @description
 * Have the lines of a scaled text break where they did. Its letters and its room are each rounded by themselves,
 * so a line that filled the room can come out a hair wider than it, and a word that did not fit can come to: the letters are made
 * a hair smaller then, or larger.
 *
 * @param textdraw - The text, with its room and its letters scaled
 * @param lines - Where its lines broke
 * @param context - The screen and the widths
 * @returns The text with its lines as they were, or as it was given where a hair does not do that
 */
function settleLines(textdraw: ITextDraw, lines: ReadonlyArray<number>, context: IResizeContext): ITextDraw {
  const { x, y } = textdraw.letterSize;

  if (hasNothingToRead(textdraw)) {
    return textdraw;
  }

  for (const hairs of HAIRS) {
    const kept = hairs === 0 ? textdraw : { ...textdraw, letterSize: { x: tidy(x - Math.sign(x) * hairs * LETTER_SIZE_HAIR), y } };

    if (hasLines(kept, lines, context)) {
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
 * @param tall - The text, scaled down the screen already
 * @returns The text, scaled on both axes
 */
function scaleRoom(scaled: IScaled, along: IAxisScale, context: IResizeContext, tall: ITextDraw): ITextDraw {
  const { x: span, lines, textdraw: { alignment, position, textSize, letterSize } } = scaled;
  const unit = getUnitSize(context.screen).x;
  const tolerance = DRAG_TOLERANCE / unit;

  // How wide the letters are matters where there are some to read.
  const isBlank = hasNothingToRead(tall);
  const [near, far] = carrySpan(along, span, isBlank ? null : RESIZE_MIN).map(edge => edge / unit) as [number, number];
  const [start, end] = [span.near / unit, span.far / unit];
  const [left, right] = [holdNeat(near, start, tolerance), holdNeat(far, end, tolerance)];
  const withLetters = (textdraw: ITextDraw, factor: number): ITextDraw => isBlank ? textdraw : { ...textdraw, letterSize: { x: scaleSize(letterSize.x, factor), y: textdraw.letterSize.y } };

  if (alignment === EAlignment.RIGHT) {
    const x = Math.max(right, tolerance);
    const grown = Math.min(along.factor, end > 0 ? x / end : along.factor);
    const edge = textSize.x === DEFAULT_TEXTDRAW.textSize.x ? textSize.x : toNeat(x + (textSize.x - position.x) * grown, tolerance);

    return settleLines(withLetters({ ...tall, position: { x, y: tall.position.y }, textSize: { x: edge, y: tall.textSize.y } }, grown), lines, context);
  }

  const roomy = alignment === EAlignment.CENTER
    ? { ...tall, position: { x: holdNeat((left + right) / 2, position.x, tolerance / 2), y: tall.position.y }, textSize: { x: tall.textSize.x, y: tidy(right - left) } }
    : { ...tall, position: { x: left, y: tall.position.y }, textSize: { x: right, y: tall.textSize.y } };
  const alike = withLetters(roomy, along.factor);

  return isBlank || start === end || hasLines(alike, lines, context) ? alike : settleLines(withLetters(roomy, (right - left) / (end - start)), lines, context);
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
  const { widest, lines, textdraw: { alignment, position, textSize, letterSize } } = scaled;
  const unit = getUnitSize(context.screen).x;
  const tolerance = DRAG_TOLERANCE / unit;
  const x = holdNeat(carry(along, position.x * unit, 0) / unit, position.x, tolerance);

  // Aligned to the right their room ends at the left of the screen, and they stop growing where a line fills it.
  const most = widest > 0 && widest <= position.x * unit ? Math.max(LETTER_SIZE_MIN, x * unit / widest) : Infinity;
  const grown = Math.min(along.factor, most);

  const room = alignment === EAlignment.CENTER
    ? { x: tall.textSize.x, y: scaleUnseen(textSize.y, DEFAULT_TEXTDRAW.textSize.y, grown) }
    : { x: textSize.x === DEFAULT_TEXTDRAW.textSize.x ? textSize.x : toNeat(x + (textSize.x - position.x) * grown, tolerance), y: tall.textSize.y };
  const wide = { ...tall, position: { x, y: tall.position.y }, letterSize: { x: scaleSize(letterSize.x, grown), y: tall.letterSize.y }, textSize: room };

  // Lines that have all the room there is have nowhere to break.
  return alignment === EAlignment.RIGHT || hasRoom(scaled.textdraw) ? settleLines(wide, lines, context) : wide;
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
  const { position, letterSize, textSize, alignment, selectable } = textdraw;
  const unit = getUnitSize(context.screen).y;
  const height = span.far - span.near;

  // A box is as high as its lines, and its edges say how high its letters are. Where there is nothing to read they may be turned around,
  // in a box that is thinner than the pixels around it.
  const isBoxed = form !== EResizeForm.LETTERS && height !== 0 && lines.length % BOX_LINE_COUNTS !== 0;
  const [near, far] = carrySpan(down, span, hasNothingToRead(textdraw) ? null : RESIZE_MIN);
  const size = isBoxed && hasNothingToRead(textdraw)
    ? toNeat(letterSize.y * (far - near) / height, DRAG_TOLERANCE * Math.abs(letterSize.y / height))
    : scaleSize(letterSize.y, isBoxed ? (far - near) / height : down.factor);
  const place = form === EResizeForm.LETTERS ? carry(down, position.y * unit, 0) : near;

  // A click lands as far down as the text size says, by the number its alignment has no other use for.
  const deep = !selectable
    ? textSize
    : alignment === EAlignment.CENTER
      ? { x: scaleUnseen(textSize.x, DEFAULT_TEXTDRAW.textSize.x, down.factor), y: textSize.y }
      : { x: textSize.x, y: scaleUnseen(textSize.y, DEFAULT_TEXTDRAW.textSize.y, down.factor) };

  return { ...textdraw, position: { x: position.x, y: holdNeat(place / unit, position.y, DRAG_TOLERANCE / unit) }, letterSize: { x: letterSize.x, y: size }, textSize: deep };
}

/**
 * @description
 * Scale a TextDraw with others: its place, its letters and its text size.
 * On an axis nothing is scaled on, none of its numbers changes.
 *
 * @param scaled - The TextDraw, as it was when the drag began
 * @param scale - How everything is scaled
 * @param context - The screen and the widths
 * @returns The scaled TextDraw, or the very TextDraw it was when nothing of it changes
 */
export function scaleTextDraw(scaled: IScaled, scale: IScale, context: IResizeContext): ITextDraw {
  const { textdraw, form } = scaled;

  if (scale.x === null && scale.y === null) {
    return textdraw;
  }

  if (form === EResizeForm.PICTURE) {
    return toHeld(textdraw, scalePicture(scaled, scale, context));
  }

  const tall = scale.y === null ? textdraw : scaleHeight(scaled, scale.y, context);
  const wide = scale.x === null ? tall : (form === EResizeForm.LETTERS ? scaleLetters : scaleRoom)(scaled, scale.x, context, tall);

  return toHeld(textdraw, wide);
}
