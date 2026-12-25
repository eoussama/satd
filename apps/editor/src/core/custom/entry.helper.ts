import type { TNullable } from "@eoussama/core";

import type { ICustomEntry, ICustomFile } from "../types/custom.type.ts";

import { isObject } from "@eoussama/core";
import { isCustomNumber } from "../model/number.helper.ts";



/**
 * @description
 * What the hash of a file looks like
 */
const HASH = /^[\da-f]{64}$/;

/**
 * @description
 * Read what a project says of a file of a custom model from a value that is not trusted
 *
 * @param value - The value to read
 * @returns The file, or null if the value does not tell of one
 */
function readFile(value: unknown): TNullable<ICustomFile> {
  return isObject(value) && typeof value.name === "string" && typeof value.size === "number" && Number.isInteger(value.size) && value.size >= 0 && typeof value.hash === "string" && HASH.test(value.hash)
    ? { name: value.name, size: value.size, hash: value.hash }
    : null;
}

/**
 * @description
 * Read the custom models a project has from a value that is not trusted. Whatever in it is not one is left out,
 * and so is one under a number no server can give, and a second one of a number.
 *
 * @param value - The value to read
 * @returns The custom models, none if the value is not a list
 */
export function readCustomEntries(value: unknown): Array<ICustomEntry> {
  const entries = new Map<number, ICustomEntry>();

  for (const item of Array.isArray(value) ? value as ReadonlyArray<unknown> : []) {
    if (!isObject(item) || typeof item.model !== "number" || !Number.isInteger(item.model) || !isCustomNumber(item.model) || typeof item.base !== "number" || !Number.isInteger(item.base) || item.base < 0) {
      continue;
    }

    const shape = readFile(item.shape);
    const textures = readFile(item.textures);

    if (shape !== null && textures !== null && !entries.has(item.model)) {
      entries.set(item.model, { model: item.model, base: item.base, shape, textures });
    }
  }

  return Array.from(entries.values());
}

/**
 * @description
 * Tell what a custom model is called: by its model file, without the extension
 *
 * @param entry - The custom model
 * @returns Its name
 */
export function getCustomName(entry: ICustomEntry): string {
  return entry.shape.name.replace(/\.[^.]*$/, "");
}
