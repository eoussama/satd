import type { TNullable } from "@eoussama/core";
import type { IVector2, TColor } from "@satd/model";

import type { IFontBuffer, IFontState, ILine, ILineSpan, IToken } from "../types/index.ts";

import { isDefined } from "@eoussama/core";
import { FIRST_GLYPH_BYTE, SHORT_CELL_HEIGHT, TILDE_BYTE } from "@satd/fonts";
import { EAlignment } from "@satd/model";

import { EMPTY_FONT_BUFFER, LINE_GAP, MAX_MEASURED_LENGTH, RIGHT_JUSTIFY_WRAP, TOKEN_LENGTH } from "../consts/index.ts";
import { ETokenKind } from "../enums/index.ts";
import { isFontBufferEmptied } from "./buffer.helper.ts";
import { getAdvance } from "./font-state.helper.ts";
import { insertKeyNames, isKeyToken } from "./key.helper.ts";
import { toFontBuffer } from "./print.helper.ts";
import { applyToken, parseToken } from "./token.helper.ts";



// Every sum and product here is rounded to 32 bits with Math.fround, at the step the game rounds it at.
// A line breaks where a width passes a limit, so a last digit that differs from the game's can move a word to another line.

/**
 * @description
 * The byte of the space, the one byte a line can break at
 */
const SPACE_BYTE = FIRST_GLYPH_BYTE;

/**
 * @description
 * The kinds of token the game remembers the letter of, to put the token back in front of the next line
 */
const CARRIED_KINDS: ReadonlyArray<number> = [ETokenKind.COLOR, ETokenKind.LIGHTER];

/**
 * @description
 * Check if a piece ends at a byte: at a space, or at the tilde that opens a token
 *
 * @param byte - The byte
 * @returns True if a run of glyphs stops there, false otherwise
 */
function isStop(byte: number): boolean {
  return byte === SPACE_BYTE || byte === TILDE_BYTE;
}

/**
 * @description
 * Find where the run of glyphs at a place of a text stops: at the next space, the next tilde or the end of the text
 *
 * @param bytes - The bytes of the text
 * @param start - The place to look from
 * @returns The place of the space or of the tilde, or the length of the text
 */
function findStop(bytes: ReadonlyArray<number>, start: number): number {
  let place = start;

  while (place < bytes.length && !isStop(bytes[place] ?? SPACE_BYTE)) {
    place++;
  }

  return place;
}

/**
 * @description
 * Check if a key token begins in a part of a text, or right after it
 *
 * @param bytes - The bytes of the text
 * @param start - Where the part starts
 * @param end - Where the part ends
 * @returns True if one does, false otherwise
 */
function holdsKeyToken(bytes: ReadonlyArray<number>, start: number, end: number): boolean {
  for (let place = start; place <= end; place++) {
    if (isKeyToken(bytes, place)) {
      return true;
    }
  }

  return false;
}

/**
 * @description
 * List the tokens that open in a part of a text.
 * A token that opens before the end of the part and closes after it is listed too, which is how the game reads it.
 *
 * @param bytes - The bytes of the text
 * @param start - Where the part starts
 * @param end - Where the part ends
 * @returns The tokens, in the order they come
 */
function findTokens(bytes: ReadonlyArray<number>, start: number, end: number): Array<IToken> {
  const tokens: Array<IToken> = [];
  let place = start;

  while (place < end) {
    const token = bytes[place] === TILDE_BYTE ? parseToken(bytes, place) : null;

    if (isDefined(token)) {
      tokens.push(token);
    }

    place = token?.end ?? place + 1;
  }

  return tokens;
}

/**
 * @description
 * Tell the width a line starts with: its own place on the screen for text aligned to the left, 0 otherwise
 *
 * @param state - The state of the font code
 * @param x - Where the text is anchored, in pixels
 * @returns The width a line has before anything is put on it
 */
function toStartWidth(state: IFontState, x: number): number {
  return state.alignment === EAlignment.CENTER || state.alignment === EAlignment.RIGHT ? 0 : x;
}

