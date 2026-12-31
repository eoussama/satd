import type { IGroup, IPalette, ITextDraw, TColorField } from "@satd/model";
import type { IPawnNamed, TPawnArgument, TPawnExportInit } from "@satd/pawn";

import type { IExportSettings, IReadTextDraw } from "../types/export.type.ts";

import { EColorField } from "@satd/model";
import { EPawnArgument, getArgumentValue } from "@satd/pawn";
import { INCLUDE_NAMES } from "../consts/include-name.const.ts";
import { EPaletteColors } from "../enums/palette-colors.enum.ts";



/**
 * @description
 * The colors of a TextDraw, each with the argument it is passed as
 */
const COLOR_ARGUMENTS: ReadonlyArray<readonly [TColorField, TPawnArgument]> = [
  [EColorField.COLOR, EPawnArgument.COLOR],
  [EColorField.BOX_COLOR, EPawnArgument.BOX_COLOR],
  [EColorField.BACKGROUND_COLOR, EPawnArgument.BACKGROUND_COLOR],
];

/**
 * @description
 * Check if an argument is a color that follows one of a palette
 *
 * @param textdraw - The TextDraw it is of
 * @param argument - The argument
 * @returns True if it is, false otherwise
 */
function isFollowed(textdraw: ITextDraw, argument: TPawnArgument): boolean {
  return COLOR_ARGUMENTS.some(([field, color]) => color === argument && textdraw.named?.[field] !== undefined);
}

/**
 * @description
 * Tell which arguments of the code a TextDraw was imported from are still to be written as they were read:
 * the ones whose value nobody has changed since. A value the user has set takes the place of what the code computed,
 * and so does a color of a palette, also where it comes to the same number.
 *
 * @param textdraw - The TextDraw as it is now
 * @param read - What is remembered of the code it was imported from
 * @returns Each of those arguments, as the code had it
 */
export function findKeptArguments(textdraw: ITextDraw, read: IReadTextDraw): Partial<Record<TPawnArgument, string>> {
  const kept: Partial<Record<TPawnArgument, string>> = {};

  for (const argument of Object.values(EPawnArgument)) {
    const known = read.arguments[argument];

    if (known !== undefined && known.value === getArgumentValue(textdraw, argument) && !isFollowed(textdraw, argument)) {
      kept[argument] = known.source;
    }
  }

  return kept;
}

/**
 * @description
 * Tell what of the code a TextDraw was imported from is true of a copy of it: the setters it had, and the arguments the copy still has the value of.
 * What was moved with the copy, its position most of the time, is not what the code computed, and is not even remembered:
 * it would come back on the day the copy happened to be moved to that value.
 * What the code keeps the original in goes on with the copy as that of a copy, which is kept beside it.
 *
 * @param copy - The copy, as it is made
 * @param read - What is remembered of the code the original was imported from
 * @returns What is remembered for the copy
 */
export function toCopiedRead(copy: ITextDraw, read: IReadTextDraw): IReadTextDraw {
  const kept = findKeptArguments(copy, read);

  return {
    setters: read.setters,
    arguments: Object.fromEntries(Object.entries(read.arguments).filter(([argument]) => Object.hasOwn(kept, argument))),
    ...read.home === undefined ? {} : { home: { ...read.home, isCopy: true } },
  };
}

/**
 * @description
 * Check if a TextDraw follows a color of a palette, which the code can write by its name
 *
 * @param textdraw - The TextDraw
 * @returns True if it does, false otherwise
 */
export function isPainted(textdraw: ITextDraw): boolean {
  return textdraw.named !== undefined;
}

/**
 * @description
 * Check if a script keeps any of some TextDraws, so that they can be written under the names it has
 *
 * @param textdraws - The TextDraws
 * @param settings - How the project is exported, with what is remembered of the code they were imported from
 * @returns True if one does, false otherwise
 */
export function hasHome(textdraws: ReadonlyArray<ITextDraw>, settings: IExportSettings): boolean {
  return textdraws.some(({ id }) => Object.hasOwn(settings.read, id) && settings.read[id]?.home !== undefined);
}

/**
 * @description
 * Tell what the pawn package calls a color of a palette by. It is in no code.
 *
 * @param palette - The id of the palette
 * @param color - The id of the color
 * @returns The key, which no other color has
 */
function toDefineKey(palette: string, color: string): string {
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
    taken: isNamed ? [...INCLUDE_NAMES] : [],
    homes: Object.fromEntries(known.flatMap(([{ id }, { home }]) => home === undefined ? [] : [[id, home]])),
    design,
    groups,
  };
}
