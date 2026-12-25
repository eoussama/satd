import type { ITextDraw } from "@satd/model";
import type { TPawnArgument, TPawnExportInit } from "@satd/pawn";

import type { IExportSettings, IReadTextDraw } from "../types/export.type.ts";

import { EPawnArgument } from "@satd/pawn";
import { readArgument } from "./argument.helper.ts";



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

    if (known !== undefined && known.value === readArgument(textdraw, argument)) {
      kept[argument] = known.source;
    }
  }

  return kept;
}

/**
 * @description
 * Put values under the ids of TextDraws, in a record that has those ids and nothing else. The ids come from files, and one can be
 * called as something every object has: looked up in a plain object, it would find that.
 *
 * @param entries - Each id with its value
 * @returns The record
 */
function toRecord<T>(entries: ReadonlyArray<readonly [id: string, value: T]>): Record<string, T> {
  return Object.assign(Object.create(null) as Record<string, T>, Object.fromEntries(entries));
}

/**
 * @description
 * Tell the pawn package how to write some TextDraws, from how the project is exported.
 * Every option goes over as it is. What is remembered of imported code goes over for each TextDraw it was read for,
 * as far as the settings have it written back.
 *
 * @param settings - How the project is exported
 * @param textdraws - The TextDraws to write
 * @returns The options, as the package takes them
 */
export function toExportOptions(settings: IExportSettings, textdraws: ReadonlyArray<ITextDraw>): TPawnExportInit {
  const { keepsArguments, keepsSetters, ...options } = settings.pawn;
  const known = textdraws.flatMap((textdraw) => {
    const read = Object.hasOwn(settings.read, textdraw.id) ? settings.read[textdraw.id] : undefined;

    return read === undefined ? [] : [[textdraw, read] as const];
  });

  return {
    ...options,
    explicit: toRecord(keepsSetters ? known.map(([textdraw, read]) => [textdraw.id, read.setters]) : []),
    verbatim: toRecord(keepsArguments ? known.map(([textdraw, read]) => [textdraw.id, findKeptArguments(textdraw, read)]) : []),
  };
}
