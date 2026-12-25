import type { TFlushCause } from "../enums/index.ts";
import type { IDisplayList, IFlush, IHeldPrint, ILaidTextDraw, ITextPiece, TCommand, TPrintSheet, TRun } from "../types/index.ts";

import { isDefined } from "@eoussama/core";

import { EFlushCause, ELayoutKind } from "../enums/index.ts";
import { paintPrints } from "./paint.helper.ts";
import { cutPieces } from "./piece.helper.ts";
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
 * How far the game is into the TextDraws of a screen: what it has painted, and what it still holds back
 */
interface IPass {

  /**
   * @description
   * What it has painted so far, in order
   */
  readonly runs: Array<TRun>;

  /**
   * @description
   * How many commands that is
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
 * Empty the font buffer: paint every print it holds, and note that it was emptied
 *
 * @param pass - How far the game is into the TextDraws of the screen
 * @param cause - What makes the game empty the buffer
 */
function emptyFontBuffer(pass: IPass, cause: TFlushCause): void {
  const start = pass.count;

  // Without a button among them the game paints the glyphs of the prints as they come.
  if (pass.held.every(({ laid }) => isDefined(laid.place?.walks))) {
    for (const { piece: { run } } of pass.held) {
      if (isDefined(run)) {
        pass.runs.push(run);
        pass.count += run.count;
      }
    }
  }
  else {
    for (const command of paintHeld(pass.held)) {
      pass.runs.push(command);
      pass.count++;
    }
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
  const pass: IPass = { runs: [], count: 0, flushes: [], held: [] };

  for (const laid of textdraws) {
    const { layout, immediate } = laid;

    if (isDefined(immediate)) {
      pass.runs.push(immediate);
      pass.count++;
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

  return createDisplayList(pass.runs, pass.flushes, textdraws.map(laid => laid.drawn));
}