/**
 * @description
 * Tell the limit the width of a line may not pass
 *
 * @param state - The state of the font code
 * @param x - Where the text is anchored, in pixels
 * @returns The limit, in pixels
 */
function toLimit(state: IFontState, x: number): number {
  if (state.alignment === EAlignment.CENTER) {
    return state.centerSize;
  }

  return state.alignment === EAlignment.RIGHT ? Math.fround(x - RIGHT_JUSTIFY_WRAP) : state.wrapEdge;
}

/**
 * @description
 * Tell where the left end of a line is drawn, from the width the game measured for it
 *
 * @param state - The state of the font code
 * @param x - Where the text is anchored, in pixels
 * @param width - The width of the line
 * @returns The left end of the line, in pixels
 */
function toLineStart(state: IFontState, x: number, width: number): number {
  if (state.alignment === EAlignment.CENTER) {
    return Math.fround(x - Math.fround(width * 0.5));
  }

  return state.alignment === EAlignment.RIGHT ? Math.fround(x - width) : x;
}

/**
 * @description
 * Tell the color a line hands on to the next one: its own, after each of its tokens in turn.
 * The game works it out as it writes the line to its font buffer. When the line ended on a button that goes
 * to the next line, the game still holds that button, and takes the first token of the line for it: that token is skipped.
 * A copy of the line that has a token lets go of the button before the line is written, and so does emptying the buffer.
 * Emptying a buffer that holds one print with no byte in it and nothing else would not, which is not followed here.
 *
 * @param color - The color the line starts in
 * @param tokens - The tokens of the line
 * @param skipsFirst - Whether the first token is skipped
 * @returns The color the next line starts in
 */
function toCarriedColor(color: TColor, tokens: ReadonlyArray<IToken>, skipsFirst: boolean): TColor {
  return tokens.slice(skipsFirst ? 1 : 0).reduce(applyToken, color);
}

/**
 * @description
 * Tell the distance from the top of one line to the top of the next, in pixels.
 * It is half the height of a short glyph and the gap under a line, times the scale down: 18 times the scale.
 * See "The line pitch" in docs/rendering/text.md.
 *
 * @param state - The state of the font code
 * @returns The pitch of the lines, in pixels
 */
export function getLinePitch(state: IFontState): number {
  const half = Math.fround(Math.fround(state.scale.y * SHORT_CELL_HEIGHT) / 2);

  return Math.fround(half + Math.fround(state.scale.y * LINE_GAP));
}

/**
 * @description
 * Measure how far a run of glyphs takes the pen
 *
 * @param state - The state of the font code
 * @param bytes - The bytes of the text
 * @param start - Where the run starts
 * @param end - Where it ends
 * @returns The width of the run, in pixels
 */
function measureRun(state: IFontState, bytes: ReadonlyArray<number>, start: number, end: number): number {
  let width = 0;

  for (let place = start; place < end; place++) {
    width = Math.fround(width + getAdvance(state, bytes[place] ?? SPACE_BYTE));
  }

  return width;
}

/**
 * @description
 * Measure the piece of a text that starts at a place, the way the game does to decide if it fits on the line.
 * A piece is at most one token followed by a run of glyphs. The token has no width, and the run ends at a space,
 * at the next tilde or at the end of the text, so a second token right after the first makes a piece with no width.
 * The game measures a copy of at most 399 bytes, in which it puts the names of keys first:
 * a k that stands between two tokens is taken out there with the token after it, and the piece is measured wrong.
 * The names change nothing of a piece no key token begins in or right after, and such a piece is measured where it stands.
 * See "Measuring a piece" in docs/rendering/layout.md.
 *
 * @param state - The state of the font code
 * @param bytes - The bytes of the text
 * @param start - The place the piece starts at
 * @returns The width of the piece, in pixels
 */
