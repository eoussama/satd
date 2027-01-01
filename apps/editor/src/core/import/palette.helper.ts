import type { INamedColor, IPalette, ITextDraw } from "@satd/model";

import type { IReadTextDraw } from "../types/export.type.ts";
import type { IFoundColor, IFoundTextDraw, IReading } from "../types/reading.type.ts";

import { t } from "@satd/language";
import { EColorField, MAX_NAME_LENGTH, MAX_PALETTE_COLORS } from "@satd/model";
import { listNames } from "@satd/pawn";
import { findFreeGroupName } from "../group/name.helper.ts";
import { createPaletteId } from "../utils/id.ts";



/**
 * @description
 * What the palette of a script is called that is in no file
 */
const NAMELESS = t("import.palette.script");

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

  /**
   * @description
   * The color of it each name of the script is that some TextDraw is given its color by
   */
  readonly links: ReadonlyMap<string, INamedColor>;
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
    return { textdraws, palettes: [], links: new Map() };
  }

  const name = file.trim() === "" ? NAMELESS : file.trim();
  const taken = new Set(known.map(palette => palette.name));
  const palette = findSame(known, name, colors) ?? {
    id: createPaletteId(),
    name: taken.has(name) ? findFreeGroupName(taken, name) : name,
    colors: colors.map(color => ({ id: color.name, name: color.name, color: color.color })),
  };
  const links = new Map(colors.map(({ define }, index): readonly [string, INamedColor] => [define, { palette: palette.id, color: palette.colors[index]?.id ?? "" }]));

  return {
    palettes: [palette],
    links,
    textdraws: reading.textdraws.map(({ named, textdraw }) => {
      const followed = Object.values(EColorField).flatMap((field): Array<readonly [string, INamedColor]> => {
        const { alpha, define = "" } = named[field] ?? {};
        const link = links.get(define);

        return link === undefined ? [] : [[field, { ...link, ...alpha === undefined ? null : { alpha } }]];
      });

      return followed.length === 0 ? textdraw : { ...textdraw, named: Object.fromEntries(followed) };
    }),
  };
}

/**
 * @description
 * Remember of the code a TextDraw was read from which colors of a palette the arguments go by that are written back as they were, as the gold of Fade(COLOR_GOLD, 3) is.
 * Such a color goes out under that very name then, where it would give way to a name the script has for something else. So does one whose name is longer
 * than that of a color can be.
 *
 * @param found - The TextDraw, with what is remembered of the code
 * @param links - The color each name of the script is
 * @returns What is remembered with those colors, which is the very one it was where there are none
 */
export function withReadColors(found: Pick<IFoundTextDraw, "named" | "read">, links: ReadonlyMap<string, INamedColor>): IReadTextDraw {
  const { named, read } = found;
  const long = Object.values(named).map(({ define }) => define).filter(define => define.length > MAX_NAME_LENGTH);
  const colors = [...long, ...Object.values(read.arguments).flatMap(({ source }) => listNames(source))].flatMap((name) => {
    const link = links.get(name);

    return link === undefined ? [] : [[name, link] as const];
  });

  return colors.length === 0 ? read : { ...read, colors: Object.fromEntries(colors) };
}
