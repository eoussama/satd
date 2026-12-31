import type { TNullable } from "@eoussama/core";
import type { ITextDraw, TColor, TColorField, TSeverity } from "@satd/model";
import type { IPawnNamed } from "@satd/pawn";

import type { ILineRange } from "./code.type.ts";
import type { IReadTextDraw } from "./export.type.ts";
import type { INote } from "./note.type.ts";



/**
 * @description
 * A TextDraw that was found in some code, before it is in any document
 */
export interface IFoundTextDraw {

  /**
   * @description
   * The TextDraw, with what a new one has for whatever the code does not set
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * What the code calls it, such as hud[playerid][3], which its name is made of
   */
  readonly handle: string;

  /**
   * @description
   * The lines of the call that creates it
   */
  readonly range: ILineRange;

  /**
   * @description
   * How much the worst of what is said of it matters, or null when all of it was read as it is written
   */
  readonly severity: TNullable<TSeverity>;

  /**
   * @description
   * What is to be remembered of the code for the TextDraw
   */
  readonly read: IReadTextDraw;

  /**
   * @description
   * The colors of it the code gives by a name, each with the name and the alpha it has in place of the color's
   */
  readonly named: Readonly<Partial<Record<TColorField, IPawnNamed>>>;
}

/**
 * @description
 * A color some code has a name for and gives a TextDraw
 */
export interface IFoundColor {

  /**
   * @description
   * What the code calls it, such as COLOR_GOLD
   */
  readonly define: string;

  /**
   * @description
   * What it is called in a palette, such as gold
   */
  readonly name: string;

  /**
   * @description
   * The color
   */
  readonly color: TColor;
}

/**
 * @description
 * Something to say of code that was read, with the lines it is about
 */
export interface IReadNote extends INote {

  /**
   * @description
   * The lines it is about
   */
  readonly range: ILineRange;
}

/**
 * @description
 * What was read of some code, for the user to see before anything changes
 */
export interface IReading {

  /**
   * @description
   * The code that was read
   */
  readonly source: string;

  /**
   * @description
   * The TextDraws the code creates, in the order it creates them
   */
  readonly textdraws: ReadonlyArray<IFoundTextDraw>;

  /**
   * @description
   * The colors the code has a name for, those the TextDraws are given alone, in the order it defines them
   */
  readonly colors: ReadonlyArray<IFoundColor>;

  /**
   * @description
   * What could not be read, and why
   */
  readonly unread: ReadonlyArray<IReadNote>;

  /**
   * @description
   * What was read as something the code does not plainly say
   */
  readonly guessed: ReadonlyArray<IReadNote>;
}
