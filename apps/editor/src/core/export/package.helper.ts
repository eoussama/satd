import type { IGroup, INamedColor, IPalette, IPaletteColor, ITextDraw } from "@satd/model";
import type { IPawnDefine, IPawnNamed, TPawnArgument, TPawnExportInit, TPawnSetColors } from "@satd/pawn";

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
 * Tell the pawn package what something is written with that follows a color of a palette
 *
 * @param followed - What it follows
 * @returns The color, and the alpha of its own where it has one
 */
function toNamed(followed: INamedColor): IPawnNamed {
  const { alpha, color, palette } = followed;

  return { define: toDefineKey(palette, color), ...alpha === undefined ? null : { alpha } };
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

    return followed === undefined ? [] : [[argument, toNamed(followed)] as const];
  }))]));
}

/**
 * @description
 * Tell which colors of a palette what is ready-made is set to follow
 *
 * @param groups - The groups
 * @returns What each of those colors is written with, by the id of the group and by the setting
 */
function listSetColors(groups: ReadonlyArray<IGroup>): Record<string, TPawnSetColors> {
  return Object.fromEntries(groups.flatMap(({ id, piece }) => piece?.named === undefined
    ? []
    : [[id, Object.fromEntries(Object.entries(piece.named).flatMap(([setting, followed]) => followed === undefined ? [] : [[setting, toNamed(followed)] as const]))] as const]));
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

  const origins = new Map(isNamed ? known.flatMap(([, { colors = {} }]) => Object.entries(colors).map(([name, { color, palette }]) => [toDefineKey(palette, color), name] as const)) : []);

  /**
   * @description
   * Tell the package of a color of a palette
   *
   * @param palette - The palette
   * @param color - The color
   * @returns Its name and its value, with the name a script has for it that some of the TextDraws are from
   */
  const toDefine = (palette: IPalette, color: IPaletteColor): IPawnDefine => {
    const key = toDefineKey(palette.id, color.id);
    const origin = origins.get(key);

    return { key, name: color.name, value: color.color, heading: palette.name, ...origin === undefined ? null : { origin } };
  };

  return {
    ...options,
    explicit: Object.fromEntries(keepsSetters ? known.map(([textdraw, read]) => [textdraw.id, read.setters]) : []),
    verbatim: Object.fromEntries(keepsArguments ? known.map(([textdraw, read]) => [textdraw.id, findKeptArguments(textdraw, read)]) : []),
    defines: isNamed ? palettes.flatMap(palette => palette.colors.map(color => toDefine(palette, color))) : [],
    named: isNamed ? listFollowed(textdraws) : {},
    pieces: isNamed ? listSetColors(groups) : {},
    homes: Object.fromEntries(known.flatMap(([{ id }, { home }]) => home === undefined ? [] : [[id, home]])),
    design,
    groups,
  };
}
