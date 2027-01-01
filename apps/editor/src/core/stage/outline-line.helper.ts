import type { TNullable } from "@eoussama/core";
import type { ICutLine, ITextLayout, IToken } from "@satd/layout";
import type { TColor } from "@satd/model";
import type { IRect } from "@satd/viewport";

import type { IPieceOutline, IPieceRun, IPieceWords, TLineMeasure } from "../types/outline.type.ts";

import { decodeText } from "@satd/fonts";
import { applyToken, EPrintKind, ETokenKind, LIGHTER_TOKEN, SMALL_ONLY_TOKEN, TOKEN_BUTTONS, TOKEN_COLORS } from "@satd/layout";
import { toRect } from "../textdraw/bounds.helper.ts";



/*
 * A line of a text as the outline view has it: what it says in the interface font, as wide as the game makes the line, in one stretch, or in those its buttons
 * part it in. What writes it and what puts a caret in it have it from here, so that the one stands where the other does.
 */

/**
 * @description
 * The size letters are measured at, in pixels. It is large, so that what a display rounds of a letter's width
 * is a small part of it.
 */
export const MEASURE_SIZE = 100;

/**
 * @description
 * How many widths of lines are kept: those of a document that is full, and of what is typed for a good while.
 * A line that is dragged is measured once, and not with every frame.
 */
const LINES_KEPT = 5000;

/**
 * @description
 * What stands between two tildes of a text: a token, which the game draws no glyph for
 */
const TOKEN = /~[^~]*~/g;

/**
 * @description
 * A line that was parted at its buttons: what stands before, between and after them, and the color the line ends in, or null for that of the TextDraw
 */
type TSplitLine = readonly [parts: ReadonlyArray<IPieceWords>, color: TNullable<TColor>];

/**
 * @description
 * The colors of a stretch no token colors, which nearly every one is
 */
export const OWN_RUNS: ReadonlyArray<IPieceRun> = [{ start: 0, color: null }];

/**
 * @description
 * The token that makes a color lighter
 */
const LIGHTER: IToken = { kind: ETokenKind.LIGHTER, letter: LIGHTER_TOKEN.charCodeAt(0), end: 3, color: null, button: null };

/**
 * @description
 * Tell which color a token gives the letters after it
 *
 * @param token - The token
 * @param color - The color the letters before it have, or null for that of the TextDraw
 * @returns The color, or null for that of the TextDraw. One that only makes that lighter leaves it: it is not told here what it is.
 */
function readColor(token: string, color: TNullable<TColor>): TNullable<TColor> {
  const letter = token.charAt(1);
  const key = letter.toLowerCase();

  if (key === LIGHTER_TOKEN) {
    return color === null ? null : applyToken(color, LIGHTER);
  }

  return key === SMALL_ONLY_TOKEN && key !== letter ? color : TOKEN_COLORS[key] ?? color;
}

/**
 * @description
 * Add a color to those of a stretch, in place of one no letter had yet
 *
 * @param runs - The colors of the stretch
 * @param start - Which of its letters has the color first
 * @param color - The color, or null for that of the TextDraw
 * @returns The colors, which are the very ones there were where nothing changes
 */
function addRun(runs: ReadonlyArray<IPieceRun>, start: number, color: TNullable<TColor>): ReadonlyArray<IPieceRun> {
  const kept = runs.at(-1)?.start === start ? runs.slice(0, -1) : runs;

  return kept.at(-1)?.color === color && kept.length > 0 ? kept : start === 0 && color === null ? OWN_RUNS : [...kept, { start, color }];
}

/**
 * @description
 * Take some letters out of a stretch with the colors they have
 *
 * @param words - The stretch
 * @param start - The first of the letters
 * @param end - The place after the last of them
 * @returns What they say, with their colors from the first on
 */
function sliceWords(words: IPieceWords, start: number, end: number): IPieceWords {
  const { runs, text } = words;
  const isWhole = runs.length === 1 || (start === 0 && (runs.at(-1)?.start ?? 0) < end);
  // Nearly every stretch is taken whole, or without the spaces after it.
  const inside = isWhole
    ? runs
    : runs.filter((run, index) => run.start < Math.max(end, start + 1) && (runs[index + 1]?.start ?? Infinity) > start).map(run => ({ ...run, start: Math.max(0, run.start - start) }));

  return { text: text.slice(start, end), runs: inside };
}