export function measurePiece(state: IFontState, bytes: ReadonlyArray<number>, start: number): number {
  const end = Math.min(bytes.length, start + MAX_MEASURED_LENGTH);
  const from = bytes[start] === TILDE_BYTE ? Math.min(parseToken(bytes, start).end, end) : start;
  const stop = Math.min(findStop(bytes, from), end);

  if (holdsKeyToken(bytes, start, stop)) {
    const copy = insertKeyNames(bytes.slice(start, end), state.keyNames);
    const first = copy[0] === TILDE_BYTE ? parseToken(copy, 0).end : 0;

    return measureRun(state, copy, first, findStop(copy, first));
  }

  return measureRun(state, bytes, from, stop);
}

/**
 * @description
 * Break a text into lines the way the game does, and tell where each line is drawn.
 * The game takes the text piece by piece. A piece that would take the line past its limit ends the line,
 * unless it is the first of the line, and so does a new line token. A space is counted with the word before it.
 * A text that ends in a space loses its last line, since a line is drawn only when a piece runs to the end of the text.
 * When a line ends and a color token was seen, the game puts that token back in front of the rest of the text,
 * which it rebuilds in a buffer of 256 bytes without checking that it fits. Here the rest is kept whatever its length.
 * A line hands the color it ends in on to the next line, unless the game's font buffer last ended on a copy
 * when it was emptied: the next line then starts in the color this one started in. An outlined line of 8 bytes
 * or more always empties the buffer between two of its own prints, so it never hands its color on.
 * A new line token written longer than three bytes is written to the buffer with the line it ends.
 * When the game empties the buffer it reads that token as a new line once more, which can cut 3 bytes off the rest
 * of the text, or add a line to the text the game prints next. That is not followed here.
 * See "The loop" and "Where each line is drawn" in docs/rendering/layout.md,
 * "Colors across lines" in docs/rendering/tokens.md and "The font buffer" in docs/rendering/order.md.
 *
 * @param state - The state of the font code
 * @param text - The bytes of the text, as they are handed to the font code
 * @param position - Where the text is anchored, in pixels
 * @param buffer - The game's font buffer, as the text finds it
 * @param measures - How wide the pieces of the text are that were measured before, by the place each starts at.
 * What is measured here is added to it. How wide a piece is does not depend on where the text stands.
 * @param spans - Where each line lies in the text, for whoever asks for it with a list, which is added to.
 * What the game begins after the last line and never draws, as what comes after a new line token that ends the text, is told there too.
 * @returns The lines of the text, from the top one down
 */
