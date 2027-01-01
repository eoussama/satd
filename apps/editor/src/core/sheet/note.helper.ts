import type { TNullable } from "@eoussama/core";

import type { ISheetWritten } from "../types/sheet.type.ts";

import { t } from "@satd/language";



/**
 * @description
 * What is said of a project whose text was not the one of its document, and was brought to it
 */
export const OUTDATED_NOTE = t("sheet.thisTextDidNotSayWhatThe");

/**
 * @description
 * What is said when a text of the user's had to be printed anew
 */
export const REPRINTED_NOTE = t("sheet.thisChangeHasNoPlaceInThe");

/**
 * @description
 * Say what the user is to know of what was written into the text: that values no longer follow a name or a sum,
 * or that all of it was printed anew
 *
 * @param written - What was written
 * @param isOwn - Whether something of the text is the user's
 * @returns The sentence, or null when there is nothing to say
 */
export function describeWritten(written: ISheetWritten, isOwn: boolean): TNullable<string> {
  const { detached, reprinted } = written;
  const [first] = detached;

  if (reprinted) {
    return isOwn ? REPRINTED_NOTE : null;
  }

  if (first === undefined) {
    return null;
  }

  return detached.length === 1
    ? t("sheet.thePropertyOfNameIsAValue", { property: first.property, name: first.name })
    : t("sheet.countValuesThatWereNamesOrSums", { count: detached.length });
}
