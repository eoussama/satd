import type { TNullable } from "@eoussama/core";
import type { IFontData } from "@satd/fonts";
import type { ITextDraw } from "@satd/model";

import type { IFontState, ILineSpan, IScreen, ITextCode, ITextTrace, ITracedLine, TKeyNames } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { encodeText, FIRST_GLYPH_BYTE, TILDE_BYTE } from "@satd/fonts";

import { BUTTON_WIDTH, EMPTY_FONT_BUFFER, NO_KEY_NAMES, TOKEN_LENGTH } from "../consts/index.ts";
import { getAdvance, toFontState } from "./font-state.helper.ts";
import { insertKeyNames, isKeyToken } from "./key.helper.ts";
import { breakLines, getLinePitch } from "./line.helper.ts";
import { toTextPosition } from "./screen.helper.ts";
import { checkText, isTextPrinted } from "./text.helper.ts";
import { parseToken } from "./token.helper.ts";



// Where a caret stands in a text, for whoever types in it. The game knows of no such thing. It is read off the lines the game breaks the text into
// and the steps its pen takes along them, and changes neither: see "Where a caret stands" in docs/rendering/layout.md.

/**
 * @description
 * The byte of the space
 */
const SPACE_BYTE = FIRST_GLYPH_BYTE;

/**
 * @description
 * What a token is written between
 */
const TILDE = "~";

/**
 * @description
 * Tell which byte of a text each of its places is. A character the game has no byte for lies where the byte after it does.
 *
 * @param text - The text
 * @returns The place among the bytes for each place of the text, the one after its last character included
 */
export function toBytePlaces(text: string): Array<number> {
  const unsent = new Map(encodeText(text).unencodable.map(({ index, character }) => [index, character.length]));
  const places: Array<number> = [];
  let byte = 0;
  let next = 0;

  for (let place = 0; place <= text.length; place++) {
    places.push(byte);
    next = Math.max(next, place + (unsent.get(place) ?? 0));
    byte += place < next ? 0 : 1;
  }

  return places;
}

/**
 * @description
 * Take the pen along a line the way the game prints it, and note where it is before each byte of the text and after the last one.
 * A token moves it by nothing, and all of it lies where the pen is, but for the token of a button, which moves it once it is over.
 *
 * @param state - The state of the font code
 * @param span - The line, with where it lies in the text
 * @returns Where the pen is, across the screen, in pixels
 */
function walkLine(state: IFontState, span: ILineSpan): Array<number> {
  const { line: { bytes, x }, restored } = span;
  const stops: Array<number> = [];
  let pen = x;
  let place = restored;

  while (place < bytes.length) {
    const token = bytes[place] === TILDE_BYTE ? parseToken(bytes, place) : null;
    const end = token?.end ?? place + 1;

    stops.push(...Array.from<number>({ length: end - place }).fill(pen));

    if (isNil(token)) {
      pen = Math.fround(pen + getAdvance(state, bytes[place] ?? SPACE_BYTE));
    }
    else if (isDefined(token.button)) {
      pen = Math.fround(pen + Math.fround(state.outline + Math.fround(state.scale.y * BUTTON_WIDTH)));
    }

    place = end;
  }

  return [...stops, pen];
}

/**
 * @description
 * Tell where a caret stands at every place of a text: on which line, and how far across. It goes by the lines the game breaks the text into,
 * so it is where the letters are, to the last digit.
 *
 * - A token takes no room, and a caret stands in the same spot before and after it, unless it draws a button. A name that is put in place of a key token
 *   is as long as it is, and the caret stands before or after it.
 * - A character the game has no byte for takes no room either.
 * - Where a line wraps, the place after the space or the token it wrapped at is the start of the next line, so each place is in one spot.
 * - What the game draws no line for, such as what comes after a new line token that ends the text, has one here where the game would begin it.
 * - What the game loses of a text stands at the end of its last line.
 *
 * @param textdraw - The TextDraw
 * @param data - The widths of the glyphs
 * @param screen - The screen
 * @param keyNames - The name of the key to show for each action a key token can name
 * @returns Where a caret stands, or null for a sprite, for a model preview, and for a text the client does not take or puts a message in place of
 */
