import type { TNullable } from "@eoussama/core";
import type { IGlyphQuad } from "@satd/fonts";
import type { IFontBuffer, IFontState, ILine, IPlacedGlyph, IPrint, IRectangle, ITextLayout, TLayout, TPrintKind } from "@satd/layout";
import type { ITextDraw, TColor, TFont } from "@satd/model";
import type { IRect, ISize } from "@satd/viewport";

import type { ITextExtent } from "../textdraw/extent.helper.ts";

import { CELL_WIDTH, encodeText, getCellHeight, getGlyph, getGlyphQuad, TILDE_BYTE } from "@satd/fonts";
import {
  applyToken,
  breakLines,
  ELayoutKind,
  EPrintKind,
  getAdvance,
  getBoxRectangle,
  getClickArea,
  getPixelsPerUnit,
  isFontBufferEmptied,
  isTextPrinted,
  normalizeRectangle,
  OUTLINE_DIRECTIONS,
  parseToken,
  printLine,
  SHADOW_DIRECTIONS,
  toFontBuffer,
  toFontState,
  toPrintedText,
  toSpriteRectangle,
  toTextPosition,
  toTextWidth,
  writeFontBuffer,
} from "@satd/layout";
import { isTextFont } from "@satd/model";
import { createSpan, growSpan, noteTextExtent, toSpanRect } from "../textdraw/extent.helper.ts";
import { getGlyphShare } from "../textdraw/letters.helper.ts";



/*
 * WORKAROUND: @satd/layout lays a TextDraw out whole or not at all, and has no way to lay out one that was only moved.
 * A drag moves TextDraws and changes nothing else of them, and a drag of thousands had each of them read, measured, broken
 * into lines and printed again with every move. This is the one place the editor lays out what was moved by itself.
 *
 * What of a layout goes along with a position, and what does not:
 *
 * - The bytes of the text, the glyph each byte draws, its cell, its color and how far it moves the pen are what they were.
 * - Where the lines break is not. Text aligned to the left is measured from where it stands, and text aligned to the right
 *   against the left of the screen, so the layout package is asked to break the lines again. That is quick beside the rest.
 * - Where the glyphs are is not, by the last digit. The game keeps 32 bits of every number and rounds each sum, so a glyph
 *   that goes 10 pixels to the right goes 10 pixels give or take. The pen is taken along each line anew, as the game takes it.
 * - Which glyphs are drawn is not. The game leaves out each one that starts off the screen.
 *
 * A line that broke elsewhere, and one with a button in it, is printed by the layout package.
 */

/**
 * @description
 * A byte of a line as the pen comes to it: the glyph it draws, and how far the pen goes on
 */
interface IStep {

  /**
   * @description
   * The cell of the sheet its glyph is drawn from, or null when it draws none
   */
  readonly cell: TNullable<number>;

  /**
   * @description
   * The part of the sheet the glyph shows, or null when there is none
   */
  readonly texture: TNullable<IGlyphQuad>;

  /**
   * @description
   * The color the line itself draws it in
   */
  readonly color: TColor;

  /**
   * @description
   * How high the glyph is, in pixels
   */
  readonly height: number;

  /**
   * @description
   * How much of the width of its cell the glyph takes, where 1 is all of it
   */
  readonly share: number;

  /**
   * @description
   * How far the pen moves for it, in pixels
   */
  readonly advance: number;
}

/**
 * @description
 * A line of a text as it is wherever it stands
 */
interface IRun {

  /**
   * @description
   * The bytes of the line
   */
  readonly bytes: ReadonlyArray<number>;

  /**
   * @description
   * The color the line starts in
   */
  readonly color: TColor;

  /**
   * @description
   * What the pen comes to along it, or null for a line the layout package is to print
   */
  readonly steps: TNullable<ReadonlyArray<IStep>>;
}

/**
 * @description
 * What of a text is the same wherever it is moved to
 */
export interface IMovable {

  /**
   * @description
   * The font of the text
   */
  readonly font: TFont;

  /**
   * @description
   * The state of the font code for it, with the edge its lines wrapped at when it was read
   */
  readonly state: IFontState;

  /**
   * @description
   * The bytes of its text, as they are handed to the font code
   */
  readonly text: ReadonlyArray<number>;

  /**
   * @description
   * How wide its glyphs are, in pixels
   */
  readonly width: number;

  /**
   * @description
   * Its lines as they were last found, from the top one down
   */
  readonly runs: Array<IRun>;
}