/**
 * @description
 * Part what a line says at the tokens the game draws a button for in the place of a glyph, and leave out the others, with the colors the tokens give.
 * A tilde that closes a token opens no other.
 *
 * @param text - What the line says, with its tokens
 * @param color - The color the line starts in where a token before it gave it that, or null for the color of the TextDraw
 * @returns What stands before, between and after its buttons, all of it where it has none, and the color the line ends in
 */
export function splitAtButtons(text: string, color: TNullable<TColor>): TSplitLine {
  if (!text.includes("~")) {
    return [[{ text, runs: addRun([], 0, color) }], color];
  }

  const parts: Array<IPieceWords> = [];
  let said = "";
  let now = color;
  let runs = addRun([], 0, now);
  let last = 0;

  for (const { 0: token, index } of text.matchAll(TOKEN)) {
    said += text.slice(last, index);
    last = index + token.length;

    if (TOKEN_BUTTONS[token.charAt(1).toLowerCase()] !== undefined) {
      parts.push({ text: said, runs });
      said = "";
      runs = addRun([], 0, now);
    }
    else {
      now = readColor(token, now);
      runs = addRun(runs, said.length, now);
    }
  }

  return [[...parts, { text: said + text.slice(last), runs }], now];
}

/**
 * @description
 * Create what parts lines at their buttons, and keeps what came of each that has a token in it: the lines of a TextDraw that is dragged say the same with every frame
 *
 * @returns Parts a line, as splitAtButtons does
 */
export function createLineSplitter(): typeof splitAtButtons {
  const split = new Map<string, TSplitLine>();

  return (text, color) => {
    // One that starts in the color of a token is the next line of a text that has several.
    if (color !== null || !text.includes("~")) {
      return splitAtButtons(text, color);
    }

    const known = split.get(text) ?? splitAtButtons(text, color);

    if (split.size >= LINES_KEPT) {
      split.clear();
    }

    split.set(text, known);

    return known;
  };
}

/**
 * @description
 * Create what measures the lines in a font, which keeps how wide each is.
 * A line is measured as a whole and not letter by letter: the font draws some letters closer together, and once it is stretched
 * the line would end a few pixels short of where the game ends it.
 *
 * @param family - The font, as CSS names it
 * @returns Measures a line
 */
export function createLineMeasure(family: string): TLineMeasure {
  const widths = new Map<string, number>();

  return (context, text) => {
    const known = widths.get(text);

    if (known !== undefined) {
      return known;
    }

    if (widths.size >= LINES_KEPT) {
      widths.clear();
    }

    context.font = `${MEASURE_SIZE}px ${family}`;

    const width = context.measureText(text).width / MEASURE_SIZE;

    widths.set(text, width);

    return width;
  };
}

/**
 * @description
 * Put the stretches of a line together as one
 *
 * @param parts - The stretches
 * @returns What they say, with their colors
 */
function joinWords(parts: ReadonlyArray<IPieceWords>): IPieceWords {
  return parts.reduce<IPieceWords>((joined, { runs, text }) => ({
    text: joined.text + text,
    runs: runs.reduce((known, { color, start }) => addRun(known, joined.text.length + start, color), joined.runs),
  }), { text: "", runs: [] });
}

/**
 * @description
 * Where the letters of a stretch of a line are among the characters of the line
 */
interface IStretchPlaces {

  /**
   * @description
   * Where the stretch starts, which is after the button before it
   */
  readonly start: number;

  /**
   * @description
   * Where it ends, which is before the button after it
   */
  readonly end: number;

  /**
   * @description
   * Where each of its letters is
   */
  readonly letters: ReadonlyArray<number>;
}

/**
 * @description
 * Tell where the letters of a line are that it is parted into at its buttons, as splitAtButtons parts it
 *
 * @param text - What the line says, with its tokens
 * @returns The places of each stretch
 */
