import { AT_WORD_HINTS, FUNCTION_HINTS, PROPERTY_HINTS, SHEET_PROPERTIES } from "../consts/index.ts";
import { ESheetAtWord } from "../enums/index.ts";
import { findNearestName, findSheetProperty, toPropertyName } from "./name.helper.ts";



/**
 * @description
 * Look a name up in a table of hints
 *
 * @param hints - The table
 * @param name - The name
 * @returns The hint of the name, or an empty text if it has none
 */
function findHint(hints: Readonly<Record<string, string>>, name: string): string {
  return Object.hasOwn(hints, name) ? hints[name] ?? "" : "";
}

/**
 * @description
 * Put a list of words into a sentence: left, center or right
 *
 * @param words - The words, of which there is at least one
 * @param link - What stands before the last, which is "or" unless given
 * @returns The words, parted by commas and by that before the last
 */
export function listWords(words: ReadonlyArray<string>, link: string = "or"): string {
  const last = words.at(-1) ?? "";

  return words.length < 2 ? last : `${words.slice(0, -1).join(", ")} ${link} ${last}`;
}

/**
 * @description
 * Say that a property is none a sheet has, and what was most likely meant.
 * The name of a native, a name in camel case and a British spelling are told the property they stand for,
 * a property of CSS is told what a sheet has in its place, and a name that is near one is told that one.
 * See "Messages that teach" in docs/dsl.md.
 *
 * @param written - The name of the property as written
 * @returns The message
 */
export function describeUnknownProperty(written: string): string {
  const message = `There is no property "${written}".`;
  const meant = findSheetProperty(toPropertyName(written));
  const hint = findHint(PROPERTY_HINTS, written.toLowerCase());
  const nearest = findNearestName(written, SHEET_PROPERTIES.map(spec => spec.name));

  if (meant !== null) {
    return `${message} It is written "${meant.name}".`;
  }

  if (hint !== "") {
    return `${message} ${hint}`;
  }

  return nearest === null ? message : `${message} Did you mean "${nearest}"?`;
}

/**
 * @description
 * Say that an at-word is none a sheet has, and what a sheet has in its place
 *
 * @param written - The at-word as written, at sign included
 * @returns The message
 */
export function describeUnknownAtWord(written: string): string {
  const hint = findHint(AT_WORD_HINTS, written.slice(1).toLowerCase());
  const nearest = findNearestName(written, Object.values(ESheetAtWord));

  if (hint !== "") {
    return `There is no ${written}. ${hint}`;
  }

  return nearest === null
    ? `There is no ${written}. A sheet has ${ESheetAtWord.GROUP}, ${ESheetAtWord.NAME} and ${ESheetAtWord.PALETTE}.`
    : `There is no ${written}. Did you mean ${nearest}?`;
}

/**
 * @description
 * Say that a sheet has no functions, and what it writes in the place of the one that was written
 *
 * @param written - The name of the function as written
 * @returns The message
 */
export function describeUnknownFunction(written: string): string {
  const hint = findHint(FUNCTION_HINTS, written.toLowerCase());

  return hint === "" ? `A sheet has no functions, and ${written}( starts one.` : `A sheet has no functions, and ${written}( starts one. ${hint}`;
}
