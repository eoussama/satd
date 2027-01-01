import type { TNullable } from "@eoussama/core";
import type { ITextLayout, ITracedLine } from "@satd/layout";
import type { ITextDraw } from "@satd/model";
import type { IPoint } from "@satd/viewport";

import type { TViewMode } from "../enums/view-mode.enum.ts";
import type { IScreenLayout } from "../types/layout.type.ts";
import type { IShownLine, IShownText, ITyped, ITypedCode } from "../types/typing.type.ts";

import { decodeText, encodeText } from "@satd/fonts";
import { ELayoutKind, ETokenKind, listCodes, traceText } from "@satd/layout";
import { EViewMode } from "../enums/view-mode.enum.ts";
import { placePieces, splitAtButtons } from "../stage/outline-line.helper.ts";
import { getTextExtent } from "../textdraw/extent.helper.ts";
import { findSentEnd } from "../textdraw/sent.helper.ts";
import { toDrawnPlace } from "./drawn.helper.ts";



/*
 * Where a caret stands in the text that is typed on the canvas, and which place of the text is where the pointer is.
 * The layout package tells it for a text as the game draws it. Here comes to it what the editor draws otherwise: what is left out while one types,
 * the spaces at the end, which are not sent, and the letters of the outline view, which are not the game's.
 */

/**
 * @description
 * A key token, which is taken out of a text together with the name after it, since the editor knows no names of keys
 */
const KEY_TOKEN = "~k~";

/**
 * @description
 * What a line says, and how much of that stands before each of its places
 */
interface ILineLetters {

  /**
   * @description
   * What it says before, between and after its buttons
   */
  readonly parts: ReadonlyArray<string>;

  /**
   * @description
   * For each place, the last from the end of the line: which of these it is in, and how many letters of that stand before it
   */
  readonly places: ReadonlyArray<readonly [part: number, letters: number]>;
}

/**
 * @description
 * Count the letters of a line before each of its places
 *
 * @param source - The line, as it is written
 * @returns What it says and how much of it stands before each place
 */
function countLetters(source: string): ILineLetters {
  const parts = [""];
  const places: Array<readonly [part: number, letters: number]> = [];

  const say = (from: number, to: number): void => {
    const last = parts.length - 1;
    const said = parts[last] ?? "";

    // What is no code has a byte for each of its units.
    for (let place = from; place < to; place++) {
      places.push([last, said.length + place - from]);
    }

    parts[last] = said + decodeText(encodeText(source.slice(from, to)).bytes);
  };

  const end = listCodes(source).reduce((from, code) => {
    say(from, code.start);

    const at = [parts.length - 1, parts.at(-1)?.length ?? 0] as const;

    places.push(...Array.from<typeof at>({ length: code.end - code.start }).fill(at));

    if (code.kind === ETokenKind.BUTTON && !source.startsWith(KEY_TOKEN, code.start)) {
      parts.push("");
    }

    return code.end;
  }, 0);

  say(end, source.length);
  places.push([parts.length - 1, parts.at(-1)?.length ?? 0]);

  return { parts, places };
}

/**
 * @description
 * Tell where a caret stands along a line of the outline view. Its letters are those of the interface, stretched to what the game makes the line:
 * a caret is as far along them as the letters before it reach.
 *
 * @param source - The line, as it is written
 * @param line - Where a caret stands along it among the game's letters, which is where it stands beside a space that is not written here
 * @param laid - The layout of the text
 * @param index - Which line of it that is
 * @param measure - Measures how wide some words are in the font of the interface
 * @returns Tells where a caret stands at a place counted from the start of the line, or null where the line is not written as its tokens say
 */
function outlineLine(source: string, line: ITracedLine, laid: ITextLayout, index: number, measure: (text: string) => number): TNullable<(place: number) => number> {
  const rect = line.isDrawn ? getTextExtent(laid).lines[index] ?? null : null;
  const [parts] = splitAtButtons(decodeText(laid.lines[index]?.bytes ?? []), null);
  const letters = countLetters(source);

  if (rect === null || parts.length !== letters.parts.length || parts.some(({ text }, part) => text !== letters.parts[part])) {
    return null;
  }

  const pieces = placePieces(laid, index, parts, rect, measure);

  return (place) => {
    const [part, count] = letters.places[place] ?? [0, 0];
    const piece = pieces.length === parts.length ? pieces[part] ?? null : null;
    const before = count - (piece?.skipped ?? 0);

    return piece === null || piece.width === 0 || before < 0 || before > piece.text.length
      ? line.stops[place] ?? line.stops.at(-1) ?? rect.x
      : piece.rect.x + measure(piece.text.slice(0, before)) / piece.width * piece.rect.width;
  };
}

/**
 * @description
 * Tell where a caret stands at every place of the text that is typed
 *
 * @param textdraw - The TextDraw, as it is drawn
 * @param typed - What is typed
 * @param layout - The layout of the document, as it is drawn
 * @param mode - The view the stage shows
 * @param measure - Measures how wide some words are in the font of the interface
 * @returns Where a caret stands, or null for what is no text
 */
