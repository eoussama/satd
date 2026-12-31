import type { TNullable } from "@eoussama/core";
import type { ITextDraw, TSeverity } from "@satd/model";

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
   * What could not be read, and why
   */
  readonly unread: ReadonlyArray<IReadNote>;

  /**
   * @description
   * What was read as something the code does not plainly say
   */
  readonly guessed: ReadonlyArray<IReadNote>;
}
