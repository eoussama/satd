import type { TNullable } from "@eoussama/core";

import type { ISheetPropertySpec } from "../types/index.ts";

import { MAX_SUGGESTION_DISTANCE, PROPERTY_ALIASES, SHEET_PROPERTIES } from "../consts/index.ts";
import { formatSheetText } from "./text.helper.ts";



/**
 * @description
 * Check if a name is a word of a sheet: a letter or an underscore, then letters, digits, underscores and hyphens.
 * The letters are the 26 of ASCII.
 *
 * @param name - The name to check
 * @returns True if the name is a word, false otherwise
 */
export function isSheetWord(name: string): boolean {
  return /^[a-z_][\w-]*$/i.test(name);
}

/**
 * @description
 * Write the name of a rule or of a group the way a printed sheet does: as it is when it is a word,
 * and as a text otherwise
 *
 * @param name - The name
 * @returns The name as a sheet writes it
 */
export function formatSheetName(name: string): string {
  return isSheetWord(name) ? name : formatSheetText(name);
}

/**
 * @description
 * Count how far one name is from another: how few letters have to be put in, left out or changed
 * to turn the one into the other
 *
 * @param first - A name
 * @param second - Another name
 * @returns The number of letters to put in, leave out or change
 */
export function getEditDistance(first: string, second: string): number {
  let row = Array.from({ length: second.length + 1 }, (_, index) => index);

  for (let i = 1; i <= first.length; i++) {
    const next = [i];

    for (let j = 1; j <= second.length; j++) {
      const change = (row[j - 1] ?? 0) + (first.charAt(i - 1) === second.charAt(j - 1) ? 0 : 1);

      next.push(Math.min(change, (row[j] ?? 0) + 1, (next[j - 1] ?? 0) + 1));
    }

    row = next;
  }

  return row[second.length] ?? 0;
}

/**
 * @description
 * Find the name that was most likely meant by one a sheet does not know: the nearest of the names it knows,
 * when that one is near enough. A name is never taken for one that shares no letter with it,
 * so a name of one or two letters has to be nearer still.
 *
 * @param name - The name as written
 * @param known - The names a sheet knows there
 * @returns The nearest name, or null if none is near enough
 */
export function findNearestName(name: string, known: ReadonlyArray<string>): TNullable<string> {
  const limit = Math.min(MAX_SUGGESTION_DISTANCE, name.length - 1);

  // A name that is longer or shorter by more than the limit is further away than the limit, and is not measured.
  const [nearest] = known
    .filter(candidate => Math.abs(candidate.length - name.length) <= limit)
    .map(candidate => [candidate, getEditDistance(name, candidate)] as const)
    .filter(([, distance]) => distance <= limit)
    .toSorted(([, first], [, second]) => first - second);

  return nearest?.[0] ?? null;
}

/**
 * @description
 * Bring the name of a property to the way a sheet writes one, in lower case with hyphens.
 * The prefix of a native and its Set are dropped, a capital starts a new part, an underscore is a hyphen,
 * colour is color, and a name another tool has for a property is that property's name:
 * TextDrawLetterSize, letterSize and letter_size are all letter-size, and PlayerTextDrawSetString is text.
 *
 * @param written - The name as written
 * @returns The name in lower case with hyphens, which is that of a property when the name stood for one
 */
export function toPropertyName(written: string): string {
  const bare = written.replace(/^(?:Player)?TextDraw/, "").replace(/^Set(?=[A-Z])/, "");
  const name = bare.replace(/([a-z\d])([A-Z])/g, "$1-$2").replaceAll("_", "-").toLowerCase().replaceAll("colour", "color");

  return Object.hasOwn(PROPERTY_ALIASES, name) ? PROPERTY_ALIASES[name] ?? name : name;
}

/**
 * @description
 * Find what a sheet knows of a property
 *
 * @param name - The name of the property as a sheet writes it
 * @returns What the property takes and where it can stand, or null if a sheet has no property of that name
 */
export function findSheetProperty(name: string): TNullable<ISheetPropertySpec> {
  return SHEET_PROPERTIES.find(spec => spec.name === name) ?? null;
}
