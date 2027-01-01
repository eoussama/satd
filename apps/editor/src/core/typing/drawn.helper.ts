import type { TNullable } from "@eoussama/core";

import type { IDrawnText, ITypedCode, TTextRange } from "../types/typing.type.ts";

import { getByteLength } from "@satd/fonts";
import { ETokenKind, listCodes } from "@satd/layout";
import { MAX_KEY_TOKEN_TEXT_LENGTH, MAX_TEXT_LENGTH, MAX_TILDE_CODE_LENGTH } from "@satd/model";
import { LINE_BREAK } from "../consts/typing.const.ts";
import { countSentBytes } from "../textdraw/sent.helper.ts";
import { toDocumentText, toMaskedText } from "./break.helper.ts";



/*
 * What is drawn of a text while it is typed. That is the text as the game draws it, but where the client would put a message in place of it:
 * for a code that is only begun, for a tilde alone, for a text that is too long. The canvas would jump to the message and back with every code somebody types.
 * So what is wrong is left out of what is drawn for as long as one types. The document has all of it, and once the typing ends the canvas shows what the game does.
 */

/**
 * @description
 * What a code is written between
 */
const TILDE = "~";

/**
 * @description
 * What stands in the place of something that is not looked at
 */
const BLANK = "_";

/**
 * @description
 * How the tildes of a text go together
 */
interface IPairing {

  /**
   * @description
   * The places of those that end a code
   */
  readonly closing: ReadonlySet<number>;

  /**
   * @description
   * The places of those that have no other one
   */
  readonly stray: ReadonlyArray<number>;
}

/**
 * @description
 * Pair the tildes of a text from its start, as the client does. One is alone where there is none after it, none before the next new line,
 * or none as near as a code may be long. The client gives up on such a text, and here the next tilde begins anew.
 *
 * @param masked - The text, with its new lines masked
 * @returns How the tildes go together
 */
function pairTildes(masked: string): IPairing {
  const closing = new Set<number>();
  const stray: Array<number> = [];
  let opening = masked.indexOf(TILDE);

  while (opening !== -1) {
    const next = masked.indexOf(TILDE, opening + 1);
    const inside = next === -1 ? "" : masked.slice(opening + 1, next);

    if (next === -1 || inside.includes("\n") || getByteLength(inside) > MAX_TILDE_CODE_LENGTH) {
      stray.push(opening);
      opening = next;
    }
    else {
      closing.add(next);
      opening = masked.indexOf(TILDE, next + 1);
    }
  }

  return { closing, stray };
}

/**
 * @description
 * Blank some parts of a text, with every other place as it was
 *
 * @param text - The text
 * @param ranges - The parts
 * @returns The text, as long as it was
 */
function blankOut(text: string, ranges: ReadonlyArray<TTextRange>): string {
  return ranges.reduce((held, [start, end]) => `${held.slice(0, start)}${BLANK.repeat(end - start)}${held.slice(end)}`, text);
}

/**
 * @description
 * Leave some parts out of a text
 *
 * @param text - The text
 * @param cuts - The parts, from the start on
 * @returns What is left
 */
function leaveOut(text: string, cuts: ReadonlyArray<TTextRange>): string {
  let kept = "";
  let last = 0;

  for (const [start, end] of cuts) {
    kept += text.slice(last, start);
    last = end;
  }

  return kept + text.slice(last);
}

/**
 * @description
 * Find the code that is being typed: what stands between a tilde and the caret, with no space in it, where the tildes do not go together with it and do better without it
 *
 * @param masked - The text, with its new lines masked
 * @param caret - Where the caret is
 * @param pairing - How its tildes go together
 * @returns The code as far as it is typed, or null when none is
 */
function findOpen(masked: string, caret: number, pairing: IPairing): TNullable<TTextRange> {
  const opening = caret === 0 ? -1 : masked.lastIndexOf(TILDE, caret - 1);
  const inside = masked.slice(opening + 1, caret);

  if (pairing.stray.length === 0 || opening === -1 || pairing.closing.has(opening) || inside.length > MAX_TILDE_CODE_LENGTH || /\s/.test(inside)) {
    return null;
  }

  const open: TTextRange = [opening, caret];

  return pairTildes(blankOut(masked, [open])).stray.length < pairing.stray.length ? open : null;
}

