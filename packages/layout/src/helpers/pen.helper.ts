import type { TNullable } from "@eoussama/core";

import type { ICutLine, IFontState, ILine, IToken } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { CELL_WIDTH, getGlyph, TILDE_BYTE } from "@satd/fonts";

import { BUTTON_WIDTH } from "../consts/index.ts";
import { getAdvance } from "./font-state.helper.ts";
import { createSpan, growSpan } from "./rectangle.helper.ts";
import { isOnScreen } from "./screen.helper.ts";
import { parseToken } from "./token.helper.ts";
import { getGlyphShare } from "./walk.helper.ts";



// Where the pen of the game is along a line, rounded to 32 bits at every step as printLine rounds it. It is the one place that is told for each byte,
// for whoever has to know where something is that the game draws nothing of.

/**
 * @description
 * The byte the game finds where a line ends, and prints as a glyph when a token stands right before it
 */
const END_OF_TEXT = 0;

/**
 * @description
 * Take the pen along a line the way the game prints it
 *
 * @param state - The state of the font code
 * @param line - The line
 * @param onReach - Told what the pen comes to: where the pen is, across the screen, in pixels, the place of the byte among those of the line, the one after it
 * or after all of its token, and the token, or null for a byte that is of none
 * @returns Where the pen is after the last byte
 */
function walkPen(state: IFontState, line: Pick<ILine, "bytes" | "x">, onReach: (pen: number, place: number, end: number, token: TNullable<IToken>) => void): number {
  const { bytes, x } = line;
  let pen = x;
  let place = 0;

  while (place < bytes.length) {
    const byte = bytes[place] ?? END_OF_TEXT;
    const token = byte === TILDE_BYTE ? parseToken(bytes, place) : null;
    const end = token?.end ?? place + 1;

    onReach(pen, place, end, token);

    if (isNil(token)) {
      pen = Math.fround(pen + getAdvance(state, byte));
    }
    else if (isDefined(token.button)) {
      pen = Math.fround(pen + Math.fround(state.outline + Math.fround(state.scale.y * BUTTON_WIDTH)));
    }

    place = end;
  }

  return pen;
}

/**
 * @description
 * Note where the pen is before each byte of a line and after the last one. A token moves it by nothing, and all of it lies where the pen is,
 * but for the token of a button, which moves it once it is over.
 *
 * @param state - The state of the font code
 * @param line - The line
 * @returns Where the pen is, across the screen, in pixels
 */
export function readPens(state: IFontState, line: Pick<ILine, "bytes" | "x">): Array<number> {
  const pens: Array<number> = [];
  const last = walkPen(state, line, (pen, place, end) => {
    for (let at = place; at < end; at++) {
      pens.push(pen);
    }
  });

  return [...pens, last];
}

/**
 * @description
 * Tell what there is to a line that goes past an edge of the screen beside what the game draws of it. The glyphs and the buttons it leaves out are where they would be.
 * See "Glyphs that start off the screen" in docs/rendering/text.md.
 *
 * @param state - The state of the font code
 * @param line - The line
 * @returns Where all of it is and which part of it is drawn, or null for a line that is drawn whole or not at all
 */
export function readCut(state: IFontState, line: ILine): TNullable<ICutLine> {
  const { bytes, y } = line;
  const { data, scale, screen, source } = state;
  const width = Math.fround(scale.x * CELL_WIDTH);
  const span = createSpan();
  let start = bytes.length;
  let end = 0;
  let isCut = false;
  let isAfterToken = false;

  const add = (from: number, to: number, place: number, next: number): void => {
    growSpan(span, from, y, to, y);

    if (isOnScreen(from, y, screen)) {
      start = Math.min(start, place);
      end = next;
    }
    else {
      isCut = true;
    }
  };

  const addByte = (byte: number, pen: number, place: number, next: number): void => {
    const cell = isNil(source) ? null : getGlyph(source, byte).cell;

    if (isDefined(source) && isDefined(cell)) {
      add(pen, pen + (Math.fround(pen + width) - pen) * getGlyphShare(cell, source, data), place, next);
    }
  };

  const last = walkPen(state, line, (pen, place, next, token) => {
    isAfterToken = isDefined(token) && isNil(token.button);

    if (isNil(token)) {
      addByte(bytes[place] ?? END_OF_TEXT, pen, place, next);
    }
    else if (isDefined(token.button)) {
      add(pen, Math.fround(pen + Math.fround(scale.y * BUTTON_WIDTH)), place, next);
    }
  });

  if (isAfterToken) {
    addByte(END_OF_TEXT, last, bytes.length, bytes.length);
  }

  return isCut && start < end ? { left: span.left, right: span.right, pens: readPens(state, line), start, end } : null;
}
