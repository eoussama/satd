import type { TNullable } from "@eoussama/core";
import type { INamedColor, TColor } from "@satd/model";

import type { ISheetChange } from "./edit.type.ts";
import type { ISheetDefinition } from "./outline.type.ts";
import type { ISheetRange } from "./range.type.ts";



/**
 * @description
 * Writes the name of a color of a palette, with the word of the palette in front where the name alone is not enough, and gives null for one no palette has
 */
export type TSheetNamer = (named: Pick<INamedColor, "color" | "palette">) => TNullable<string>;

/**
 * @description
 * Tells whether a setting of a prefab is a color, or gives null where nobody knows the prefab or the setting. What a copy was given for it is a number either way,
 * and written as a color is where it is one.
 */
export type TSheetColorTeller = (prefab: string, setting: string) => TNullable<boolean>;

/**
 * @description
 * A color a palette of a text defines, whether anybody can read it or not
 */
export interface ISheetColor {

  /**
   * @description
   * Its name, without the dollar sign: as the definition writes it that counts
   */
  readonly name: string;

  /**
   * @description
   * The color, or null when none of its definitions can be read
   */
  readonly color: TNullable<TColor>;

  /**
   * @description
   * The definition that counts: the last one that can be read, or the last where none can
   */
  readonly main: ISheetDefinition;

  /**
   * @description
   * All of its definitions, of which there is one unless something is wrong
   */
  readonly definitions: ReadonlyArray<ISheetDefinition>;
}

/**
 * @description
 * Something a block is to define, such as a color of a palette or a setting of a prefab
 */
export interface ISheetPlaced {

  /**
   * @description
   * Where the text defines it already, with the definition that counts, or null where it is new
   */
  readonly written: TNullable<{ readonly definitions: ReadonlyArray<ISheetRange>; readonly main: ISheetRange }>;

  /**
   * @description
   * Work out what to replace in its definitions for them to say what it is to be
   *
   * @param isAlone - Whether that is only for the definition that counts
   * @returns What to replace
   */
  readonly rewrite: (isAlone: boolean) => ReadonlyArray<ISheetChange>;

  /**
   * @description
   * Write its definition, for one that is new
   *
   * @param isInline - Whether something follows it on its line
   * @returns The definition, which ends with its semicolon or with a comment behind that
   */
  readonly write: (isInline: boolean) => string;
}
