import type { TNullable } from "@eoussama/core";
import type { INamedColor, TColor } from "@satd/model";

import type { ISheetDefinition } from "./outline.type.ts";



/**
 * @description
 * Writes the name of a color of a palette, with the word of the palette in front where the name alone is not enough, and gives null for one no palette has
 */
export type TSheetNamer = (named: Pick<INamedColor, "color" | "palette">) => TNullable<string>;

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
