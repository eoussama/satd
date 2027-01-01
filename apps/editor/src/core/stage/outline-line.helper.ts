import type { TNullable } from "@eoussama/core";
import type { ITextLayout } from "@satd/layout";
import type { IRect } from "@satd/viewport";

import type { IPieceOutline, IPieceWords, TLineMeasure } from "../types/outline.type.ts";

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
 * Tell what a line says and where: in one stretch from its first glyph to its last, or in those its buttons part it in
 *
 * @param layout - The layout of the text
 * @param index - Which line of the text
 * @param parts - What the line says, parted at its buttons
 * @param rect - The rectangle around what the game draws for the line, in world units
 * @param measure - Measures how wide what a stretch says is
 * @returns The stretches from the left, with null for one that says nothing. A line the game cut somewhere else than its tokens say is one stretch.
 */
export function placePieces(layout: ITextLayout, index: number, parts: ReadonlyArray<IPieceWords>, rect: IRect, measure: (text: string) => number): Array<TNullable<IPieceOutline>> {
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
