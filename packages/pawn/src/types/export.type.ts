import type { IGroup, ITextDraw, TColor } from "@satd/model";

import type { TAccentStyle, TColorStyle, TFloatStyle, TLineEnding, TPawnArgument, TPawnProperty, TPawnTarget, TSetterPolicy, TVariableShape } from "../enums/index.ts";
import type { IPawnDefine, TPawnNamed, TPawnSetColors } from "./define.type.ts";
import type { IPawnHome } from "./home.type.ts";
import type { IPawnIssue } from "./issue.type.ts";



/**
 * @description
 * How TextDraws are written as Pawn code
 */
export interface IPawnExportOptions {

  /**
   * @description
   * The server the code is written for
   */
  readonly target: TPawnTarget;

  /**
   * @description
   * Whether the open.mp target writes the name its standard library declares only for a compiler that keeps more
   * than 31 characters of a name: SetPreviewVehicleColours, the setter of the vehicle colors of a model preview.
   * The compiler open.mp ships keeps it, and there the library marks the short name, SetPreviewVehCol, as deprecated.
   * Without it the short name is written, which every compiler takes: a compiler that keeps 31 characters
   * has no other, and there it is not deprecated. SA-MP has the short name alone.
   */
  readonly longNames: boolean;

  /**
   * @description
   * Which setters are written
   */
  readonly setters: TSetterPolicy;

  /**
   * @description
   * Whether the SA-MP target writes, whatever their value, the setters of what its server is not known to give
   * a TextDraw before a setter is called: whether it can be clicked and, for a model preview, its model,
   * its rotation and zoom, and its vehicle colors. Each is written for a TextDraw whose kind reads it.
   * The SA-MP 0.3.7 server is not public, and no source tells its defaults for them: the ones the model holds
   * are open.mp's. Written out, the code makes the TextDraw the same on either server.
   * Without it they are left out when their value is open.mp's default, as any other setter is.
   * It changes nothing of what is written for open.mp.
   */
  readonly unknownDefaults: boolean;

  /**
   * @description
   * The shape of the variables the TextDraws are kept in
   */
  readonly variables: TVariableShape;

  /**
   * @description
   * The name of the array the global TextDraws are kept in, when they are kept in one
   */
  readonly globalArray: string;

  /**
   * @description
   * The name of the array the per-player TextDraws are kept in, when they are kept in one
   */
  readonly playerArray: string;

  /**
   * @description
   * Whether the variables are declared above the code
   */
  readonly declarations: boolean;

  /**
   * @description
   * Whether the code is wrapped in functions, three for each scope that has a TextDraw:
   * one that creates, one that shows to a player and one that hides from a player
   */
  readonly functions: boolean;

  /**
   * @description
   * What the functions are named after: Hud gives CreateGlobalHud, ShowPlayerHud and so on
   */
  readonly functionName: string;

  /**
   * @description
   * Whether what a gamemode calls is written as well: a function that shows all of it to a player, one that hides it again,
   * and where something can be clicked one that is asked what was. Only code that is wrapped in functions has them,
   * and none that creates a global TextDraw for each player, which is told.
   */
  readonly gamemode: boolean;

  /**
   * @description
   * The color what a player points at takes, which the function that shows it to a player starts the selecting with
   */
  readonly hoverColor: TColor;

  /**
   * @description
   * Whether comments are written: the name of each group, on a line of its own over what is in it.
   * The code is the same without them, and nothing in it goes by them.
   */
  readonly comments: boolean;

  /**
   * @description
   * How floats are written
   */
  readonly floatStyle: TFloatStyle;

  /**
   * @description
   * How many decimals the fixed float style writes, from 1 to 60
   */
  readonly decimals: number;

  /**
   * @description
   * How colors are written
   */
  readonly colorStyle: TColorStyle;

  /**
   * @description
   * How the accented letters of a text, which are bytes above 127, are written
   */
  readonly accents: TAccentStyle;

  /**
   * @description
   * What a line inside a function starts with, such as a tab or four spaces
   */
  readonly indent: string;

  /**
   * @description
   * What every line ends with
   */
  readonly lineEnding: TLineEnding;

