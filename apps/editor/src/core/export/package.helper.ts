import type { IGroup, IPalette, ITextDraw } from "@satd/model";
import type { TPawnExportInit } from "@satd/pawn";

import type { IExportSettings } from "../types/export.type.ts";

import { toDefineKey, toNamedColors } from "@satd/pawn";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";
import { findKeptArguments } from "./options.helper.ts";



/**
 * @description
 * Tell the pawn package how to write some TextDraws, from how the project is exported.
 * Every option goes over as it is. What is remembered of imported code goes over for each TextDraw it was read for,
 * as far as the settings have it written back.
 *
 * @param settings - How the project is exported
 * @param textdraws - The TextDraws to write
 * @param design - Every TextDraw of the document, which the names of a script are given out among
 * @param groups - The groups of the document, none unless given
 * @param palettes - The palettes of the document, none unless given
 * @returns The options, as the package takes them
 */
export function toExportOptions(settings: IExportSettings, textdraws: ReadonlyArray<ITextDraw>, design: ReadonlyArray<ITextDraw> = textdraws, groups: ReadonlyArray<IGroup> = [], palettes: ReadonlyArray<IPalette> = []): TPawnExportInit {
  const { keepsArguments, keepsSetters, paletteColors, ...options } = settings.pawn;
  const isNamed = paletteColors === EPaletteColors.NAMES;
  const known = design.flatMap((textdraw) => {
    const read = Object.hasOwn(settings.read, textdraw.id) ? settings.read[textdraw.id] : undefined;

    return read === undefined ? [] : [[textdraw, read] as const];
  });

  const origins = new Map(isNamed ? known.flatMap(([, { colors = {} }]) => Object.entries(colors).map(([name, { color, palette }]) => [toDefineKey(palette, color), name] as const)) : []);

  const colors = isNamed ? toNamedColors(textdraws, groups, palettes) : { defines: [], named: {}, pieces: {} };

  return {
    ...options,
    explicit: Object.fromEntries(keepsSetters ? known.map(([textdraw, read]) => [textdraw.id, read.setters]) : []),
    verbatim: Object.fromEntries(keepsArguments ? known.map(([textdraw, read]) => [textdraw.id, findKeptArguments(textdraw, read)]) : []),
    ...colors,
    // A color keeps the name a script has for it that some of the TextDraws are from.
    defines: colors.defines.map((define) => {
      const origin = origins.get(define.key);

      return origin === undefined ? define : { ...define, origin };
    }),
    homes: Object.fromEntries(known.flatMap(([{ id }, { home }]) => home === undefined ? [] : [[id, home]])),
    design,
    groups,
  };
}