/**
 * @description
 * The byte the game finds where a line ends, and prints as a glyph when a token stands right before it
 */
const END_OF_TEXT = 0;

/**
 * @description
 * Check if a TextDraw is another one moved elsewhere: nothing of the two that a layout is made from differs but the position,
 * and the x of the text size of a text, which is a place as well
 *
 * @param previous - The TextDraw as it was
 * @param next - The TextDraw as it is
 * @returns True if the layout of the first can be carried over to the second, false otherwise
 */
export function isMoved(previous: ITextDraw, next: ITextDraw): boolean {
  return previous.text === next.text
    && previous.font === next.font
    && previous.alignment === next.alignment
    && previous.letterSize.x === next.letterSize.x
    && previous.letterSize.y === next.letterSize.y
    && previous.textSize.y === next.textSize.y
    && (isTextFont(next.font) || previous.textSize.x === next.textSize.x)
    && previous.color === next.color
    && previous.useBox === next.useBox
    && previous.boxColor === next.boxColor
    && previous.shadow === next.shadow
    && previous.outline === next.outline
    && previous.backgroundColor === next.backgroundColor
    && previous.proportional === next.proportional
    && previous.selectable === next.selectable
    && previous.preview === next.preview;
}

/**
 * @description
 * Read what of a text stays as it is wherever it is moved to
 *
 * @param textdraw - The text
 * @param data - The widths of the glyphs
 * @param screen - The screen it is laid out on, in pixels
 * @returns What there is to keep, or null for what is no text
 */
export function readMovable(textdraw: ITextDraw, data: IFontState["data"], screen: ISize): TNullable<IMovable> {
  const state = isTextFont(textdraw.font) ? toFontState(textdraw, data, screen) : null;

  return state === null ? null : { font: textdraw.font, state, text: toPrintedText(encodeText(textdraw.text).bytes), width: Math.fround(state.scale.x * CELL_WIDTH), runs: [] };
}

/**
 * @description
 * Go along a line the way the game's font code does, and note what the pen comes to: a glyph for each byte but those of tokens,
 * and one more for the byte that ends the line when a token stands last
 *
 * @param state - The state of the font code
 * @param font - The font of the text
 * @param line - The line
 * @returns What the pen comes to, or null for a line with a button in it or with no byte at all, which the font buffer has a say in
 */
function toSteps(state: IFontState, font: TFont, line: ILine): TNullable<ReadonlyArray<IStep>> {
  const { bytes } = line;
  const { source } = state;
  const steps: Array<IStep> = [];
  let color = line.color;
  let place = 0;

  if (bytes.length === 0 || source === null) {
    return null;
  }

  while (place < bytes.length) {
    while (bytes[place] === TILDE_BYTE) {
      const token = parseToken(bytes, place);

      if (token.button !== null) {
        return null;
      }

      color = applyToken(color, token);
      place = token.end;
    }

    const byte = bytes[place] ?? END_OF_TEXT;
    const { cell } = getGlyph(source, byte);

    steps.push({
      cell,
      texture: cell === null ? null : getGlyphQuad(cell),
      color,
      height: cell === null ? 0 : Math.fround(Math.fround(state.scale.y * getCellHeight(cell)) / 2),
      share: cell === null ? 0 : getGlyphShare(cell, font, state.data),
      advance: getAdvance(state, byte),
    });
    place++;
  }

  return steps;
}

/**
 * @description
 * Check if two lines have the same bytes
 *
 * @param first - The bytes of a line
 * @param second - The bytes of another
 * @returns True if they say the same, false otherwise
 */
function isSameBytes(first: ReadonlyArray<number>, second: ReadonlyArray<number>): boolean {
  return first.length === second.length && first.every((byte, index) => byte === second[index]);
}

/**
 * @description
 * Read what a line is wherever it stands, or take what is kept of it when it says what it said the last time
 *
 * @param movable - What is kept of the text
 * @param line - The line
 * @param index - The number of the line, counted from 0 at the top
 * @returns The line, wherever it stands
 */
function readRun(movable: IMovable, line: ILine, index: number): IRun {
  const kept = movable.runs[index];

  if (kept !== undefined && kept.color === line.color && isSameBytes(kept.bytes, line.bytes)) {
    return kept;
  }

  const run = { bytes: line.bytes, color: line.color, steps: toSteps(movable.state, movable.font, line) };

  movable.runs[index] = run;

  return run;
}