function listPlaces(text: string): Array<IStretchPlaces> {
  const stretches: Array<IStretchPlaces> = [];
  let letters: Array<number> = [];
  let start = 0;
  let last = 0;

  const add = (end: number): void => {
    letters.push(...Array.from({ length: end - last }, (_, place) => last + place));
  };

  for (const { 0: token, index } of text.matchAll(TOKEN)) {
    add(index);
    last = index + token.length;

    if (TOKEN_BUTTONS[token.charAt(1).toLowerCase()] !== undefined) {
      stretches.push({ start, end: index, letters });
      letters = [];
      start = last;
    }
  }

  add(text.length);

  return [...stretches, { start, end: text.length, letters }];
}

/**
 * @description
 * Tell what there is to see of a line that goes past an edge of the screen, and where. What the game leaves out is left out, and the rest is as wide as the game makes that.
 *
 * @param layout - The layout of the text
 * @param index - Which line of the text
 * @param cut - Which part of the line is drawn
 * @param parts - What the line says, parted at its buttons
 * @param rect - The rectangle around what the game draws for the line, in world units
 * @param measure - Measures how wide what a stretch says is
 * @returns The stretches from the left, with null for one of which nothing is there
 */
function placeCut(layout: ITextLayout, index: number, cut: ICutLine, parts: ReadonlyArray<IPieceWords>, rect: IRect, measure: (text: string) => number): Array<TNullable<IPieceOutline>> {
  const { pens } = cut;
  const places = listPlaces(decodeText(layout.lines[index]?.bytes ?? []));

  return parts.map((words, part) => {
    const { text } = words;
    const { end = 0, letters = [], start = 0 } = places[part] ?? {};
    const seen = Array.from(text, (_, letter) => letter).filter(letter => text[letter] !== " " && (letters[letter] ?? -1) >= cut.start && (letters[letter] ?? -1) < cut.end);
    const isAfterButton = part > 0 && start > cut.start;
    const isBeforeButton = part < parts.length - 1 && end < cut.end;
    // Beside a button the spaces count, as they do on a line that is there whole.
    const skipped = isAfterButton ? 0 : seen[0] ?? 0;
    const said = sliceWords(words, skipped, isBeforeButton ? text.length : (seen.at(-1) ?? -1) + 1);
    const from = isAfterButton ? pens[start] ?? rect.x : rect.x;
    const to = isBeforeButton ? pens[end] ?? rect.x : rect.x + rect.width;

    return seen.length === 0 ? null : { ...said, skipped, rect: { ...rect, x: from, width: to - from }, width: measure(said.text) };
  });
}

/**
 * @description
 * Tell what a line says and where: in one stretch from its first glyph to its last, or in those its buttons part it in.
 * Of a line that goes past an edge of the screen it is what the game draws of it.
 *
 * @param layout - The layout of the text
 * @param index - Which line of the text
 * @param parts - What the line says, parted at its buttons
 * @param rect - The rectangle around what the game draws for the line, in world units
 * @param measure - Measures how wide what a stretch says is
 * @returns The stretches from the left, with null for one that says nothing or has nothing of it drawn. A line the game cut somewhere else than its tokens say is one stretch.
 */
export function placePieces(layout: ITextLayout, index: number, parts: ReadonlyArray<IPieceWords>, rect: IRect, measure: (text: string) => number): Array<TNullable<IPieceOutline>> {
  const cut = layout.extent.cuts[index] ?? null;

  if (cut !== null && index < 0) {
    return placeCut(layout, index, cut, parts, rect, measure);
  }

  const buttons = parts.length === 1 ? [] : layout.prints.find(print => print.line === index && print.kind === EPrintKind.LINE)?.buttons.map(button => toRect(button.rectangle)) ?? [];

  // A line that has another number of buttons than its tokens say is one the game cut somewhere else.
  const pieces = buttons.length === parts.length - 1 ? parts : [joinWords(parts)];

  return pieces.map((words, place) => {
    const { text } = words;
    const [before, after] = [buttons[place - 1], buttons[place]];
    const skipped = place === 0 ? text.length - text.trimStart().length : 0;
    const said = sliceWords(words, skipped, Math.max(skipped, place === pieces.length - 1 ? text.trimEnd().length : text.length));
    const start = before === undefined || pieces.length === 1 ? rect.x : before.x + before.width;
    const end = after === undefined || pieces.length === 1 ? rect.x + rect.width : after.x;

    return text.trim() === "" ? null : { ...said, rect: { ...rect, x: start, width: end - start }, skipped, width: measure(said.text) };
  });
}
