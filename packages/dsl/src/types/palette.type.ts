import type { TNullable } from "@eoussama/core";
import type { INamedColor } from "@satd/model";



/**
 * @description
 * Writes the name of a color of a palette, with the word of the palette in front where the name alone is not enough, and gives null for one no palette has
 */
export type TSheetNamer = (named: Pick<INamedColor, "color" | "palette">) => TNullable<string>;