/**
 * @description
 * Check if the game draws a glyph the pen comes to at a place. It leaves out each one that starts off the screen.
 *
 * @param x - Where the pen is across, in pixels
 * @param y - Where it is down
 * @param screen - The screen, in pixels
 * @returns True if the place is on the screen, false otherwise
 */
function isOnScreen(x: number, y: number, screen: ISize): boolean {
  return !(y < 0 || screen.height < y || x < 0 || screen.width < x);
}

/**
 * @description
 * A print of a line: one of its copies or the line itself, and where its pen starts
 */
interface IOrigin {

  /**
   * @description
   * Whether it is the line itself or a copy
   */
  readonly kind: TPrintKind;

  /**
   * @description
   * Where its pen starts, in pixels
   */
  readonly x: number;

  /**
   * @description
   * Where its top is, in pixels
   */
  readonly y: number;
}

/**
 * @description
 * List the prints of a line where it stands: the copies that make its shadow or its outline, then the line itself
 *
 * @param state - The state of the font code
 * @param line - The line
 * @returns The prints, in the order the game writes them
 */
function toOrigins(state: IFontState, line: ILine): Array<IOrigin> {
  const unit = getPixelsPerUnit(state.screen);
  const isShadow = state.shadow !== 0;
  const size = isShadow ? state.shadow : state.outline;
  const across = Math.fround(unit.x * size);
  const down = Math.fround(unit.y * size);
  const kind = isShadow ? EPrintKind.SHADOW : EPrintKind.OUTLINE;
  const origins = (size === 0 ? [] : isShadow ? SHADOW_DIRECTIONS : OUTLINE_DIRECTIONS).map(([right, below]): IOrigin => {
    return { kind, x: Math.fround(line.x + right * across), y: Math.fround(line.y + below * down) };
  });

  origins.push({ kind: EPrintKind.LINE, x: line.x, y: line.y });

  return origins;
}

/**
 * @description
 * Print the lines of a text that was moved, each with its copies: the pen is taken along each print,
 * and leaves out every glyph it comes to off the screen, as the game does
 *
 * @param movable - What of the text stays as it is
 * @param state - The state of the font code, where the text is now
 * @param lines - Its lines, where they are now
 * @returns The prints, in the order the game writes them
 */
function printLines(movable: IMovable, state: IFontState, lines: ReadonlyArray<ILine>): Array<IPrint> {
  const { width } = movable;
  const { screen, sheet, backgroundColor } = state;

  return lines.flatMap((line, index) => {
    const { steps } = readRun(movable, line, index);
    let buffer = line.buffer;

    if (steps === null) {
      return printLine(state, line, index);
    }

    return toOrigins(state, line).map(({ kind, x, y }): IPrint => {
      const isLine = kind === EPrintKind.LINE;
      const emptiesBuffer = isFontBufferEmptied(buffer, sheet, line.size);
      const glyphs: Array<IPlacedGlyph> = [];
      let pen = x;

      buffer = writeFontBuffer(buffer, sheet, line.size, line.bytes.length, !isLine);

      for (const { cell, texture, color, height, advance } of steps) {
        if (cell !== null && texture !== null && isOnScreen(pen, y, screen)) {
          glyphs.push({ rectangle: { left: pen, top: y, right: Math.fround(pen + width), bottom: Math.fround(y + height) }, cell, texture, color: isLine ? color : backgroundColor });
        }

        pen = Math.fround(pen + advance);
      }

      return { kind, line: index, x, y, glyphs, buttons: [], emptiesBuffer };
    });
  });
}

/**
 * @description
 * Tell what a text that was moved takes on the screen without printing it: the pen is taken along each print,
 * and the rectangle of each glyph is only added up
 *
 * @param movable - What of the text stays as it is
 * @param state - The state of the font code, where the text is now
 * @param lines - Its lines, where they are now
 * @param box - The rectangle of its box, or null when it has none
 * @returns What it takes, or null for a text with a line the layout package is to print
 */
