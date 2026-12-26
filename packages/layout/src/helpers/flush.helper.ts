import type { TNullable } from "@eoussama/core";

import type { TFlushCause } from "../enums/index.ts";
import type { IDisplayList, IFlush, IHeldPrint, ILaidTextDraw, ITextPiece, TCommand, TPrintSheet, TRun } from "../types/index.ts";

import { isDefined } from "@eoussama/core";

import { EFlushCause, ELayoutKind } from "../enums/index.ts";
import { paintPrints } from "./paint.helper.ts";
import { cutPieces, toGlyphRun } from "./piece.helper.ts";
import { createDisplayList } from "./run.helper.ts";



/**
 * @description
 * What the game's font buffer holds of one text: prints it wrote one after the other
 */
interface IHeldPiece {

  /**
   * @description
   * The text they are of
   */
  readonly laid: ILaidTextDraw;

  /**
   * @description
   * Which of its prints they are
   */
  readonly piece: ITextPiece;

  /**
   * @description
   * What the text is cut from, by which the game tells one text from another
   */
  readonly sheet: TPrintSheet;
}

/**
 * @description
 * Glyphs of one text the game paints one after the other
 */
interface IPaintedGlyphs {

  /**
   * @description
   * The text
   */
  readonly laid: ILaidTextDraw;

  /**
   * @description
   * Which of its glyphs is the first
   */
  readonly first: number;

  /**
   * @description
   * How many glyphs they are so far
   */
  count: number;
}

/**
 * @description
 * How far the game is into the TextDraws of a screen: what it has painted, and what it still holds back
 */
interface IPass {

  /**
   * @description
   * What it has painted so far, in order, but for the glyphs it painted last
   */
  readonly runs: Array<TRun>;

  /**
   * @description
   * The glyphs it painted last, which more glyphs of the same text can follow, or null when it painted something else last
   */
  glyphs: TNullable<IPaintedGlyphs>;

  /**
   * @description
   * How many commands it has painted so far, those glyphs included
   */
  count: number;

  /**
   * @description
   * Each time it has emptied its font buffer so far
   */
  readonly flushes: Array<IFlush>;

  /**
   * @description
   * What its font buffer holds, in the order it wrote it
   */
  held: Array<IHeldPiece>;
}

/**
 * @description
 * List what the game paints for prints its font buffer holds, where there is more among them than glyphs:
 * a button lies under the glyphs the buffer held with it, so the runs of the texts do not tell the order
 *
 * @param held - What the font buffer holds
 * @returns A command for each glyph and each button, in the order the game paints them
 */
function paintHeld(held: ReadonlyArray<IHeldPiece>): Array<TCommand> {
  return paintPrints(held.flatMap(({ laid: { layout, textdraw }, piece, sheet }) => {
    const prints = layout?.kind === ELayoutKind.TEXT ? layout.prints.slice(piece.from, piece.to) : [];

    return prints.map((print): IHeldPrint => ({ textdrawId: textdraw.id, sheet, print }));
  }));
}

/**
 * @description
 * Close the run of the glyphs that were painted last: what is painted next is no part of it
 *
 * @param pass - How far the game is into the TextDraws of the screen
 */
function closeGlyphs(pass: IPass): void {
  const run = isDefined(pass.glyphs) ? toGlyphRun(pass.glyphs.laid, pass.glyphs.first, pass.glyphs.count) : null;

  if (isDefined(run)) {
    pass.runs.push(run);
  }

  pass.glyphs = null;
}

/**
 * @description
 * Paint one thing, whatever it is
 *
 * @param pass - How far the game is into the TextDraws of the screen
 * @param command - What paints it
 */
function paintCommand(pass: IPass, command: TCommand): void {
  closeGlyphs(pass);
  pass.runs.push(command);
  pass.count++;
}

/**
 * @description
 * Paint glyphs of a text. They go with the ones that were painted right before them when those are the glyphs of the text before them.
 *
 * @param pass - How far the game is into the TextDraws of the screen
 * @param laid - The text
 * @param first - Which of its glyphs is the first
 * @param count - How many glyphs they are
 */
function paintGlyphs(pass: IPass, laid: ILaidTextDraw, first: number, count: number): void {
  if (pass.glyphs?.laid === laid && pass.glyphs.first + pass.glyphs.count === first) {
    pass.glyphs.count += count;
  }
  else {
    closeGlyphs(pass);
    pass.glyphs = { laid, first, count };
  }

  pass.count += count;
}

/**
 * @description
 * Empty the font buffer: paint every print it holds, and note that it was emptied
 *
 * @param pass - How far the game is into the TextDraws of the screen
 * @param cause - What makes the game empty the buffer
 */
function emptyFontBuffer(pass: IPass, cause: TFlushCause): void {
  const start = pass.count;

  // The text that is left at the end is painted after the screen fade, under other settings than the text before it.
  if (cause === EFlushCause.END) {
    closeGlyphs(pass);
  }

  // Without a button among them the game paints the glyphs of the prints as they come.
  if (pass.held.every(({ laid }) => isDefined(laid.place?.walks))) {
    pass.held.forEach(({ laid, piece: { first, count } }) => paintGlyphs(pass, laid, first, count));
  }
  else {
    paintHeld(pass.held).forEach(command => paintCommand(pass, command));
  }

  pass.flushes.push({ cause, start, end: pass.count });
  pass.held = [];
}

/**
 * @description
 * List what the game paints for the TextDraws of a screen once each is laid out.
 * The game writes the prints of a text to its font buffer, which it empties first each time a print has to make room
 * or is cut from another sheet than what the buffer holds. A sprite or a model preview that holds no texture slot
 * is drawn this way too, as text of a sheet of its own.
 *
 * @param textdraws - The TextDraws, in the order the game draws them, each laid out in its turn
 * @returns The display list
 */
export function paintTextDraws(textdraws: ReadonlyArray<ILaidTextDraw>): IDisplayList {
  const pass: IPass = { runs: [], glyphs: null, count: 0, flushes: [], held: [] };

  for (const laid of textdraws) {
    const { layout, immediate } = laid;

    if (isDefined(immediate)) {
      paintCommand(pass, immediate);
    }

    if (layout?.kind === ELayoutKind.TEXT) {
      laid.pieces ??= cutPieces(laid);

      for (const piece of laid.pieces) {
        if (piece.emptiesBuffer) {
          emptyFontBuffer(pass, pass.held.some(held => held.sheet !== layout.sheet) ? EFlushCause.SHEET : EFlushCause.FULL);
        }

        pass.held.push({ laid, piece, sheet: layout.sheet });
      }
    }
  }

  if (pass.held.length > 0) {
    emptyFontBuffer(pass, EFlushCause.END);
  }

  closeGlyphs(pass);

  return createDisplayList(pass.runs, pass.flushes, textdraws.map(laid => laid.drawn));
}
