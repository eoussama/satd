import type { TNullable } from "@eoussama/core";
import type { ICustomModel, ISourceFile } from "@satd/game";
import type { IModelTable } from "@satd/preview";

import type { ICustomEntry } from "../types/custom.type.ts";

import { CUSTOM_FOLDER, toCustomDefinition, toCustomPlace } from "@satd/game";
import { EArchiveEntryKind } from "@satd/models";
import { formatModel, isCustomSkinNumber } from "../model/number.helper.ts";
import { readCustomFile } from "../storage/customs.helper.ts";



/**
 * @description
 * Check if a file that was read of the game is one of a custom model
 *
 * @param place - The place the file is kept under
 * @param model - The number of the model, any custom model unless given
 * @returns True if it is, false otherwise
 */
export function isCustomPlace(place: string, model?: number): boolean {
  return place.startsWith(`${CUSTOM_FOLDER}/`) && (model === undefined || place.slice(place.lastIndexOf("/") + 1).startsWith(`${model}.`));
}

/**
 * @description
 * Find the two files of a custom model: among those that are at hand, and otherwise where the browser keeps them.
 * Neither is of use without the other.
 *
 * @param entry - The custom model, as the project names it
 * @param held - The files that are at hand, each under its place
 * @returns A promise that settles with the two files, or with null when this browser does not have both
 */
export async function findCustomFiles(entry: ICustomEntry, held: ReadonlyMap<string, ISourceFile>): Promise<TNullable<ReadonlyArray<ISourceFile>>> {
  const files: Array<ISourceFile> = [];

  for (const [kind, { hash, size }] of [[EArchiveEntryKind.MODEL, entry.shape], [EArchiveEntryKind.DICTIONARY, entry.textures]] as const) {
    const path = toCustomPlace(entry, kind);
    const known = Array.from(held.values()).find(file => file.hash === hash);
    const [, bytes] = known === undefined ? await readCustomFile(hash) : [null, known.bytes];

    if (bytes === null) {
      return null;
    }

    files.push({ path, size, hash, bytes });
  }

  return files;
}

/**
 * @description
 * Tell what keeps the client from making a custom model of the one it is based on. It makes a skin from a skin alone,
 * and an object from an object of the map alone.
 *
 * @param custom - The custom model
 * @param table - What each model number is, or null while that is not known, when nothing is said
 * @returns What is wrong, or null when nothing is
 */
export function checkBase(custom: ICustomModel, table: TNullable<IModelTable>): TNullable<string> {
  if (table === null || toCustomDefinition(custom, table) !== null) {
    return null;
  }

  const base = formatModel(custom.base, table.models.get(custom.base)?.modelName ?? null);

  return isCustomSkinNumber(custom.model)
    ? `${base} is no skin. A custom skin has to be based on one, whose animations it takes.`
    : `${base} is no object of the map. A custom object has to be based on one, and a vehicle, a weapon or a skin is none.`;
}

/**
 * @description
 * Read all of a file the user handed over
 *
 * @param file - The file
 * @returns A promise that settles with its bytes
 */
export async function readWhole(file: Blob): Promise<Uint8Array> {
  return new Uint8Array(await file.arrayBuffer());
}
