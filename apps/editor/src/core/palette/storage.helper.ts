import type { TNullable } from "@eoussama/core";
import type { IPalette } from "@satd/model";

import { isObject } from "@eoussama/core";
import { readPalette } from "@satd/model";
import { PALETTES_STORAGE_KEY, PALETTES_VERSION } from "../consts/storage.const.ts";
import { readStorage, writeStorage } from "../storage/storage.helper.ts";



/**
 * @description
 * Read palettes from what the browser kept, which is not trusted: what of it is no palette is left out, and so is one whose id is there already
 *
 * @param value - What the browser kept
 * @returns The palettes, in their order, or null when there are none to read: nothing is kept, or it is of another version of the editor
 */
export function parsePalettes(value: unknown): TNullable<ReadonlyArray<IPalette>> {
  if (!isObject(value) || value.version !== PALETTES_VERSION || !Array.isArray(value.palettes)) {
    return null;
  }

  const palettes = value.palettes.map(readPalette).filter(palette => palette !== null);

  return palettes.filter(({ id }, index) => palettes.findIndex(other => other.id === id) === index);
}

/**
 * @description
 * Read the palettes the browser keeps at this very moment
 *
 * @returns The palettes, or null when it keeps none that can be read
 */
export function readKeptPalettes(): TNullable<ReadonlyArray<IPalette>> {
  return readStorage(PALETTES_STORAGE_KEY, parsePalettes);
}

/**
 * @description
 * Have the browser keep palettes, in place of all it has. What a newer version of the editor keeps there is left as it is.
 *
 * @param palettes - The palettes
 * @returns True if it keeps them, false otherwise
 */
export function writeKeptPalettes(palettes: ReadonlyArray<IPalette>): boolean {
  const isNewer = readStorage(PALETTES_STORAGE_KEY, value => isObject(value) && typeof value.version === "number" && value.version > PALETTES_VERSION);

  return !isNewer && writeStorage(PALETTES_STORAGE_KEY, { version: PALETTES_VERSION, palettes });
}
