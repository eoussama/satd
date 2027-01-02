import type { IGroup, INamedColor, IPalette, ITextDraw } from "@satd/model";

import type { TPawnArgument } from "../enums/index.ts";
import type { IPawnDefine, IPawnExportOptions, IPawnNamed, TPawnSetColors } from "../types/index.ts";

import { COLOR_ARGUMENTS } from "../consts/index.ts";



/**
 * @description
 * Tell what a color of a palette is called by in the options of an export. It is in no code.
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
 * Tell what something is written with that follows a color of a palette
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
  return Object.fromEntries(textdraws.filter(({ named }) => named !== undefined).map(({ id, named }) => [id, Object.fromEntries(COLOR_ARGUMENTS.flatMap(([field, argument]) => {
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
 * Tell how the colors of the palettes of a document are written by their names: the #define line of each color, and what follows one
 *
 * @param textdraws - The TextDraws that are written
 * @param groups - The groups of the document
 * @param palettes - Its palettes
 * @returns The options of an export that say so
 */
export function toNamedColors(textdraws: ReadonlyArray<ITextDraw>, groups: ReadonlyArray<IGroup>, palettes: ReadonlyArray<IPalette>): Pick<IPawnExportOptions, "defines" | "named" | "pieces"> {
  return {
    defines: palettes.flatMap(({ colors, id, name: heading }) => colors.map(({ color: value, id: color, name }): IPawnDefine => ({ key: toDefineKey(id, color), name, value, heading }))),
    named: listFollowed(textdraws),
    pieces: listSetColors(groups),
  };
}
