import type { TNullable } from "@eoussama/core";

import type { TColorField } from "../enums/index.ts";
import type { TColor } from "./color.type.ts";



/**
 * @description
 * A color of a palette
 */
export interface IPaletteColor {

  /**
   * @description
   * What tells it from every other color of the palette: what its name gave as it was made. It stays as the color is given another name.
   */
  readonly id: string;

  /**
   * @description
   * What it is called: one word of letters, digits and underscores, which no other color of the palette has, in capitals or not
   */
  readonly name: string;

  /**
   * @description
   * The color, with an alpha of its own
   */
  readonly color: TColor;
}

/**
 * @description
 * A palette: a named list of colors. A color of a TextDraw that comes from one follows it: it changes as that is changed.
 */
export interface IPalette {

  /**
   * @description
   * What tells it from every other palette, wherever it was made
   */
  readonly id: string;

  /**
   * @description
   * What it is called, which can be any text
   */
  readonly name: string;

  /**
   * @description
   * Its colors, in the order they were added
   */
  readonly colors: ReadonlyArray<IPaletteColor>;
}

/**
 * @description
 * Which color of a palette a color follows
 */
export interface INamedColor {

  /**
   * @description
   * The id of the palette
   */
  readonly palette: string;

  /**
   * @description
   * The id of the color in it
   */
  readonly color: string;

  /**
   * @description
   * The alpha it has in place of the one the palette has, from 0 to 255. It is left out for one that has none of its own.
   */
  readonly alpha?: number;
}

/**
 * @description
 * Which colors of something follow one of a palette, each under what the color goes by there. One that is not in it is free.
 */
export type TNamedColors<T extends string = TColorField> = Readonly<Partial<Record<T, INamedColor>>>;

/**
 * @description
 * Something that has colors, each under what it goes by there, and says which of them follow one of a palette. The number is always what is drawn.
 */
export interface IColored {

  /**
   * @description
   * Its colors. What else it has under other names does not matter.
   */
  readonly colors: Readonly<Partial<Record<string, unknown>>>;

  /**
   * @description
   * Which of them follow one, or undefined where none does
   */
  readonly named: TNamedColors<string> | undefined;
}

/**
 * @description
 * What is other about the colors of something once they are as the palettes have them
 */
export interface INamedChange {

  /**
   * @description
   * The colors that are others
   */
  readonly colors: Readonly<Record<string, TColor>>;

  /**
   * @description
   * Which of its colors follow one now, or null where none does
   */
  readonly named: TNullable<TNamedColors<string>>;
}

/**
 * @description
 * A color in a document that follows one of a palette, and where it is
 */
export interface INamedPlace {

  /**
   * @description
   * What tells what has the color from everything else in the document that has some
   */
  readonly holder: string;

  /**
   * @description
   * What the color goes by there, as the field of a TextDraw does
   */
  readonly field: string;

  /**
   * @description
   * What it follows
   */
  readonly named: INamedColor;

  /**
   * @description
   * The number that is drawn
   */
  readonly color: TColor;
}
