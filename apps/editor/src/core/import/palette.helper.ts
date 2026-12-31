import type { INamedColor, IPalette, ITextDraw } from "@satd/model";

import type { IFoundColor, IReading } from "../types/reading.type.ts";

import { EColorField, MAX_PALETTE_COLORS } from "@satd/model";
import { findFreeGroupName } from "../group/name.helper.ts";
import { createPaletteId } from "../utils/id.ts";



/**
 * @description
 * What the palette of a script is called that is in no file
 */
const NAMELESS = "Script";

/**
 * @description
 * What comes of the colors a script has a name for
 */
export interface IImportedColors {

  /**
   * @description
   * The TextDraws of the script, with what their colors follow
   */
  readonly textdraws: ReadonlyArray<ITextDraw>;

  /**
   * @description
   * The palette they follow, none where the script has no name for a color
   */
  readonly palettes: ReadonlyArray<IPalette>;
}

/**
 * @description
 * Find the palette that has the very colors of a script, as one that was made of it before
 *
 * @param palettes - The palettes to look among
 * @param name - What the palette of the script is to be called
 * @param colors - Its colors
 * @returns The palette, or undefined when none is the same
 */
function findSame(palettes: ReadonlyArray<IPalette>, name: string, colors: ReadonlyArray<IFoundColor>): IPalette | undefined {
  return palettes.find(palette => palette.name === name && palette.colors.length === colors.length && palette.colors.every((color, index) => color.name === colors[index]?.name && color.color === colors[index]?.color));
}

/**
 * @description
 * Have the colors a script gives by a name follow those of a palette, which is called what the file of the script is. It is of the project the TextDraws come into alone,
 * unless there is one already that is the very same. A color that is one too many for a palette is free.
 *
 * @param reading - What was read of the script
 * @param file - What its file is called, without what that ends with, which can be nothing
 * @param known - The palettes of the project and of the browser
 * @returns The TextDraws, and the palette
 */
export function toImportedColors(reading: IReading, file: string, known: ReadonlyArray<IPalette>): IImportedColors {
  const colors = reading.colors.slice(0, MAX_PALETTE_COLORS);
  const textdraws = reading.textdraws.map(({ textdraw }) => textdraw);

  if (colors.length === 0) {
    return { textdraws, palettes: [] };
  }

  const name = file.trim() === "" ? NAMELESS : file.trim();
  const taken = new Set(known.map(palette => palette.name));
  const palette = findSame(known, name, colors) ?? {
    id: createPaletteId(),
    name: taken.has(name) ? findFreeGroupName(taken, name) : name,
    colors: colors.map(color => ({ id: color.name, name: color.name, color: color.color })),
  };
  const ids = new Map(colors.map(({ define }, index) => [define, palette.colors[index]?.id ?? ""]));

  return {
    palettes: [palette],
    textdraws: reading.textdraws.map(({ named, textdraw }) => {
      const followed = Object.values(EColorField).flatMap((field): Array<readonly [string, INamedColor]> => {
        const { alpha, define = "" } = named[field] ?? {};
        const color = ids.get(define);

        return color === undefined ? [] : [[field, { palette: palette.id, color, ...alpha === undefined ? null : { alpha } }]];
      });

      return followed.length === 0 ? textdraw : { ...textdraw, named: Object.fromEntries(followed) };
    }),
  };
}
