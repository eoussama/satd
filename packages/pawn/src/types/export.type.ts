import type { TAccentStyle, TColorStyle, TFloatStyle, TLineEnding, TPawnArgument, TPawnProperty, TPawnTarget, TSetterPolicy, TVariableShape } from "../enums/index.ts";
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
}

/**
 * @description
 * What an export is asked for: whatever differs from the default options
 */
export type TPawnExportInit = Partial<IPawnExportOptions>;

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
   * What could not be written as the TextDraws have it, none if the code is the TextDraws exactly
   */
  readonly issues: ReadonlyArray<IPawnIssue>;
}