export function traceShown(textdraw: ITextDraw, typed: ITyped, layout: IScreenLayout, mode: TViewMode, measure: (text: string) => number): TNullable<IShownText> {
  const text = typed.drawn ?? typed.text;
  const sent = findSentEnd(text);
  const trace = traceText({ ...textdraw, text: text.slice(0, sent) }, layout.data, layout.screen);
  const laid = layout.layouts.get(textdraw.id);

  if (trace === null) {
    return null;
  }

  const places = Array.from({ length: typed.text.length + 1 }, (_, place) => toDrawnPlace(place, typed.cuts));

  const lines = trace.lines.map((line, index): IShownLine => {
    const next = trace.lines[index + 1]?.start ?? null;
    const isWrapped = next === line.end;
    const outlined = mode === EViewMode.OUTLINE && laid?.kind === ELayoutKind.TEXT ? outlineLine(text.slice(line.start, line.end), line, laid, index, measure) : null;

    return {
      // What is left out stands before the letter after it, on the line of that.
      start: index === 0 ? 0 : places.findIndex(place => place >= line.start),
      end: next === null ? typed.text.length : isWrapped ? places.findIndex(place => place >= line.end) : places.findLastIndex(place => place <= line.end),
      isWrapped,
      top: line.top,

      toX(place: number): number {
        const at = places[place] ?? text.length;
        const count = Math.max(0, Math.min(at, line.end) - line.start);
        const x = outlined?.(count) ?? line.stops[count] ?? line.stops.at(-1) ?? 0;

        // The spaces at the end of a text are not sent. The caret goes on by each of them all the same.
        return x + Array.from(text.slice(line.end, Math.max(at, line.end))).filter(character => character === " ").length * trace.space;
      },
    };
  });

  return { lines, pitch: trace.pitch };
}

/**
 * @description
 * Find the line a place of the text is on
 *
 * @param shown - Where a caret stands
 * @param place - The place
 * @returns The line, by its number
 */
export function findLine(shown: IShownText, place: number): number {
  return Math.max(0, shown.lines.findLastIndex(({ start }) => start <= place));
}

/**
 * @description
 * Tell where a caret stands at a place of the text
 *
 * @param shown - Where a caret stands
 * @param place - The place
 * @returns The number of the line it is on, how far across it is and the top of the line, in world units
 */
export function standAt(shown: IShownText, place: number): { readonly line: number; readonly x: number; readonly top: number } {
  const index = findLine(shown, place);
  const line = shown.lines[index];

  return { line: index, x: line?.toX(Math.min(place, line.end)) ?? 0, top: line?.top ?? 0 };
}

/**
 * @description
 * Find the place of a line that is nearest to a place across. Of several in one spot it is the first, which is before a code and not in it.
 * The last place of a line that wrapped is on the next one.
 *
 * @param shown - Where a caret stands
 * @param index - The number of the line
 * @param x - The place across, in world units
 * @returns The place in the text
 */
export function findOnLine(shown: IShownText, index: number, x: number): number {
  const line = shown.lines[index];

  if (line === undefined) {
    return 0;
  }

  let nearest = line.start;
  let distance = Infinity;

  for (let place = line.start; place <= line.end; place++) {
    const away = Math.abs(line.toX(place) - x);

    if (away < distance && !(line.isWrapped && place === line.end && place > line.start)) {
      nearest = place;
      distance = away;
    }
  }

  return nearest;
}

/**
 * @description
 * Find the line a place of the canvas is on, which is the first one above all of them and the last one below
 *
 * @param shown - Where a caret stands
 * @param y - The place down, in world units
 * @returns The number of the line
 */
function findLineAt(shown: IShownText, y: number): number {
  return Math.max(0, shown.lines.findLastIndex(({ top }) => shown.pitch < 0 ? y <= top : y >= top));
}

/**
 * @description
 * Find the place of the text a caret goes to that is put somewhere on the canvas
 *
 * @param shown - Where a caret stands
 * @param point - Where it is put, in world units
 * @returns The place in the text
 */
export function findPlaceAt(shown: IShownText, point: IPoint): number {
  return findOnLine(shown, findLineAt(shown, point.y), point.x);
}

/**
 * @description
 * Find the letter that is somewhere on the canvas, or the one next to it on its line: a word is taken by what the pointer is on, and not by where a caret would go
 *
 * @param shown - Where a caret stands
 * @param point - Where it is, in world units
 * @returns The place the letter starts at, or null on a line with no letter
 */
export function findLetterAt(shown: IShownText, point: IPoint): TNullable<number> {
  const line = shown.lines[findLineAt(shown, point.y)];
  let nearest: TNullable<number> = null;
  let distance = Infinity;

  if (line === undefined) {
    return null;
  }

  for (let place = line.start; place < line.end; place++) {
    const [from, to] = [line.toX(place), line.toX(place + 1)];
    const away = from === to ? Infinity : Math.max(Math.min(from, to) - point.x, point.x - Math.max(from, to), 0);

    if (away < distance) {
      nearest = place;
      distance = away;
    }
  }

  return nearest;
}

/**
 * @description
 * Find the end of a line for the key that goes there. On one that wrapped it is before the space or the code it wrapped at: the place after that is on the next line.
 *
 * @param shown - Where a caret stands
 * @param codes - What stands in the text that is no letter
 * @param index - The number of the line
 * @returns The place in the text
 */
export function findLineEnd(shown: IShownText, codes: ReadonlyArray<ITypedCode>, index: number): number {
  const line = shown.lines[index];

  if (line === undefined || !line.isWrapped) {
    return line?.end ?? 0;
  }

  const code = codes.find(({ end, start }) => start < line.end && end >= line.end);

  return Math.max(line.start, code?.start ?? line.end - 1);
}