  /**
   * @description
   * The properties whose setter is written whatever the value and whatever the kind, by the id of the TextDraw.
   * They are written first and in the order given, which is how code that was read is written again with the
   * setters it had. The other setters follow in the usual order.
   */
  readonly explicit: Readonly<Record<string, ReadonlyArray<TPawnProperty>>>;

  /**
   * @description
   * Arguments that are written as the text given and not from the TextDraw, by the id of the TextDraw.
   * It is how a computed argument of code that was read, such as a variable, is written back untouched.
   * The setter of such an argument is always written.
   */
  readonly verbatim: Readonly<Record<string, Readonly<Partial<Record<TPawnArgument, string>>>>>;

  /**
   * @description
   * The colors that have a name, in the order their #define lines are written in. Only those the code uses have one.
   */
  readonly defines: ReadonlyArray<IPawnDefine>;

  /**
   * @description
   * What is written with the name of a color in place of its number, by the id of the TextDraw. It counts before a text given for the argument,
   * and its setter is written also where the color is the engine's default, or it would not follow the #define line.
   */
  readonly named: Readonly<Record<string, TPawnNamed>>;

  /**
   * @description
   * The colors something ready-made is set to that have a name, by the id of its group and by the settings. Its parts have them under `named` as any TextDraw has:
   * this is what the comments over it call them that say what a script goes on with.
   */
  readonly pieces: Readonly<Record<string, TPawnSetColors>>;

  /**
   * @description
   * The names of the code around it that no #define line may take, such as those the includes have, besides the ones the package knows
   */
  readonly taken: ReadonlyArray<string>;

  /**
   * @description
   * What a script keeps the TextDraws in that were read of it, by the id of the TextDraw. It is what an import gives for each,
   * and what the script shape of the variables writes them back in. With none of them that shape is the named one.
   */
  readonly homes: Readonly<Record<string, IPawnHome>>;

  /**
   * @description
   * Every TextDraw of the design the ones that are written are of, in its order, where not all of them are written.
   * The script shape gives each what it has when all of them are. Empty, the ones that are written are all there are.
   */
  readonly design: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * The groups the TextDraws are held together in, whose names the comments are. A script knows of no group.
   */
  readonly groups: ReadonlyArray<IGroup>;
}

/**
 * @description
 * What an export is asked for: whatever differs from the default options
 */
export type TPawnExportInit = Partial<IPawnExportOptions>;

/**
 * @description
 * Some lines of code that follow one another, counted from 0.
 * A line ends with a line feed, a carriage return, or one after the other.
 */
export interface IPawnLines {

  /**
   * @description
   * The first of the lines
   */
  readonly start: number;

  /**
   * @description
   * The line after the last one
   */
  readonly end: number;
}

/**
 * @description
 * Where a TextDraw is in the code that was written
 */
export interface IPawnPlace {

  /**
   * @description
   * The id of the TextDraw
   */
  readonly textdrawId: string;

  /**
   * @description
   * The lines of the call that creates it and of its setters. The declaration of its variable is not among them,
   * nor are the calls that show and hide it, nor a comment over it.
   */
  readonly lines: IPawnLines;
}

/**
 * @description
 * TextDraws written as Pawn code
 */
export interface IPawnExport {

  /**
   * @description
   * The code, empty when there is no TextDraw
   */
  readonly code: string;

  /**
   * @description
   * Where each TextDraw is in the code, in the order the code creates them: the order they were given in, or the
   * global ones and then the per-player ones when functions wrap them
   */
  readonly places: ReadonlyArray<IPawnPlace>;

  /**
   * @description
   * The names in what is written as it was given that neither the code nor the package declares, each once: those of the
   * script it is from, such as a constant a place is computed with or an array is sized by, and those of functions.
   * The code compiles where they are declared. The variables of the TextDraws are none of them.
   */
  readonly names: ReadonlyArray<string>;

  /**
   * @description
   * The name each color has in its #define line, by its key, for what is written beside the code. A color the code does not use has no line, and is not among them.
   */
  readonly defined: ReadonlyMap<string, string>;

  /**
   * @description
   * What could not be written as the TextDraws have it, none if the code is the TextDraws exactly.
   * With the names of a script it also tells what is not as in the script.
   */
  readonly issues: ReadonlyArray<IPawnIssue>;
}
