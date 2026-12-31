import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";

import type { TPawnArgument, TPawnCall, TPawnProperty } from "../enums/index.ts";
import type { IPawnDefine, TPawnNamed } from "./define.type.ts";
import type { IPawnHome } from "./home.type.ts";
import type { IPawnLocatedIssue, IPawnRange } from "./issue.type.ts";



/**
 * @description
 * How Pawn code is read
 */
export interface IPawnImportOptions {

  /**
   * @description
   * What the id of every TextDraw that is read starts with. Its number follows, counted from 1.
   */
  readonly idPrefix: string;
}

/**
 * @description
 * What an import is asked for: whatever differs from the default options
 */
export type TPawnImportInit = Partial<IPawnImportOptions>;

/**
 * @description
 * One argument of a call that was read
 */
export interface IPawnArgument {

  /**
   * @description
   * The value of the TextDraw the argument gives
   */
  readonly argument: TPawnArgument;

  /**
   * @description
   * The argument as written, character for character
   */
  readonly source: string;

  /**
   * @description
   * Where the argument is in the code
   */
  readonly range: IPawnRange;

  /**
   * @description
   * Whether the TextDraw does not hold what the argument passes: it is computed, or it is a value the
   * TextDraw has no place for. Such an argument is to be shown locked, and written back as it is.
   */
  readonly isLocked: boolean;
}

/**
 * @description
 * A call to one of the TextDraw functions that was read
 */
export interface IPawnCall {

  /**
   * @description
   * What the call does
   */
  readonly call: TPawnCall;

  /**
   * @description
   * The property the call sets, or null if it is not a setter
   */
  readonly property: TNullable<TPawnProperty>;

  /**
   * @description
   * The name the function is called by, with its spelling and whatever a wrapper adds to it
   */
  readonly name: string;

  /**
   * @description
   * Where the call is in the code, from its name to its closing parenthesis
   */
  readonly range: IPawnRange;

  /**
   * @description
   * The arguments of the call that give the TextDraw a value, in the order they are written
   */
  readonly arguments: ReadonlyArray<IPawnArgument>;

  /**
   * @description
   * Whether the TextDraw took its values from the call.
   * A setter that another one overrides before the TextDraw is shown, or that changes a TextDraw after it,
   * is kept as a statement and gives the TextDraw nothing.
   */
  readonly isApplied: boolean;
}

/**
 * @description
 * What a script keeps a TextDraw in and passes to every call for it
 */
export interface IPawnHandle {

  /**
   * @description
   * The handle as written where the TextDraw is created, such as hud[playerid][3], with its spaces
   */
  readonly text: string;

  /**
   * @description
   * The name of the variable
   */
  readonly variable: string;

  /**
   * @description
   * What stands between each pair of square brackets behind the variable, as written
   */
  readonly indexes: ReadonlyArray<string>;

  /**
   * @description
   * Where the handle is in the code
   */
  readonly range: IPawnRange;
}

/**
 * @description
 * Where the variable a TextDraw is kept in is declared
 */
export interface IPawnDeclaration {

  /**
   * @description
   * The declaration as written, such as new PlayerText:hud[MAX_PLAYERS][4], without what the variable is given
   */
  readonly text: string;

  /**
   * @description
   * The tag the variable is declared with, or null if it has none
   */
  readonly tag: TNullable<string>;

  /**
   * @description
   * Where the declaration is in the code
   */
  readonly range: IPawnRange;
}

/**
 * @description
 * A TextDraw that was read from code, with where everything about it stands in the code
 */
export interface IPawnImported {

  /**
   * @description
   * The TextDraw, with the engine's defaults for whatever the code does not set
   */
  readonly textdraw: ITextDraw;

  /**
   * @description
   * What the code calls it
   */
  readonly handle: IPawnHandle;

  /**
   * @description
   * What the code keeps it in, on its own: given to an export, it has the TextDraw written under that name again
   */
  readonly home: IPawnHome;

  /**
   * @description
   * How its variable is declared, or null if the code does not declare it
   */
  readonly declaration: TNullable<IPawnDeclaration>;

  /**
   * @description
   * The call that creates it
   */
  readonly create: IPawnCall;

  /**
   * @description
   * Every other call that names its handle, in the order they stand in the code
   */
  readonly calls: ReadonlyArray<IPawnCall>;

  /**
   * @description
   * The properties the code sets on it, in the order it sets them.
   * Given to an export, they make it write the same setters again.
   */
  readonly explicit: ReadonlyArray<TPawnProperty>;

  /**
   * @description
   * The arguments the TextDraw does not hold, each as written.
   * Given to an export, they are written back untouched.
   */
  readonly verbatim: Readonly<Partial<Record<TPawnArgument, string>>>;

  /**
   * @description
   * The colors the code gives by a name it defines, each with the name and the alpha it has in place of the color's.
   * The TextDraw holds the numbers they come to.
   */
  readonly named: TPawnNamed;
}

/**
 * @description
 * What was read from Pawn code
 */
export interface IPawnImport {

  /**
   * @description
   * The TextDraws the code creates, in the order it creates them
   */
  readonly textdraws: ReadonlyArray<IPawnImported>;

  /**
   * @description
   * The colors the TextDraws are given by a name the code defines, with #define, const or an enum, in the order it defines them.
   * The key of each is its name in the code.
   */
  readonly defines: ReadonlyArray<IPawnDefine>;

  /**
   * @description
   * The calls to TextDraw functions that could not be given to a TextDraw
   */
  readonly unattributed: ReadonlyArray<IPawnCall>;

  /**
   * @description
   * Everything that was not read as plainly as it is written, with where it is
   */
  readonly issues: ReadonlyArray<IPawnLocatedIssue>;
}