function measureLines(movable: IMovable, state: IFontState, lines: ReadonlyArray<ILine>, box: TNullable<IRectangle>): TNullable<ITextExtent> {
  const { width } = movable;
  const shown = createSpan();
  const flat = createSpan();
  const rects: Array<TNullable<IRect>> = [];

  if (box !== null) {
    growSpan(shown, box.left, box.top, box.right, box.bottom);
  }

  for (const [index, line] of lines.entries()) {
    const { steps } = readRun(movable, line, index);

    if (steps === null) {
      return null;
    }

    for (const { kind, x, y } of toOrigins(state, line)) {
      const own = createSpan();
      let pen = x;

      for (const { cell, height, share, advance } of steps) {
        if (cell !== null && isOnScreen(pen, y, state.screen)) {
          const right = pen + (Math.fround(pen + width) - pen) * share;
          const bottom = Math.fround(y + height);

          growSpan(right !== pen && bottom !== y ? shown : flat, pen, y, right, bottom);
          growSpan(own, pen, y, right, bottom);
        }

        pen = Math.fround(pen + advance);
      }

      if (kind === EPrintKind.LINE) {
        rects.push(toSpanRect(own));
      }
    }
  }

  return { bounds: toSpanRect(shown) ?? toSpanRect(flat), lines: rects };
}

/**
 * @description
 * Find the smallest rectangle that holds everything the game draws of a text, the empty part of the cell of each letter included
 *
 * @param prints - The prints of the text
 * @param box - The rectangle of its box, or null when it has none
 * @returns The rectangle, or null when the game draws nothing
 */
function toBounds(prints: ReadonlyArray<IPrint>, box: TNullable<IRectangle>): TNullable<IRectangle> {
  const span = createSpan();
  const add = ({ left, top, right, bottom }: IRectangle): void => growSpan(span, left, top, right, bottom);

  if (box !== null) {
    add(box);
  }

  for (const print of prints) {
    print.glyphs.forEach(glyph => add(glyph.rectangle));
    print.buttons.forEach(button => add(button.rectangle));
  }

  return span.left === Infinity ? null : span;
}

/**
 * @description
 * Lay out a text that was moved. Its glyphs are placed once somebody asks for its prints: what is drawn in outline,
 * framed and measured goes by the rectangles of its lines, and only what the game paints is made of glyphs.
 *
 * @param movable - What of the text stays as it is
 * @param last - Its layout where it was
 * @param textdraw - The text, where it is now
 * @param buffer - The game's font buffer, as the text finds it
 * @returns Its layout
 */
function moveText(movable: IMovable, last: ITextLayout, textdraw: ITextDraw, buffer: IFontBuffer): ITextLayout {
  const { screen, boxColor } = movable.state;
  const state = { ...movable.state, wrapEdge: toTextWidth(textdraw.textSize.x, screen) };
  const position = toTextPosition(textdraw.position, screen);

  // What the game draws nothing of, it draws nothing of anywhere.
  const isDrawn = isTextPrinted(movable.text);
  const lines = isDrawn ? breakLines(state, movable.text, position, buffer) : [];
  const box = isDrawn && state.useBox ? { rectangle: getBoxRectangle(state, position, lines.length), color: boxColor } : null;
  const end = lines.at(-1);
  let prints: TNullable<Array<IPrint>> = null;

  const layout: ITextLayout = {
    kind: ELayoutKind.TEXT,
    sheet: last.sheet,
    lines,
    box,
    clickArea: textdraw.selectable ? getClickArea(textdraw, screen) : null,
    buffer: end === undefined ? buffer : toFontBuffer(state, end),
    get prints(): ReadonlyArray<IPrint> {
      prints ??= printLines(movable, state, lines);

      return prints;
    },
    get bounds(): TNullable<IRectangle> {
      return toBounds(this.prints, box?.rectangle ?? null);
    },
  };

  const extent = measureLines(movable, state, lines, box?.rectangle ?? null);

  if (extent !== null) {
    noteTextExtent(layout, extent);
  }

  return layout;
}

/**
 * @description
 * Lay out a TextDraw that was moved, from the layout it had where it was. It gives what the layout package gives for it,
 * to the last digit, in a small part of the time.
 *
 * @param movable - What of a text stays as it is, or null for a sprite or a model preview
 * @param last - The layout it had where it was
 * @param textdraw - The TextDraw, where it is now
 * @param screen - The screen it is laid out on, in pixels
 * @param buffer - The game's font buffer, as the TextDraw finds it
 * @returns Its layout, or null when only the layout package can tell
 */
export function layoutMoved(movable: TNullable<IMovable>, last: TLayout, textdraw: ITextDraw, screen: ISize, buffer: IFontBuffer): TNullable<TLayout> {
  if (last.kind === ELayoutKind.TEXT) {
    return movable === null ? null : moveText(movable, last, textdraw, buffer);
  }

  const rectangle = toSpriteRectangle(textdraw.position, textdraw.textSize, screen);

  return { ...last, rectangle, clickArea: textdraw.selectable ? getClickArea(textdraw, screen) : null, bounds: normalizeRectangle(rectangle) };
}
