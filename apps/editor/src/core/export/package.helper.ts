import type { IGroup, IPalette, ITextDraw } from "@satd/model";
import type { IPawnNamed, TPawnArgument, TPawnExportInit } from "@satd/pawn";

import type { IExportSettings } from "../types/export.type.ts";

import { EPaletteColors } from "../enums/palette-colors.enum.ts";
import { COLOR_ARGUMENTS, findKeptArguments, isPainted } from "./options.helper.ts";



/**
 * @description
 * Tell what the pawn package calls a color of a palette by. It is in no code.
 *
 * @param palette - The id of the palette
 * @param color - The id of the color
 * @returns The key, which no other color has
 */
export function toDefineKey(palette: string, color: string): string {
  return JSON.stringify([palette, color]);
}

/**
 * @description
 * Tell which arguments of some TextDraws are written by the names of the colors they follow
 *
 * @param textdraws - The TextDraws
 * @returns Each of those arguments, by the id of its TextDraw
 */
function listFollowed(textdraws: ReadonlyArray<ITextDraw>): Record<string, Partial<Record<TPawnArgument, IPawnNamed>>> {
  return Object.fromEntries(textdraws.filter(isPainted).map(({ id, named }) => [id, Object.fromEntries(COLOR_ARGUMENTS.flatMap(([field, argument]) => {
    const followed = named?.[field];

    return followed === undefined ? [] : [[argument, { define: toDefineKey(followed.palette, followed.color), alpha: followed.alpha }] as const];
  }))]));
}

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

  return {
    ...options,
    explicit: Object.fromEntries(keepsSetters ? known.map(([textdraw, read]) => [textdraw.id, read.setters]) : []),
    verbatim: Object.fromEntries(keepsArguments ? known.map(([textdraw, read]) => [textdraw.id, findKeptArguments(textdraw, read)]) : []),
    defines: isNamed ? palettes.flatMap(({ colors, id, name: heading }) => colors.map(({ color, id: key, name }) => ({ key: toDefineKey(id, key), name, value: color, heading }))) : [],
    named: isNamed ? listFollowed(textdraws) : {},
    homes: Object.fromEntries(known.flatMap(([{ id }, { home }]) => home === undefined ? [] : [[id, home]])),
    design,
    groups,
  };
}
