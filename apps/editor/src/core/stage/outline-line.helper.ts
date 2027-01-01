import type { TNullable } from "@eoussama/core";
import type { ICutLine, ITextLayout } from "@satd/layout";
import type { IRect } from "@satd/viewport";

import type { IPieceOutline, IPieceWords, TLineMeasure } from "../types/outline.type.ts";

import { decodeText } from "@satd/fonts";
import { EPrintKind, SMALL_ONLY_TOKEN, TOKEN_BUTTONS, TOKEN_COLORS } from "@satd/layout";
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
 * Part what a line says at the tokens the game draws a button for in the place of a glyph, and leave out the others.
 * A tilde that closes a token opens no other.
 *
 * @param text - What the line says, with its tokens
 * @param isOwn - Whether the line starts in the color of the TextDraw, and not in that of a token before it
 * @returns What stands before, between and after its buttons, all of it where it has none, and whether the line ends in the color of the TextDraw
 */
export function splitAtButtons(text: string, isOwn: boolean): readonly [parts: ReadonlyArray<IPieceWords>, isOwn: boolean] {
  const parts: Array<IPieceWords> = [];
  let said = "";
  let own = 0;
  let isOwnStill = isOwn;
  let last = 0;

  const add = (end: number): void => {
    said += text.slice(last, end);
    own = isOwnStill ? said.length : own;
  };

  for (const { 0: token, index } of text.matchAll(TOKEN)) {
    const letter = token.charAt(1);
    const key = letter.toLowerCase();

    add(index);
    last = index + token.length;

    if (TOKEN_BUTTONS[key] !== undefined) {
      parts.push({ text: said, own });
      said = "";
      own = 0;
    }
    else if (TOKEN_COLORS[key] !== undefined && (key !== SMALL_ONLY_TOKEN || key === letter)) {
      isOwnStill = false;
    }
  }

  add(text.length);

  return [[...parts, { text: said, own }], isOwnStill];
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

  return parts.map(({ text, own }, part) => {
    const { end = 0, letters = [], start = 0 } = places[part] ?? {};
    const seen = Array.from(text, (_, letter) => letter).filter(letter => text[letter] !== " " && (letters[letter] ?? -1) >= cut.start && (letters[letter] ?? -1) < cut.end);
    const isAfterButton = part > 0 && start > cut.start;
    const isBeforeButton = part < parts.length - 1 && end < cut.end;
    // Beside a button the spaces count, as they do on a line that is there whole.
    const skipped = isAfterButton ? 0 : seen[0] ?? 0;
    const said = text.slice(skipped, isBeforeButton ? text.length : (seen.at(-1) ?? -1) + 1);
    const from = isAfterButton ? pens[start] ?? rect.x : rect.x;
    const to = isBeforeButton ? pens[end] ?? rect.x : rect.x + rect.width;

    return seen.length === 0 ? null : { text: said, own: Math.min(Math.max(own - skipped, 0), said.length), skipped, rect: { ...rect, x: from, width: to - from }, width: measure(said) };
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

  if (cut !== null) {
    return placeCut(layout, index, cut, parts, rect, measure);
  }

  const buttons = parts.length === 1 ? [] : layout.prints.find(print => print.line === index && print.kind === EPrintKind.LINE)?.buttons.map(button => toRect(button.rectangle)) ?? [];

  // A line that has another number of buttons than its tokens say is one the game cut somewhere else.
  const pieces = buttons.length === parts.length - 1 ? parts : [{ text: parts.map(part => part.text).join(""), own: parts.reduce((sum, part) => sum + part.own, 0) }];

  return pieces.map(({ text: piece, own }, place) => {
    const [before, after] = [buttons[place - 1], buttons[place]];
    const text = place === 0 ? place === pieces.length - 1 ? piece.trim() : piece.trimStart() : place === pieces.length - 1 ? piece.trimEnd() : piece;
    const start = before === undefined || pieces.length === 1 ? rect.x : before.x + before.width;
    const end = after === undefined || pieces.length === 1 ? rect.x + rect.width : after.x;

    const skipped = place === 0 ? piece.length - piece.trimStart().length : 0;

    return text.trim() === "" ? null : { rect: { ...rect, x: start, width: end - start }, text, own: Math.min(Math.max(own - skipped, 0), text.length), skipped, width: measure(text) };
  });
}