/**
 * @description
 * List the new lines of a text
 *
 * @param masked - The text, with its new lines masked
 * @returns The new lines
 */
function listBreaks(masked: string): Array<ITypedCode> {
  return Array.from(masked.matchAll(/\n{3}/g), ({ index }) => ({ start: index, end: index + LINE_BREAK.length, kind: ETokenKind.NEW_LINE, color: null, isBreak: true, isStray: false }));
}

/**
 * @description
 * Find where a text has to end for the game to take it, which is never within a code
 *
 * @param text - The text
 * @param cuts - What is left out of it already
 * @returns The place, or the length of the text where the game takes all of it
 */
function findLimit(text: string, cuts: ReadonlyArray<TTextRange>): number {
  if (countSentBytes(leaveOut(text, cuts)) <= MAX_TEXT_LENGTH) {
    return text.length;
  }

  const isCut = (place: number): boolean => cuts.some(([start, end]) => place >= start && place < end);
  const tildes: Array<number> = [];
  let bytes = 0;
  let place = 0;

  for (const character of text) {
    const size = isCut(place) ? 0 : getByteLength(character);

    if (bytes + size > MAX_TEXT_LENGTH) {
      break;
    }

    if (size > 0 && character === TILDE) {
      tildes.push(place);
    }

    bytes += size;
    place += character.length;
  }

  return tildes.length % 2 === 0 ? place : tildes.at(-1) ?? place;
}

/**
 * @description
 * Tell what is drawn of a text while it is typed, and what stands in it that is no letter:
 *
 * - A code that is only begun is left out, as far as it is typed.
 * - So is a tilde that has no other, by itself: the letters after it show.
 * - A key makes the client refuse a text of more than 255 characters. The keys are left out of such a one.
 * - What comes after the 799 characters the game takes is left out.
 *
 * @param value - What the field holds
 * @param caret - Where the caret is in the text of the document
 * @returns What is drawn, and what stands in the text
 */
export function toDrawn(value: string, caret: number): IDrawnText {
  const text = toDocumentText(value);
  const masked = toMaskedText(value);
  const pairing = pairTildes(masked);
  const open = findOpen(masked, caret, pairing);
  const stray = (open === null ? pairing : pairTildes(blankOut(masked, [open]))).stray.map((place): TTextRange => [place, place + 1]);
  const wrong = [...open === null ? [] : [open], ...stray];
  const cuts = [...wrong];

  const codes = [
    ...listCodes(blankOut(masked, wrong)).map((code): ITypedCode => ({ ...code, isBreak: false, isStray: false })),
    ...listBreaks(masked),
    ...stray.map(([start, end]): ITypedCode => ({ start, end, kind: null, color: null, isBreak: false, isStray: true })),
  ].sort((first, second) => first.start - second.start);

  const keys = codes.filter(({ isStray, start }) => !isStray && /^~k/i.test(text.slice(start, start + 2)));
  const order = (): void => {
    cuts.sort((first, second) => first[0] - second[0]);
  };

  order();

  if (keys.length > 0 && countSentBytes(leaveOut(text, cuts)) > MAX_KEY_TOKEN_TEXT_LENGTH) {
    cuts.push(...keys.map(({ start, end }): TTextRange => [start, end]));
    order();
  }

  const limit = findLimit(text, cuts);

  if (limit < text.length) {
    cuts.splice(0, cuts.length, ...cuts.filter(([start]) => start < limit), [limit, text.length]);
  }

  return { text, drawn: cuts.length === 0 ? null : leaveOut(text, cuts), cuts, open, codes };
}

/**
 * @description
 * Tell where a place of the text is in what is drawn of it. One in something that is left out is where that would be.
 *
 * @param place - The place in the text
 * @param cuts - What is left out
 * @returns The place in what is drawn
 */
export function toDrawnPlace(place: number, cuts: ReadonlyArray<TTextRange>): number {
  return cuts.reduce((moved, [start, end]) => moved - Math.max(0, Math.min(place, end) - start), place);
}