export function traceText(textdraw: ITextDraw, data: IFontData, screen: IScreen, keyNames: TKeyNames = NO_KEY_NAMES): TNullable<ITextTrace> {
  const { text } = textdraw;
  const state = toFontState(textdraw, data, screen, keyNames);
  const { bytes } = encodeText(text);
  const checked = checkText(bytes);

  // The client hands on the very bytes it was given where it has nothing against them.
  if (isNil(state) || checked.bytes !== bytes) {
    return null;
  }

  const named: Array<number> = [];
  const printed = checked.hasKeyToken ? insertKeyNames(bytes, keyNames, named) : bytes;
  const isPrinted = isTextPrinted(printed);
  const spans: Array<ILineSpan> = [];

  // Which byte of what is printed each place of the text is.
  const places = toBytePlaces(text).map(place => checked.hasKeyToken ? named[place] ?? printed.length : place);

  breakLines(state, printed, toTextPosition(textdraw.position, screen), EMPTY_FONT_BUFFER, undefined, spans);

  /**
   * @description
   * Find the first place of the text that is a byte of what is printed, or that comes after it
   *
   * @param byte - The byte, by its place
   * @returns The place in the text
   */
  const findPlace = (byte: number): number => {
    const found = places.findIndex(place => place >= byte);

    return found === -1 ? text.length : found;
  };

  const lines = spans.map((span, index): ITracedLine => {
    const walked = walkLine(state, span);
    const next = spans[index + 1]?.start ?? null;
    const start = index === 0 ? 0 : findPlace(span.start);
    // A token that is longer than three bytes is cut where a line ends at it: this line has all of it, and the next one starts within it.
    const last = Math.min(span.start + walked.length - 1, next ?? Infinity);
    const end = isNil(next) ? text.length : next === last ? findPlace(last) : places.findLastIndex(place => place <= last);

    return {
      start,
      end,
      stops: places.slice(start, end + 1).map(place => walked[Math.max(0, place - span.start)] ?? walked.at(-1) ?? span.line.x),
      top: span.line.y,
      isDrawn: span.isDrawn && isPrinted,
    };
  });

  return { lines, pitch: getLinePitch(state), space: getAdvance(state, SPACE_BYTE) };
}

/**
 * @description
 * List what stands in a text and is no letter: its tokens, as the client pairs the tildes from the start of the text, and the characters the game has no byte for.
 * A key token and the name of the action after it are one. A tilde with no partner is none of them.
 *
 * @param text - The text
 * @returns What there is, from the start of the text on
 */
export function listCodes(text: string): Array<ITextCode> {
  const codes: Array<ITextCode> = [];
  let opening = text.indexOf(TILDE);
  let closing = opening === -1 ? -1 : text.indexOf(TILDE, opening + 1);

  while (closing !== -1) {
    const { bytes } = encodeText(text.slice(opening, closing + 1));
    const { kind, color } = parseToken(bytes, 0);
    const isNamed = bytes.length === TOKEN_LENGTH && isKeyToken(bytes, 0) && text[closing + 1] === TILDE;
    const named = isNamed ? text.indexOf(TILDE, closing + 2) : -1;
    const end = (named === -1 ? closing : named) + 1;

    codes.push({ start: opening, end, kind, color });
    opening = text.indexOf(TILDE, end);
    closing = opening === -1 ? -1 : text.indexOf(TILDE, opening + 1);
  }

  const unsent = encodeText(text).unencodable.filter(({ index }) => !codes.some(({ start, end }) => index >= start && index < end));

  return [
    ...codes,
    ...unsent.map(({ index, character }): ITextCode => ({ start: index, end: index + character.length, kind: null, color: null })),
  ].sort((first, second) => first.start - second.start);
}
