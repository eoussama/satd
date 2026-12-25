import type { TNullable } from "@eoussama/core";
import type { IFontData, IFontSource } from "@satd/fonts";

import type { IFontState, IGlyphSet, ILine, IReadText, IStep, IWalk } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { BLANK_SLOT, CELL_WIDTH, getCellHeight, getGlyph, getGlyphQuad, getGlyphWidth, REPLACEMENT_SPACE_SLOT, TILDE_BYTE } from "@satd/fonts";

import { getAdvance } from "./font-state.helper.ts";
import { getCopyDirections } from "./print.helper.ts";
import { applyToken, parseToken } from "./token.helper.ts";



// What of a text goes along with it when it is moved, and what does not:
//
// - The bytes of a line, the glyph each byte draws, its cell, its color and how far it moves the pen are what they were.
//   They are read once, here.
// - Where the lines break is not. Text aligned to the left is measured from where it stands, and text aligned to the right
//   against the left of the screen, so its lines are broken again.
// - Where the glyphs are is not, by the last digit. The game keeps 32 bits of every number and rounds each sum, so a glyph
//   that goes 10 pixels to the right goes 10 pixels give or take. The pen is taken along each line anew, as the game takes it.
// - Which glyphs are drawn is not. The game leaves out each one that starts off the screen.

/**
 * @description
 * The byte the game finds where a line ends, and prints as a glyph when a token stands right before it
 */
const END_OF_TEXT = 0;

/**
 * @description
 * Tell how much of the width of its cell a glyph takes, where 1 is all of it.
 * The game stretches a whole cell of the sheet, 32 texels wide, over the rectangle of every glyph, and only moves the pen
 * by the width the glyph has. The rest of the cell is empty: nothing shows there, and the next glyph is drawn over it.
 * A glyph the widths say nothing of is taken to fill its cell.
 * See "The glyph rectangle" in docs/rendering/text.md.
 *
 * @param cell - The cell of the sheet the glyph is drawn from
 * @param source - Where the font takes its glyphs from
 * @param data - The widths of the glyphs
 * @returns The part of the cell that is the glyph's, from 0 to 1
 */
export function getGlyphShare(cell: number, source: IFontSource, data: IFontData): number {
  // The one glyph drawn from the first cell is the exclamation mark of font 3, whose width is kept past the others.
  const slot = cell === BLANK_SLOT ? REPLACEMENT_SPACE_SLOT : cell;

  return Math.min(1, (getGlyphWidth(data, source, { slot, cell }, true) ?? CELL_WIDTH) / CELL_WIDTH);
}

/**
 * @description
 * Go along a line the way the game's font code does, and note what the pen comes to: a glyph for each byte but those of tokens,
 * and one more for the byte that ends the line when a token stands last. It gives for the line what printLine finds
 * for each of its prints.
 *
 * @param state - The state of the font code
 * @param line - The line
 * @returns What the pen comes to, or null for a line with a button in it, with no byte at all, or of a font with no sheet
 */
function toSteps(state: IFontState, line: ILine): TNullable<ReadonlyArray<IStep>> {
  const { bytes } = line;
  const { source, scale, data } = state;
  const steps: Array<IStep> = [];
  let { color } = line;
  let place = 0;

  if (bytes.length === 0 || isNil(source)) {
    return null;
  }

  while (place < bytes.length) {
    while (bytes[place] === TILDE_BYTE) {
      const token = parseToken(bytes, place);

      if (isDefined(token.button)) {
        return null;
      }

      color = applyToken(color, token);
      place = token.end;
    }

    const byte = bytes[place] ?? END_OF_TEXT;
    const { cell } = getGlyph(source, byte);

    steps.push({
      cell,
      texture: isNil(cell) ? null : getGlyphQuad(cell),
      color,
      height: isNil(cell) ? 0 : Math.fround(Math.fround(scale.y * getCellHeight(cell)) / 2),
      share: isNil(cell) ? 0 : getGlyphShare(cell, source, data),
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
 * Start on what of a text is the same wherever it is moved to. Nothing is measured and no line is read yet.
 *
 * @param state - The state of the font code for the text
 * @param bytes - The bytes of the text, as they are handed to the font code
 * @returns What there is to keep of the text
 */
export function readText(state: IFontState, bytes: ReadonlyArray<number>): IReadText {
  return { state, bytes, measures: new Map(), walks: [], glyphs: null };
}

/**
 * @description
 * Read what the pen comes to along each line of a text. A line that says what it said the last time, in the color
 * it started in then, is not read again.
 *
 * @param read - What is kept of the text, where the lines are kept too
 * @param lines - The lines, from the top one down
 * @returns What the pen comes to along each, which is the same list as the last time when no line is another
 */
export function readWalks(read: IReadText, lines: ReadonlyArray<ILine>): ReadonlyArray<IWalk> {
  const last = read.walks;
  const walks = lines.map((line, index): IWalk => {
    const kept = last[index];

    return isDefined(kept) && kept.color === line.color && isSameBytes(kept.bytes, line.bytes)
      ? kept
      : { bytes: line.bytes, color: line.color, steps: toSteps(read.state, line) };
  });

  if (walks.length !== last.length || walks.some((walk, index) => walk !== last[index])) {
    read.walks = walks;
    read.glyphs = null;
  }

  return read.walks;
}

/**
 * @description
 * List the glyphs the lines of a text draw where none of them starts off the screen, for each line those of its copies
 * and then its own
 *
 * @param state - The state of the font code for the text
 * @param walks - What the pen comes to along each line
 * @returns The glyphs, in the order the prints of the text draw them
 */
function toGlyphSet(state: IFontState, walks: ReadonlyArray<IWalk>): IGlyphSet {
  const copies = getCopyDirections(state).length;
  const cells: Array<number> = [];
  const textures: Array<NonNullable<IStep["texture"]>> = [];
  const shares: Array<number> = [];
  const colors: Array<number> = [];
  const ends: Array<number> = [];

  for (const { steps } of walks) {
    for (let print = 0; print <= copies; print++) {
      for (const { cell, texture, share, color } of steps ?? []) {
        if (isDefined(cell) && isDefined(texture)) {
          cells.push(cell);
          textures.push(texture);
          shares.push(share);
          colors.push(print === copies ? color : state.backgroundColor);
        }
      }

      ends.push(cells.length);
    }
  }

  return { cells, textures, shares, colors, ends };
}

/**
 * @description
 * List the glyphs a text draws where none of them starts off the screen. The list is kept with the text,
 * for as long as its lines are the ones it was made from.
 *
 * @param read - What is kept of the text
 * @param walks - What the pen comes to along each of its lines
 * @returns The glyphs, in the order the prints of the text draw them
 */
export function readGlyphs(read: IReadText, walks: ReadonlyArray<IWalk>): IGlyphSet {
  if (walks !== read.walks) {
    return toGlyphSet(read.state, walks);
  }

  read.glyphs ??= toGlyphSet(read.state, walks);

  return read.glyphs;
}
