import { listWords, t } from "@satd/language";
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
 * Say that a property is none a sheet has, and what was most likely meant.
 * The name of a native, a name in camel case and a British spelling are told the property they stand for,
 * a property of CSS is told what a sheet has in its place, and a name that is near one is told that one.
 * See "Messages that teach" in docs/dsl.md.
 *
 * @param written - The name of the property as written
 * @returns The message
 */
export function describeUnknownProperty(written: string): string {
  const message = t("dsl.thereIsNoPropertyWritten", { written });
  const meant = findSheetProperty(toPropertyName(written));
  const hint = findHint(PROPERTY_HINTS, written.toLowerCase());
  const nearest = findNearestName(written, SHEET_PROPERTIES.map(spec => spec.name));

  if (meant !== null) {
    return t("dsl.messageItIsWrittenName", { message, name: meant.name });
  }

  if (hint !== "") {
    return `${message} ${hint}`;
  }

  return nearest === null ? message : t("dsl.messageDidYouMeanNearest", { message, nearest });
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
    return t("dsl.thereIsNoWrittenHint", { written, hint });
  }

  return nearest === null
    ? t("dsl.thereIsNoWrittenASheetHas", { written, words: listWords(Object.values(ESheetAtWord)) })
    : t("dsl.thereIsNoWrittenDidYouMean", { written, nearest });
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

  return hint === "" ? t("dsl.aSheetHasNoFunctionsAndWritten", { written }) : t("dsl.aSheetHasNoFunctionsAndWritten2", { written, hint });
}
