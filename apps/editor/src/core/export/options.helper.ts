import type { IGroup, ITextDraw } from "@satd/model";
import type { TPawnArgument, TPawnExportInit } from "@satd/pawn";

import type { IExportSettings, IReadTextDraw } from "../types/export.type.ts";

import { EPawnArgument, getArgumentValue } from "@satd/pawn";



/**
 * @description
 * Tell which arguments of the code a TextDraw was imported from are still to be written as they were read:
 * the ones whose value nobody has changed since. A value the user has set takes the place of what the code computed.
 *
 * @param textdraw - The TextDraw as it is now
 * @param read - What is remembered of the code it was imported from
 * @returns Each of those arguments, as the code had it
 */
export function findKeptArguments(textdraw: ITextDraw, read: IReadTextDraw): Partial<Record<TPawnArgument, string>> {
  const kept: Partial<Record<TPawnArgument, string>> = {};

  for (const argument of Object.values(EPawnArgument)) {
    const known = read.arguments[argument];

    if (known !== undefined && known.value === getArgumentValue(textdraw, argument)) {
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
 * Tell the pawn package how to write some TextDraws, from how the project is exported.
 * Every option goes over as it is. What is remembered of imported code goes over for each TextDraw it was read for,
 * as far as the settings have it written back.
 *
 * @param settings - How the project is exported
 * @param textdraws - The TextDraws to write
 * @param design - Every TextDraw of the document, which the names of a script are given out among
 * @param groups - The groups of the document, none unless given
 * @returns The options, as the package takes them
 */
export function toExportOptions(settings: IExportSettings, textdraws: ReadonlyArray<ITextDraw>, design: ReadonlyArray<ITextDraw> = textdraws, groups: ReadonlyArray<IGroup> = []): TPawnExportInit {
  const { keepsArguments, keepsSetters, ...options } = settings.pawn;
  const known = design.flatMap((textdraw) => {
    const read = Object.hasOwn(settings.read, textdraw.id) ? settings.read[textdraw.id] : undefined;

    return read === undefined ? [] : [[textdraw, read] as const];
  });

  return {
    ...options,
    explicit: Object.fromEntries(keepsSetters ? known.map(([textdraw, read]) => [textdraw.id, read.setters]) : []),
    verbatim: Object.fromEntries(keepsArguments ? known.map(([textdraw, read]) => [textdraw.id, findKeptArguments(textdraw, read)]) : []),
    defines: [],
    named: {},
    taken: [],
    homes: Object.fromEntries(known.flatMap(([{ id }, { home }]) => home === undefined ? [] : [[id, home]])),
    design,
    groups,
  };
}
