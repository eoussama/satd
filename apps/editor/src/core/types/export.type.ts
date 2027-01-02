import type { TNullable } from "@eoussama/core";
import type { INamedColor } from "@satd/model";
import type { IPawnExportOptions, IPawnHome, TPawnArgument, TPawnProperty } from "@satd/pawn";

import type { TPaletteColors } from "../enums/palette-colors.enum.ts";



/**
 * @description
 * How a project is written as Pawn code: every option the pawn package has for a whole script,
 * and what is done with what was read of code that was imported
 */
export interface IPawnSettings extends Omit<IPawnExportOptions, "defines" | "design" | "explicit" | "groups" | "homes" | "hoverColor" | "named" | "pieces" | "taken" | "verbatim"> {

  /**
   * @description
   * How a color that follows one of a palette is written. A file has nothing of it while it is written as its number.
   */
  readonly paletteColors: TPaletteColors;

  /**
   * @description
   * Whether an argument that was computed in imported code, such as a variable, is written back as it was read,
   * for as long as the TextDraw has the value the import gave it in its place
   */
  readonly keepsArguments: boolean;

  /**
   * @description
   * Whether the setters imported code had are all written again, in the order it had them, whatever their values
   */
  readonly keepsSetters: boolean;
}

/**
 * @description
 * An argument of imported code the TextDraw does not hold: it was computed, or was a value a TextDraw has no place for
 */
export interface IReadArgument {

  /**
   * @description
   * The argument as the code had it, character for character
   */
  readonly source: string;

  /**
   * @description
   * What the TextDraw was given in its place. Once the TextDraw has another value, the user has set one, and that is what is written.
   */
  readonly value: boolean | number | string;
}

/**
 * @description
 * What is remembered of the code a TextDraw was imported from, for the code it is exported to
 */
export interface IReadTextDraw {

  /**
   * @description
   * The properties the code set, in the order it set them
   */
  readonly setters: ReadonlyArray<TPawnProperty>;

  /**
   * @description
   * The arguments the TextDraw does not hold, each under the value of the TextDraw it was passed for
   */
  readonly arguments: Readonly<Partial<Record<TPawnArgument, IReadArgument>>>;

  /**
   * @description
   * What the script keeps it in, which it can be exported under again. A project that was saved before this was remembered does not have it.
   */
  readonly home?: IPawnHome;

  /**
   * @description
   * The colors of palettes that came in with the code and that those arguments go by as well, each by the name the code defines it by,
   * and the ones whose name there is longer than that of a color can be. It is left out where there are none.
   */
  readonly colors?: Readonly<Record<string, INamedColor>>;
}

/**
 * @description
 * How a project is exported as a picture
 */
export interface IPictureSettings {

  /**
   * @description
   * How many times larger than the canvas of 640 by 448 units the screen is laid out for the picture,
   * or null for the target screen of the project
   */
  readonly scale: TNullable<number>;

  /**
   * @description
   * Whether the picture has what the project shows behind the TextDraws. It is see-through there otherwise.
   */
  readonly background: boolean;

  /**
   * @description
   * Whether the picture has what shows over the canvas of the HUD of the game and of SA-MP
   */
  readonly hud: boolean;
}

/**
 * @description
 * How a project is exported. It is the project's own, and is saved with it.
 */
export interface IExportSettings {

  /**
   * @description
   * How it is written as Pawn code
   */
  readonly pawn: IPawnSettings;

  /**
   * @description
   * How it is painted as a picture
   */
  readonly picture: IPictureSettings;

  /**
   * @description
   * What is remembered of the code its TextDraws were imported from, each under the id of its TextDraw.
   * A TextDraw that was made in the editor has nothing here.
   */
  readonly read: Readonly<Record<string, IReadTextDraw>>;
}