export function breakLines(state: IFontState, text: ReadonlyArray<number>, position: IVector2, buffer: IFontBuffer = EMPTY_FONT_BUFFER, measures: Map<number, number> = new Map(), spans?: Array<ILineSpan>): Array<ILine> {
  const lines: Array<ILine> = [];
  const origin = toStartWidth(state, position.x);
  const limit = toLimit(state, position.x);
  const pitch = getLinePitch(state);
  const space = getAdvance(state, SPACE_BYTE);
  const hasCopies = state.shadow !== 0 || state.outline !== 0;
  let bytes = text;
  let isRebuilt = false;
  let cursor = 0;
  let start = 0;
  let isFirst = true;
  let carried: TNullable<number> = null;
  let width = origin;
  let top = position.y;
  let color = state.color;
  let found = buffer;
  // How much further on in the text a byte stands than in what was rebuilt of it, and how many bytes the game put back at the start of the line.
  let shift = 0;
  let restored = 0;
  let isDone = false;

  const noteLine = (line: ILineSpan["line"], isDrawn: boolean): void => {
    spans?.push({ line, start: start + restored + shift, restored, isDrawn });
    restored = 0;
  };

  // Once the rest of the text was rebuilt behind a color token, a place in it is no longer a place in the text.
  const readMeasure = (): number => {
    const measure = (isRebuilt ? undefined : measures.get(cursor)) ?? measurePiece(state, bytes, cursor);

    if (!isRebuilt) {
      measures.set(cursor, measure);
    }

    return measure;
  };

  while (cursor < bytes.length) {
    const opening = cursor;
    const measure = readMeasure();
    const token = bytes[cursor] === TILDE_BYTE ? parseToken(bytes, cursor) : null;
    const isNewLine = token?.kind === ETokenKind.NEW_LINE;
    const isButton = token?.kind === ETokenKind.BUTTON;

    cursor = token?.end ?? cursor;
    carried = isDefined(token) && CARRIED_KINDS.includes(token.kind) ? token.letter : carried;

    // "The first piece of a line always fits" and "What ~n~ does" in docs/rendering/layout.md:
    // the width test is skipped for the first piece of a line, and a new line token ends the line whatever its width.
    if ((Math.fround(width + measure) > limit && !isFirst) || isNewLine) {
      // The game steps back three bytes over the token it has just read, whatever the token's real length.
      // Here it steps back no further than the token's own tilde, where a token the text leaves open is shorter than that.
      const back = Math.max(cursor - TOKEN_LENGTH, opening);

      // "A button moves to the next line" in docs/rendering/layout.md: a button whose piece does not fit starts the next line.
      cursor = isButton ? back : cursor;

      // The line holds the bytes up to the cursor, or up to just before the token for a new line.
      // A token that opens before that place and closes after it is written whole.
      const cut = isNewLine ? back : cursor;
      const tokens = findTokens(bytes, start, cut);
      const end = Math.max(cut, tokens.at(-1)?.end ?? start);

      // "A space is counted with the word before it" in docs/rendering/layout.md:
      // text aligned to the right gives back the space it counted with its last word, also when it counted none.
      width = state.alignment === EAlignment.RIGHT ? Math.fround(width - space) : width;

      const line: ILine = { bytes: bytes.slice(start, end), x: toLineStart(state, position.x, width), y: top, width, color, size: cut - start, buffer: found };

      // A line that ended on a button and has no copy keeps the game holding that button while it is written,
      // unless the font buffer is emptied for it.
      const holdsButton = isButton && !hasCopies && !isFontBufferEmptied(found, state.sheet, line.size);

      // "When the first rule is switched off" in docs/rendering/tokens.md: the line is written to the font buffer
      // after its copies, and hands no color on while the buffer last ended on a copy when it was emptied.
      lines.push(line);
      noteLine(line, true);
      found = toFontBuffer(state, line);
      color = found.emptiedOnCopy ? color : toCarriedColor(color, tokens, holdsButton);

      if (isDefined(carried)) {
        // "Colors across lines" in docs/rendering/tokens.md: the last color token is written again in front of the rest.
        // The game writes the token and the byte that ends a text at the start of its buffer, then appends the rest.
        // When the text already is that buffer and the rest starts right after the token, that byte has just
        // overwritten the first byte of the rest: nothing is appended, and the rest of the text is lost.
        const rest = isRebuilt && cursor === TOKEN_LENGTH ? [] : bytes.slice(cursor);

        bytes = [TILDE_BYTE, carried, TILDE_BYTE, ...rest];
        shift += cursor - TOKEN_LENGTH;
        restored = TOKEN_LENGTH;
        isRebuilt = true;
        cursor = 0;
        carried = null;
      }

      top = Math.fround(top + pitch);
      width = origin;
      start = cursor;
      isFirst = true;
    }
    else {
      width = Math.fround(width + measure);
      cursor = findStop(bytes, cursor);

      // "A string that ends in a space loses its last line" in docs/rendering/layout.md:
      // the last line is drawn only when a piece runs to the end of the text, not when a space does.
      if (cursor === bytes.length) {
        const line: ILine = { bytes: bytes.slice(start), x: toLineStart(state, position.x, width), y: top, width, color, size: cursor - start, buffer: found };

        lines.push(line);
        noteLine(line, true);
        isDone = true;
      }
      else {
        const isSpace = bytes[cursor] === SPACE_BYTE;

        width = isSpace ? Math.fround(width + space) : width;
        cursor += isSpace ? 1 : 0;
        isFirst = false;
      }
    }
  }

  if (!isDone) {
    noteLine({ bytes: bytes.slice(start), x: toLineStart(state, position.x, width), y: top }, false);
  }

  return lines;
}
